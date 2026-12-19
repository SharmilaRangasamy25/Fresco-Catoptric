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
let level = 1;
let score = 0;
let timeLeft = 120;
let timerInterval = null;
let animationId = null;
let collected = false;

const keys = {};

const player = {
    x: 80,
    y: 380,
    width: 30,
    height: 40,
    speed: 4
};

const crystal = {
    x: 450,
    y: 280,
    width: 22,
    height: 28,
    velocityY: 0,
    gravity: 0.35
};

const beam = {
    x: 350,
    y: 350,
    width: 200,
    height: 14,
    angle: 0
};

const mirror = {
    x: 270,
    y: 180,
    angle: 0
};

const target = {
    x: 750,
    y: 370,
    width: 65,
    height: 65
};

const receiver = {
    x: 680,
    y: 120,
    width: 55,
    height: 35
};

function drawBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, "#243747");
    gradient.addColorStop(1, "#60452f");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#b99b70";

    for (let x = 30; x < 900; x += 210) {
        ctx.fillRect(x, 80, 18, 360);
        ctx.fillRect(x - 10, 75, 38, 12);
    }

    ctx.fillStyle = "#8b6745";
    ctx.fillRect(0, 440, canvas.width, 60);

    ctx.fillStyle = "#c19a68";
    ctx.fillRect(40, 420, 820, 18);
}

function drawPlayer() {
    ctx.fillStyle = "#e5b75b";
    ctx.fillRect(player.x, player.y, player.width, player.height);

    ctx.fillStyle = "#38271d";
    ctx.fillRect(player.x + 5, player.y + 8, 5, 5);
    ctx.fillRect(player.x + 19, player.y + 8, 5, 5);
}

function drawMirror() {
    ctx.save();
    ctx.translate(mirror.x, mirror.y);
    ctx.rotate(mirror.angle);

    ctx.fillStyle = "#d6e8ed";
    ctx.fillRect(-45, -6, 90, 12);

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.strokeRect(-45, -6, 90, 12);

    ctx.restore();

    ctx.fillStyle = "#b58a4a";
    ctx.fillRect(mirror.x - 5, mirror.y + 8, 10, 45);
}

function drawReceiver() {
    ctx.fillStyle = "#f1b93e";
    ctx.fillRect(receiver.x, receiver.y, receiver.width, receiver.height);

    ctx.strokeStyle = "#fff2a8";
    ctx.lineWidth = 3;
    ctx.strokeRect(receiver.x, receiver.y, receiver.width, receiver.height);
}

function drawBeam() {
    ctx.save();

    ctx.translate(
        beam.x + beam.width / 2,
        beam.y + beam.height / 2
    );

    ctx.rotate(beam.angle);

    ctx.fillStyle = "#a87948";
    ctx.fillRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        beam.height
    );

    ctx.strokeStyle = "#e6c18a";
    ctx.lineWidth = 3;
    ctx.strokeRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        beam.height
    );

    ctx.restore();
}

function drawCrystal() {
    ctx.save();

    ctx.translate(
        crystal.x + crystal.width / 2,
        crystal.y + crystal.height / 2
    );

    ctx.fillStyle = "#55e5ff";
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, -4);
    ctx.lineTo(9, 13);
    ctx.lineTo(-9, 13);
    ctx.lineTo(-13, -4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#d9fbff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
}

function drawTarget() {
    ctx.fillStyle = collected ? "#65d68b" : "#e4bd55";

    ctx.fillRect(
        target.x,
        target.y,
        target.width,
        target.height
    );

    ctx.strokeStyle = "#fff0a8";
    ctx.lineWidth = 4;

    ctx.strokeRect(
        target.x,
        target.y,
        target.width,
        target.height
    );

    ctx.fillStyle = "#38271d";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
        collected ? "DONE!" : "TARGET",
        target.x + target.width / 2,
        target.y + 36
    );

    ctx.textAlign = "left";
}

function drawSunlight() {
    ctx.save();

    ctx.strokeStyle = "#ffe58a";
    ctx.lineWidth = 5;
    ctx.shadowColor = "#ffe58a";
    ctx.shadowBlur = 15;

    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(mirror.x, mirror.y);
    ctx.lineTo(receiver.x + 20, receiver.y + 15);
    ctx.stroke();

    ctx.restore();
}

function updatePlayer() {
    if (keys["ArrowLeft"] || keys["a"]) {
        player.x -= player.speed;
    }

    if (keys["ArrowRight"] || keys["d"]) {
        player.x += player.speed;
    }

    if (keys["ArrowUp"] || keys["w"]) {
        player.y -= player.speed;
    }

    if (keys["ArrowDown"] || keys["s"]) {
        player.y += player.speed;
    }

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );

    player.y = Math.max(
        0,
        Math.min(400, player.y)
    );
}

