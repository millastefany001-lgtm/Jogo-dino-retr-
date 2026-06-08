const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");
const highScoreElement = document.getElementById("high-score");
const overlay = document.getElementById("overlay-screen");
const gameTitle = document.getElementById("game-title");
const gameMessage = document.getElementById("game-message");
const startBtn = document.getElementById("start-btn");

let isPlaying = false;
let score = 0;
let highScore = localStorage.getItem("dinoRetroHighScore") || 0;
let gameSpeed = 5;
let gameLoop;

highScoreElement.textContent = String(highScore).padStart(4, '0');

// --- 🔊 MOTOR DE SOM RETRÔ (8-BIT ELECTRONIC SOUNDS) ---
function playTone(frequency, type, duration) {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = type; // 'square' dá o som clássico de Nintendinho / Atari
    oscillator.frequency.value = frequency;
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
}

// Funções de disparo dos efeitos sonoros
function playJumpSound() {
    playTone(150, "square", 0.15); // Som do pulo
}

function playScoreSound() {
    playTone(600, "square", 0.1); // Som de ponto/moeda
}

function playGameOverSound() {
    playTone(200, "square", 0.3);  // Som triste de Game Over
    setTimeout(() => playTone(120, "square", 0.4), 150);
}
// --------------------------------------------------------

// 🦕 MATRIZ DO DINOSSAURO VERDE
const dino = {
    x: 50,
    y: 154,
    width: 24,
    height: 26,
    vy: 0,
    gravity: 0.6,
    isJumping: false,
    sprite: [
        [0,0,0,0,0,1,1,1,1,1,0,0],
        [0,0,0,0,1,1,1,1,1,1,1,0],
        [0,0,0,0,1,1,0,1,1,1,1,0],
        [0,0,0,0,1,1,1,1,1,1,1,0],
        [0,0,0,0,1,1,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,0],
        [1,1,1,1,1,1,1,1,1,1,1,1],
        [1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,0,0],
        [0,0,0,1,1,1,1,1,1,0,0,0],
        [0,0,0,0,1,1,1,1,0,0,0,0],
        [0,0,0,0,1,0,0,1,0,0,0,0],
        [0,0,0,0,1,0,0,1,0,0,0,0]
    ]
};

// 🌵 MATRIZ DO CACTO OBSTÁCULO
const cactusSprite = [
    [0,0,1,1,0,0],
    [0,0,1,1,0,0],
    [0,1,1,1,1,0],
    [1,1,1,1,1,1],
    [1,1,1,1,1,1],
    [1,1,1,1,1,1],
    [0,0,1,1,0,0],
    [0,0,1,1,0,0],
    [0,0,1,1,0,0],
    [0,0,1,1,0,0]
];
let cactusX = 650;

// ☁️ MATRIZ DA NUVEM RETRÔ
const cloudSprite = [
    [0,0,0,1,1,1,1,0,0,0],
    [0,1,1,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1,1,1],
    [1,1,1,1,1,1,1,1,1,1]
];

// 🌲 MATRIZ DA ÁRVORE DA FLORESTA DO FUNDO
const treeSprite = [
    [0,0,0,1,1,0,0,0],
    [0,0,1,1,1,1,0,0],
    [0,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1],
    [1,1,1,1,1,1,1,1],
    [0,0,0,1,1,0,0,0],
    [0,0,0,1,1,0,0,0],
    [0,0,0,1,1,0,0,0]
];

let clouds = [{x: 100, y: 30}, {x: 350, y: 15}, {x: 550, y: 40}];
let forestTrees = [0, 80, 160, 240, 320, 400, 480, 560, 640];

function drawPixelArt(matrix, startX, startY, pixelSize, color) {
    ctx.fillStyle = color;
    for (let row = 0; row < matrix.length; row++) {
        for (let col = 0; col < matrix[row].length; col++) {
            if (matrix[row][col] === 1) {
                ctx.fillRect(startX + (col * pixelSize), startY + (row * pixelSize), pixelSize, pixelSize);
            }
        }
    }
}

