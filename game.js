const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelDisplay = document.getElementById("level");
const scoreDisplay = document.getElementById("score");
const timerDisplay = document.getElementById("timer");
const messageDisplay = document.getElementById("message");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const restartBtn = document.getElementById("restartBtn");
const musicBtn = document.getElementById("musicBtn");

// SOUND SYSTEM
let audioContext = null;

function initializeSound() {
    if (!audioContext) {
        audioContext = new (
            window.AudioContext || window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playSound(frequency, duration, type = "sine") {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
        frequency, audioContext.currentTime
    );

    gain.gain.setValueAtTime(0.15, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001, audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

function playJumpSound() {
    playSound(450, 0.15, "sine");
}

function playCrystalSound() {
    playSound(850, 0.25, "sine");
}

function playBonusSound() {
    playSound(1100, 0.3, "triangle");
}

function playPowerUpSound() {
    playSound(650, 0.4, "square");
}

function playGameOverSound() {
    playSound(180, 0.7, "sawtooth");
}

function playVictorySound() {
    playSound(900, 0.2, "triangle");

    setTimeout(() => {
        playSound(1200, 0.3, "triangle");
    }, 200);
}

// BACKGROUND MUSIC
let musicEnabled = true;
let musicInterval = null;
let musicNoteIndex = 0;

const musicNotes = [
    523, 659, 784, 659,
    587, 698, 880, 698,
    523, 659, 784, 1046,
    880, 784, 659, 587
];

function startBackgroundMusic() {
    if (
        !musicEnabled ||
        musicInterval !== null ||
        !gameRunning ||
        gameOver ||
        gamePaused
    ) return;

    initializeSound();

    musicInterval = setInterval(() => {
        if (!musicEnabled || !gameRunning || gameOver || gamePaused) {
            stopBackgroundMusic();
            return;
        }

        playSound(
            musicNotes[musicNoteIndex],
            0.28,
            "triangle"
        );

        musicNoteIndex =
            (musicNoteIndex + 1) % musicNotes.length;

    }, 350);
}

function stopBackgroundMusic() {
    if (musicInterval !== null) {
        clearInterval(musicInterval);
        musicInterval = null;
    }
}

function updateMusicButton() {
    musicBtn.textContent = musicEnabled
        ? "MUSIC: ON"
        : "MUSIC: OFF";
}

function toggleBackgroundMusic() {
    musicEnabled = !musicEnabled;
    updateMusicButton();

    if (musicEnabled && gameRunning && !gameOver && !gamePaused) {
        startBackgroundMusic();
    } else {
        stopBackgroundMusic();
    }
}

// GAME VARIABLES
let gameRunning = false;
let gamePaused = false;
let gameOver = false;
let victory = false;

let currentLevel = 1;
let score = 0;
let finalScore = 0;
let timeLeft = 120;

let timerInterval;
let animationId;
let keys = {};

let lives = 3;
let invincible = false;
let invincibleUntil = 0;

let speedBoostActive = false;
let speedBoostTime = 0;
let speedBoostDuration = 5000;

const player = {
    x: 80,
    y: 380,
    width: 30,
    height: 40,
    speed: 4,
    normalSpeed: 4,
    boostSpeed: 7,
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

const crystal = {
    x: 300,
    y: 350,
    width: 22,
    height: 22,
    collected: false,
    health: 100
};

let bonusCrystals = [];

const powerUp = {
    x: 550,
    y: 200,
    width: 25,
    height: 25,
    collected: false
};

const beam = {
    x: 250,
    y: 410,
    width: 400,
    height: 12,
    tilt: 0,
    tiltSpeed: 0.03,
    maxTilt: 0.35
};

const mirror = {
    x: 450,
    y: 250,
    width: 60,
    height: 12,
    angle: 0
};

const receiver = {
    x: 760,
    y: 180,
    width: 55,
    height: 55,
    activated: false
};

const checkpoint = {
    x: 430,
    y: 390,
    width: 35,
    height: 40
};

let platforms = [];
let obstacles = [];
let movingPlatforms = [];

function setupLevel() {
    platforms = [];
    obstacles = [];
    movingPlatforms = [];

    if (currentLevel === 1) {
        platforms = [
            { x: 0, y: 450, width: 900, height: 50 },
            { x: 180, y: 350, width: 130, height: 15 },
            { x: 390, y: 300, width: 130, height: 15 },
            { x: 600, y: 250, width: 130, height: 15 }
        ];

        obstacles = [
            { x: 330, y: 420, width: 35, height: 30 },
            { x: 550, y: 420, width: 35, height: 30 },
            { x: 700, y: 420, width: 35, height: 30 }
        ];
    } else {
        platforms = [
            { x: 0, y: 450, width: 900, height: 50 },
            { x: 130, y: 370, width: 120, height: 15 },
            { x: 300, y: 310, width: 120, height: 15 },
            { x: 470, y: 250, width: 120, height: 15 },
            { x: 650, y: 190, width: 120, height: 15 }
        ];

        obstacles = [
            { x: 250, y: 420, width: 35, height: 30 },
            { x: 420, y: 420, width: 35, height: 30 },
            { x: 590, y: 420, width: 35, height: 30 },
            { x: 750, y: 420, width: 35, height: 30 }
        ];
    }

    movingPlatforms = [
        { x: 250, y: 390, width: 90, height: 12, speed: 1.5, direction: 1 },
        { x: 520, y: 330, width: 90, height: 12, speed: 2, direction: -1 }
    ];

    bonusCrystals = [
        { x: 200, y: 300, collected: false },
        { x: 480, y: 200, collected: false },
        { x: 700, y: 150, collected: false }
    ];

    powerUp.x = currentLevel === 1 ? 550 : 600;
    powerUp.y = currentLevel === 1 ? 200 : 140;
    powerUp.collected = false;
}

function drawBackground() {
    const gradient = ctx.createLinearGradient(
        0, 0, 0, canvas.height
    );

    if (currentLevel === 1) {
        gradient.addColorStop(0, "#302014");
        gradient.addColorStop(1, "#b58b55");
    } else {
        gradient.addColorStop(0, "#102d46");
        gradient.addColorStop(1, "#387c91");
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#f5d58b";
    ctx.beginPath();
    ctx.arc(750, 80, 35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#6d482a";
    ctx.fillRect(0, 450, canvas.width, 50);

    ctx.strokeStyle = "#e5bd79";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
}

function drawPlatforms() {
    platforms.forEach(platform => {
        ctx.fillStyle = "#8b5a2b";
        ctx.fillRect(
            platform.x, platform.y,
            platform.width, platform.height
        );

        ctx.fillStyle = "#e2b66d";
        ctx.fillRect(platform.x, platform.y, platform.width, 5);
    });

    movingPlatforms.forEach(platform => {
        ctx.fillStyle = "#b88645";
        ctx.fillRect(
            platform.x, platform.y,
            platform.width, platform.height
        );
    });
}

function drawPlayer() {
    if (invincible && Math.floor(Date.now() / 100) % 2 === 0) {
        return;
    }

    ctx.fillStyle = speedBoostActive ? "#ffff00" : "#f4d6a0";
    ctx.fillRect(player.x, player.y, player.width, player.height);

    ctx.fillStyle = "#4b2e1e";
    ctx.fillRect(player.x + 7, player.y + 10, 5, 5);
    ctx.fillRect(player.x + 20, player.y + 10, 5, 5);

    ctx.fillStyle = "#8b4513";
    ctx.fillRect(player.x + 5, player.y + 35, 8, 5);
    ctx.fillRect(player.x + 19, player.y + 35, 8, 5);
}

function drawCrystal() {
    if (crystal.collected) return;

    ctx.fillStyle = "#00ffff";
    ctx.beginPath();
    ctx.moveTo(crystal.x + 11, crystal.y);
    ctx.lineTo(crystal.x + 22, crystal.y + 11);
    ctx.lineTo(crystal.x + 11, crystal.y + 22);
    ctx.lineTo(crystal.x, crystal.y + 11);
    ctx.closePath();
    ctx.fill();
}

function drawBonusCrystals() {
    bonusCrystals.forEach(item => {
        if (!item.collected) {
            ctx.fillStyle = "#ffd700";
            ctx.beginPath();
            ctx.moveTo(item.x + 10, item.y);
            ctx.lineTo(item.x + 20, item.y + 10);
            ctx.lineTo(item.x + 10, item.y + 20);
            ctx.lineTo(item.x, item.y + 10);
            ctx.closePath();
            ctx.fill();
        }
    });
}

function drawPowerUp() {
    if (powerUp.collected) return;

    ctx.fillStyle = "#ffff00";
    ctx.beginPath();
    ctx.arc(powerUp.x + 12, powerUp.y + 12, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff8800";
    ctx.font = "bold 18px Arial";
    ctx.fillText("⚡", powerUp.x + 4, powerUp.y + 21);
}

function drawBeam() {
    ctx.save();
    ctx.translate(beam.x, beam.y);
    ctx.rotate(beam.tilt);
    ctx.fillStyle = "#e8c46a";
    ctx.fillRect(0, 0, beam.width, beam.height);
    ctx.restore();
}

function drawMirror() {
    ctx.save();
    ctx.translate(mirror.x, mirror.y);
    ctx.rotate(mirror.angle);
    ctx.fillStyle = "#c0eaff";
    ctx.fillRect(-30, -6, mirror.width, mirror.height);
    ctx.restore();
}

function drawReceiver() {
    ctx.fillStyle = receiver.activated ? "#00ff88" : "#555";
    ctx.fillRect(
        receiver.x, receiver.y,
        receiver.width, receiver.height
    );
}

function drawObstacles() {
    obstacles.forEach(obstacle => {
        ctx.fillStyle = "#c0392b";
        ctx.fillRect(
            obstacle.x, obstacle.y,
            obstacle.width, obstacle.height
        );
    });
}

function drawCheckpoint() {
    ctx.fillStyle = "#ffcc00";
    ctx.fillRect(
        checkpoint.x, checkpoint.y,
        checkpoint.width, checkpoint.height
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

function loseLife() {
    if (invincible || gameOver || gamePaused) return;

    lives--;
    invincible = true;
    invincibleUntil = Date.now() + 1500;

    player.x = 80;
    player.y = 380;
    player.velocityY = 0;
    player.jumpCount = 0;

    messageDisplay.textContent =
        "Life lost! Remaining lives: " + lives;

    if (lives <= 0) {
        endGame("GAME OVER", false);
    }
}

function updatePlayer() {
    const previousBottom = player.y + player.height;

    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) {
        player.x -= player.speed;
        player.animationState = "walking";
    }

    if (keys["ArrowRight"] || keys["d"] || keys["D"]) {
        player.x += player.speed;
        player.animationState = "walking";
    }

    if (
        (keys[" "] || keys["ArrowUp"] || keys["w"] || keys["W"]) &&
        !player.jumpKeyPressed
    ) {
        if (player.jumpCount < player.maxJumps) {
            player.velocityY = player.jumpPower;
            player.jumpCount++;
            player.onGround = false;
            playJumpSound();
        }

        player.jumpKeyPressed = true;
    }

    if (
        !keys[" "] &&
        !keys["ArrowUp"] &&
        !keys["w"] &&
        !keys["W"]
    ) {
        player.jumpKeyPressed = false;
    }

    player.velocityY += player.gravity;
    player.y += player.velocityY;
    player.onGround = false;

    platforms.concat(movingPlatforms).forEach(platform => {
        if (
            player.x + player.width > platform.x &&
            player.x < platform.x + platform.width &&
            previousBottom <= platform.y &&
            player.y + player.height >= platform.y &&
            player.velocityY >= 0
        ) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.onGround = true;
            player.jumpCount = 0;
        }
    });

    if (player.onGround && player.animationState === "walking") {
        player.animationTimer++;

        if (player.animationTimer >= player.animationSpeed) {
            player.animationFrame++;
            player.animationTimer = 0;
        }
    } else if (!player.onGround) {
        player.animationState = "jumping";
    } else {
        player.animationState = "idle";
        player.animationFrame = 0;
    }

    player.x = Math.max(
        0,
        Math.min(canvas.width - player.width, player.x)
    );

    if (player.y > canvas.height) {
        loseLife();
        return;
    }

    obstacles.forEach(obstacle => {
        if (isColliding(player, obstacle)) {
            loseLife();
        }
    });

    if (invincible && Date.now() >= invincibleUntil) {
        invincible = false;
    }
}

function updateMovingPlatforms() {
    movingPlatforms.forEach(platform => {
        platform.x += platform.speed * platform.direction;

        if (platform.x < 100 || platform.x + platform.width > 800) {
            platform.direction *= -1;
        }
    });
}

function updateCrystal() {
    if (!crystal.collected && isColliding(player, crystal)) {
        crystal.collected = true;
        score += 50;
        playCrystalSound();
        messageDisplay.textContent = "Main Crystal Collected! +50";
    }
}

function updateBonusCrystals() {
    bonusCrystals.forEach(item => {
        if (!item.collected) {
            const bonus = {
                x: item.x,
                y: item.y,
                width: 20,
                height: 20
            };

            if (isColliding(player, bonus)) {
                item.collected = true;
                score += 25;
                playBonusSound();
                messageDisplay.textContent = "Bonus Crystal! +25 Points";
            }
        }
    });
}

function updatePowerUp() {
    if (!powerUp.collected && isColliding(player, powerUp)) {
        powerUp.collected = true;
        speedBoostActive = true;
        speedBoostTime = Date.now() + speedBoostDuration;
        player.speed = player.boostSpeed;

        playPowerUpSound();
        messageDisplay.textContent = "Speed Boost Activated!";
    }

    if (speedBoostActive && Date.now() >= speedBoostTime) {
        speedBoostActive = false;
        player.speed = player.normalSpeed;
        messageDisplay.textContent = "Speed Boost Finished!";
    }
}

function updateSunlight() {
    if (
        crystal.collected &&
        player.x > 650 &&
        Math.abs(mirror.angle) < 0.5
    ) {
        receiver.activated = true;
    }
}

function drawGame() {
    drawBackground();
    drawPlatforms();
    drawCheckpoint();
    drawObstacles();
    drawCrystal();
    drawBonusCrystals();
    drawPowerUp();
    drawBeam();
    drawMirror();
    drawReceiver();
    drawPlayer();

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px Arial";

    ctx.fillText("Lives: " + "❤️".repeat(lives), 20, 35);

    ctx.fillText(
        "Bonus Crystals: " +
        bonusCrystals.filter(c => c.collected).length + "/3",
        20,
        60
    );

    if (speedBoostActive) {
        const remaining = Math.max(
            0,
            Math.ceil((speedBoostTime - Date.now()) / 1000)
        );

        ctx.fillStyle = "#ffff00";
        ctx.fillText("Speed Boost: " + remaining + "s", 20, 85);
    }

    levelDisplay.textContent = currentLevel;
    scoreDisplay.textContent = score;
    timerDisplay.textContent = timeLeft;
}
function drawEndScreen() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = victory ? "#00ff99" : "#ff5555";
    ctx.font = "bold 52px Arial";

    ctx.fillText(
        victory ? "VICTORY!" : "GAME OVER",
        canvas.width / 2,
        180
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 25px Arial";

    ctx.fillText(
        victory ? "You completed both levels!" : "Better luck next time!",
        canvas.width / 2,
        235
    );

    ctx.font = "22px Arial";
    ctx.fillText("Final Score: " + finalScore, canvas.width / 2, 290);
    ctx.fillText("Press Restart to play again", canvas.width / 2, 350);

    ctx.textAlign = "left";
}

function drawPauseScreen() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffff00";
    ctx.font = "bold 55px Arial";
    ctx.fillText("PAUSED", canvas.width / 2, 220);

    ctx.fillStyle = "#ffffff";
    ctx.font = "24px Arial";
    ctx.fillText(
        "Click RESUME to continue",
        canvas.width / 2,
        275
    );

    ctx.textAlign = "left";
}

function updatePauseButton() {
    pauseBtn.textContent = gamePaused ? "RESUME" : "PAUSE";
}

function pauseGame() {
    if (!gameRunning || gameOver) return;

    gamePaused = !gamePaused;

    if (gamePaused) {
        clearInterval(timerInterval);
        cancelAnimationFrame(animationId);
        stopBackgroundMusic();

        keys = {};

        messageDisplay.textContent = "Game Paused!";
        updatePauseButton();

        drawGame();
        drawPauseScreen();
    } else {
        messageDisplay.textContent = "Game Resumed!";

        updatePauseButton();
        startTimer();
        startBackgroundMusic();
        gameLoop();
    }
}

function nextLevel() {
    if (currentLevel === 1) {
        currentLevel = 2;

        player.x = 80;
        player.y = 380;
        player.velocityY = 0;
        player.jumpCount = 0;

        crystal.x = 500;
        crystal.y = 220;
        crystal.collected = false;

        receiver.activated = false;
        mirror.angle = 0;

        speedBoostActive = false;
        player.speed = player.normalSpeed;

        setupLevel();
        messageDisplay.textContent = "Level 2 Started!";
    } else {
        endGame("VICTORY", true);
    }
}

function updateGame() {
    if (!gameRunning || gameOver || gamePaused) return;

    updatePlayer();

    if (gameOver) return;

    updateMovingPlatforms();
    updateCrystal();
    updateBonusCrystals();
    updatePowerUp();
    updateSunlight();

    if (crystal.collected && receiver.activated) {
        nextLevel();
    }
}

function gameLoop() {
    if (!gameRunning || gameOver || gamePaused) return;

    updateGame();
    drawGame();

    if (!gameOver && !gamePaused) {
        animationId = requestAnimationFrame(gameLoop);
    }
}

function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        if (!gameRunning || gameOver || gamePaused) return;

        timeLeft--;

        if (timeLeft <= 0) {
            timeLeft = 0;
            endGame("GAME OVER", false);
        }

        timerDisplay.textContent = timeLeft;
    }, 1000);
}

function startGame() {
    if (gameRunning || gameOver) return;

    initializeSound();

    gameRunning = true;
    gamePaused = false;
    victory = false;

    messageDisplay.textContent =
        "Collect crystals and avoid obstacles!";

    updatePauseButton();
    startTimer();
    startBackgroundMusic();
    gameLoop();
}

function endGame(message, isVictory) {
    gameRunning = false;
    gamePaused = false;
    gameOver = true;
    victory = isVictory;
    finalScore = score;

    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);
    stopBackgroundMusic();

    updatePauseButton();

    if (victory) {
        playVictorySound();
    } else {
        playGameOverSound();
    }

    messageDisplay.textContent = message;

    drawGame();
    drawEndScreen();
}

function restartGame() {
    clearInterval(timerInterval);
    cancelAnimationFrame(animationId);
    stopBackgroundMusic();

    gameRunning = false;
    gamePaused = false;
    gameOver = false;
    victory = false;

    currentLevel = 1;
    score = 0;
    finalScore = 0;
    timeLeft = 120;
    lives = 3;
    invincible = false;
    invincibleUntil = 0;

    player.x = 80;
    player.y = 380;
    player.velocityY = 0;
    player.jumpCount = 0;
    player.speed = player.normalSpeed;
    player.animationFrame = 0;
    player.animationTimer = 0;
    player.animationState = "idle";
    player.jumpKeyPressed = false;

    speedBoostActive = false;
    speedBoostTime = 0;

    crystal.x = 300;
    crystal.y = 350;
    crystal.collected = false;

    receiver.activated = false;
    mirror.angle = 0;
    beam.tilt = 0;

    keys = {};

    setupLevel();

    messageDisplay.textContent = "Press Start to play!";

    updatePauseButton();
    updateMusicButton();
    drawGame();
}

document.addEventListener("keydown", event => {
    keys[event.key] = true;

    if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)
    ) {
        event.preventDefault();
    }

    if (event.key === "j" || event.key === "J") {
        beam.tilt = Math.max(
            -beam.maxTilt,
            beam.tilt - beam.tiltSpeed
        );
    }

    if (event.key === "l" || event.key === "L") {
        beam.tilt = Math.min(
            beam.maxTilt,
            beam.tilt + beam.tiltSpeed
        );
    }
});

document.addEventListener("keyup", event => {
    keys[event.key] = false;
});

canvas.addEventListener("mousemove", event => {
    if (gamePaused || gameOver) return;

    const rect = canvas.getBoundingClientRect();

    const mouseX = (event.clientX - rect.left) *
        (canvas.width / rect.width);

    const mouseY = (event.clientY - rect.top) *
        (canvas.height / rect.height);

    mirror.angle = Math.atan2(
        mouseY - mirror.y,
        mouseX - mirror.x
    );
});

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", pauseGame);
restartBtn.addEventListener("click", restartGame);
musicBtn.addEventListener("click", toggleBackgroundMusic);

setupLevel();
updateMusicButton();
updatePauseButton();

messageDisplay.textContent = "Press Start to play!";
drawGame();
