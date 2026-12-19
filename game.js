// ==========================================
// FRESCO CATOPTRIC - GAME.JS
// PART 1/4 - GAME SETUP
// ==========================================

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
let animationId = null;
let keys = {};

let checkpointReached = false;
let checkpointMessageTimer = 0;
let sunlightActive = false;
let crystalRewarded = false;

let player = {
    x: 80,
    y: 380,
    width: 30,
    height: 40,
    speed: 4,
    velocityY: 0,
    jumpPower: -11,
    gravity: 0.5,
    onGround: false,
    jumpCount: 0,
    maxJumps: 2,
    jumpKeyPressed: false,
    animationFrame: 0,
    animationTimer: 0,
    animationSpeed: 8,
    animationState: "idle"
};

let crystal = {
    x: 300,
    y: 350,
    width: 22,
    height: 22,
    collected: false,
    health: 100
};

let beam = {
    x: 250,
    y: 410,
    width: 400,
    height: 12,
    tilt: 0,
    tiltSpeed: 0.03,
    maxTilt: 0.35
};

let mirror = {
    x: 450,
    y: 250,
    width: 60,
    height: 12,
    angle: 0
};

let receiver = {
    x: 760,
    y: 180,
    width: 55,
    height: 55,
    activated: false
};

let checkpoint = {
    x: 430,
    y: 390,
    width: 35,
    height: 40
};

let platforms = [];
let obstacles = [];
let movingPlatforms = [];

function setupLevel() {
    platforms = [
        { x: 0, y: 450, width: 900, height: 50 },
        { x: 180, y: 350, width: 140, height: 15 },
        { x: 390, y: 300, width: 130, height: 15 },
        { x: 600, y: 250, width: 130, height: 15 }
    ];

    obstacles = [
        { x: 330, y: 410, width: 45, height: 40 },
        { x: 550, y: 410, width: 50, height: 40 },
        { x: 700, y: 410, width: 45, height: 40 }
    ];

    movingPlatforms = [
        {
            x: 100,
            y: 280,
            width: 100,
            height: 12,
            minX: 100,
            maxX: 300,
            speed: 1.5,
            direction: 1
        },
        {
            x: 550,
            y: 180,
            width: 100,
            height: 12,
            minX: 500,
            maxX: 750,
            speed: 1.2,
            direction: -1
        }
    ];
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(
        0, 0, 0, canvas.height
    );

    gradient.addColorStop(0, "#21172b");
    gradient.addColorStop(1, "#60402e");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sunlight
    ctx.beginPath();
    ctx.arc(750, 75, 38, 0, Math.PI * 2);
    ctx.fillStyle = "#f5c76b";
    ctx.fill();

    // Decorative background lines
    ctx.strokeStyle = "rgba(255, 215, 150, 0.15)";
    ctx.lineWidth = 2;

    for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 160, 0);
        ctx.lineTo(i * 160 + 80, 450);
        ctx.stroke();
    }

    // Ground
    ctx.fillStyle = "#38251d";
    ctx.fillRect(0, 450, 900, 50);

    ctx.strokeStyle = "#c99b55";
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, 890, 490);
}
// ==========================================
// PART 2/4 - DRAWING FUNCTIONS
// ==========================================

function drawPlatforms() {
    platforms.forEach(platform => {
        ctx.fillStyle = "#9b7045";
        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );

        ctx.fillStyle = "#e2b66e";
        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            4
        );
    });

    movingPlatforms.forEach(platform => {
        ctx.fillStyle = "#b88950";
        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );

        ctx.fillStyle = "#ffe0a0";
        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            3
        );
    });
}

function drawPlayer() {
    let bounce = 0;

    if (player.animationState === "walking") {
        bounce = Math.sin(player.animationFrame * 0.7) * 3;
    }

    if (player.animationState === "jumping") {
        bounce = -2;
    }

    const px = player.x;
    const py = player.y + bounce;

    // Body
    ctx.fillStyle = "#e0a64b";
    ctx.fillRect(
        px + 5,
        py + 15,
        20,
        25
    );

    // Head
    ctx.fillStyle = "#f2c078";
    ctx.beginPath();
    ctx.arc(
        px + 15,
        py + 10,
        12,
        0,
        Math.PI * 2
    );
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#241b18";
    ctx.beginPath();
    ctx.arc(px + 11, py + 9, 2, 0, Math.PI * 2);
    ctx.arc(px + 19, py + 9, 2, 0, Math.PI * 2);
    ctx.fill();

    // Legs animation
    let legMovement = 0;

    if (player.animationState === "walking") {
        legMovement = Math.sin(player.animationFrame) * 4;
    }

    ctx.strokeStyle = "#f2c078";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(px + 10, py + 36);
    ctx.lineTo(px + 9 + legMovement, py + 40);

    ctx.moveTo(px + 20, py + 36);
    ctx.lineTo(px + 21 - legMovement, py + 40);
    ctx.stroke();

    // Arms
    ctx.strokeStyle = "#e0a64b";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(px + 5, py + 20);
    ctx.lineTo(px, py + 27);

    ctx.moveTo(px + 25, py + 20);
    ctx.lineTo(px + 30, py + 27);
    ctx.stroke();
}

