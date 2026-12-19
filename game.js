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
    speed: 4,
    velocityY: 0,
    gravity: 0.45,
    jumpPower: -10,
    onGround: true,
    onPlatform: null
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

// Moving platforms
const platforms = [
    {
        x: 250,
        y: 350,
        width: 120,
        height: 14,
        speed: 1.5,
        minX: 220,
        maxX: 450,
        direction: 1,
        deltaX: 0
    },
    {
        x: 540,
        y: 260,
        width: 120,
        height: 14,
        speed: 1.2,
        minX: 480,
        maxX: 720,
        direction: -1,
        deltaX: 0
    }
];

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

function resetPlatforms() {
    platforms[0].x = 250;
    platforms[0].direction = 1;
    platforms[0].deltaX = 0;

    platforms[1].x = 540;
    platforms[1].direction = -1;
    platforms[1].deltaX = 0;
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

// SUNLIGHT REFLECTION SYSTEM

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
                "Receiver activated! +50 points";
        }
    }
}

// CRYSTAL HEALTH SYSTEM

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

// BACKGROUND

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

// OBSTACLES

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

// MOVING PLATFORM SYSTEM

function updatePlatforms() {
    platforms.forEach(platform => {
        const oldX = platform.x;

        platform.x += platform.speed * platform.direction;

        if (platform.x >= platform.maxX) {
            platform.x = platform.maxX;
            platform.direction = -1;
        }

        if (platform.x <= platform.minX) {
            platform.x = platform.minX;
            platform.direction = 1;
        }

        platform.deltaX = platform.x - oldX;
    });
}

function drawPlatforms() {
    platforms.forEach((platform, index) => {
        ctx.fillStyle = "#b47a45";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );

        ctx.fillStyle = "#f1c47c";

        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            5
        );

        ctx.strokeStyle = "#ffe0a5";
        ctx.lineWidth = 2;

        ctx.strokeRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );

        ctx.fillStyle = "#ffffff";
        ctx.font = "11px Arial";

        ctx.fillText(
            "PLATFORM " + (index + 1),
            platform.x + 20,
            platform.y - 8
        );
    });
}

// PLAYER MOVEMENT AND JUMPING

function updatePlayer() {
    // Carry player along with the platform
    if (player.onPlatform !== null) {
        const platform = platforms[player.onPlatform];

        player.x += platform.deltaX;

        if (
            player.x + player.width < platform.x ||
            player.x > platform.x + platform.width
        ) {
            player.onPlatform = null;
            player.onGround = false;
        }
    }

    let moveX = 0;

    if (keys["ArrowLeft"] || keys["a"]) {
        moveX -= player.speed;
    }

    if (keys["ArrowRight"] || keys["d"]) {
        moveX += player.speed;
    }

    const nextX = Math.max(
        0,
        Math.min(
            canvas.width - player.width,
            player.x + moveX
        )
    );

    if (!collidesWithObstacle(player, nextX, player.y)) {
        player.x = nextX;
    }

    // Jump
    if (
        (keys[" "] || keys["ArrowUp"] || keys["w"]) &&
        player.onGround
    ) {
        player.velocityY = player.jumpPower;
        player.onGround = false;
        player.onPlatform = null;
    }

    const previousBottom = player.y + player.height;

    player.velocityY += player.gravity;

    const nextY = player.y + player.velocityY;

    let landed = false;

    // Check landing on moving platforms
    if (player.velocityY >= 0) {
        platforms.forEach((platform, index) => {
            const horizontalOverlap =
                player.x + player.width > platform.x &&
                player.x < platform.x + platform.width;

            const nextBottom = nextY + player.height;

            if (
                horizontalOverlap &&
                previousBottom <= platform.y + 5 &&
                nextBottom >= platform.y &&
                nextBottom <= platform.y + platform.height + 10
            ) {
                player.y = platform.y - player.height;
                player.velocityY = 0;
                player.onGround = true;
                player.onPlatform = index;
                landed = true;
            }
        });
    }

    if (!landed) {
        player.y = nextY;

        if (collidesWithObstacle(player, player.x, player.y)) {
            player.y = previousBottom - player.height;
            player.velocityY = 0;
        }

        if (player.y + player.height >= 420) {
            player.y = 420 - player.height;
            player.velocityY = 0;
            player.onGround = true;
            player.onPlatform = null;
        } else if (player.velocityY !== 0) {
            player.onGround = false;
            player.onPlatform = null;
        }
    }

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );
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

// MIRROR AND RECEIVER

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

// BEAM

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

// CRYSTAL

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

// TARGET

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

// CRYSTAL BALANCE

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

function updateCrystalBalance() {
    const wasOnBeam = crystalOnBeam;

    crystal.velocityY += crystal.gravity;
    crystal.y += crystal.velocityY;

    crystalOnBeam = checkBeamSupport();

    if (crystalOnBeam) {
        crystal.velocityX += Math.sin(beam.angle) * 0.12;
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

    if (crystal.x < 0) {
        crystal.x = 0;
        crystal.velocityX = 0;
    }

    if (crystal.x + crystal.width > canvas.width) {
        crystal.x = canvas.width - crystal.width;
        crystal.velocityX = 0;
    }

    if (collidesWithObstacle(crystal, crystal.x, crystal.y)) {
        crystal.velocityX = 0;
        crystal.velocityY = 0;
        damageCrystal(10);

        if (!gameRunning) return;
    }

    if (crystal.y + crystal.height >= 420) {
        crystal.y = 420 - crystal.height;
        crystal.velocityY = 0;
    }

    if (crystal.impactCooldown > 0) {
        crystal.impactCooldown--;
    }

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

// LEVEL SYSTEM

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
        player.velocityY = 0;
        player.onGround = true;
        player.onPlatform = null;

        resetPlatforms();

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

// GAME DISPLAY

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawSunlight();
    drawMirror();
    drawReceiver();
    drawObstacles();
    drawPlatforms();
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

// GAME LOOP

function gameLoop() {
    if (!gameRunning) return;

    updatePlatforms();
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

// START GAME

function startGame() {
    if (gameRunning || gameOver) return;

    gameRunning = true;

    messageDisplay.textContent =
        "Jump with SPACE! Move with Arrow Keys or WASD.";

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
        : "Game Over! Try again.");
    }