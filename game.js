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
    maxJumps: 2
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

let sunlightActive = false;
let crystalRewarded = false;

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
    const gradient = ctx.createLinearGradient(0, 0, 0, 500);
    gradient.addColorStop(0, "#21172b");
    gradient.addColorStop(1, "#60402e");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#d6a84b";
    ctx.beginPath();
    ctx.arc(100, 80, 35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8b6844";
    ctx.fillRect(0, 450, 900, 50);

    ctx.strokeStyle = "#c49a55";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 880, 480);
}
function drawPlatforms() {
    ctx.fillStyle = "#a87945";

    platforms.forEach(platform => {
        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );

        ctx.strokeStyle = "#e0b76b";
        ctx.strokeRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );
    });

    ctx.fillStyle = "#4c9bca";

    movingPlatforms.forEach(platform => {
        ctx.fillRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );

        ctx.strokeStyle = "#b9eaff";
        ctx.strokeRect(
            platform.x,
            platform.y,
            platform.width,
            platform.height
        );
    });
}

function drawPlayer() {
    ctx.fillStyle = "#f4d35e";

    ctx.fillRect(
        player.x,
        player.y,
        player.width,
        player.height
    );

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(player.x + 17, player.y + 8, 5, 5);

    ctx.fillStyle = "#7b3f24";
    ctx.fillRect(player.x + 5, player.y + 30, 20, 10);
}

function drawCrystal() {
    if (crystal.collected) {
        return;
    }

    ctx.save();

    ctx.translate(
        crystal.x + crystal.width / 2,
        crystal.y + crystal.height / 2
    );

    ctx.rotate(Math.PI / 4);

    ctx.fillStyle = "#64f5ff";
    ctx.shadowColor = "#64f5ff";
    ctx.shadowBlur = 15;

    ctx.fillRect(
        -crystal.width / 2,
        -crystal.height / 2,
        crystal.width,
        crystal.height
    );

    ctx.restore();
}

function drawBeam() {
    ctx.save();

    ctx.translate(
        beam.x + beam.width / 2,
        beam.y + beam.height / 2
    );

    ctx.rotate(beam.tilt);

    ctx.fillStyle = "#d7a64b";
    ctx.fillRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        beam.height
    );

    ctx.strokeStyle = "#fff0a8";
    ctx.lineWidth = 2;

    ctx.strokeRect(
        -beam.width / 2,
        -beam.height / 2,
        beam.width,
        beam.height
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

    ctx.fillStyle = "#b8e8ff";
    ctx.shadowColor = "#70dfff";
    ctx.shadowBlur = 12;

    ctx.fillRect(
        -mirror.width / 2,
        -mirror.height / 2,
        mirror.width,
        mirror.height
    );

    ctx.restore();
}

function drawReceiver() {
    ctx.fillStyle = receiver.activated
        ? "#5dff9b"
        : "#ffb347";

    ctx.fillRect(
        receiver.x,
        receiver.y,
        receiver.width,
        receiver.height
    );

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;

    ctx.strokeRect(
        receiver.x,
        receiver.y,
        receiver.width,
        receiver.height
    );
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.fillStyle = "#c0392b";

        ctx.fillRect(
            obstacle.x,
            obstacle.y,
            obstacle.width,
            obstacle.height
        );

        ctx.strokeStyle = "#ffb36b";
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
        ? "#36e879"
        : "#e8c547";

    ctx.fillRect(
        checkpoint.x,
        checkpoint.y,
        checkpoint.width,
        checkpoint.height
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";

    ctx.fillText(
        "CHECK",
        checkpoint.x - 3,
        checkpoint.y - 8
    );
}
function isColliding(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}

function activateCheckpoint() {
    if (checkpointReached) {
        return;
    }

    checkpointReached = true;
    checkpointMessageTimer = 120;

    messageDisplay.textContent =
        "Checkpoint activated! Your progress is saved here.";
}

function respawnPlayer() {
    if (checkpointReached) {
        player.x = checkpoint.x;
        player.y = checkpoint.y - player.height;
    } else {
        player.x = 80;
        player.y = 380;
    }

    player.velocityY = 0;
    player.onGround = false;
    player.jumpCount = 0;

    crystal.health -= 10;

    if (crystal.health <= 0) {
        endGame(false, "Crystal damaged! Game Over. Try again.");
    }
}

function checkCheckpoint() {
    if (!checkpointReached && isColliding(player, checkpoint)) {
        activateCheckpoint();
    }
}

function updatePlayer() {
    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
        player.x -= player.speed;
    }

    if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
        player.x += player.speed;
    }

    // Double jump system
    if (
        (keys["ArrowUp"] ||
        keys["w"] ||
        keys["W"] ||
        keys[" "]) &&
        player.jumpCount < player.maxJumps
    ) {
        if (!player.jumpKeyPressed) {
            player.velocityY = player.jumpPower;
            player.jumpCount++;
            player.onGround = false;
            player.jumpKeyPressed = true;
        }
    }

    if (
        !keys["ArrowUp"] &&
        !keys["w"] &&
        !keys["W"] &&
        !keys[" "]
    ) {
        player.jumpKeyPressed = false;
    }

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

    player.velocityY += player.gravity;
    player.y += player.velocityY;

    player.onGround = false;

    platforms.forEach(platform => {
        if (
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width &&
            player.y + player.height >= platform.y &&
            player.y + player.height <= platform.y + platform.height + 12 &&
            player.velocityY >= 0
        ) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
            player.jumpCount = 0;
        }
    });

    movingPlatforms.forEach(platform => {
        if (
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width &&
            player.y + player.height >= platform.y &&
            player.y + player.height <= platform.y + platform.height + 12 &&
            player.velocityY >= 0
        ) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
            player.jumpCount = 0;
        }
    });

    if (player.x < 0) {
        player.x = 0;
    }

    if (player.x + player.width > canvas.width) {
        player.x = canvas.width - player.width;
    }

    obstacles.forEach(obstacle => {
        if (isColliding(player, obstacle)) {
            respawnPlayer();
        }
    });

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
    if (!crystal.collected && isColliding(player, crystal)) {
        crystal.collected = true;
        score += 50;
        scoreDisplay.textContent = score;

        messageDisplay.textContent =
            "Crystal collected! +50 points";
    }
}

