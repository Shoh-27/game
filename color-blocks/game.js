// Canvas setup
const canvas = document.getElementById('gameBoard');
const ctx = canvas.getContext('2d');

// Board configuration
const ROWS = 8;
const COLS = 8;
const BLOCK_SIZE = 60;
const BLOCK_PADDING = 5;

// Set canvas size
canvas.width = COLS * BLOCK_SIZE;
canvas.height = ROWS * BLOCK_SIZE;

// Colors for blocks
const COLORS = [
    '#FF6B6B', // Red
    '#4ECDC4', // Cyan
    '#45B7D1', // Blue
    '#FFA07A', // Orange
    '#98D8C8', // Green
    '#F7DC6F', // Yellow
    '#BB8FCE'  // Purple
];

// Game state
const game = {
    board: [],
    selectedBlocks: [],
    score: 0,
    combo: 1,
    moves: 30,
    level: 1,
    target: 1000,
    bestCombo: 1,
    bestStreak: 0,
    currentStreak: 0,
    isAnimating: false,
    activePowerup: null,
    powerups: {
        bomb: 3,
        shuffle: 2,
        rainbow: 1
    }
};

// Audio context for sound effects
let audioContext = null;

const initAudioContext = () => {
    if (!audioContext) {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Audio not supported');
        }
    }
};

const createSound = (frequency, duration, type = 'sine', volume = 0.15) => {
    if (!audioContext) return;
    
    try {
        if (audioContext.state === 'suspended') {
            audioContext.resume();
        }
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = type;
        
        gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        // Silent fail
    }
};

// Sound effects
const sounds = {
    select: () => createSound(400, 0.1, 'sine', 0.1),
    pop: (count) => createSound(300 + count * 30, 0.15, 'square', 0.12),
    combo: (level) => {
        for (let i = 0; i < 3; i++) {
            setTimeout(() => createSound(500 + i * 200, 0.1, 'sine', 0.1), i * 50);
        }
    },
    powerup: () => {
        createSound(600, 0.1, 'sine', 0.12);
        setTimeout(() => createSound(800, 0.1, 'sine', 0.12), 100);
    },
    win: () => {
        createSound(400, 0.1, 'sine', 0.12);
        setTimeout(() => createSound(500, 0.1, 'sine', 0.12), 100);
        setTimeout(() => createSound(600, 0.2, 'sine', 0.12), 200);
    },
    lose: () => createSound(200, 0.3, 'sawtooth', 0.12)
};

// Initialize board
const initBoard = () => {
    game.board = [];
    for (let row = 0; row < ROWS; row++) {
        game.board[row] = [];
        for (let col = 0; col < COLS; col++) {
            game.board[row][col] = {
                color: COLORS[Math.floor(Math.random() * COLORS.length)],
                selected: false,
                row: row,
                col: col
            };
        }
    }
};

// Draw block with enhanced visuals
const drawBlock = (block, x, y, size = BLOCK_SIZE) => {
    const padding = BLOCK_PADDING;
    
    // Block shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 15;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;
    
    // Main block
    ctx.fillStyle = block.color;
    ctx.beginPath();
    ctx.roundRect(
        x + padding,
        y + padding,
        size - padding * 2,
        size - padding * 2,
        12
    );
    ctx.fill();
    
    ctx.shadowColor = 'transparent';
    
    // Highlight if selected
    if (block.selected) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 5;
        ctx.stroke();
        
        // Animated glow effect
        const time = Date.now() * 0.005;
        const glowAlpha = 0.3 + Math.sin(time) * 0.2;
        ctx.shadowColor = block.color;
        ctx.shadowBlur = 25;
        ctx.globalAlpha = glowAlpha;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.shadowColor = 'transparent';
    }
    
    // Shine effect
    const gradient = ctx.createLinearGradient(
        x + padding,
        y + padding,
        x + size - padding,
        y + size - padding
    );
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
    
    ctx.fillStyle = gradient;
    ctx.fill();
    
    // Inner highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.roundRect(
        x + padding + 5,
        y + padding + 5,
        size - padding * 2 - 10,
        (size - padding * 2) / 3,
        8
    );
    ctx.fill();
};

// Draw board
const drawBoard = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const block = game.board[row][col];
            if (block) {
                const x = col * BLOCK_SIZE;
                const y = row * BLOCK_SIZE;
                drawBlock(block, x, y);
            }
        }
    }
};

// Animation loop for selected blocks glow
let animationFrame;
const animate = () => {
    if (game.selectedBlocks.length > 0) {
        drawBoard();
    }
    animationFrame = requestAnimationFrame(animate);
};
animate();

// Get block at position
const getBlockAt = (x, y) => {
    const col = Math.floor(x / BLOCK_SIZE);
    const row = Math.floor(y / BLOCK_SIZE);
    
    if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
        return game.board[row][col];
    }
    return null;
};