function jump() {
    if (!dino.isJumping && isPlaying) {
        dino.vy = -10;
        dino.isJumping = true;
        playJumpSound(); // 🔊 Som do pulo ativo!
    }
}

document.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
        if (!isPlaying) startGame();
        else jump();
    }
});
canvas.addEventListener("click", () => {
    if (!isPlaying) startGame();
    else jump();
});
startBtn.addEventListener("click", startGame);

function startGame() {
    overlay.classList.add("hidden");
    score = 0;
    gameSpeed = 5;
    cactusX = 650;
    dino.y = 154;
    dino.vy = 0;
    dino.isJumping = false;
    isPlaying = true;
    scoreElement.textContent = "0000";
    
    playScoreSound(); // Som de início de partida

    cancelAnimationFrame(gameLoop);
    gameLoop = requestAnimationFrame(update);
}

function update() {
    if (!isPlaying) return;

    // 1. CÉU AZUL RETRÔ
    ctx.fillStyle = "#5c94fc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. DESENHA AS NUVENS
    clouds.forEach(cloud => {
        cloud.x -= 0.5;
        if (cloud.x < -40) cloud.x = 650;
        drawPixelArt(cloudSprite, cloud.x, cloud.y, 3, "#ffffff");
    });

    // 3. FLORESTA NO FUNDO (Efeito Parallax mais lento)
    forestTrees.forEach((treeX, index) => {
        forestTrees[index] -= (gameSpeed * 0.4);
        if (forestTrees[index] < -40) forestTrees[index] = 620;
        drawPixelArt(treeSprite, forestTrees[index], 144, 4, "#1d531d");
    });

    // 4. CHÃO DE TERRA E GRAMA
    ctx.fillStyle = "#8a5827"; // Terra marrom
    ctx.fillRect(0, 180, 600, 20);
    ctx.fillStyle = "#4ca64c"; // Linha da grama verde
    ctx.fillRect(0, 176, 600, 4);

    ctx.fillStyle = "#2d752d";
    for (let i = 0; i < 600; i += 50) {
        let grassX = (i - (score * 2) % 600);
        if (grassX < 0) grassX += 600;
        ctx.fillRect(grassX, 176, 6, 2);
    }

    // 5. FÍSICA E DESENHO DO DINO VERDE
    dino.vy += dino.gravity;
    dino.y += dino.vy;

    if (dino.y >= 154) {
        dino.y = 154;
        dino.vy = 0;
        dino.isJumping = false;
    }

    drawPixelArt(dino.sprite, dino.x, dino.y, 2, "#a3ff36");

    // 6. MOVIMENTA E DESENHA O CACTO AMARELO NEON
    cactusX -= gameSpeed;
    if (cactusX < -30) {
        cactusX = Math.floor(Math.random() * 200) + 650;
        score += 10;
        scoreElement.textContent = String(score).padStart(4, '0');
        
        playScoreSound(); // 🔊 Som do ponto ativo!
        
        if (gameSpeed < 14) gameSpeed += 0.25;
    }
    
    // 🎨 Pintando o cacto com a cor Amarela Retro bem chamativa!
    drawPixelArt(cactusSprite, cactusX, 146, 3, "#ffcc00");

    // 7. CHECADOR DE COLISÃO
    let dinoRight = dino.x + dino.width;
    let dinoBottom = dino.y + dino.height;
    let cactusRight = cactusX + 18;
    let cactusTop = 146;

    if (dinoRight > cactusX + 4 && dino.x < cactusRight - 4 && dinoBottom > cactusTop) {
        gameOver();
        return;
    }

    gameLoop = requestAnimationFrame(update);
}

function gameOver() {
    isPlaying = false;
    playGameOverSound(); // 🔊 Som triste de Game Over ativo!
    
    gameTitle.textContent = "GAME OVER";
    gameMessage.innerHTML = `O ARTHUR FEZ ${score} PONTOS!`;
    startBtn.textContent = "RESTART";
    overlay.classList.remove("hidden");

    if (score > highScore) {
        highScore = score;
        localStorage.setItem("dinoRetroHighScore", highScore);
        highScoreElement.textContent = String(highScore).padStart(4, '0');
    }
}