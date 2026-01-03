// ===== GAME DATA & CONFIGURATION =====

// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

// Road configuration
const ROAD_WIDTH = 300;
const ROAD_X = (CANVAS_WIDTH - ROAD_WIDTH) / 2;
const LANE_WIDTH = ROAD_WIDTH / 3;
const LANES = [
    ROAD_X + LANE_WIDTH / 2,
    ROAD_X + LANE_WIDTH + LANE_WIDTH / 2,
    ROAD_X + LANE_WIDTH * 2 + LANE_WIDTH / 2
];

// Car database with stats
const CAR_DATABASE = {
    redRacer: {
        id: 'redRacer',
        name: 'Red Racer',
        price: 0,
        color: '#ff4444',
        secondaryColor: '#cc0000',
        speed: 1.0,
        handling: 1.0,
        acceleration: 1.0,
        unlocked: true
    },
    blueThunder: {
        id: 'blueThunder',
        name: 'Blue Thunder',
        price: 500,
        color: '#4444ff',
        secondaryColor: '#0000cc',
        speed: 1.1,
        handling: 1.2,
        acceleration: 1.0,
        unlocked: false
    },
    greenMachine: {
        id: 'greenMachine',
        name: 'Green Machine',
        price: 800,
        color: '#44ff44',
        secondaryColor: '#00cc00',
        speed: 1.2,
        handling: 1.0,
        acceleration: 1.1,
        unlocked: false
    },
    goldenBeast: {
        id: 'goldenBeast',
        name: 'Golden Beast',
        price: 1500,
        color: '#ffd700',
        secondaryColor: '#ffaa00',
        speed: 1.3,
        handling: 1.1,
        acceleration: 1.2,
        unlocked: false
    },
    purpleMonster: {
        id: 'purpleMonster',
        name: 'Purple Monster',
        price: 2000,
        color: '#aa44ff',
        secondaryColor: '#6600cc',
        speed: 1.4,
        handling: 1.2,
        acceleration: 1.3,
        unlocked: false
    },
    silverBullet: {
        id: 'silverBullet',
        name: 'Silver Bullet',
        price: 3000,
        color: '#c0c0c0',
        secondaryColor: '#808080',
        speed: 1.5,
        handling: 1.3,
        acceleration: 1.4,
        unlocked: false
    },
    blackPhantom: {
        id: 'blackPhantom',
        name: 'Black Phantom',
        price: 5000,
        color: '#1a1a1a',
        secondaryColor: '#000000',
        speed: 1.7,
        handling: 1.5,
        acceleration: 1.6,
        unlocked: false
    },
    rainbowDream: {
        id: 'rainbowDream',
        name: 'Rainbow Dream',
        price: 10000,
        color: 'rainbow',
        secondaryColor: 'rainbow',
        speed: 2.0,
        handling: 2.0,
        acceleration: 2.0,
        unlocked: false
    }
};

// Player data (will be loaded from localStorage)
let playerData = {
    totalCoins: 0,
    currentCar: 'redRacer',
    unlockedCars: ['redRacer'],
    records: {
        bestScore: 0,
        bestDistance: 0,
        maxSpeed: 0,
        totalCoins: 0,
        totalCarsDodged: 0,
        gamesPlayed: 0
    },
    achievements: []
};

// Game state
const game = {
    isRunning: false,
    isPaused: false,
    mode: 'classic', // classic, police, time

    // Stats
    score: 0,
    distance: 0,
    coinsCollected: 0,
    speed: 5,
    maxSpeed: 5,
    baseSpeed: 5,
    speedIncrement: 0.001,

    // Player car
    playerCar: {
        width: 50,
        height: 90,
        x: LANES[1],
        y: CANVAS_HEIGHT - 150,
        lane: 1,
        targetX: LANES[1]
    },

    // Boost system
    boostActive: false,
    boostDuration: 0,
    boostCooldown: 0,
    maxBoostDuration: 100,
    boostCooldownTime: 200,

    // Objects
    cars: [],
    coins: [],
    roadLines: [],
    policeCars: [],

    // Spawning
    carSpawnTimer: 0,
    carSpawnInterval: 100,
    coinSpawnTimer: 0,
    coinSpawnInterval: 150,
    policeSpawnTimer: 0,

    // Mode specific
    timeRemaining: 60,
    policeChaseActive: false,

    // Session stats
    carsAvoided: 0,
    sessionAchievements: []
};

// Initialize road lines
for (let i = 0; i < 10; i++) {
    game.roadLines.push({ y: i * 100 - 50 });
}