// Find connected blocks
const findConnectedBlocks = (block, visited = new Set()) => {
    if (!block || visited.has(`${block.row},${block.col}`)) {
        return [];
    }
    
    visited.add(`${block.row},${block.col}`);
    let connected = [block];
    
    // Check all 4 directions
    const directions = [
        [-1, 0], [1, 0], [0, -1], [0, 1]
    ];
    
    for (const [dr, dc] of directions) {
        const newRow = block.row + dr;
        const newCol = block.col + dc;
        
        if (newRow >= 0 && newRow < ROWS && newCol >= 0 && newCol < COLS) {
            const neighbor = game.board[newRow][newCol];
            if (neighbor && neighbor.color === block.color) {
                connected = connected.concat(
                    findConnectedBlocks(neighbor, visited)
                );
            }
        }
    }
    
    return connected;
};

// Select blocks
const selectBlocks = (block) => {
    if (game.isAnimating) return;
    
    // If bomb powerup is active
    if (game.activePowerup === 'bomb') {
        game.selectedBlocks = [block];
        block.selected = true;
        updateSelectedDisplay();
        drawBoard();
        return;
    }
    
    // If rainbow powerup is active
    if (game.activePowerup === 'rainbow') {
        game.selectedBlocks = [];
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
                const b = game.board[row][col];
                if (b && b.color === block.color) {
                    b.selected = true;
                    game.selectedBlocks.push(b);
                }
            }
        }
        updateSelectedDisplay();
        drawBoard();
        return;
    }
    
    // Clear previous selection
    game.selectedBlocks.forEach(b => b.selected = false);
    
    // Find connected blocks
    game.selectedBlocks = findConnectedBlocks(block);
    
    // Mark as selected
    game.selectedBlocks.forEach(b => b.selected = true);
    
    // Update display
    updateSelectedDisplay();
    drawBoard();
    
    if (game.selectedBlocks.length >= 2) {
        sounds.select();
    }
};

// Update selected display
const updateSelectedDisplay = () => {
    const count = game.selectedBlocks.length;
    const selectedDiv = document.getElementById('selectedCount');
    const clearBtn = document.getElementById('clearBtn');
    
    if (count < 1 || (count < 2 && !game.activePowerup)) {
        selectedDiv.textContent = 'Select 2+ blocks';
        selectedDiv.classList.remove('active');
        clearBtn.classList.remove('active');
    } else {
        const points = calculatePoints(count);
        selectedDiv.textContent = `${count} blocks = ${points} points`;
        selectedDiv.classList.add('active');
        clearBtn.classList.add('active');
    }
};

// Calculate points
const calculatePoints = (count) => {
    let basePoints = count * count * 10;
    if (game.activePowerup) {
        basePoints *= 2; // Double points for powerup usage
    }
    return basePoints * game.combo;
};

// Create enhanced particles
const createParticles = (x, y, color) => {
    const container = document.getElementById('particles');
    const particleCount = 12;
    
    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = x + 'px';
        particle.style.top = y + 'px';
        particle.style.background = color;
        
        const angle = (Math.PI * 2 * i) / particleCount;
        const distance = 60 + Math.random() * 40;
        const tx = Math.cos(angle) * distance;
        const ty = Math.sin(angle) * distance;
        
        particle.style.setProperty('--tx', tx + 'px');
        particle.style.setProperty('--ty', ty + 'px');
        
        container.appendChild(particle);
        
        setTimeout(() => particle.remove(), 1000);
    }
};

// Show combo text
const showComboText = (text) => {
    const comboText = document.getElementById('comboText');
    comboText.textContent = text;
    comboText.classList.remove('hidden');
    
    setTimeout(() => {
        comboText.classList.add('hidden');
    }, 1000);
};

