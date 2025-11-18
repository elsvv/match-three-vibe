/**
 * Match-3 Game
 * Smooth Canvas Animations & Logic
 */

/**
 * Match-3 Game
 * Smooth Canvas Animations & Logic
 */

/**
 * Match-3 Game
 * Smooth Canvas Animations & Logic
 */

// --- Configuration ---
const CONFIG = {
    gridSize: 8,
    gemTypes: 6,
    // Special Types
    bombRadiusType: 99, // 3x3
    bombRowType: 98,    // Horizontal
    bombColType: 97,    // Vertical
    
    animSpeed: 0.2, // seconds for swap
    gravitySpeed: 0.4, // seconds for fall
    colors: [
        '#FF0055', // Neon Red
        '#39FF14', // Neon Green
        '#00FFFF', // Neon Blue
        '#EAFF00', // Neon Yellow
        '#BC13FE', // Neon Purple
        '#FF5E00'  // Neon Orange
    ],
    planeInterval: 15000, // 15s
    planeDuration: 3000   // 3s
};

// --- State ---
const state = {
    grid: [], // 8x8 array
    selectedGem: null,
    score: 0,
    isAnimating: false,
    width: 0,
    height: 0,
    gemSize: 0,
    offsetX: 0,
    offsetY: 0,
    animations: [], // Active animations
    particles: [],   // Visual particles
    plane: null,     // {x, y, active, startTime}
    lastPlaneTime: 0,
    musicStarted: false
};

// --- Sound Manager (Web Audio API) ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
const Sound = {
    playTone: (freq, type, duration, vol = 0.1) => {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(vol, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    },
    swap: () => Sound.playTone(800, 'square', 0.05, 0.05), // Digital blip
    match: () => {
        Sound.playTone(1200, 'sawtooth', 0.1, 0.05);
        setTimeout(() => Sound.playTone(1800, 'sawtooth', 0.2, 0.05), 50);
    },
    bomb: () => {
        // Deep bass kick
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    },
    plane: () => {
        // Jet engine drone
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(50, audioCtx.currentTime);
        osc.frequency.linearRampToValueAtTime(100, audioCtx.currentTime + 3);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 3);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 3);
    },
    atomic: () => {
        // White noise blast
        const bufferSize = audioCtx.sampleRate * 2;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = audioCtx.createBufferSource();
        noise.buffer = buffer;
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.8, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 2);
        noise.connect(gain);
        gain.connect(audioCtx.destination);
        noise.start();
    },
    startTechno: () => {
        if (state.musicStarted) return;
        state.musicStarted = true;
        if (audioCtx.state === 'suspended') audioCtx.resume();

        let step = 0;
        const bpm = 135;
        const stepTime = (60 / bpm) / 4; // 16th notes

        setInterval(() => {
            const time = audioCtx.currentTime;
            
            // Kick (4/4)
            if (step % 4 === 0) {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.frequency.setValueAtTime(150, time);
                osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
                gain.gain.setValueAtTime(0.7, time);
                gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(time);
                osc.stop(time + 0.5);
            }

            // Hi-hat (Off-beat)
            if (step % 4 === 2) {
                const bufferSize = audioCtx.sampleRate * 0.05;
                const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
                const noise = audioCtx.createBufferSource();
                noise.buffer = buffer;
                const filter = audioCtx.createBiquadFilter();
                filter.type = 'highpass';
                filter.frequency.value = 5000;
                const gain = audioCtx.createGain();
                gain.gain.value = 0.3;
                noise.connect(filter);
                filter.connect(gain);
                gain.connect(audioCtx.destination);
                noise.start(time);
            }

            // Bass (Rolling)
            if (step % 2 === 0) {
                 const osc = audioCtx.createOscillator();
                 osc.type = 'sawtooth';
                 const gain = audioCtx.createGain();
                 const filter = audioCtx.createBiquadFilter();
                 filter.type = 'lowpass';
                 filter.frequency.setValueAtTime(400, time);
                 filter.frequency.exponentialRampToValueAtTime(100, time + 0.2);
                 
                 // Note sequence: F, F, G#, A#
                 const freqs = [43.65, 43.65, 51.91, 58.27]; 
                 const note = freqs[Math.floor(step / 16) % 4];
                 
                 osc.frequency.value = note;
                 gain.gain.setValueAtTime(0.4, time);
                 gain.gain.linearRampToValueAtTime(0, time + 0.2);
                 
                 osc.connect(filter);
                 filter.connect(gain);
                 gain.connect(audioCtx.destination);
                 osc.start(time);
                 osc.stop(time + 0.2);
            }

            step++;
        }, stepTime * 1000);
    }
};

