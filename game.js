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

let lightAligned = false;
let lightScoreAwarded = false;

let crystalOnBeam = false;
let crystalHasFallen = false;
let balanceFrames = 0;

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
    velocityX: 0,
    velocityY: 0,
    gravity: 0.35,
    health: 100,
    maxHealth: 100,
    impactCooldown: 0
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

let obstacles = [];

function setLevelObstacles() {
    if (level === 1) {
        obstacles = [
            { x: 190, y: 285, width: 55, height: 65 },
            { x: 390, y: 250, width: 65, height: 80 },
            { x: 610, y: 280, width: 55, height: 65 }
        ];
    } else {
        obstacles = [
            { x: 170, y: 250, width: 65, height: 80 },
            { x: 390, y: 290, width: 55, height: 60 },
            { x: 610, y: 245, width: 70, height: 85 }
        ];
    }
}

function rectanglesOverlap(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function collidesWithObstacle(object, nextX, nextY) {
    const nextObject = {
        x: nextX,
        y: nextY,
        width: object.width,
        height: object.height
    };

    return obstacles.some(obstacle =>
        rectanglesOverlap(nextObject, obstacle)
    );
}

function getReflectedRay() {
    const sourceX = 0;
    const sourceY = 40;

    let dx = mirror.x - sourceX;
    let dy = mirror.y - sourceY;

    const length = Math.hypot(dx, dy);

    dx /= length;
    dy /= length;

    const tangentX = Math.cos(mirror.angle);
    const tangentY = Math.sin(mirror.angle);

    const dot = dx * tangentX + dy * tangentY;

    return {
        x: 2 * dot * tangentX - dx,
        y: 2 * dot * tangentY - dy
    };
}

function checkLightPuzzle() {
    const ray = getReflectedRay();

    lightAligned = false;

    if (ray.x <= 0) return;

    const distance = (receiver.x - mirror.x) / ray.x;

    if (distance < 0) return;

    const hitY = mirror.y + ray.y * distance;

    if (
        hitY >= receiver.y &&
        hitY <= receiver.y + receiver.height
    ) {
        lightAligned = true;

        if (!lightScoreAwarded) {
            lightScoreAwarded = true;
            score += 50;
            scoreDisplay.textContent = score;

            messageDisplay.textContent =
                "Receiver activated! Sunlight puzzle completed! +50";
        }
    }
}

function damageCrystal(amount) {
    if (crystal.impactCooldown > 0) return;

    crystal.health = Math.max(0, crystal.health - amount);
    crystal.impactCooldown = 30;

    messageDisplay.textContent =
        "Crystal damaged! Health: " + crystal.health + "%";

    if (crystal.health <= 0) {
        endGame(false, "Crystal health reached zero! Game over.");
    }
}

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

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.fillStyle = "#9b4d35";

        ctx.fillRect(
            obstacle.x,
            obstacle.y,
            obstacle.width,
            obstacle.height
        );

        ctx.fillStyle = "#d28a4f";

        ctx.fillRect(
            obstacle.x + 6,
            obstacle.y + 6,
            obstacle.width - 12,
            8
        );

        ctx.strokeStyle = "#f0bd78";
        ctx.lineWidth = 3;

        ctx.strokeRect(
            obstacle.x,
            obstacle.y,
            obstacle.width,
            obstacle.height
        );
    });
}

function drawPlayer() {
    ctx.fillStyle = "#e5b75b";

    ctx.fillRect(
        player.x,
        player.y,
        player.width,
        player.height
    );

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

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";
    ctx.fillText("MIRROR", mirror.x - 25, mirror.y - 20);
}