function updateBeam() {
    if (!crystal.collected) {
        return;
    }

    const balance = Math.abs(beam.tilt);

    if (balance > 0.25) {
        crystal.health -= 0.15;
    } else {
        crystal.health += 0.05;
    }

    crystal.health = Math.max(
        0,
        Math.min(100, crystal.health)
    );

    if (crystal.health <= 0) {
        endGame(false, "Crystal balance lost! Game Over.");
    }
}

function updateSunlight() {
    if (
        Math.abs(mirror.angle) < 0.2 &&
        player.x > 650
    ) {
        sunlightActive = true;
        receiver.activated = true;
    }
}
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

    if (checkpointMessageTimer > 0) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "18px Arial";
        ctx.fillText("CHECKPOINT SAVED!", 350, 60);
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "16px Arial";

    ctx.fillText(
        "Crystal Health: " + Math.round(crystal.health) + "%",
        20,
        35
    );

    ctx.fillText(
        "Jumps: " + player.jumpCount + "/2",
        20,
        58
    );
}

function nextLevel() {
    if (currentLevel === 1) {
        currentLevel = 2;

        player.x = 80;
        player.y = 380;
        player.velocityY = 0;
        player.jumpCount = 0;
        player.jumpKeyPressed = false;

        crystal.collected = false;
        crystal.health = 100;
        crystal.x = 650;
        crystal.y = 210;

        receiver.activated = false;
        sunlightActive = false;

        checkpointReached = false;
        checkpoint.x = 430;
        checkpoint.y = 390;

        beam.tilt = 0;
        mirror.angle = 0;

        setupLevel();

        levelDisplay.textContent = currentLevel;

        messageDisplay.textContent =
            "Level 2! Complete the next crystal challenge.";
    } else {
        endGame(
            true,
            "Congratulations! You completed both levels!"
        );
    }
}

function updateGame() {
    if (!gameRunning || gameOver) {
        return;
    }

    updatePlayer();
    updateMovingPlatforms();
    updateCrystal();
    updateBeam();
    updateSunlight();

    if (checkpointMessageTimer > 0) {
        checkpointMessageTimer--;
    }

    if (crystal.collected && receiver.activated) {
        score += 1;
        scoreDisplay.textContent = score;

        nextLevel();
    }
}

function gameLoop() {
    if (!gameRunning || gameOver) {
        return;
    }

    updateGame();
    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        if (!gameRunning || gameOver) {
            return;
        }

        timeLeft--;
        timerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            endGame(false, "Time is up! Try again.");
        }
    }, 1000);
}

function startGame() {
    if (gameRunning) {
        return;
    }

    gameRunning = true;
    gameOver = false;

    messageDisplay.textContent =
        "Game started! Collect the crystal.";

    startTimer();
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

function restartGame() {
    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);

    gameRunning = false;
    gameOver = false;

    currentLevel = 1;
    score = 0;
    timeLeft = 120;

    player.x = 80;
    player.y = 380;
    player.velocityY = 0;
    player.onGround = false;
    player.jumpCount = 0;
    player.jumpKeyPressed = false;

    crystal.x = 300;
    crystal.y = 350;
    crystal.collected = false;
    crystal.health = 100;

    beam.tilt = 0;
    mirror.angle = 0;

    receiver.activated = false;
    sunlightActive = false;

    checkpointReached = false;
    checkpointMessageTimer = 0;
    checkpoint.x = 430;
    checkpoint.y = 390;

    crystalRewarded = false;

    setupLevel();

    levelDisplay.textContent = currentLevel;
    scoreDisplay.textContent = score;
    timerDisplay.textContent = timeLeft;

    messageDisplay.textContent = "Press Start to play!";

    drawGame();
}

document.addEventListener("keydown", event => {
    keys[event.key] = true;

    if (
        event.key === " " ||
        event.key.startsWith("Arrow")
    ) {
        event.preventDefault();
    }
});

document.addEventListener("keyup", event => {
    keys[event.key] = false;
});

canvas.addEventListener("mousemove", event => {
    const rect = canvas.getBoundingClientRect();

    const mouseX =
        (event.clientX - rect.left) *
        (canvas.width / rect.width);

    const mouseY =
        (event.clientY - rect.top) *
        (canvas.height / rect.height);

    if (
        mouseX >= mirror.x - 40 &&
        mouseX <= mirror.x + mirror.width + 40 &&
        mouseY >= mirror.y - 40 &&
        mouseY <= mirror.y + mirror.height + 40
    ) {
        mirror.angle = Math.atan2(
            mouseY - mirror.y,
            mouseX - mirror.x
        ) * 0.2;
    }
});

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

setupLevel();

levelDisplay.textContent = currentLevel;
scoreDisplay.textContent = score;
timerDisplay.textContent = timeLeft;

messageDisplay.textContent = "Press Start to play!";

drawGame();