// --- DOM Elements ---
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('current-score');

// --- Initialization ---
function init() {
    // Initialize Grid
    for (let r = 0; r < CONFIG.gridSize; r++) {
        state.grid[r] = [];
        for (let c = 0; c < CONFIG.gridSize; c++) {
            let type;
            do {
                type = Math.floor(Math.random() * CONFIG.gemTypes);
            } while (
                (r >= 2 && state.grid[r-1][c].type === type && state.grid[r-2][c].type === type) ||
                (c >= 2 && state.grid[r][c-1].type === type && state.grid[r][c-2].type === type)
            );
            state.grid[r][c] = createGem(r, c, type);
        }
    }

    // Resize now that grid exists to set positions
    resize();
    window.addEventListener('resize', resize);

    // UI Listeners
    setupUI();
    
    // Input Listeners
    canvas.addEventListener('mousedown', handleInput);
    canvas.addEventListener('touchstart', handleInput, {passive: false});

    // Start Loop
    requestAnimationFrame(loop);
}

function createGem(row, col, type) {
    return {
        type: type,
        row: row,
        col: col,
        x: 0, // Visual X (calculated in render/update)
        y: 0, // Visual Y
        targetX: 0,
        targetY: 0,
        alpha: 1,
        scale: 1,
        isMatch: false,
        pulse: 0 // For bomb animation
    };
}

function resize() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = state.width;
    canvas.height = state.height;

    // Calculate Grid Dimensions
    const minDim = Math.min(state.width, state.height);
    const padding = 20;
    const availableSize = minDim - (padding * 2);
    state.gemSize = Math.floor(availableSize / CONFIG.gridSize);
    
    // Center the grid
    state.offsetX = (state.width - (state.gemSize * CONFIG.gridSize)) / 2;
    state.offsetY = (state.height - (state.gemSize * CONFIG.gridSize)) / 2;
    
    // If portrait, push it down a bit for the header
    if (state.height > state.width) {
        state.offsetY += 60; 
    }

    // Update visual positions immediately on resize
    for (let r = 0; r < CONFIG.gridSize; r++) {
        for (let c = 0; c < CONFIG.gridSize; c++) {
            if(state.grid[r][c]) {
                const pos = getGemVisualPos(r, c);
                state.grid[r][c].x = pos.x;
                state.grid[r][c].y = pos.y;
            }
        }
    }
}

function getGemVisualPos(row, col) {
    return {
        x: state.offsetX + col * state.gemSize,
        y: state.offsetY + row * state.gemSize
    };
}