function drawCrystal() {
    if (crystal.collected) return;

    ctx.save();

    ctx.translate(
        crystal.x + crystal.width / 2,
        crystal.y + crystal.height / 2
    );

    ctx.rotate(Math.PI / 4);

    ctx.fillStyle = "#46e6ff";
    ctx.shadowColor = "#46e6ff";
    ctx.shadowBlur = 15;

    ctx.fillRect(
        -crystal.width / 2,
        -crystal.height / 2,
        crystal.width,
        crystal.height
    );

    ctx.restore();
    ctx.shadowBlur = 0;
}

function drawBeam() {
    ctx.save();

    ctx.translate(
        beam.x + beam.width / 2,
        beam.y + beam.height / 2
    );

    ctx.rotate(beam.tilt);

    ctx.fillStyle = "#c28b45";
    ctx.fillRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        beam.height
    );

    ctx.fillStyle = "#ffe0a0";
    ctx.fillRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        3
    );

    ctx.restore();
}

function drawMirror() {
    ctx.save();

    ctx.translate(
        mirror.x + mirror.width / 2,
        mirror.y + mirror.height / 2
    );

    ctx.rotate(mirror.angle);

    ctx.fillStyle = "#bcecff";
    ctx.shadowColor = "#7de5ff";
    ctx.shadowBlur = 12;

    ctx.fillRect(
        -mirror.width / 2,
        -mirror.height / 2,
        mirror.width,
        mirror.height
    );

    ctx.restore();
    ctx.shadowBlur = 0;

    // Mirror support
    ctx.fillStyle = "#a77a45";
    ctx.fillRect(
        mirror.x + 25,
        mirror.y + 10,
        10,
        25
    );
}

function drawReceiver() {
    ctx.fillStyle = receiver.activated
        ? "#39ff9b"
        : "#65516f";

    ctx.fillRect(
        receiver.x,
        receiver.y,
        receiver.width,
        receiver.height
    );

    ctx.strokeStyle = "#f5d18b";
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
        "GOAL",
        receiver.x + 9,
        receiver.y + 31
    );
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.fillStyle = "#a83d36";

        ctx.fillRect(
            obstacle.x,
            obstacle.y,
            obstacle.width,
            obstacle.height
        );

        ctx.strokeStyle = "#ffb45c";
        ctx.lineWidth = 2;

        ctx.strokeRect(
            obstacle.x,
            obstacle.y,
            obstacle.width,
            obstacle.height
        );
    });
}

