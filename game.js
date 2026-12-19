const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelDisplay = document.getElementById("level");
const scoreDisplay = document.getElementById("score");
const timerDisplay = document.getElementById("timer");
const messageDisplay = document.getElementById("message");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

let gameRunning = false;
let gameOver = false;
let currentLevel = 1;
let score = 0;
let timeLeft = 120;
let timerInterval = null;

const player = {
    x: 100,
    y: 350,
    width: 30,
    height: 35,
    speed: 5
};

const crystal = {
    x: 450,
    y: 300,
    width: 25,
    height: 25
};

const mirror = {
    x: 300,
    y: 220,
    width: 65,
    height: 12,
    angle: 0
};

const receiver = {
    x: 750,
    y: 150,
    width: 45,
    height: 45,
    active: false
};

const keys = {};

document.addEventListener("keydown", function(event) {
    keys[event.key.toLowerCase()] = true;

    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(event.key.toLowerCase())) {
        event.preventDefault();
    }
});

document.addEventListener("keyup", function(event) {
    keys[event.key.toLowerCase()] = false;
});

canvas.addEventListener("mousemove", function(event) {
    if (!gameRunning) return;

    const rect = canvas.getBoundingClientRect();

    const mouseX = (event.clientX - rect.left) * canvas.width / rect.width;

    mirror.angle = (mouseX - mirror.x) / 100;

    mirror.angle = Math.max(-0.7, Math.min(0.7, mirror.angle));
});

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);

    gradient.addColorStop(0, "#d7b77d");
    gradient.addColorStop(1, "#65452d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Renaissance dome

    ctx.fillStyle = "#8e6844";
    ctx.beginPath();
    ctx.arc(450, 100, 300, Math.PI, 0);
    ctx.fill();

    // Dome decorative lines

    ctx.strokeStyle = "#d7ad68";
    ctx.lineWidth = 3;

    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(450, 100, 80 + i * 45, Math.PI, 0);
        ctx.stroke();
    }

    // Scaffolding

    ctx.strokeStyle = "#49301e";
    ctx.lineWidth = 7;

    ctx.beginPath();
    ctx.moveTo(50, 400);
    ctx.lineTo(850, 400);
    ctx.moveTo(150, 250);
    ctx.lineTo(150, 450);
    ctx.moveTo(700, 220);
    ctx.lineTo(700, 450);
    ctx.stroke();

    // Platforms

    ctx.fillStyle = "#59402b";

    ctx.fillRect(50, 400, 250, 20);
    ctx.fillRect(350, 400, 200, 20);
    ctx.fillRect(650, 400, 200, 20);

    ctx.fillStyle = "#b88c53";
    ctx.fillRect(50, 400, 250, 5);
    ctx.fillRect(350, 400, 200, 5);
    ctx.fillRect(650, 400, 200, 5);
}

function drawSunlight() {
    ctx.fillStyle = "#ffe9a1";

    ctx.beginPath();
    ctx.arc(80, 70, 25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 230, 120, 0.7)";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(100, 90);
    ctx.lineTo(mirror.x, mirror.y);
    ctx.stroke();
}

function drawMirror() {
    ctx.save();

    ctx.translate(
        mirror.x + mirror.width / 2,
        mirror.y + mirror.height / 2
    );

    ctx.rotate(mirror.angle);

    ctx.fillStyle = "#bde7e8";
    ctx.fillRect(
        -mirror.width / 2,
        -mirror.height / 2,
        mirror.width,
        mirror.height
    );

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(
        -mirror.width / 2,
        -mirror.height / 2,
        mirror.width,
        mirror.height
    );

    ctx.restore();

    // Mirror support

    ctx.fillStyle = "#563c26";
    ctx.fillRect(mirror.x + 28, mirror.y + 12, 8, 35);
}

function drawReceiver() {
    ctx.fillStyle = receiver.active ? "#64ff8c" : "#d9a43b";

    ctx.fillRect(
        receiver.x,
        receiver.y,
        receiver.width,
        receiver.height
    );

    ctx.strokeStyle = "#fff0bd";
    ctx.lineWidth = 3;
    ctx.strokeRect(
        receiver.x,
        receiver.y,
        receiver.width,
        receiver.height
    );

    ctx.fillStyle = "#fff5cf";
    ctx.font = "12px Arial";
    ctx.fillText("SOLAR", receiver.x + 4, receiver.y + 25);
}

function drawCrystal() {
    ctx.fillStyle = "#a8f5ff";

    ctx.beginPath();
    ctx.moveTo(crystal.x + 12, crystal.y);
    ctx.lineTo(crystal.x + 25, crystal.y + 12);
    ctx.lineTo(crystal.x + 12, crystal.y + 25);
    ctx.lineTo(crystal.x, crystal.y + 12);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();
}

function drawPlayer() {
    ctx.fillStyle = "#65402b";

    ctx.fillRect(
        player.x,
        player.y,
        player.width,
        player.height
    );

    ctx.fillStyle = "#f4d29b";
    ctx.fillRect(player.x + 6, player.y + 5, 18, 12);

    ctx.fillStyle = "#2c2118";
    ctx.fillRect(player.x + 5, player.y + 25, 8, 10);
    ctx.fillRect(player.x + 18, player.y + 25, 8, 10);
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawSunlight();
    drawMirror();
    drawReceiver();
    drawCrystal();
    drawPlayer();
}

function movePlayer() {
    if (keys["arrowleft"] || keys["a"]) {
        player.x -= player.speed;
    }

    if (keys["arrowright"] || keys["d"]) {
        player.x += player.speed;
    }

    if (keys["arrowup"] || keys["w"]) {
        player.y -= player.speed;
    }

    if (keys["arrowdown"] || keys["s"]) {
        player.y += player.speed;
    }

    player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
    player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));
}

function updateHUD() {
    levelDisplay.textContent = currentLevel;
    scoreDisplay.textContent = score;
    timerDisplay.textContent = timeLeft;
}

function gameLoop() {
    if (!gameRunning) return;

    movePlayer();
    drawGame();

    requestAnimationFrame(gameLoop);
}

function startGame() {
    if (gameRunning) return;

    if (gameOver) {
        restartGame();
    }

    gameRunning = true;
    messageDisplay.textContent = "Explore the Renaissance dome!";

    if (!timerInterval) {
        timerInterval = setInterval(function() {
            if (!gameRunning) return;

            timeLeft--;
            updateHUD();

            if (timeLeft <= 0) {
                gameRunning = false;
                gameOver = true;
                clearInterval(timerInterval);
                timerInterval = null;
                messageDisplay.textContent = "Time's up! Game Over!";
            }
        }, 1000);
    }

    gameLoop();
}

function restartGame() {
    clearInterval(timerInterval);
    timerInterval = null;

    gameRunning = false;
    gameOver = false;

    currentLevel = 1;
    score = 0;
    timeLeft = 120;

    player.x = 100;
    player.y = 350;

    mirror.angle = 0;
    receiver.active = false;

    updateHUD();
    drawGame();

    messageDisplay.textContent = "Game restarted! Press START GAME.";
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

updateHUD();
drawGame();