// --- Input Handling ---
function handleInput(e) {
    e.preventDefault();
    
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;

    if (e.type === 'touchstart') {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
    } else {
        clientX = e.clientX;
        clientY = e.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    // Check Plane Click
    if (state.plane && state.plane.active) {
        const dx = x - state.plane.x;
        const dy = y - state.plane.y;
        if (Math.sqrt(dx*dx + dy*dy) < 50) { // Plane radius
            triggerAtomicBomb();
            return;
        }
    }
    
    // Start Music on first interaction
    Sound.startTechno();

    if (state.isAnimating) return;

    const gridX = x - state.offsetX;
    const gridY = y - state.offsetY;
    const col = Math.floor(gridX / state.gemSize);
    const row = Math.floor(gridY / state.gemSize);

    if (row >= 0 && row < CONFIG.gridSize && col >= 0 && col < CONFIG.gridSize) {
        gemClicked(row, col);
    }
}

async function gemClicked(row, col) {
    const gem = state.grid[row][col];
    if (!gem) return;

    // 1. Check if clicked a bomb directly (Activation)
    if (isBomb(gem.type)) {
        state.isAnimating = true;
        await processMatches([], [gem]); // Trigger bomb manually
        state.isAnimating = false;
        return;
    }

    // 2. Normal Selection / Swap
    if (!state.selectedGem) {
        state.selectedGem = gem;
        Sound.playTone(200, 'sine', 0.05);
    } else {
        const selected = state.selectedGem;
        state.selectedGem = null; // Deselect always

        if (selected === gem) return; // Clicked same gem

        // Check adjacency
        const dist = Math.abs(selected.row - row) + Math.abs(selected.col - col);
        if (dist === 1) {
            Sound.swap();
            swapGems(selected, gem);
        } else {
            // Invalid selection
            Sound.playTone(150, 'square', 0.1);
        }
    }
}

function isBomb(type) {
    return type === CONFIG.bombRadiusType || type === CONFIG.bombRowType || type === CONFIG.bombColType;
}

async function swapGems(gem1, gem2) {
    state.isAnimating = true;

    // Swap in grid
    state.grid[gem1.row][gem1.col] = gem2;
    state.grid[gem2.row][gem2.col] = gem1;

    // Swap logical coordinates
    const tempRow = gem1.row;
    const tempCol = gem1.col;
    gem1.row = gem2.row;
    gem1.col = gem2.col;
    gem2.row = tempRow;
    gem2.col = tempCol;

    // Animate
    await animateSwap(gem1, gem2);

    // Check Matches
    const matchGroups = findMatches();
    if (matchGroups.length > 0) {
        Sound.match();
        await processMatches(matchGroups);
    } else {
        // Revert if no match
        // Swap back in grid
        state.grid[gem1.row][gem1.col] = gem2;
        state.grid[gem2.row][gem2.col] = gem1;
        
        // Swap back logical
        const tR = gem1.row;
        const tC = gem1.col;
        gem1.row = gem2.row;
        gem1.col = gem2.col;
        gem2.row = tR;
        gem2.col = tC;

        Sound.swap(); // Swap back sound
        await animateSwap(gem1, gem2);
    }

    state.isAnimating = false;
}

function findMatches() {
    const groups = [];
    
    // Horizontal
    for (let r = 0; r < CONFIG.gridSize; r++) {
        for (let c = 0; c < CONFIG.gridSize - 2; c++) {
            const gem = state.grid[r][c];
            if (!gem || isBomb(gem.type)) continue; // Don't match bombs normally
            const type = gem.type;
            
            if (state.grid[r][c+1]?.type === type && state.grid[r][c+2]?.type === type) {
                let matchLen = 3;
                while (c + matchLen < CONFIG.gridSize && state.grid[r][c+matchLen]?.type === type) {
                    matchLen++;
                }
                const group = [];
                for (let i = 0; i < matchLen; i++) group.push(state.grid[r][c+i]);
                groups.push(group);
                c += matchLen - 1;
            }
        }
    }

    // Vertical
    for (let c = 0; c < CONFIG.gridSize; c++) {
        for (let r = 0; r < CONFIG.gridSize - 2; r++) {
            const gem = state.grid[r][c];
            if (!gem || isBomb(gem.type)) continue;
            const type = gem.type;

            if (state.grid[r+1][c]?.type === type && state.grid[r+2][c]?.type === type) {
                let matchLen = 3;
                while (r + matchLen < CONFIG.gridSize && state.grid[r+matchLen][c]?.type === type) {
                    matchLen++;
                }
                const group = [];
                for (let i = 0; i < matchLen; i++) group.push(state.grid[r+i][c]);
                groups.push(group);
                r += matchLen - 1;
            }
        }
    }
    
    return groups;
}

async function processMatches(matchGroups, manualBombs = []) {
    const gemsToDestroy = new Set();
    const bombsToCreate = [];

    // 0. Add manual bombs (clicked)
    manualBombs.forEach(b => gemsToDestroy.add(b));

    // 1. Identify gems to destroy and bombs to create from matches
    matchGroups.forEach(group => {
        // EASIER SPAWN RULES:
        // Match 5 -> Radius Bomb (3x3)
        // Match 4 -> Row/Col Bomb
        // Match 3 (with luck 10%) -> Radius Bomb (For testing/fun)
        
        if (group.length >= 5) {
            const bombCandidate = group[Math.floor(group.length/2)]; 
            bombsToCreate.push({gem: bombCandidate, type: CONFIG.bombRadiusType});
            group.forEach(g => { if (g !== bombCandidate) gemsToDestroy.add(g); });
        } else if (group.length === 4) {
            const bombCandidate = group[1];
            const isHorizontal = group[0].row === group[1].row;
            const type = isHorizontal ? CONFIG.bombColType : CONFIG.bombRowType;
            bombsToCreate.push({gem: bombCandidate, type: type});
            group.forEach(g => { if (g !== bombCandidate) gemsToDestroy.add(g); });
        } else {
            // Match 3 - Small chance for a bomb
            if (Math.random() < 0.1) { // 10% chance
                 const bombCandidate = group[1];
                 bombsToCreate.push({gem: bombCandidate, type: CONFIG.bombRadiusType});
                 group.forEach(g => { if (g !== bombCandidate) gemsToDestroy.add(g); });
            } else {
                group.forEach(g => gemsToDestroy.add(g));
            }
        }
    });

    // 2. Handle Bomb Explosions (Recursive)
    const processedBombs = new Set();
    let newExplosions = true;

    while (newExplosions) {
        newExplosions = false;
        const currentList = Array.from(gemsToDestroy);
        
        for (const gem of currentList) {
            if (isBomb(gem.type) && !processedBombs.has(gem)) {
                processedBombs.add(gem);
                newExplosions = true;
                Sound.bomb();
                
                // Determine Explosion Area
                if (gem.type === CONFIG.bombRadiusType) {
                    // 3x3
                    for (let r = gem.row - 1; r <= gem.row + 1; r++) {
                        for (let c = gem.col - 1; c <= gem.col + 1; c++) {
                            addSafe(r, c);
                        }
                    }
                    spawnExplosion(gem.x + state.gemSize/2, gem.y + state.gemSize/2, 'huge');
                } else if (gem.type === CONFIG.bombRowType) {
                    // Entire Row
                    for (let c = 0; c < CONFIG.gridSize; c++) {
                        addSafe(gem.row, c);
                    }
                    spawnExplosion(gem.x + state.gemSize/2, gem.y + state.gemSize/2, 'beam-h');
                } else if (gem.type === CONFIG.bombColType) {
                    // Entire Col
                    for (let r = 0; r < CONFIG.gridSize; r++) {
                        addSafe(r, gem.col);
                    }
                    spawnExplosion(gem.x + state.gemSize/2, gem.y + state.gemSize/2, 'beam-v');
                }
            }
        }
    }

    function addSafe(r, c) {
        if (r >= 0 && r < CONFIG.gridSize && c >= 0 && c < CONFIG.gridSize) {
            const target = state.grid[r][c];
            if (target && !gemsToDestroy.has(target)) {
                gemsToDestroy.add(target);
            }
        }
    }

    // 3. Animate Destruction
    const destroyArray = Array.from(gemsToDestroy);
    
    destroyArray.forEach(gem => {
        if (!isBomb(gem.type)) {
            spawnExplosion(gem.x + state.gemSize/2, gem.y + state.gemSize/2, 'small', CONFIG.colors[gem.type]);
        }
    });

    await animateDestruction(destroyArray);

    // 4. Remove from Grid & Create Bombs
    destroyArray.forEach(gem => {
        state.grid[gem.row][gem.col] = null;
    });

    // Place new bombs
    bombsToCreate.forEach(item => {
        const gem = item.gem;
        gem.type = item.type;
        gem.scale = 1;
        gem.alpha = 1;
        state.grid[gem.row][gem.col] = gem;
        spawnExplosion(gem.x + state.gemSize/2, gem.y + state.gemSize/2, 'sparkle');
    });

    // Update Score
    state.score += destroyArray.length * 100 + (processedBombs.size * 500);
    scoreEl.textContent = state.score.toLocaleString();
    
    if (state.score > userStats.highScore) {
        userStats.highScore = state.score;
        saveStats();
    }

    // 5. Gravity & Refill
    await applyGravityAndRefill();

    // 6. Check matches again
    const newGroups = findMatches();
    if (newGroups.length > 0) {
        Sound.match();
        await new Promise(r => setTimeout(r, 200));
        await processMatches(newGroups);
    }
}

function animateDestruction(gems) {
    return new Promise(resolve => {
        const startTime = performance.now();
        const duration = 200;

        function step(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            gems.forEach(gem => {
                gem.scale = 1 - progress;
                gem.alpha = 1 - progress;
            });

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                resolve();
            }
        }
        requestAnimationFrame(step);
    });
}