// Achievements database
const ACHIEVEMENTS = {
    firstRide: {
        id: 'firstRide',
        name: '🚗 First Ride',
        description: 'Complete your first race',
        icon: '🚗',
        condition: () => playerData.records.gamesPlayed >= 1,
        unlocked: false
    },
    coinCollector: {
        id: 'coinCollector',
        name: '💰 Coin Collector',
        description: 'Collect 100 coins total',
        icon: '💰',
        condition: () => playerData.records.totalCoins >= 100,
        unlocked: false
    },
    speedDemon: {
        id: 'speedDemon',
        name: '⚡ Speed Demon',
        description: 'Reach speed 200',
        icon: '⚡',
        condition: () => playerData.records.maxSpeed >= 200,
        unlocked: false
    },
    longDistance: {
        id: 'longDistance',
        name: '🛣️ Long Distance',
        description: 'Travel 1000m in one game',
        icon: '🛣️',
        condition: () => playerData.records.bestDistance >= 1000,
        unlocked: false
    },
    dodgeMaster: {
        id: 'dodgeMaster',
        name: '🎯 Dodge Master',
        description: 'Dodge 50 cars total',
        icon: '🎯',
        condition: () => playerData.records.totalCarsDodged >= 50,
        unlocked: false
    },
    millionaire: {
        id: 'millionaire',
        name: '💎 Millionaire',
        description: 'Collect 1000 coins total',
        icon: '💎',
        condition: () => playerData.records.totalCoins >= 1000,
        unlocked: false
    },
    carCollector: {
        id: 'carCollector',
        name: '🚙 Car Collector',
        description: 'Unlock 5 cars',
        icon: '🚙',
        condition: () => playerData.unlockedCars.length >= 5,
        unlocked: false
    },
    legendary: {
        id: 'legendary',
        name: '👑 Legendary Driver',
        description: 'Unlock all cars',
        icon: '👑',
        condition: () => playerData.unlockedCars.length === Object.keys(CAR_DATABASE).length,
        unlocked: false
    }
};

// ===== AUDIO SYSTEM =====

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