// Remove selected blocks
const removeSelectedBlocks = () => {
    if (game.selectedBlocks.length < 1 || game.isAnimating) return;
    if (game.selectedBlocks.length < 2 && !game.activePowerup) return;
    
    initAudioContext();
    game.isAnimating = true;
    
    const count = game.selectedBlocks.length;
    const points = calculatePoints(count);
    
    // Create particles
    game.selectedBlocks.forEach(block => {
        const x = block.col * BLOCK_SIZE + BLOCK_SIZE / 2;
        const y = block.row * BLOCK_SIZE + BLOCK_SIZE / 2;
        createParticles(x, y, block.color);
    });
    
    // Update score
    game.score += points;
    game.moves--;
    game.currentStreak++;
    
    if (game.currentStreak > game.bestStreak) {
        game.bestStreak = game.currentStreak;
    }
    
    // Update combo
    if (count >= 5) {
        game.combo++;
        if (game.combo > game.bestCombo) {
            game.bestCombo = game.combo;
        }
        sounds.combo(game.combo);
        showComboText(`COMBO x${game.combo}! 🔥`);
        
        // Animate combo container
        document.querySelector('.combo-container').classList.add('active');
        setTimeout(() => {
            document.querySelector('.combo-container').classList.remove('active');
        }, 500);
    } else if (count >= 8) {
        showComboText('AMAZING! ⭐');
    } else if (count >= 6) {
        showComboText('GREAT! 💫');
    } else {
        game.combo = 1;
    }
    
    sounds.pop(count);
    
    // Clear powerup
    if (game.activePowerup) {
        game.activePowerup = null;
        document.querySelectorAll('.powerup-btn').forEach(btn => {
            btn.classList.remove('active');
        });
    }
    
    // Remove blocks
    game.selectedBlocks.forEach(block => {
        game.board[block.row][block.col] = null;
    });
    
    game.selectedBlocks = [];
    
    setTimeout(() => {
        applyGravity();
        setTimeout(() => {
            fillEmptySpaces();
            setTimeout(() => {
                game.isAnimating = false;
                updateUI();
                drawBoard();
                checkGameState();
            }, 300);
        }, 300);
    }, 400);
};

// Apply gravity
const applyGravity = () => {
    for (let col = 0; col < COLS; col++) {
        let emptyRow = ROWS - 1;
        
        for (let row = ROWS - 1; row >= 0; row--) {
            if (game.board[row][col]) {
                if (row !== emptyRow) {
                    game.board[emptyRow][col] = game.board[row][col];
                    game.board[emptyRow][col].row = emptyRow;
                    game.board[row][col] = null;
                }
                emptyRow--;
            }
        }
    }
    drawBoard();
};

// Fill empty spaces
const fillEmptySpaces = () => {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (!game.board[row][col]) {
                game.board[row][col] = {
                    color: COLORS[Math.floor(Math.random() * COLORS.length)],
                    selected: false,
                    row: row,
                    col: col
                };
            }
        }
    }
    drawBoard();
};

// Use powerup
const usePowerup = (type) => {
    if (game.powerups[type] <= 0 || game.isAnimating) return;
    
    initAudioContext();
    sounds.powerup();
    
    // Deactivate other powerups
    document.querySelectorAll('.powerup-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    if (game.activePowerup === type) {
        // Deactivate if clicking same powerup
        game.activePowerup = null;
    } else {
        // Activate powerup
        game.activePowerup = type;
        document.getElementById(`${type}Btn`).classList.add('active');
        
        if (type === 'shuffle') {
            // Shuffle immediately
            shuffleBoard();
            game.powerups[type]--;
            game.activePowerup = null;
            document.getElementById(`${type}Btn`).classList.remove('active');
        } else {
            // Decrease count when used
            game.powerups[type]--;
        }
    }
    
    updateUI();
};

// Shuffle board
const shuffleBoard = () => {
    game.isAnimating = true;
    
    // Collect all colors
    const colors = [];
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (game.board[row][col]) {
                colors.push(game.board[row][col].color);
            }
        }
    }
    
    // Shuffle colors
    for (let i = colors.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [colors[i], colors[j]] = [colors[j], colors[i]];
    }
    
    // Reassign colors
    let index = 0;
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            if (game.board[row][col]) {
                game.board[row][col].color = colors[index++];
            }
        }
    }
    
    drawBoard();
    
    setTimeout(() => {
        game.isAnimating = false;
    }, 500);
};

// Check game state
const checkGameState = () => {
    // Check if target reached
    if (game.score >= game.target) {
        sounds.win();
        setTimeout(() => showGameOver(true), 500);
        return;
    }
    
    // Check if out of moves
    if (game.moves <= 0) {
        // Check if any moves possible
        let hasMoves = false;
        for (let row = 0; row < ROWS && !hasMoves; row++) {
            for (let col = 0; col < COLS && !hasMoves; col++) {
                const connected = findConnectedBlocks(game.board[row][col]);
                if (connected.length >= 2) {
                    hasMoves = true;
                }
            }
        }
        
        if (!hasMoves || game.score < game.target * 0.5) {
            sounds.lose();
            setTimeout(() => showGameOver(false), 500);
        }
    }
};