async function applyGravityAndRefill() {
    const moves = [];

    // 1. Shift existing gems down
    for (let c = 0; c < CONFIG.gridSize; c++) {
        let emptySlots = 0;
        for (let r = CONFIG.gridSize - 1; r >= 0; r--) {
            if (state.grid[r][c] === null) {
                emptySlots++;
            } else if (emptySlots > 0) {
                const gem = state.grid[r][c];
                const targetRow = r + emptySlots;
                
                state.grid[targetRow][c] = gem;
                state.grid[r][c] = null;
                gem.row = targetRow;

                moves.push({
                    gem: gem,
                    startY: gem.y,
                    endY: getGemVisualPos(targetRow, c).y
                });
            }
        }

        // 2. Create new gems
        for (let r = 0; r < emptySlots; r++) {
            const type = Math.floor(Math.random() * CONFIG.gemTypes);
            const gem = createGem(r, c, type);
            state.grid[r][c] = gem;
            
            const endPos = getGemVisualPos(r, c);
            gem.x = endPos.x;
            gem.y = endPos.y - (emptySlots * state.gemSize) - 50;
            
            moves.push({
                gem: gem,
                startY: gem.y,
                endY: endPos.y
            });
        }
    }

    await animateGravity(moves);
}

function animateGravity(moves) {
    return new Promise(resolve => {
        const startTime = performance.now();
        const duration = CONFIG.gravitySpeed * 1000;

        function step(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = easeOutBounce(progress);

            moves.forEach(move => {
                move.gem.y = move.startY + (move.endY - move.startY) * ease;
            });

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                moves.forEach(move => {
                    move.gem.y = move.endY;
                    move.gem.scale = 1;
                    move.gem.alpha = 1;
                });
                resolve();
            }
        }
        requestAnimationFrame(step);
    });
}