const createSound = (frequency, duration, type = 'sine', volume = 0.12) => {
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

const sounds = {
    coin: () => createSound(800, 0.1, 'sine', 0.1),
    crash: () => createSound(150, 0.3, 'sawtooth', 0.12),
    boost: () => {
        createSound(400, 0.1, 'square', 0.08);
        setTimeout(() => createSound(600, 0.15, 'square', 0.08), 50);
    },
    achievement: () => {
        for (let i = 0; i < 3; i++) {
            setTimeout(() => createSound(500 + i * 200, 0.1, 'sine', 0.08), i * 50);
        }
    },
    police: () => {
        createSound(600, 0.2, 'square', 0.1);
        setTimeout(() => createSound(400, 0.2, 'square', 0.1), 200);
    }
};

// ===== LOCAL STORAGE =====

const savePlayerData = () => {
    localStorage.setItem('carRacePlayerData', JSON.stringify(playerData));
};

const loadPlayerData = () => {
    const saved = localStorage.getItem('carRacePlayerData');
    if (saved) {
        const loaded = JSON.parse(saved);
        playerData = { ...playerData, ...loaded };

        // Update car unlocks in database
        playerData.unlockedCars.forEach(carId => {
            if (CAR_DATABASE[carId]) {
                CAR_DATABASE[carId].unlocked = true;
            }
        });
    }
    updateMenuStats();
};

// ===== DRAWING FUNCTIONS =====

// Draw road
const drawRoad = () => {
    // Grass
    ctx.fillStyle = '#2d5016';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Road
    const gradient = ctx.createLinearGradient(ROAD_X, 0, ROAD_X + ROAD_WIDTH, 0);
    gradient.addColorStop(0, '#3a3a3a');
    gradient.addColorStop(0.5, '#4a4a4a');
    gradient.addColorStop(1, '#3a3a3a');
    ctx.fillStyle = gradient;
    ctx.fillRect(ROAD_X, 0, ROAD_WIDTH, CANVAS_HEIGHT);

    // Road edges
    ctx.fillStyle = '#fff';
    ctx.fillRect(ROAD_X - 5, 0, 5, CANVAS_HEIGHT);
    ctx.fillRect(ROAD_X + ROAD_WIDTH, 0, 5, CANVAS_HEIGHT);

    // Lane lines
    ctx.fillStyle = '#fff';
    game.roadLines.forEach(line => {
        ctx.fillRect(ROAD_X + LANE_WIDTH, line.y, 3, 50);
        ctx.fillRect(ROAD_X + LANE_WIDTH * 2, line.y, 3, 50);
    });
};

// ===== DRAWING FUNCTIONS ===== qismidagi drawCar funksiyasidan oldin qo'shamiz:

// Helper function to draw car on any canvas context
const drawCarOnContext = (context, x, y, width, height, color, secondaryColor, isPlayer = false) => {
    context.save();
    
    // Shadow
    context.fillStyle = 'rgba(0, 0, 0, 0.4)';
    context.beginPath();
    context.ellipse(x, y + height / 2 + 5, width / 2, height / 4, 0, 0, Math.PI * 2);
    context.fill();
    
    // Handle rainbow color
    if (color === 'rainbow') {
        const time = Date.now() * 0.001;
        const hue = (time * 50) % 360;
        color = `hsl(${hue}, 100%, 50%)`;
        secondaryColor = `hsl(${(hue + 30) % 360}, 100%, 40%)`;
    }
    
    // Car body main
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x - width / 2, y - height / 2, width, height, 8);
    context.fill();
    
    // Car roof/windshield area
    context.fillStyle = secondaryColor;
    context.beginPath();
    context.roundRect(x - width / 2 + 5, y - height / 2 + 15, width - 10, 30, 5);
    context.fill();
    
    // Windows
    context.fillStyle = 'rgba(100, 150, 255, 0.6)';
    context.fillRect(x - width / 2 + 8, y - height / 2 + 18, width - 16, 24);
    
    // Window separator
    context.fillStyle = secondaryColor;
    context.fillRect(x - 2, y - height / 2 + 18, 4, 24);
    
    // Headlights/Taillights
    if (isPlayer) {
        // Headlights (bottom)
        context.fillStyle = '#ffff00';
        context.beginPath();
        context.ellipse(x - width / 4, y + height / 2 - 8, 6, 4, 0, 0, Math.PI * 2);
        context.fill();
        context.beginPath();
        context.ellipse(x + width / 4, y + height / 2 - 8, 6, 4, 0, 0, Math.PI * 2);
        context.fill();
    } else {
        // Taillights (top for enemy cars)
        context.fillStyle = '#ff0000';
        context.fillRect(x - width / 2 + 5, y - height / 2 + 5, 10, 5);
        context.fillRect(x + width / 2 - 15, y - height / 2 + 5, 10, 5);
    }
    
    // Wheels
    context.fillStyle = '#000';
    // Front wheels
    context.fillRect(x - width / 2 - 4, y - height / 2 + 10, 5, 16);
    context.fillRect(x + width / 2 - 1, y - height / 2 + 10, 5, 16);
    // Back wheels
    context.fillRect(x - width / 2 - 4, y + height / 2 - 26, 5, 16);
    context.fillRect(x + width / 2 - 1, y + height / 2 - 26, 5, 16);
    
    // Wheel highlights
    context.fillStyle = '#333';
    context.fillRect(x - width / 2 - 3, y - height / 2 + 12, 2, 12);
    context.fillRect(x + width / 2, y - height / 2 + 12, 2, 12);
    context.fillRect(x - width / 2 - 3, y + height / 2 - 24, 2, 12);
    context.fillRect(x + width / 2, y + height / 2 - 24, 2, 12);
    
    // Car body highlight
    const highlightGradient = context.createLinearGradient(
        x - width / 2, y - height / 2,
        x + width / 2, y
    );
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
    highlightGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    context.fillStyle = highlightGradient;
    context.fillRect(x - width / 2, y - height / 2, width / 2, height);
    
    // Boost flames for player
    if (isPlayer && game.boostActive) {
        context.save();
        context.globalAlpha = 0.7;
        for (let i = 0; i < 3; i++) {
            const gradient = context.createLinearGradient(
                x, y + height / 2,
                x, y + height / 2 + 30 + i * 10
            );
            gradient.addColorStop(0, '#ff4400');
            gradient.addColorStop(0.5, '#ffaa00');
            gradient.addColorStop(1, 'rgba(255, 170, 0, 0)');
            
            context.fillStyle = gradient;
            context.beginPath();
            context.moveTo(x - width / 4, y + height / 2);
            context.lineTo(x - width / 4 - 5, y + height / 2 + 25 + i * 8);
            context.lineTo(x - width / 4 + 5, y + height / 2 + 25 + i * 8);
            context.closePath();
            context.fill();
            
            context.beginPath();
            context.moveTo(x + width / 4, y + height / 2);
            context.lineTo(x + width / 4 - 5, y + height / 2 + 25 + i * 8);
            context.lineTo(x + width / 4 + 5, y + height / 2 + 25 + i * 8);
            context.closePath();
            context.fill();
        }
        context.restore();
    }
    
    context.restore();
};

// Endi drawCar funksiyasini yangilaymiz (mavjud funksiyani almashtiring):
const drawCar = (x, y, width, height, color, secondaryColor, isPlayer = false) => {
    drawCarOnContext(ctx, x, y, width, height, color, secondaryColor, isPlayer);
};