// Update UI
const updateUI = () => {
    document.getElementById('score').textContent = game.score;
    document.getElementById('level').textContent = game.level;
    document.getElementById('combo').textContent = `x${game.combo}`;
    document.getElementById('moves').textContent = game.moves;
    document.getElementById('target').textContent = game.target;
    document.getElementById('levelIndicator').textContent = game.level;
    document.getElementById('bestStreak').textContent = game.bestStreak;
    
    // Update powerup counts
    document.getElementById('bombCount').textContent = game.powerups.bomb;
    document.getElementById('shuffleCount').textContent = game.powerups.shuffle;
    document.getElementById('rainbowCount').textContent = game.powerups.rainbow;
    
    // Disable powerup buttons if count is 0
    document.getElementById('bombBtn').disabled = game.powerups.bomb <= 0;
    document.getElementById('shuffleBtn').disabled = game.powerups.shuffle <= 0;
    document.getElementById('rainbowBtn').disabled = game.powerups.rainbow <= 0;
    
    // Update progress bar
    const progress = Math.min((game.score / game.target) * 100, 100);
    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('progressText').textContent = Math.floor(progress) + '%';
};

// Calculate stars based on performance
const calculateStars = () => {
    const percentage = (game.score / game.target) * 100;
    if (percentage >= 150) return 3;
    if (percentage >= 100) return 2;
    if (percentage >= 75) return 1;
    return 0;
};

// Show game over
const showGameOver = (won) => {
    const modal = document.getElementById('gameOver');
    const title = document.getElementById('gameOverTitle');
    const starsDiv = document.getElementById('stars');
    const nextBtn = document.getElementById('nextLevelBtn');
    
    if (won) {
        title.textContent = 'Level Complete! 🎉';
        const stars = calculateStars();
        starsDiv.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const star = document.createElement('span');
            star.className = 'star';
            star.textContent = i < stars ? '⭐' : '☆';
            starsDiv.appendChild(star);
        }
        nextBtn.style.display = 'block';
    } else {
        title.textContent = 'Game Over! 😔';
        starsDiv.innerHTML = '<span style="font-size: 60px;">😔</span>';
        nextBtn.style.display = 'none';
    }
    
    document.getElementById('finalScore').textContent = game.score;
    document.getElementById('bestCombo').textContent = `x${game.bestCombo}`;
    document.getElementById('finalStreak').textContent = game.bestStreak;
    
    modal.classList.remove('hidden');
};

// Next level
const nextLevel = () => {
    game.level++;
    game.score = 0;
    game.combo = 1;
    game.bestCombo = 1;
    game.currentStreak = 0;
    game.moves = 30 - Math.floor(game.level / 3); // Decrease moves as level increases
    game.target = game.target + 500 + (game.level * 100);
    
    // Add bonus powerups every 3 levels
    if (game.level % 3 === 0) {
        game.powerups.bomb += 2;
        game.powerups.shuffle += 1;
        if (game.level % 5 === 0) {
            game.powerups.rainbow += 1;
        }
    }
    
    document.getElementById('gameOver').classList.add('hidden');
    initBoard();
    updateUI();
    drawBoard();
};

// Restart game
const restartGame = () => {
    game.level = 1;
    game.score = 0;
    game.combo = 1;
    game.bestCombo = 1;
    game.bestStreak = 0;
    game.currentStreak = 0;
    game.moves = 30;
    game.target = 1000;
    game.powerups = {
        bomb: 3,
        shuffle: 2,
        rainbow: 1
    };
    
    document.getElementById('gameOver').classList.add('hidden');
    initBoard();
    updateUI();
    drawBoard();
};

// Go home
const goHome = () => {
    window.location.href = '../index.html';
};

// Close tutorial
const closeTutorial = () => {
    document.getElementById('tutorial').classList.add('hidden');
};

// Canvas click event
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const block = getBlockAt(x, y);
    if (block) {
        selectBlocks(block);
    }
});

// Canvas double click to remove
canvas.addEventListener('dblclick', (e) => {
    e.preventDefault();
    removeSelectedBlocks();
});

// Touch support
let touchStartTime = 0;
let lastTap = 0;

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const currentTime = Date.now();
    const tapLength = currentTime - lastTap;
    
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    
    const block = getBlockAt(x, y);
    if (block) {
        // Double tap detection
        if (tapLength < 300 && tapLength > 0) {
            removeSelectedBlocks();
            lastTap = 0;
        } else {
            selectBlocks(block);
            lastTap = currentTime;
        }
    }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        removeSelectedBlocks();
    }
    if (e.code === 'Digit1') usePowerup('bomb');
    if (e.code === 'Digit2') usePowerup('shuffle');
    if (e.code === 'Digit3') usePowerup('rainbow');
});

// Initialize
initBoard();
updateUI();
drawBoard();

// Show tutorial on first load
setTimeout(() => {
    const hasSeenTutorial = localStorage.getItem('colorBlocksTutorial');
    if (!hasSeenTutorial) {
        document.getElementById('tutorial').classList.remove('hidden');
        localStorage.setItem('colorBlocksTutorial', 'true');
    } else {
        document.getElementById('tutorial').classList.add('hidden');
    }
}, 500);