function animateSwap(gem1, gem2) {
    return new Promise(resolve => {
        const start1 = {x: gem1.x, y: gem1.y};
        const start2 = {x: gem2.x, y: gem2.y};
        const end1 = getGemVisualPos(gem1.row, gem1.col);
        const end2 = getGemVisualPos(gem2.row, gem2.col);
        
        const startTime = performance.now();
        const duration = CONFIG.animSpeed * 1000;

        function step(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);

            gem1.x = start1.x + (end1.x - start1.x) * ease;
            gem1.y = start1.y + (end1.y - start1.y) * ease;
            gem2.x = start2.x + (end2.x - start2.x) * ease;
            gem2.y = start2.y + (end2.y - start2.y) * ease;

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                resolve();
            }
        }
        requestAnimationFrame(step);
    });
}

// --- Plane & Atomic Bomb Logic ---
function updatePlane(timestamp) {
    // Spawn Plane
    if (!state.plane && timestamp - state.lastPlaneTime > CONFIG.planeInterval) {
        state.plane = {
            active: true,
            startTime: timestamp,
            y: Math.random() * (state.height / 3) + 50, // Top third
            x: -100,
            speed: (state.width + 200) / (CONFIG.planeDuration / 16) // px per frame approx
        };
        Sound.plane();
        state.lastPlaneTime = timestamp;
    }

    // Move Plane
    if (state.plane && state.plane.active) {
        const progress = (timestamp - state.plane.startTime) / CONFIG.planeDuration;
        state.plane.x = -100 + (state.width + 200) * progress;
        
        if (progress >= 1) {
            state.plane.active = false;
            state.plane = null;
        }
    }
}