function drawCheckpoint() {
    ctx.fillStyle = checkpointReached
        ? "#38e68b"
        : "#e3c15d";

    ctx.fillRect(
        checkpoint.x,
        checkpoint.y,
        checkpoint.width,
        checkpoint.height
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";

    ctx.fillText(
        "CP",
        checkpoint.x + 7,
        checkpoint.y - 5
    );
}
// ==========================================
// PART 3/4 - PLAYER MOVEMENT & GAME MECHANICS
// ==========================================

function isColliding(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function activateCheckpoint() {
    if (checkpointReached) return;

    checkpointReached = true;
    checkpointMessageTimer = 180;

    if (messageDisplay) {
        messageDisplay.textContent = "Checkpoint Reached!";
    }

    score += 20;
}

function checkCheckpoint() {
    if (
        !checkpointReached &&
        isColliding(player, checkpoint)
    ) {
        activateCheckpoint();
    }
}

function respawnPlayer() {
    player.x = checkpointReached ? checkpoint.x : 80;
    player.y = checkpointReached ? checkpoint.y - 40 : 380;

    player.velocityY = 0;
    player.jumpCount = 0;
    player.jumpKeyPressed = false;
    player.onGround = false;
    player.animationState = "idle";

    crystal.health -= 10;

    if (crystal.health <= 0) {
        endGame("Crystal damaged! Game Over!");
    } else if (messageDisplay) {
        messageDisplay.textContent = "Try Again!";
    }
}

function updatePlayer() {
    if (!gameRunning || gameOver) return;

    let moving = false;

    // Left and right movement
    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
        player.x -= player.speed;
        moving = true;
    }

    if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
        player.x += player.speed;
        moving = true;
    }

    // Keep player inside canvas
    if (player.x < 0) {
        player.x = 0;
    }

    if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }

    // Double jump
    const jumpPressed =
        keys[" "] ||
        keys["ArrowUp"] ||
        keys["w"] ||
        keys["W"];

    if (jumpPressed && !player.jumpKeyPressed) {
        if (player.jumpCount < player.maxJumps) {
            player.velocityY = player.jumpPower;
            player.jumpCount++;
            player.onGround = false;
        }
    }

    player.jumpKeyPressed = jumpPressed;

    // Beam control
    if (keys["j"] || keys["J"]) {
        beam.tilt -= beam.tiltSpeed;
    }

    if (keys["l"] || keys["L"]) {
        beam.tilt += beam.tiltSpeed;
    }

    beam.tilt = Math.max(
        -beam.maxTilt,
        Math.min(beam.maxTilt, beam.tilt)
    );

    // Gravity
    player.velocityY += player.gravity;
    player.y += player.velocityY;

    player.onGround = false;

    // Platform collision
    platforms.concat(movingPlatforms).forEach(platform => {
        const previousBottom =
            player.y + player.height - player.velocityY;

        if (
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width &&
            previousBottom <= platform.y + 5 &&
            player.y + player.height >= platform.y &&
            player.velocityY >= 0
        ) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
            player.jumpCount = 0;
        }
    });

    // Animation state
    if (!player.onGround) {
        player.animationState = "jumping";
    } else if (moving) {
        player.animationState = "walking";
        player.animationTimer++;

        if (player.animationTimer >= player.animationSpeed) {
            player.animationFrame++;
            player.animationTimer = 0;
        }
    } else {
        player.animationState = "idle";
        player.animationTimer = 0;
    }

    // Obstacle collision
    obstacles.forEach(obstacle => {
        if (isColliding(player, obstacle)) {
            respawnPlayer();
        }
    });

    // Fall protection
    if (player.y > canvas.height) {
        respawnPlayer();
    }

    checkCheckpoint();
}

function updateMovingPlatforms() {
    movingPlatforms.forEach(platform => {
        platform.x += platform.speed * platform.direction;

        if (platform.x >= platform.maxX) {
            platform.direction = -1;
        }

        if (platform.x <= platform.minX) {
            platform.direction = 1;
        }
    });
}

function updateCrystal() {
    if (crystal.collected) return;

    if (isColliding(player, crystal)) {
        crystal.collected = true;

        if (!crystalRewarded) {
            score += 50;
            crystalRewarded = true;
        }

        if (messageDisplay) {
            messageDisplay.textContent = "Crystal Collected!";
        }
    }
}

function updateBeam() {
    if (beam.tilt > beam.maxTilt) {
        beam.tilt = beam.maxTilt;
    }

    if (beam.tilt < -beam.maxTilt) {
        beam.tilt = -beam.maxTilt;
    }
}

function updateSunlight() {
    if (
        player.x > 650 &&
        mirror.angle > -0.5 &&
        mirror.angle < 0.5 &&
        crystal.collected
    ) {
        sunlightActive = true;
        receiver.activated = true;
    } else {
        sunlightActive = false;
        receiver.activated = false;
    }
}
// ==========================================
// PART 4/4 - GAME LOOP & INITIALIZATION
// ==========================================

function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();
    drawPlatforms();
    drawObstacles();
    drawCheckpoint();
    drawBeam();
    drawMirror();
    drawReceiver();
    drawCrystal();
    drawPlayer();

    // Sunlight beam
    if (sunlightActive) {
        ctx.save();

        ctx.strokeStyle = "#fff3a0";
        ctx.lineWidth = 5;
        ctx.shadowColor = "#fff3a0";
        ctx.shadowBlur = 15;

        ctx.beginPath();
        ctx.moveTo(750, 110);
        ctx.lineTo(
            mirror.x + mirror.width / 2,
            mirror.y
        );
        ctx.lineTo(
            receiver.x + receiver.width / 2,
            receiver.y
        );
        ctx.stroke();

        ctx.restore();
    }

    // Crystal health bar
    ctx.fillStyle = "#ffffff";
    ctx.font = "16px Arial";
    ctx.fillText("Crystal Health", 20, 30);

    ctx.fillStyle = "#555555";
    ctx.fillRect(20, 40, 150, 12);

    ctx.fillStyle = crystal.health > 30
        ? "#39dd85"
        : "#ff4545";

    ctx.fillRect(
        20,
        40,
        150 * Math.max(0, crystal.health) / 100,
        12
    );

    // Double jump information
    ctx.fillStyle = "#ffffff";
    ctx.font = "14px Arial";

    ctx.fillText(
        "Jumps: " + player.jumpCount + "/2",
        20,
        80
    );

    // Update HUD
    levelDisplay.textContent = currentLevel;
    scoreDisplay.textContent = score;
    timerDisplay.textContent = timeLeft;

    if (checkpointMessageTimer > 0) {
        checkpointMessageTimer--;
    } else if (
        messageDisplay &&
        messageDisplay.textContent === "Checkpoint Reached!"
    ) {
        messageDisplay.textContent = "";
    }
}