// Draw police car
const drawPoliceCar = (x, y, width, height) => {
    // Base car
    drawCar(x, y, width, height, '#000000', '#1a1a1a', false);

    // Police lights
    const time = Date.now() * 0.01;
    const blinkLeft = Math.sin(time) > 0;

    ctx.fillStyle = blinkLeft ? '#ff0000' : '#0000ff';
    ctx.beginPath();
    ctx.arc(x - width / 4, y - height / 2 + 10, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = blinkLeft ? '#0000ff' : '#ff0000';
    ctx.beginPath();
    ctx.arc(x + width / 4, y - height / 2 + 10, 4, 0, Math.PI * 2);
    ctx.fill();

    // Police text
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 8px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('POLICE', x, y);
};

// Draw player car
const drawPlayerCar = () => {
    const car = CAR_DATABASE[playerData.currentCar];
    drawCar(
        game.playerCar.x,
        game.playerCar.y,
        game.playerCar.width,
        game.playerCar.height,
        car.color,
        car.secondaryColor,
        true
    );
};

// Draw coin
const drawCoin = (x, y, radius) => {
    const time = Date.now() * 0.005;
    const scale = 1 + Math.sin(time) * 0.1;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.arc(2, 2, radius, 0, Math.PI * 2);
    ctx.fill();

    // Coin body
    const gradient = ctx.createRadialGradient(-2, -2, 0, 0, 0, radius);
    gradient.addColorStop(0, '#ffed4e');
    gradient.addColorStop(0.5, '#ffd700');
    gradient.addColorStop(1, '#ff8800');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Coin border
    ctx.strokeStyle = '#cc6600';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Coin shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.arc(-4, -4, radius / 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// ===== GAME LOGIC =====

// Update road
const updateRoad = () => {
    game.roadLines.forEach(line => {
        line.y += game.speed;
        if (line.y > CANVAS_HEIGHT) {
            line.y = -50;
        }
    });
};

// Update player car
const updatePlayerCar = () => {
    if (Math.abs(game.playerCar.x - game.playerCar.targetX) > 1) {
        const diff = game.playerCar.targetX - game.playerCar.x;
        const car = CAR_DATABASE[playerData.currentCar];
        game.playerCar.x += diff * 0.15 * car.handling;
    } else {
        game.playerCar.x = game.playerCar.targetX;
    }
};

// Move player
const movePlayer = (direction) => {
    if (direction === 'left' && game.playerCar.lane > 0) {
        game.playerCar.lane--;
        game.playerCar.targetX = LANES[game.playerCar.lane];
    } else if (direction === 'right' && game.playerCar.lane < 2) {
        game.playerCar.lane++;
        game.playerCar.targetX = LANES[game.playerCar.lane];
    }
};

// Spawn enemy car
const spawnCar = () => {
    const lane = Math.floor(Math.random() * 3);
    const colors = [
        { main: '#3498db', secondary: '#2980b9' },
        { main: '#2ecc71', secondary: '#27ae60' },
        { main: '#f39c12', secondary: '#e67e22' },
        { main: '#9b59b6', secondary: '#8e44ad' },
        { main: '#e74c3c', secondary: '#c0392b' }
    ];
    const colorPair = colors[Math.floor(Math.random() * colors.length)];

    game.cars.push({
        x: LANES[lane],
        y: -50,
        width: 50,
        height: 90,
        color: colorPair.main,
        secondaryColor: colorPair.secondary,
        speed: game.baseSpeed + Math.random() * 2
    });
};

// Spawn police car
const spawnPoliceCar = () => {
    const lane = Math.floor(Math.random() * 3);
    game.policeCars.push({
        x: LANES[lane],
        y: -50,
        width: 50,
        height: 90,
        speed: game.baseSpeed + 3
    });
};

// Update cars
const updateCars = () => {
    // Spawn normal cars
    game.carSpawnTimer++;
    if (game.carSpawnTimer > game.carSpawnInterval) {
        spawnCar();
        game.carSpawnTimer = 0;
        game.carSpawnInterval = Math.max(40, 100 - game.distance / 50);
    }

    // Spawn police cars in police mode
    if (game.mode === 'police') {
        game.policeSpawnTimer++;
        if (game.policeSpawnTimer > 150) {
            spawnPoliceCar();
            game.policeSpawnTimer = 0;
            if (!game.policeChaseActive) {
                game.policeChaseActive = true;
                document.getElementById('policeWarning').classList.remove('hidden');
                sounds.police();
                setTimeout(() => {
                    document.getElementById('policeWarning').classList.add('hidden');
                }, 2000);
            }
        }
    }

    // Update normal cars
    for (let i = game.cars.length - 1; i >= 0; i--) {
        const car = game.cars[i];
        car.y += game.speed;

        if (car.y > CANVAS_HEIGHT + 50) {
            game.cars.splice(i, 1);
            game.carsAvoided++;
            game.score += 10;
            continue;
        }

        if (checkCollision(game.playerCar, car)) {
            gameOver();
        }
    }

    // Update police cars
    for (let i = game.policeCars.length - 1; i >= 0; i--) {
        const car = game.policeCars[i];
        car.y += game.speed;

        if (car.y > CANVAS_HEIGHT + 50) {
            game.policeCars.splice(i, 1);
            game.carsAvoided++;
            game.score += 20; // Double points for dodging police
            continue;
        }

        if (checkCollision(game.playerCar, car)) {
            gameOver();
        }
    }
};

// Spawn coin
const spawnCoin = () => {
    const lane = Math.floor(Math.random() * 3);
    game.coins.push({
        x: LANES[lane],
        y: -20,
        radius: 15,
        collected: false
    });
};

// Update coins
const updateCoins = () => {
    game.coinSpawnTimer++;
    if (game.coinSpawnTimer > game.coinSpawnInterval) {
        spawnCoin();
        game.coinSpawnTimer = 0;
    }

    for (let i = game.coins.length - 1; i >= 0; i--) {
        const coin = game.coins[i];
        coin.y += game.speed;

        if (coin.y > CANVAS_HEIGHT + 50) {
            game.coins.splice(i, 1);
            continue;
        }

        if (!coin.collected && checkCoinCollision(game.playerCar, coin)) {
            coin.collected = true;
            game.coinsCollected++;

            // Coin multiplier based on mode
            let coinValue = 50;
            if (game.mode === 'police') coinValue *= 2;
            if (game.mode === 'time') coinValue *= 1.5;

            game.score += Math.floor(coinValue);
            sounds.coin();
            createCoinParticles(coin.x, coin.y);
            game.coins.splice(i, 1);
        }
    }
};

// Boost system
const activateBoost = () => {
    if (game.boostCooldown > 0 || game.boostActive) return;

    initAudioContext();
    game.boostActive = true;
    game.boostDuration = game.maxBoostDuration;
    sounds.boost();

    document.getElementById('boostIndicator').classList.remove('hidden');
};

const updateBoost = () => {
    if (game.boostActive) {
        game.boostDuration--;
        const car = CAR_DATABASE[playerData.currentCar];
        game.speed = game.baseSpeed * 2 * car.acceleration;

        const percentage = (game.boostDuration / game.maxBoostDuration) * 100;
        document.getElementById('boostFill').style.width = percentage + '%';

        if (game.boostDuration <= 0) {
            game.boostActive = false;
            game.boostCooldown = game.boostCooldownTime;
            game.speed = game.baseSpeed;
            document.getElementById('boostIndicator').classList.add('hidden');
        }
    }

    if (game.boostCooldown > 0) {
        game.boostCooldown--;
    }
};

// Update time trial mode
const updateTimeMode = () => {
    if (game.mode === 'time') {
        game.timeRemaining -= 1 / 60; // Decrease by frame
        document.getElementById('timeValue').textContent = Math.ceil(game.timeRemaining);

        if (game.timeRemaining <= 0) {
            gameOver();
        }
    }
};

// Collision detection
const checkCollision = (player, car) => {
    const px = player.x;
    const py = player.y;
    const pw = player.width * 0.8; // Slightly smaller hitbox
    const ph = player.height * 0.8;

    const cx = car.x;
    const cy = car.y;
    const cw = car.width * 0.8;
    const ch = car.height * 0.8;

    return (
        Math.abs(px - cx) < (pw + cw) / 2 &&
        Math.abs(py - cy) < (ph + ch) / 2
    );
};

const checkCoinCollision = (player, coin) => {
    const distance = Math.sqrt(
        Math.pow(player.x - coin.x, 2) +
        Math.pow(player.y - coin.y, 2)
    );
    return distance < (player.width / 2 + coin.radius);
};

// Create particles
const createCoinParticles = (x, y) => {
    const container = document.getElementById('particles');
    for (let i = 0; i < 8; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = x + 'px';
        particle.style.top = y + 'px';
        container.appendChild(particle);

        setTimeout(() => particle.remove(), 1000);
    }
};

// Update game
const updateGame = () => {
    if (!game.isRunning || game.isPaused) return;

    game.distance += game.speed / 10;

    const car = CAR_DATABASE[playerData.currentCar];
    game.baseSpeed = 5 + game.distance * game.speedIncrement * car.speed;
    if (!game.boostActive) {
        game.speed = game.baseSpeed;
    }

    if (game.speed > game.maxSpeed) {
        game.maxSpeed = game.speed;
    }

    updateRoad();
    updatePlayerCar();
    updateCars();
    updateCoins();
    updateBoost();
    updateTimeMode();
    updateUI();
    checkAchievements();
};
// Draw game
const drawGame = () => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawRoad();

    // Draw coins
    game.coins.forEach(coin => {
        if (!coin.collected) {
            drawCoin(coin.x, coin.y, coin.radius);
        }
    });

    // Draw cars
    game.cars.forEach(car => {
        drawCar(car.x, car.y, car.width, car.height, car.color, car.secondaryColor, false);
    });

    // Draw police cars
    game.policeCars.forEach(car => {
        drawPoliceCar(car.x, car.y, car.width, car.height);
    });

    drawPlayerCar();
};
// Update UI
const updateUI = () => {
    document.getElementById('score').textContent = Math.floor(game.score);
    document.getElementById('distance').textContent = Math.floor(game.distance) + 'm';
    document.getElementById('coins').textContent = game.coinsCollected;
    document.getElementById('speed').textContent = Math.floor(game.speed * 20);
};
// Check achievements
const checkAchievements = () => {
    Object.values(ACHIEVEMENTS).forEach(achievement => {
        if (!playerData.achievements.includes(achievement.id) && achievement.condition()) {
            playerData.achievements.push(achievement.id);
            game.sessionAchievements.push(achievement);
            sounds.achievement();
        }
    });
};
// Game loop
let lastTime = 0;
const gameLoop = (timestamp) => {
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;
    updateGame();
    drawGame();

    requestAnimationFrame(gameLoop);
};
// ===== MENU FUNCTIONS =====
const updateMenuStats = () => {
    document.getElementById('totalCoins').textContent = playerData.totalCoins;
    document.getElementById('totalRaces').textContent = playerData.records.gamesPlayed;
    document.getElementById('totalCars').textContent = playerData.unlockedCars.length;
};
const showModeSelect = () => {
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('modeSelect').classList.remove('hidden');
};
const selectMode = (mode) => {
    game.mode = mode;
    document.getElementById('modeSelect').classList.add('hidden');
    document.getElementById('gameScreen').classList.remove('hidden');
    // Set mode indicator
    const modeNames = {
        classic: '🏁 Classic Race',
        police: '🚓 Police Chase',
        time: '⏱️ Time Trial'
    };
    document.getElementById('modeIndicator').textContent = modeNames[mode];

    // Show time display for time mode
    if (mode === 'time') {
        document.getElementById('timeDisplay').classList.remove('hidden');
    } else {
        document.getElementById('timeDisplay').classList.add('hidden');
    }

    startGameplay();
};
const startGameplay = () => {
    initAudioContext();
    // Reset game state
    game.isRunning = true;
    game.isPaused = false;
    game.score = 0;
    game.distance = 0;
    game.coinsCollected = 0;
    game.speed = 5;
    game.maxSpeed = 5;
    game.baseSpeed = 5;
    game.carsAvoided = 0;
    game.sessionAchievements = [];

    game.boostActive = false;
    game.boostDuration = 0;
    game.boostCooldown = 0;

    game.cars = [];
    game.coins = [];
    game.policeCars = [];
    game.carSpawnTimer = 0;
    game.coinSpawnTimer = 0;
    game.policeSpawnTimer = 0;
    game.policeChaseActive = false;

    game.timeRemaining = 60;

    game.playerCar.lane = 1;
    game.playerCar.x = LANES[1];
    game.playerCar.targetX = LANES[1];

    updateUI();
};
const pauseGame = () => {
    game.isPaused = true;
    document.getElementById('pauseMenu').classList.remove('hidden');
};
const resumeGame = () => {
    game.isPaused = false;
    document.getElementById('pauseMenu').classList.add('hidden');
};
const restartFromPause = () => {
    document.getElementById('pauseMenu').classList.add('hidden');
    startGameplay();
};
const quitToMenu = () => {
    game.isRunning = false;
    document.getElementById('pauseMenu').classList.add('hidden');
    document.getElementById('gameScreen').classList.add('hidden');
    backToMenu();
};
const gameOver = () => {
    game.isRunning = false;
    sounds.crash();
    // Calculate rewards
    let coinsEarned = game.coinsCollected;
    if (game.mode === 'police') coinsEarned *= 2;
    if (game.mode === 'time') coinsEarned = Math.floor(coinsEarned * 1.5);

    playerData.totalCoins += coinsEarned;

    // Update records
    let newRecords = [];

    if (game.score > playerData.records.bestScore) {
        playerData.records.bestScore = Math.floor(game.score);
        newRecords.push('🏆 New Best Score!');
    }
    if (game.distance > playerData.records.bestDistance) {
        playerData.records.bestDistance = Math.floor(game.distance);
        newRecords.push('🛣️ New Best Distance!');
    }
    if (game.maxSpeed > playerData.records.maxSpeed) {
        playerData.records.maxSpeed = Math.floor(game.maxSpeed * 20);
        newRecords.push('⚡ New Max Speed!');
    }

    playerData.records.totalCoins += coinsEarned;
    playerData.records.totalCarsDodged += game.carsAvoided;
    playerData.records.gamesPlayed++;

    savePlayerData();
    updateMenuStats();

    // Show game over screen
    document.getElementById('finalScore').textContent = Math.floor(game.score);
    document.getElementById('finalDistance').textContent = Math.floor(game.distance) + 'm';
    document.getElementById('finalCoins').textContent = game.coinsCollected;
    document.getElementById('maxSpeed').textContent = Math.floor(game.maxSpeed * 20);
    document.getElementById('coinsEarned').textContent = '+' + coinsEarned + ' 🪙';

    // Show new records
    const newRecordsDiv = document.getElementById('newRecords');
    newRecordsDiv.innerHTML = '';
    if (newRecords.length > 0) {
        newRecords.forEach(record => {
            const div = document.createElement('div');
            div.className = 'new-record';
            div.textContent = record;
            newRecordsDiv.appendChild(div);
        });
    }

    // Show new achievements
    const newAchievementsDiv = document.getElementById('newAchievements');
    newAchievementsDiv.innerHTML = '';
    if (game.sessionAchievements.length > 0) {
        newAchievementsDiv.innerHTML = '<h3 style="margin-bottom: 15px;">🏆 New Achievements!</h3>';
        game.sessionAchievements.forEach(achievement => {
            const div = document.createElement('div');
            div.className = 'new-achievement';
            div.textContent = achievement.icon + ' ' + achievement.name;
            newAchievementsDiv.appendChild(div);
        });
    }

    setTimeout(() => {
        document.getElementById('gameOver').classList.remove('hidden');
    }, 500);
};
const restartGame = () => {
    document.getElementById('gameOver').classList.add('hidden');
    startGameplay();
};
const backToMenu = () => {
    document.getElementById('gameOver').classList.add('hidden');
    document.getElementById('gameScreen').classList.add('hidden');
    document.getElementById('modeSelect').classList.add('hidden');
    document.getElementById('garage').classList.add('hidden');
    document.getElementById('shop').classList.add('hidden');
    document.getElementById('records').classList.add('hidden');
    document.getElementById('mainMenu').classList.remove('hidden');
    updateMenuStats();
};
// ===== GARAGE FUNCTIONS =====
const showGarage = () => {
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('garage').classList.remove('hidden');
    renderGarage();
};
const renderGarage = () => {
    const currentCar = CAR_DATABASE[playerData.currentCar];
    // Update current car display
    document.getElementById('currentCarName').textContent = currentCar.name;
    renderCarPreview('currentCarPreview', currentCar, true);

    const statsHTML = `
    <div class="car-stat">⚡ Speed: ${(currentCar.speed * 100).toFixed(0)}%</div>
    <div class="car-stat">🎯 Handling: ${(currentCar.handling * 100).toFixed(0)}%</div>
    <div class="car-stat">🚀 Acceleration: ${(currentCar.acceleration * 100).toFixed(0)}%</div>
`;
    document.getElementById('currentCarStats').innerHTML = statsHTML;

    // Render car grid
    const grid = document.getElementById('garageGrid');
    grid.innerHTML = '';

    Object.values(CAR_DATABASE).forEach(car => {
        if (car.unlocked) {
            const card = createCarCard(car, true);
            grid.appendChild(card);
        }
    });
};
const createCarCard = (car, isGarage = false) => {
    const card = document.createElement('div');
    card.className = 'car-card';
    if (car.id === playerData.currentCar) card.classList.add('selected');
    if (!car.unlocked) card.classList.add('locked');
    const preview = document.createElement('div');
    preview.className = 'car-preview';
    renderCarPreview(preview, car);

    const info = document.createElement('div');
    info.className = 'car-info';

    info.innerHTML = `
    <div class="car-card-name">${car.name}</div>
    ${car.unlocked ? '' : `<div class="locked-badge">🔒</div>`}
    ${car.id === playerData.currentCar ? '<div class="selected-badge">✓ Selected</div>' : ''}
    <div class="car-stats">
        <div>⚡ Speed: ${(car.speed * 100).toFixed(0)}%</div>
        <div>🎯 Handling: ${(car.handling * 100).toFixed(0)}%</div>
    </div>
`;

    if (isGarage && car.unlocked && car.id !== playerData.currentCar) {
        const selectBtn = document.createElement('button');
        selectBtn.className = 'buy-btn select-btn';
        selectBtn.textContent = 'Select';
        selectBtn.onclick = () => selectCar(car.id);
        info.appendChild(selectBtn);
    }

    if (!isGarage && !car.unlocked) {
        info.innerHTML += `<div class="car-price">🪙 ${car.price}</div>`;
        const buyBtn = document.createElement('button');
        buyBtn.className = 'buy-btn';
        buyBtn.textContent = 'Buy';
        buyBtn.disabled = playerData.totalCoins < car.price;
        buyBtn.onclick = () => buyCar(car.id);
        info.appendChild(buyBtn);
    }

    card.appendChild(preview);
    card.appendChild(info);

    return card;
};
// ===== GARAGE FUNCTIONS ===== qismidagi renderCarPreview funksiyasini almashtiring:

const renderCarPreview = (container, car, large = false) => {
    if (typeof container === 'string') {
        container = document.getElementById(container);
    }
    
    const canvas = document.createElement('canvas');
    canvas.width = large ? 120 : 80;
    canvas.height = large ? 200 : 140;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    const previewCtx = canvas.getContext('2d');
    
    // Clear canvas
    previewCtx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw car using the helper function
    drawCarOnContext(
        previewCtx,
        canvas.width / 2,
        canvas.height / 2,
        large ? 60 : 50,
        large ? 108 : 90,
        car.color,
        car.secondaryColor,
        true
    );
    
    container.innerHTML = '';
    container.appendChild(canvas);
};
const selectCar = (carId) => {
    playerData.currentCar = carId;
    savePlayerData();
    renderGarage();
};
// ===== SHOP FUNCTIONS =====
const showShop = () => {
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('shop').classList.remove('hidden');
    renderShop();
};
const renderShop = () => {
    document.getElementById('shopCoins').textContent = playerData.totalCoins;
    const grid = document.getElementById('shopGrid');
    grid.innerHTML = '';

    Object.values(CAR_DATABASE).forEach(car => {
        if (!car.unlocked) {
            const card = createCarCard(car, false);
            grid.appendChild(card);
        }
    });

    if (grid.children.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; padding: 40px; color: rgba(255,255,255,0.7);">🎉 You own all cars!</p>';
    }
};
const buyCar = (carId) => {
    const car = CAR_DATABASE[carId];
    if (playerData.totalCoins >= car.price) {
        playerData.totalCoins -= car.price;
        playerData.unlockedCars.push(carId);
        car.unlocked = true;

        savePlayerData();
        updateMenuStats();
        renderShop();

        sounds.achievement();
    }
};
// ===== RECORDS FUNCTIONS =====
const showRecords = () => {
    document.getElementById('mainMenu').classList.add('hidden');
    document.getElementById('records').classList.remove('hidden');
    renderRecords();
};
const renderRecords = () => {
    document.getElementById('bestScore').textContent = playerData.records.bestScore;
    document.getElementById('bestDistance').textContent = playerData.records.bestDistance + 'm';
    document.getElementById('totalCoinsRecord').textContent = playerData.records.totalCoins;
    document.getElementById('maxSpeedRecord').textContent = playerData.records.maxSpeed;
    document.getElementById('totalCarsDodged').textContent = playerData.records.totalCarsDodged;
    document.getElementById('gamesPlayed').textContent = playerData.records.gamesPlayed;
    renderAchievements();
};
const renderAchievements = () => {
    const list = document.getElementById('achievementsList');
    list.innerHTML = '';
    Object.values(ACHIEVEMENTS).forEach(achievement => {
        const unlocked = playerData.achievements.includes(achievement.id);

        const item = document.createElement('div');
        item.className = 'achievement-item' + (unlocked ? ' unlocked' : ' locked');

        item.innerHTML = `
        <div class="achievement-icon">${achievement.icon}</div>
        <div class="achievement-info">
            <div class="achievement-name">${achievement.name}</div>
            <div class="achievement-desc">${achievement.description}</div>
            ${unlocked ? '<div class="achievement-status">✓ Unlocked</div>' : ''}
        </div>
    `;

        list.appendChild(item);
    });
};
const showRecordsTab = (tab) => {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.add('hidden'));
    event.target.classList.add('active');

    if (tab === 'stats') {
        document.getElementById('statsTab').classList.remove('hidden');
    } else {
        document.getElementById('achievementsTab').classList.remove('hidden');
    }
};
// ===== CONTROLS =====
document.addEventListener('keydown', (e) => {
    if (!game.isRunning || game.isPaused) return;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        movePlayer('left');
    }
    if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        movePlayer('right');
    }
    if (e.code === 'Space') {
        e.preventDefault();
        activateBoost();
    }
});
// Touch controls
let touchStartX = 0;
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    touchStartX = e.touches[0].clientX;
});
canvas.addEventListener('touchend', (e) => {
    e.preventDefault();
    if (!game.isRunning || game.isPaused) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchEndX - touchStartX;

    if (Math.abs(diff) > 30) {
        if (diff > 0) {
            movePlayer('right');
        } else {
            movePlayer('left');
        }
    }
});
canvas.addEventListener('click', (e) => {
    if (game.isRunning && !game.isPaused) {
        activateBoost();
    }
});
const goHome = () => {
    window.location.href = '../index.html';
};
// ===== INITIALIZATION =====
loadPlayerData();
gameLoop(0);