function drawReceiver() {
    ctx.fillStyle = lightAligned ? "#55e58b" : "#f1b93e";

    ctx.fillRect(
        receiver.x,
        receiver.y,
        receiver.width,
        receiver.height
    );

    ctx.strokeStyle = lightAligned ? "#baffd0" : "#fff2a8";
    ctx.lineWidth = 3;

    ctx.strokeRect(
        receiver.x,
        receiver.y,
        receiver.width,
        receiver.height
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";

    ctx.fillText(
        lightAligned ? "ACTIVE" : "RECEIVER",
        receiver.x - 5,
        receiver.y - 8
    );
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

function drawCrystalHealth() {
    const barX = 20;
    const barY = 20;
    const barWidth = 180;
    const barHeight = 18;

    ctx.fillStyle = "#30251e";
    ctx.fillRect(barX, barY, barWidth, barHeight);

    let healthColor = "#54d68b";

    if (crystal.health <= 60) {
        healthColor = "#e9c34e";
    }

    if (crystal.health <= 30) {
        healthColor = "#e45b4f";
    }

    ctx.fillStyle = healthColor;

    ctx.fillRect(
        barX,
        barY,
        barWidth * (crystal.health / crystal.maxHealth),
        barHeight
    );

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px Arial";

    ctx.fillText(
        "CRYSTAL HEALTH: " + crystal.health + "%",
        barX,
        barY + 38
    );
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
    const ray = getReflectedRay();

    ctx.save();

    ctx.strokeStyle = "#ffe58a";
    ctx.lineWidth = 4;
    ctx.shadowColor = "#ffe58a";
    ctx.shadowBlur = 15;

    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(mirror.x, mirror.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mirror.x, mirror.y);

    ctx.lineTo(
        mirror.x + ray.x * 700,
        mirror.y + ray.y * 700
    );

    ctx.stroke();

    ctx.restore();
}

// Calculate the top surface of the tilted beam
function getBeamSurfaceY(crystalCenterX) {
    const beamCenterX = beam.x + beam.width / 2;
    const beamCenterY = beam.y + beam.height / 2;

    const distanceX = crystalCenterX - beamCenterX;

    return (
        beamCenterY +
        distanceX * Math.tan(beam.angle) -
        crystal.height / 2 -
        beam.height / 2
    );
}

// Check whether the crystal is supported by the beam
function checkBeamSupport() {
    const crystalCenterX = crystal.x + crystal.width / 2;
    const beamCenterX = beam.x + beam.width / 2;

    const horizontalDistance =
        Math.abs(crystalCenterX - beamCenterX);

    const beamReach =
        (beam.width / 2) * Math.cos(beam.angle);

    const surfaceY = getBeamSurfaceY(crystalCenterX);

    const crystalBottom = crystal.y + crystal.height;

    if (
        horizontalDistance <= beamReach &&
        crystalBottom >= surfaceY - 5 &&
        crystalBottom <= surfaceY + 12 &&
        crystal.velocityY >= 0
    ) {
        crystal.y = surfaceY - crystal.height;
        crystal.velocityY = 0;

        return true;
    }

    return false;
}

// Balance and movement physics
function updateCrystalBalance() {
    const wasOnBeam = crystalOnBeam;

    crystal.velocityY += crystal.gravity;
    crystal.y += crystal.velocityY;

    crystalOnBeam = checkBeamSupport();

    if (crystalOnBeam) {
        // Beam tilt makes the crystal slide
        crystal.velocityX += Math.sin(beam.angle) * 0.12;

        // Friction reduces sliding speed
        crystal.velocityX *= 0.985;

        crystal.x += crystal.velocityX;

        balanceFrames++;

        if (balanceFrames >= 180) {
            score += 25;
            scoreDisplay.textContent = score;
            balanceFrames = 0;

            messageDisplay.textContent =
                "Great balance! +25 bonus points";
        }
    } else {
        balanceFrames = 0;

        if (wasOnBeam && !crystalHasFallen) {
            crystalHasFallen = true;
            damageCrystal(20);

            if (!gameRunning) return;
        }
    }

    // Crystal cannot leave the canvas
    if (crystal.x < 0) {
        crystal.x = 0;
        crystal.velocityX = 0;
    }

    if (crystal.x + crystal.width > canvas.width) {
        crystal.x = canvas.width - crystal.width;
        crystal.velocityX = 0;
    }

    // Obstacle collision
    if (collidesWithObstacle(crystal, crystal.x, crystal.y)) {
        crystal.velocityX = 0;
        crystal.velocityY = 0;
        damageCrystal(10);

        if (!gameRunning) return;
    }

    // Floor support
    if (crystal.y + crystal.height >= 420) {
        crystal.y = 420 - crystal.height;
        crystal.velocityY = 0;
    }

    if (crystal.impactCooldown > 0) {
        crystal.impactCooldown--;
    }

    // Player can push the crystal
    if (
        rectanglesOverlap(player, crystal) &&
        crystal.y + crystal.height >= 390
    ) {
        const playerCenter = player.x + player.width / 2;
        const crystalCenter = crystal.x + crystal.width / 2;

        const pushAmount =
            playerCenter < crystalCenter ? player.speed : -player.speed;

        const nextCrystalX = Math.max(
            0,
            Math.min(
                canvas.width - crystal.width,
                crystal.x + pushAmount
            )
        );

        if (!collidesWithObstacle(crystal, nextCrystalX, crystal.y)) {
            crystal.x = nextCrystalX;
        } else {
            damageCrystal(15);
        }
    }

    if (!gameRunning) return;

    if (!collected && rectanglesOverlap(crystal, target)) {
        completeLevel();
    }
}

function updatePlayer() {
    let moveX = 0;
    let moveY = 0;

    if (keys["ArrowLeft"] || keys["a"]) moveX -= player.speed;
    if (keys["ArrowRight"] || keys["d"]) moveX += player.speed;
    if (keys["ArrowUp"] || keys["w"]) moveY -= player.speed;
    if (keys["ArrowDown"] || keys["s"]) moveY += player.speed;

    const nextX = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x + moveX)
    );

    if (!collidesWithObstacle(player, nextX, player.y)) {
        player.x = nextX;
    }

    const nextY = Math.max(
        0,
        Math.min(400, player.y + moveY)
    );

    if (!collidesWithObstacle(player, player.x, nextY)) {
        player.y = nextY;
    }
}