async function triggerAtomicBomb() {
    if (!state.plane || !state.plane.active) return;
    
    state.plane.active = false; // Hide plane immediately
    state.isAnimating = true;
    Sound.atomic();

    // Flash Screen
    const flash = document.createElement('div');
    flash.style.position = 'absolute';
    flash.style.top = '0';
    flash.style.left = '0';
    flash.style.width = '100%';
    flash.style.height = '100%';
    flash.style.background = 'white';
    flash.style.zIndex = '1000';
    flash.style.transition = 'opacity 1s';
    document.body.appendChild(flash);
    
    requestAnimationFrame(() => {
        flash.style.opacity = '0';
        setTimeout(() => flash.remove(), 1000);
    });

    // Destroy Random 50% of gems
    const gemsToDestroy = new Set();
    for (let r = 0; r < CONFIG.gridSize; r++) {
        for (let c = 0; c < CONFIG.gridSize; c++) {
            if (Math.random() > 0.5) {
                gemsToDestroy.add(state.grid[r][c]);
            }
        }
    }

    // Animate
    const destroyArray = Array.from(gemsToDestroy);
    destroyArray.forEach(gem => {
        spawnExplosion(gem.x + state.gemSize/2, gem.y + state.gemSize/2, 'huge');
    });
    
    await animateDestruction(destroyArray);
    
    destroyArray.forEach(gem => {
        state.grid[gem.row][gem.col] = null;
    });

    state.score += destroyArray.length * 200;
    scoreEl.textContent = state.score.toLocaleString();

    await applyGravityAndRefill();
    
    // Check matches after chaos
    const newGroups = findMatches();
    if (newGroups.length > 0) {
        await processMatches(newGroups);
    }
    
    state.isAnimating = false; // FIX: Ensure input is re-enabled
}

function drawPlane(timestamp) {
    if (!state.plane || !state.plane.active) return;

    const { x, y } = state.plane;
    const pulse = Math.sin(timestamp / 50) * 0.2 + 1; // Fast pulse

    ctx.save();
    ctx.translate(x, y);
    
    // Draw Plane (Simple Shape)
    ctx.fillStyle = '#00ffff';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#00ffff';
    
    ctx.beginPath();
    ctx.moveTo(40, 0);
    ctx.lineTo(-20, 20);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-20, -20);
    ctx.closePath();
    ctx.fill();
    
    // Engine Glow
    ctx.fillStyle = '#ff00ff';
    ctx.beginPath();
    ctx.arc(-20, 0, 10 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// --- Particle System ---
function spawnExplosion(x, y, type, color) {
    const count = type === 'huge' ? 40 : (type.startsWith('beam') ? 30 : 15);
    const speed = type === 'huge' ? 8 : 4;
    const life = type === 'huge' ? 1.5 : 0.8;
    
    for (let i = 0; i < count; i++) {
        let angle = Math.random() * Math.PI * 2;
        let vel = Math.random() * speed;
        
        // Beam effects
        if (type === 'beam-h') {
            // Mostly horizontal velocity
            angle = (Math.random() > 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.2;
            vel *= 2;
        } else if (type === 'beam-v') {
            // Mostly vertical velocity
            angle = (Math.random() > 0.5 ? Math.PI/2 : -Math.PI/2) + (Math.random() - 0.5) * 0.2;
            vel *= 2;
        }

        state.particles.push({
            x: x,
            y: y,
            vx: Math.cos(angle) * vel,
            vy: Math.sin(angle) * vel,
            life: 1.0,
            decay: 1 / (life * 60), 
            color: color || '#ffffff',
            size: Math.random() * 4 + 2,
            type: type
        });
    }
}

function updateParticles() {
    for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (!p.type.startsWith('beam')) {
            p.vy += 0.1; // Gravity for normal particles
        }
        
        if (p.life <= 0) {
            state.particles.splice(i, 1);
        }
    }
}

function drawParticles() {
    state.particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    });
}

// --- Game Loop ---
function loop(timestamp) {
    update(timestamp);
    render(timestamp);
    requestAnimationFrame(loop);
}