function nextLevel() {
    if (currentLevel === 1) {
        currentLevel = 2;

        crystal.collected = false;
        crystal.health = 100;
        crystalRewarded = false;

        crystal.x = 500;
        crystal.y = 220;

        receiver.activated = false;
        sunlightActive = false;

        player.x = 80;
        player.y = 380;
        player.velocityY = 0;
        player.jumpCount = 0;
        player.onGround = false;
        player.animationState = "idle";

        checkpointReached = false;

        if (messageDisplay) {
            messageDisplay.textContent = "Level 2 Started!";
        }
    } else {
        endGame("Congratulations! You completed the game!");
    }
}

function updateGame() {
    if (!gameRunning || gameOver) return;

    updatePlayer();
    updateMovingPlatforms();
    updateCrystal();
    updateBeam();
    updateSunlight();

    if (crystal.health <= 0) {
        endGame("Game Over! Crystal damaged!");
        return;
    }

    if (crystal.collected && receiver.activated) {
        nextLevel();
    }
}

function gameLoop() {
    if (!gameRunning || gameOver) return;

    updateGame();
    drawGame();

    if (gameRunning && !gameOver) {
        animationId = requestAnimationFrame(gameLoop);
    }
}

function startTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
    }

    timerInterval = setInterval(() => {
        if (!gameRunning || gameOver) return;

        timeLeft--;

        timerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            endGame("Time Over! Game Over!");
        }
    }, 1000);
}

function startGame() {
    if (gameRunning) return;

    gameRunning = true;
    gameOver = false;

    if (messageDisplay) {
        messageDisplay.textContent = "Game Started!";
    }

    startTimer();

    cancelAnimationFrame(animationId);
    gameLoop();
}

function endGame(message) {
    gameRunning = false;
    gameOver = true;

    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);

    if (messageDisplay) {
        messageDisplay.textContent = message;
    }

    drawGame();
}

function restartGame() {
    gameRunning = false;
    gameOver = false;

    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);

    currentLevel = 1;
    score = 0;
    timeLeft = 120;

    checkpointReached = false;
    checkpointMessageTimer = 0;

    sunlightActive = false;
    crystalRewarded = false;

    player.x = 80;
    player.y = 380;
    player.velocityY = 0;
    player.onGround = false;
    player.jumpCount = 0;
    player.jumpKeyPressed = false;
    player.animationFrame = 0;
    player.animationTimer = 0;
    player.animationState = "idle";

    crystal.x = 300;
    crystal.y = 350;
    crystal.collected = false;
    crystal.health = 100;

    beam.tilt = 0;
    mirror.angle = 0;
    receiver.activated = false;

    setupLevel();

    if (messageDisplay) {
        messageDisplay.textContent = "Press Start to Play!";
    }

    drawGame();
}

// Keyboard controls
document.addEventListener("keydown", function(event) {
    keys[event.key] = true;

    if (
        event.key === " " ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown" ||
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight"
    ) {
        event.preventDefault();
    }
});

document.addEventListener("keyup", function(event) {
    keys[event.key] = false;
});

// Mouse control for mirror
canvas.addEventListener("mousemove", function(event) {
    const rect = canvas.getBoundingClientRect();

    const mouseX =
        (event.clientX - rect.left) *
        (canvas.width / rect.width);

    const mouseY =
        (event.clientY - rect.top) *
        (canvas.height / rect.height);

    mirror.angle = Math.atan2(
        mouseY - mirror.y,
        mouseX - mirror.x
    );
});

// Button events
startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

// Initial setup
setupLevel();

if (messageDisplay) {
    messageDisplay.textContent = "Press Start to Play!";
}

drawGame();