function completeLevel() {
    collected = true;
    score += 100;
    scoreDisplay.textContent = score;

    if (level === 1) {
        level = 2;
        levelDisplay.textContent = level;

        target.x = 80;
        target.y = 370;

        crystal.x = 650;
        crystal.y = 392;
        crystal.velocityX = 0;
        crystal.velocityY = 0;
        crystal.health = 100;
        crystal.impactCooldown = 0;

        crystalOnBeam = false;
        crystalHasFallen = false;
        balanceFrames = 0;

        player.x = 780;
        player.y = 380;

        collected = false;
        lightAligned = false;
        lightScoreAwarded = false;

        setLevelObstacles();

        messageDisplay.textContent =
            "Level 2! Balance the crystal and reach the target!";
    } else {
        endGame(true, "Congratulations! Both levels completed!");
    }
}

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawSunlight();
    drawMirror();
    drawReceiver();
    drawObstacles();
    drawTarget();
    drawBeam();
    drawCrystal();
    drawPlayer();
    drawCrystalHealth();

    ctx.fillStyle = "#ffffff";
    ctx.font = "13px Arial";

    ctx.fillText(
        crystalOnBeam ? "BALANCED" : "BALANCE THE CRYSTAL",
        350,
        315
    );
}

function gameLoop() {
    if (!gameRunning) return;

    updatePlayer();
    updateCrystalBalance();

    if (!gameRunning) {
        drawGame();
        return;
    }

    checkLightPuzzle();
    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
    if (gameRunning || gameOver) return;

    gameRunning = true;

    messageDisplay.textContent =
        "Balance the crystal! Use J and L to tilt the beam.";

    timerInterval = setInterval(() => {
        if (!gameRunning) return;

        timeLeft--;
        timerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            endGame(false, "Time is up! Press RESTART to try again.");
        }
    }, 1000);

    gameLoop();
}

function endGame(won, customMessage) {
    gameRunning = false;
    gameOver = true;

    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);

    messageDisplay.textContent = customMessage ||
        (won
            ? "Congratulations! You completed both levels!"
            : "Game over! Press RESTART to try again.");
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

    lightAligned = false;
    lightScoreAwarded = false;

    crystalOnBeam = false;
    crystalHasFallen = false;
    balanceFrames = 0;

    player.x = 80;
    player.y = 380;

    crystal.x = 450;
    crystal.y = 280;
    crystal.velocityX = 0;
    crystal.velocityY = 0;
    crystal.health = 100;
    crystal.impactCooldown = 0;

    beam.angle = 0;
    mirror.angle = 0;

    target.x = 750;
    target.y = 370;

    setLevelObstacles();

    levelDisplay.textContent = level;
    scoreDisplay.textContent = score;
    timerDisplay.textContent = timeLeft;

    messageDisplay.textContent =
        "Welcome to Fresco Catoptric!";

    drawGame();
}

document.addEventListener("keydown", event => {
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

document.addEventListener("keyup", event => {
    keys[event.key] = false;
});

canvas.addEventListener("mousemove", event => {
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

setLevelObstacles();
drawGame();