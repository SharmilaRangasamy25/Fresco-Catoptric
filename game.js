const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HUD Elements
const levelDisplay = document.getElementById("level");
const scoreDisplay = document.getElementById("score");
const timerDisplay = document.getElementById("timer");
const messageDisplay = document.getElementById("message");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

// Game State
let gameRunning = false;
let gameOver = false;
let currentLevel = 1;
let score = 0;
let timeLeft = 120;
let timerInterval = null;
let animationId = null;
let receiverRewarded = false;
let crystalRewarded = false;

// Keyboard
const keys = {};

// Player
const player = {
    x: 100,
    y: 350,
    width: 30,
    height: 35,
    speed: 5
};

// Crystal
const crystal = {
    x: 450,
    y: 300,
    width: 25,
    height: 25,
    velocityX: 0,
    velocityY: 0,
    gravity: 0.35,
    balanced: false
};

// Tilting Beam
const beam = {
    x: 400,
    y: 340,
    width: 180,
    height: 12,
    angle: 0,
    tiltSpeed: 0.015,
    maxTilt: 0.35
};

// Mirror
const mirror = {
    x: 300,
    y: 220,
    width: 65,
    height: 12,
    angle: 0
};

// Solar Receiver
const receiver = {
    x: 750,
    y: 150,
    width: 45,
    height: 45,
    active: false
};

// Keyboard Events
document.addEventListener("keydown", function(event) {

    const key = event.key.toLowerCase();

    if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        event.preventDefault();
    }

    keys[key] = true;
});

document.addEventListener("keyup", function(event) {
    keys[event.key.toLowerCase()] = false;
});

// Mouse Mirror Control
canvas.addEventListener("mousemove", function(event) {

    if (!gameRunning) return;

    const rect = canvas.getBoundingClientRect();

    const mouseX =
        (event.clientX - rect.left) * canvas.width / rect.width;

    const mouseY =
        (event.clientY - rect.top) * canvas.height / rect.height;

    mirror.angle = Math.atan2(
        mouseY - (mirror.y + mirror.height / 2),
        mouseX - (mirror.x + mirror.width / 2)
    );

    mirror.angle = Math.max(-0.7, Math.min(0.7, mirror.angle));
});

// Draw Background
function drawBackground() {

    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);

    gradient.addColorStop(0, "#d7b77d");
    gradient.addColorStop(1, "#65452d");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Renaissance Dome
    ctx.fillStyle = "#8e6844";

    ctx.beginPath();
    ctx.arc(450, 100, 300, Math.PI, 0);
    ctx.fill();

    // Dome Decoration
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

// Draw Sun
function drawSunlight() {

    ctx.fillStyle = "#ffe9a1";

    ctx.beginPath();
    ctx.arc(80, 70, 25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fff1b0";
    ctx.lineWidth = 3;

    for (let i = 0; i < 8; i++) {

        const angle = i * Math.PI / 4;

        ctx.beginPath();

        ctx.moveTo(
            80 + Math.cos(angle) * 32,
            70 + Math.sin(angle) * 32
        );

        ctx.lineTo(
            80 + Math.cos(angle) * 45,
            70 + Math.sin(angle) * 45
        );

        ctx.stroke();
    }
}

// Draw Mirror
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

    ctx.fillStyle = "#563c26";
    ctx.fillRect(mirror.x + 28, mirror.y + 12, 8, 35);
}

// Draw Receiver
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

// Draw Player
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

// Draw Beam
function drawBeam() {

    ctx.save();

    ctx.translate(
        beam.x + beam.width / 2,
        beam.y + beam.height / 2
    );

    ctx.rotate(beam.angle);

    ctx.fillStyle = "#80532d";

    ctx.fillRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        beam.height
    );

    ctx.strokeStyle = "#e2bd79";
    ctx.lineWidth = 2;

    ctx.strokeRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        beam.height
    );

    ctx.restore();

    // Beam Support
    ctx.fillStyle = "#4d3423";

    ctx.beginPath();
    ctx.moveTo(480, 350);
    ctx.lineTo(465, 400);
    ctx.lineTo(495, 400);
    ctx.closePath();
    ctx.fill();
}

// Draw Crystal
function drawCrystal() {

    ctx.save();

    ctx.translate(
        crystal.x + crystal.width / 2,
        crystal.y + crystal.height / 2
    );

    ctx.fillStyle = "#a8f5ff";

    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
}

// Draw Complete Scene
function drawGame() {

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawSunlight();
    drawMirror();
    drawReceiver();
    drawBeam();
    drawCrystal();
    drawPlayer();
}

// Player Movement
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