function update(timestamp) {
    updateParticles();
    updatePlane(timestamp);
}

function render(timestamp) {
    // Clear
    ctx.clearRect(0, 0, state.width, state.height);

    // Draw Background Grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let r = 0; r < CONFIG.gridSize; r++) {
        for (let c = 0; c < CONFIG.gridSize; c++) {
            const pos = getGemVisualPos(r, c);
            ctx.beginPath();
            ctx.rect(pos.x, pos.y, state.gemSize, state.gemSize);
            ctx.stroke();
        }
    }

    // Draw Gems
    for (let r = 0; r < CONFIG.gridSize; r++) {
        for (let c = 0; c < CONFIG.gridSize; c++) {
            const gem = state.grid[r][c];
            if (!gem) continue;

            if (gem.x === 0 && gem.y === 0) {
                const pos = getGemVisualPos(r, c);
                gem.x = pos.x;
                gem.y = pos.y;
            }

            ctx.globalAlpha = gem.alpha;
            
            const cx = gem.x + state.gemSize / 2;
            const cy = gem.y + state.gemSize / 2;
            const radius = ((state.gemSize / 2) - 8) * gem.scale;
            
            if (radius > 0) {
                if (isBomb(gem.type)) {
                    // Draw Bomb
                    const pulse = Math.sin(timestamp / 100) * 0.2 + 1;
                    
                    // Glitch effect
                    const glitchX = Math.random() * 4 - 2;
                    const glitchY = Math.random() * 4 - 2;

                    // Outer glow
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = gem.type === CONFIG.bombRadiusType ? '#ff0055' : '#ea00ff';
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    
                    if (gem.type === CONFIG.bombRadiusType) {
                         ctx.arc(cx + glitchX, cy + glitchY, radius * pulse, 0, Math.PI * 2);
                    } else {
                         ctx.rect(cx - radius + glitchX, cy - radius + glitchY, radius * 2, radius * 2);
                    }
                    ctx.stroke();
                    ctx.shadowBlur = 0;

                    // Icon
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 20px "Courier New"';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    
                    let icon = '☢';
                    if (gem.type === CONFIG.bombRowType) icon = '↔';
                    if (gem.type === CONFIG.bombColType) icon = '↕';
                    
                    ctx.fillText(icon, cx, cy);

                } else {
                    // Normal Gem - Neon Style
                    const color = CONFIG.colors[gem.type];
                    ctx.shadowBlur = 10;
                    ctx.shadowColor = color;
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 3;
                    
                    if (state.selectedGem === gem) {
                        ctx.fillStyle = color;
                        ctx.shadowBlur = 20;
                    } else {
                        ctx.fillStyle = 'transparent';
                    }

                    ctx.beginPath();
                    // Different shapes for different types
                    if (gem.type % 3 === 0) {
                        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                    } else if (gem.type % 3 === 1) {
                        ctx.rect(cx - radius, cy - radius, radius * 2, radius * 2);
                    } else {
                        ctx.moveTo(cx, cy - radius);
                        ctx.lineTo(cx + radius, cy + radius);
                        ctx.lineTo(cx - radius, cy + radius);
                        ctx.closePath();
                    }
                    
                    ctx.fill();
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                }
            }
            
            ctx.globalAlpha = 1.0;
        }
    }

    // Draw Plane
    drawPlane(timestamp);

    // Draw Particles
    drawParticles();
}

// --- UI Handling ---
function setupUI() {
    const modals = {
        'leaderboard-modal': document.getElementById('leaderboard-modal'),
        'profile-modal': document.getElementById('profile-modal'),
        'menu-modal': document.getElementById('menu-modal')
    };

    // Load Stats
    loadStats();

    // Openers
    document.getElementById('profile-btn').onclick = () => {
        updateProfileUI();
        showModal('profile-modal');
    };
    document.getElementById('menu-btn').onclick = () => showModal('menu-modal');
    document.getElementById('leaderboard-btn').onclick = () => {
        hideModal('menu-modal');
        updateLeaderboardUI();
        showModal('leaderboard-modal');
    };
    
    document.getElementById('restart-btn').onclick = () => {
        hideModal('menu-modal');
        restartGame();
    };

    // Closers
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.onclick = (e) => {
            const targetId = e.target.dataset.target;
            hideModal(targetId);
        };
    });

    function showModal(id) {
        modals[id].classList.remove('hidden');
    }

    function hideModal(id) {
        modals[id].classList.add('hidden');
    }
}