function updateCrystal() {
    crystal.velocityY += crystal.gravity;
    crystal.y += crystal.velocityY;

    // Beam support
    const beamTop = beam.y - crystal.height;

    if (
        crystal.x + crystal.width > beam.x &&
        crystal.x < beam.x + beam.width &&
        crystal.y + crystal.height >= beamTop &&
        crystal.y + crystal.height <= beam.y + 25 &&
        crystal.velocityY >= 0
    ) {
        crystal.y = beamTop;
        crystal.velocityY = 0;
        crystal.x += Math.sin(beam.angle) * 1.5;
    }

    // Floor support
    if (crystal.y + crystal.height >= 420) {
        crystal.y = 420 - crystal.height;
        crystal.velocityY = 0;
    }

    // Player pushes crystal
    const playerTouchesCrystal =
        player.x + player.width > crystal.x &&
        player.x < crystal.x + crystal.width &&
        player.y + player.height > crystal.y &&
        player.y < crystal.y + crystal.height;

    if (playerTouchesCrystal && crystal.y + crystal.height >= 400) {
        const playerCenter = player.x + player.width / 2;
        const crystalCenter = crystal.x + crystal.width / 2;

        if (playerCenter < crystalCenter) {
            crystal.x += player.speed;
        } else {
            crystal.x -= player.speed;
        }

        crystal.x = Math.max(
            0,
            Math.min(canvas.width - crystal.width, crystal.x)
        );
    }

    // Check target collection
    if (
        !collected &&
        crystal.x + crystal.width > target.x &&
        crystal.x < target.x + target.width &&
        crystal.y + crystal.height > target.y &&
        crystal.y < target.y + target.height
    ) {
        completeLevel();
    }
}

function completeLevel() {
    collected = true;
    score += 100;
    scoreDisplay.textContent = score;

    if (level === 1) {
        level = 2;
        levelDisplay.textContent = level;

        // New Level 2 positions
        target.x = 80;
        target.y = 370;

        crystal.x = 650;
        crystal.y = 300;
        crystal.velocityY = 0;

        player.x = 780;
        player.y = 380;

        collected = false;

        messageDisplay.textContent =
            "Level 2! Push the crystal towards the left target!";
    } else {
        endGame(true);
    }
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawSunlight();
    drawMirror();
    drawReceiver();
    drawTarget();
    drawBeam();
    drawCrystal();
    drawPlayer();
}

function gameLoop() {
    if (!gameRunning) return;

    updatePlayer();
    updateCrystal();
    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
    if (gameRunning || gameOver) return;

    gameRunning = true;

    messageDisplay.textContent =
        "Game started! Move and push the crystal to the target.";

    timerInterval = setInterval(() => {
        if (!gameRunning) return;

        timeLeft--;
        timerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            endGame(false);
        }
    }, 1000);

    gameLoop();
}

function endGame(won) {
    gameRunning = false;
    gameOver = true;

    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);

    messageDisplay.textContent = won
        ? "Congratulations! You completed both levels!"
        : "Time is up! Press RESTART to try again.";
}

function restartGame() {
    gameRunning = false;
    gameOver = false;

    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);

    level = 1;
    score = 0;
    timeLeft = 120;
    collected = false;

    player.x = 80;
    player.y = 380;

    crystal.x = 450;
    crystal.y = 280;
    crystal.velocityY = 0;

    beam.angle = 0;
    mirror.angle = 0;

    target.x = 750;
    target.y = 370;

    levelDisplay.textContent = level;
    scoreDisplay.textContent = score;
    timerDisplay.textContent = timeLeft;

    messageDisplay.textContent =
        "Welcome to Fresco Catoptric!";

    drawGame();
}

document.addEventListener("keydown", (event) => {
    keys[event.key] = true;

    if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)
    ) {
        event.preventDefault();
    }

    if (event.key.toLowerCase() === "j") {
        beam.angle = Math.max(-0.35, beam.angle - 0.05);
    }

    if (event.key.toLowerCase() === "l") {
        beam.angle = Math.min(0.35, beam.angle + 0.05);
    }
});

document.addEventListener("keyup", (event) => {
    keys[event.key] = false;
});

canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();

    const mouseX =
        (event.clientX - rect.left) * (canvas.width / rect.width);

    const mouseY =
        (event.clientY - rect.top) * (canvas.height / rect.height);

    mirror.angle = Math.atan2(
        mouseY - mirror.y,
        mouseX - mirror.x
    );

    mirror.angle = Math.max(
        -0.7,
        Math.min(0.7, mirror.angle)
    );
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

drawGame();