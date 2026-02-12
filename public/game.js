const socket = io();

let room = "";
let role = null;
let maze = [];
let level = 1;
let maxLevels = 5;

let timerInterval;
let timeLeft = 0;
let maxTime = 0;

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const tileSize = 40;

let player = { x: 40, y: 40 };

socket.on("assignRole", r => role = r);

socket.on("mazeData", data => {
  maze = data.maze;
  level = data.level;
  resetPlayer();
  startTimer();
  draw();
});

socket.on("playerMove", data => {
  if (role === "navigator") {
    player.x = data.x;
    player.y = data.y;
    draw();
  }
});

socket.on("gameWin", () => {
  alert("🏆 YOU BEAT ALL LEVELS!");
});

function joinRoom() {
  room = document.getElementById("roomInput").value;
  if (!room) return;
  socket.emit("joinRoom", room);
}

function resetPlayer() {
  player.x = tileSize;
  player.y = tileSize;
}

document.addEventListener("keydown", e => {
  if (role !== "player") return;
  movePlayer(e.code);
});

function movePlayer(code) {

  let newX = player.x;
  let newY = player.y;

  if (code === "ArrowUp" || code==="KeyW") newY -= tileSize;
  if (code === "ArrowDown"|| code==="KeyS") newY += tileSize;
  if (code === "ArrowLeft"|| code==="KeyA") newX -= tileSize;
  if (code === "ArrowRight"||code==="KeyD") newX += tileSize;

  const col = newX/tileSize;
  const row = newY/tileSize;

  if (maze[row] && maze[row][col] !== 1) {

    player.x = newX;
    player.y = newY;

    socket.emit("playerMove", {
      room: room,
      x: player.x,
      y: player.y
    });

    if (maze[row][col] === 2) {
      clearInterval(timerInterval);
      alert("🎉 Level Complete!");
      socket.emit("nextLevel", room);
    }
  }

  draw();
}

function startTimer() {

  clearInterval(timerInterval);

  maxTime = 20 + level * 10;
  timeLeft = maxTime;

  timerInterval = setInterval(() => {

    timeLeft--;

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      alert("⏰ Time's up!");
      socket.emit("nextLevel", room);
    }

    updateUI();

  },1000);

  updateUI();
}

function updateUI() {

  document.getElementById("levelText").innerText =
    "Level: " + level;

  document.getElementById("timeText").innerText =
    "Time: " + timeLeft;

  const percent = (timeLeft/maxTime)*100;
  document.getElementById("timerBar").style.width =
    percent + "%";
}

function draw() {

  ctx.clearRect(0,0,canvas.width,canvas.height);

  drawMaze();

  if (role === "player") {

    ctx.fillStyle="black";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    ctx.save();
    ctx.beginPath();
    ctx.arc(player.x+20,player.y+20,70,0,Math.PI*2);
    ctx.clip();

    drawMaze();
    drawPlayer();

    ctx.restore();

  } else {
    drawPlayer();
  }
}

function drawMaze() {

  for (let r=0;r<maze.length;r++) {
    for (let c=0;c<maze[r].length;c++) {

      const x=c*tileSize;
      const y=r*tileSize;

      if (maze[r][c]===1) {
        ctx.fillStyle="#333";
        ctx.fillRect(x,y,tileSize,tileSize);
      }

      if (maze[r][c]===2) {

        const gradient=ctx.createRadialGradient(
          x+20,y+20,5,
          x+20,y+20,20
        );

        gradient.addColorStop(0,"#fff799");
        gradient.addColorStop(1,"#ffae00");

        ctx.fillStyle=gradient;
        ctx.fillRect(x,y,tileSize,tileSize);
      }
    }
  }
}

function drawPlayer() {
  ctx.fillStyle="#00ff88";
  ctx.fillRect(player.x,player.y,tileSize,tileSize);
}