// --- Persistence & Stats ---
const userStats = {
    highScore: 0,
    gamesPlayed: 0
};

function loadStats() {
    const saved = localStorage.getItem('match3_stats');
    if (saved) {
        const parsed = JSON.parse(saved);
        userStats.highScore = parsed.highScore || 0;
        userStats.gamesPlayed = parsed.gamesPlayed || 0;
    }
}

function saveStats() {
    localStorage.setItem('match3_stats', JSON.stringify(userStats));
}

function updateProfileUI() {
    document.querySelector('.profile-details h3').textContent = 'Player 1'; // Could be dynamic
    const statVals = document.querySelectorAll('.stat-val');
    statVals[0].textContent = userStats.gamesPlayed;
    statVals[1].textContent = userStats.highScore.toLocaleString();
}

function updateLeaderboardUI() {
    const list = document.querySelector('.leaderboard-list');
    list.innerHTML = ''; // Clear

    // Fake data mixed with real user data
    const data = [
        {name: 'Alice', score: 15000},
        {name: 'Bob', score: 12400},
        {name: 'Charlie', score: 8900},
        {name: 'You', score: userStats.highScore}
    ];

    // Sort
    data.sort((a, b) => b.score - a.score);

    data.forEach((item, index) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span class="rank">${index + 1}</span> 
            <span class="name">${item.name}</span> 
            <span class="score">${item.score.toLocaleString()}</span>
        `;
        // Highlight user
        if (item.name === 'You') {
            li.style.background = 'rgba(255, 0, 122, 0.2)';
            li.style.borderRadius = '5px';
            li.style.paddingLeft = '10px';
            li.style.paddingRight = '10px';
        }
        list.appendChild(li);
    });
}

function restartGame() {
    // Save if current score is high score
    if (state.score > userStats.highScore) {
        userStats.highScore = state.score;
    }
    userStats.gamesPlayed++;
    saveStats();

    // Reset State
    state.score = 0;
    scoreEl.textContent = '0';
    state.selectedGem = null;
    state.isAnimating = false;
    state.particles = [];

    // Re-init Grid
    for (let r = 0; r < CONFIG.gridSize; r++) {
        for (let c = 0; c < CONFIG.gridSize; c++) {
            let type;
            do {
                type = Math.floor(Math.random() * CONFIG.gemTypes);
            } while (
                (r >= 2 && state.grid[r-1][c].type === type && state.grid[r-2][c].type === type) ||
                (c >= 2 && state.grid[r][c-1].type === type && state.grid[r][c-2].type === type)
            );
            // Reuse object to avoid GC, just reset props
            const gem = state.grid[r][c] || createGem(r, c, type);
            gem.type = type;
            gem.row = r;
            gem.col = c;
            gem.scale = 1;
            gem.alpha = 1;
            
            // Reset visual pos
            const pos = getGemVisualPos(r, c);
            gem.x = pos.x;
            gem.y = pos.y;
            
            state.grid[r][c] = gem;
        }
    }
}

function easeOutBounce(x) {
    const n1 = 7.5625;
    const d1 = 2.75;

    if (x < 1 / d1) {
        return n1 * x * x;
    } else if (x < 2 / d1) {
        return n1 * (x -= 1.5 / d1) * x + 0.75;
    } else if (x < 2.5 / d1) {
        return n1 * (x -= 2.25 / d1) * x + 0.9375;
    } else {
        return n1 * (x -= 2.625 / d1) * x + 0.984375;
    }
}

// --- Helper: Round Rect Polyfill ---
CanvasRenderingContext2D.prototype.roundRect = CanvasRenderingContext2D.prototype.roundRect || function (x, y, w, h, r) {
    if (w < 2 * r) r = w / 2;
    if (h < 2 * r) r = h / 2;
    this.beginPath();
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
};

// Start
init();
