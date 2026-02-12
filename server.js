const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let rooms = {};

io.on("connection", (socket) => {

  socket.on("joinRoom", (room) => {

    socket.join(room);

    if (!rooms[room]) {
      rooms[room] = {
        level: 1,
        maze: generateMaze(1)
      };
    }

    updateRoles(room);

    io.to(room).emit("mazeData", {
      maze: rooms[room].maze,
      level: rooms[room].level
    });
  });

  socket.on("playerMove", (data) => {
    socket.to(data.room).emit("playerMove", data);
  });

  socket.on("nextLevel", (room) => {

    if (!rooms[room]) return;

    if (rooms[room].level >= 5) {
      io.to(room).emit("gameWin");
      rooms[room].level = 1;
    } else {
      rooms[room].level++;
    }

    rooms[room].maze = generateMaze(rooms[room].level);

    io.to(room).emit("mazeData", {
      maze: rooms[room].maze,
      level: rooms[room].level
    });
  });

});

function updateRoles(room) {
  const clients = io.sockets.adapter.rooms.get(room);
  if (!clients) return;

  const sockets = Array.from(clients);

  if (sockets.length >= 1)
    io.to(sockets[0]).emit("assignRole", "navigator");

  if (sockets.length >= 2)
    io.to(sockets[1]).emit("assignRole", "player");
}

function generateMaze(level) {

  const size = 15;
  const maze = Array.from({ length: size }, () =>
    Array(size).fill(1)
  );

  function carve(x, y) {
    const directions = [[0,-2],[0,2],[-2,0],[2,0]];
    directions.sort(() => Math.random() - 0.5);

    for (let [dx,dy] of directions) {

      const nx = x + dx;
      const ny = y + dy;

      if (ny>0 && ny<size-1 && nx>0 && nx<size-1 && maze[ny][nx]===1) {
        maze[ny][nx] = 0;
        maze[y+dy/2][x+dx/2] = 0;
        carve(nx, ny);
      }
    }
  }

  maze[1][1] = 0;
  carve(1,1);

  maze[size-2][size-2] = 2;

  return maze;
}

server.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});