// Crystal Physics
function updateCrystal() {

    const beamCenterX = beam.x + beam.width / 2;
    const beamCenterY = beam.y + beam.height / 2;

    const beamLeftX = beamCenterX - beam.width / 2;
    const beamRightX = beamCenterX + beam.width / 2;

    const relativeX = crystal.x + crystal.width / 2 - beamCenterX;

    const surfaceY =
        beamCenterY + Math.sin(beam.angle) * relativeX;

    if (
        crystal.x + crystal.width > beamLeftX &&
        crystal.x < beamRightX &&
        crystal.y + crystal.height >= surfaceY - 5 &&
        crystal.y + crystal.height <= surfaceY + 12 &&
        crystal.velocityY >= 0
    ) {

        crystal.y = surfaceY - crystal.height;
        crystal.velocityY = 0;
        crystal.velocityX = Math.sin(beam.angle) * 2;

        crystal.balanced = Math.abs(beam.angle) < 0.08;

    } else {

        crystal.velocityY += crystal.gravity;
        crystal.balanced = false;
    }

    crystal.x += crystal.velocityX;
    crystal.y += crystal.velocityY;

    crystal.x = Math.max(0, Math.min(canvas.width - crystal.width, crystal.x));

    if (crystal.y > canvas.height + 30) {

        gameOver = true;
        gameRunning = false;

        clearInterval(timerInterval);
        timerInterval = null;

        messageDisplay.textContent =
            "Crystal fell! Game Over. Press Restart.";
    }

    if (crystal.balanced && !crystalRewarded) {

        score += 50;
        crystalRewarded = true;

        messageDisplay.textContent =
            "Crystal Balanced! +50 Points!";
    }

    if (!crystal.balanced) {
        crystalRewarded = false;
    }
}

// Tilt Beam
function updateBeam() {

    if (keys["j"]) {
        beam.angle -= beam.tiltSpeed;
    }

    if (keys["l"]) {
        beam.angle += beam.tiltSpeed;
    }

    beam.angle = Math.max(
        -beam.maxTilt,
        Math.min(beam.maxTilt, beam.angle)
    );
}

// Sunlight Reflection
function updateReflection() {

    const mirrorX = mirror.x + mirror.width / 2;
    const mirrorY = mirror.y + mirror.height / 2;

    let dx = mirrorX - 80;
    let dy = mirrorY - 70;

    const length = Math.sqrt(dx * dx + dy * dy);

    dx /= length;
    dy /= length;

    const tx = Math.cos(mirror.angle);
    const ty = Math.sin(mirror.angle);

    const dot = dx * tx + dy * ty;

    const rx = 2 * dot * tx - dx;
    const ry = 2 * dot * ty - dy;

    ctx.strokeStyle = "#fff36b";
    ctx.lineWidth = 4;
    ctx.shadowColor = "#fff36b";
    ctx.shadowBlur = 12;

    ctx.beginPath();
    ctx.moveTo(mirrorX, mirrorY);
    ctx.lineTo(mirrorX + rx * 800, mirrorY + ry * 800);
    ctx.stroke();

    ctx.shadowBlur = 0;

    let hit = false;

    for (let distance = 0; distance < 800; distance += 5) {

        const beamX = mirrorX + rx * distance;
        const beamY = mirrorY + ry * distance;

        if (
            beamX >= receiver.x &&
            beamX <= receiver.x + receiver.width &&
            beamY >= receiver.y &&
            beamY <= receiver.y + receiver.height
        ) {

            hit = true;
            break;
        }
    }

    receiver.active = hit;

    if (hit && !receiverRewarded) {

        score += 100;
        receiverRewarded = true;

        messageDisplay.textContent =
            "Solar Receiver Activated! +100 Points!";
    }

    if (!hit) {
        receiverRewarded = false;
    }
}

// HUD
function updateHUD() {

    levelDisplay.textContent = currentLevel;
    scoreDisplay.textContent = score;
    timerDisplay.textContent = timeLeft;
}

// Main Game Loop
function gameLoop() {

    if (!gameRunning) return;

    movePlayer();
    updateBeam();
    updateCrystal();

    drawGame();
    updateReflection();

    updateHUD();

    animationId = requestAnimationFrame(gameLoop);
}

// Start Game
function startGame() {

    if (gameRunning) return;

    if (gameOver) {
        restartGame();
    }

    gameRunning = true;

    messageDisplay.textContent =
        "Balance the crystal! Use J and L to tilt the beam.";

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

                messageDisplay.textContent =
                    "Time's Up! Game Over!";
            }

        }, 1000);
    }

    gameLoop();
}

// Restart Game
function restartGame() {

    clearInterval(timerInterval);
    timerInterval = null;

    if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    gameRunning = false;
    gameOver = false;

    currentLevel = 1;
    score = 0;
    timeLeft = 120;

    player.x = 100;
    player.y = 350;

    crystal.x = 450;
    crystal.y = 300;
    crystal.velocityX = 0;
    crystal.velocityY = 0;
    crystal.balanced = false;

    beam.angle = 0;

    mirror.angle = 0;

    receiver.active = false;

    receiverRewarded = false;
    crystalRewarded = false;

    Object.keys(keys).forEach(function(key) {
        keys[key] = false;
    });

    updateHUD();
    drawGame();

    messageDisplay.textContent =
        "Game restarted! Press START GAME.";
}

// Button Events
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

// Initial Display
updateHUD();
drawGame();