// ======== CANVAS ========
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const mobileInput = document.getElementById("mobileInput");

// Resize canvas
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height =
    window.innerHeight - document.getElementById("topUI").offsetHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// ======== GAME STATE ========
let running = false;
let paused = false;

let hp = 100;
let score = 0;
let wordsCompleted = 0;
let typedChars = 0;
let correctChars = 0;

let level = 1;
let enemies = [];
let particles = [];
let powerUps = [];
let combo = 0;
let effects = { slow: 0, shield: 0 };
let achievements = [];
let currentTarget = null;
let startTime = 0;
let consecutiveMistakes = 0;
let spawnTimer = 0;
const SPAWN_RATE = 60; // Frames between spawns (approx 1 sec)

const WORDS = [
  // English elemental words
  "fire", "water", "earth", "air", "flame", "blaze", "inferno", "torrent", "cascade", "gale", "storm", "thunder", "lightning", "quake", "eruption", "crystal", "frost", "blizzard", "ember", "spark", "plasma", "nova", "comet", "meteor", "vortex", "tsunami", "avalanche", "eclipse", "aurora", "nebula",
  "element", "alchemy", "arcane", "mystic", "spell", "charm", "potion", "elixir", "rune", "glyph", "enchant", "conjure", "summon", "portal", "dimension", "realm", "shadow", "phantom", "spirit", "ghost",
  "bolt", "pulse", "wave", "surge", "flash", "burst", "explosion", "impact", "crash", "roar", "whisper", "echo", "resonance", "harmony", "chaos", "order", "balance", "fusion", "fission", "energy",
  "stone", "rock", "boulder", "cliff", "mountain", "valley", "canyon", "desert", "oasis", "forest", "jungle", "swamp", "marsh", "river", "lake", "ocean", "sea", "beach", "island", "volcano",
  "wind", "breeze", "hurricane", "cyclone", "tornado", "whirlwind", "zephyr", "gust", "draft", "current", "stream", "flow", "tide", "ebb", "flood", "drought", "rain", "hail", "snow", "ice",
  "heat", "cold", "warmth", "chill", "freeze", "melt", "boil", "evaporate", "condense", "absorb", "reflect", "refract", "diffuse", "concentrate", "amplify", "diminish", "intensify", "weaken",
  // Latin words
  "ignis", "aqua", "terra", "aer", "ventus", "flamma", "fulgur", "tonitrus", "tempestas", "terraemotus", "eruptio", "crystallus", "gelu", "nix", "glacies", "cinis", "scintilla", "plasma", "stella", "cometa",
  "elementum", "alchemia", "arcanus", "mysticus", "incantatio", "fascinum", "potio", "elixir", "runa", "glyptus", "incantare", "coniurare", "evocare", "porta", "dimensio", "regnum", "umbra", "spectrum", "spiritus", "larva",
  "fulmen", "pulsus", "unda", "impetus", "coruscatio", "eruptio", "ictus", "fragor", "murmur", "echo", "resonantia", "harmonia", "chaos", "ordo", "aequilibrium", "fusio", "fissio", "energia",
  "saxum", "rupes", "mons", "vallis", "desertum", "silva", "palus", "flumen", "lacus", "oceanus", "mare", "littus", "insula", "volcanus",
  "ventus", "aura", "procella", "turbo", "vertex", "zephyrus", "flatus", "aura", "fluxus", "unda", "aestus", "refluxus", "inundatio", "siccitas", "pluvia", "grando", "nives", "glacies",
  "calor", "frigus", "tepere", "algor", "congelare", "liquefacere", "bullire", "evaporare", "condensare", "absorbere", "reflectere", "refringere", "diffundere", "concentrare", "amplificare", "minuere", "intensificare", "debilitare"
];

// ======== UI Elements ========
const hpBar = document.getElementById("hpBar");
const scoreDisplay = document.getElementById("scoreDisplay");
const wordsDisplay = document.getElementById("wordsDisplay");
const accuracyDisplay = document.getElementById("accuracyDisplay");
const comboDisplay = document.getElementById("comboDisplay");
const levelDisplay = document.getElementById("levelDisplay");

const pauseBtn = document.getElementById("pauseBtn");
const backBtn = document.getElementById("backBtn");

const gameOverScreen = document.getElementById("gameOverScreen");
const finalScore = document.getElementById("finalScore");
const finalAccuracy = document.getElementById("finalAccuracy");
const finalWords = document.getElementById("finalWords");
const finalAchievements = document.getElementById("finalAchievements");

const usernameInput = document.getElementById("usernameInput");
const submitScoreBtn = document.getElementById("submitScoreBtn");
const retryBtn = document.getElementById("retryBtn");
const homeBtn = document.getElementById("homeBtn");

// ======== MOBILE KEYBOARD FIX ========
function enableGameKeyboard() {
  mobileInput.style.display = "block";
  mobileInput.focus();
  mobileInput.addEventListener("blur", () => {
    // only force keyboard during gameplay (not in Game Over screen)
    if (running && gameOverScreen.style.display === "none") {
      setTimeout(() => mobileInput.focus(), 50);
    }
  });
}

// ======== UI BUTTONS ========
backBtn.addEventListener("click", () => (location.href = "index.html"));
homeBtn.addEventListener("click", () => (location.href = "index.html"));

pauseBtn.addEventListener("click", () => {
  if (!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? "Resume" : "Pause";
  if (!paused) requestAnimationFrame(loop);
});

retryBtn.addEventListener("click", () => {
  gameOverScreen.style.display = "none";
  startGame();
});

submitScoreBtn.addEventListener("click", submitScore);

// ======== UPDATE HUD ========
function updateHUD() {
  scoreDisplay.textContent = `Score: ${score}`;
  wordsDisplay.textContent = `Words: ${wordsCompleted}`;
  comboDisplay.textContent = `Combo: ${combo}`;
  levelDisplay.textContent = `Level: ${level}`;

  const acc =
    typedChars === 0 ? 100 : Math.round((correctChars / typedChars) * 100);
  accuracyDisplay.textContent = `Accuracy: ${acc}%`;

  hpBar.style.width = `${Math.max(0, hp)}%`;

  if (hp <= 20) {
    hpBar.style.background = "#ff4d4d";
  } else if (hp <= 50) {
    hpBar.style.background = "#ffd24d";
  } else {
    hpBar.style.background = "#00e6ff";
  }
}

// ======== SPAWN ENEMY ========
function spawnEnemy() {
  if (enemies.length >= 3) return;

  const w = WORDS[Math.floor(Math.random() * WORDS.length)];

  enemies.push({
    word: w,
    typed: "",
    x: Math.random() * (canvas.width - 200) + 100,
    y: -40,
    speed: 1 + Math.random() * 0.5 + level * 0.12,
    hasDamaged: false,
  });
}

// ======== DRAW ENEMY ========
function drawEnemy(e) {
  ctx.fillStyle = "#111";
  ctx.strokeStyle = e === currentTarget ? "#00e6ff" : "#333";
  ctx.lineWidth = e === currentTarget ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(e.x - 80, e.y - 24, 160, 48, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = "20px monospace";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";

  // typed part
  ctx.fillStyle = "#00e6ff";
  ctx.fillText(e.typed, e.x - 70, e.y);

  // remaining part
  ctx.fillStyle = "#fff";
  ctx.fillText(
    e.word.slice(e.typed.length),
    e.x - 70 + ctx.measureText(e.typed).width,
    e.y
  );
}

// ======== ADD PARTICLES ========
function addParticles(x, y, count=10) {
  for(let i=0; i<count; i++) {
    particles.push({
      x, y,
      vx: (Math.random()-0.5)*6,
      vy: (Math.random()-0.5)*6 - 2,
      life: 60,
      color: ['#00e6ff','#ffd24d','#ff4d4d','#ffffff'][Math.floor(Math.random()*4)]
    });
  }
}

// ======== UPDATE PARTICLES ========
function updateParticles() {
  for(let i=particles.length-1; i>=0; i--) {
    let p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.1; // gravity
    p.life--;
    if(p.life <=0) particles.splice(i,1);
  }
}

// ======== DRAW PARTICLES ========
function drawParticles() {
  particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.life / 60;
    ctx.fillRect(p.x-1, p.y-1, 3, 3);
    ctx.globalAlpha = 1;
  });
}

// ======== SPAWN POWER-UP ========
function spawnPowerUp() {
  if (Math.random() < 0.00005) { // rare
    powerUps.push({
      type: ['slow','bomb','shield'][Math.floor(Math.random()*3)],
      x: Math.random() * (canvas.width - 40) + 10,
      y: -20,
      speed: 1,
      collected: false
    });
  }
}

// ======== UPDATE POWER-UPS ========
function updatePowerUps() {
  const shipY = canvas.height - 40;
  for(let i=powerUps.length-1; i>=0; i--) {
    let p = powerUps[i];
    p.y += p.speed;
    if (p.y > shipY && !p.collected) {
      p.collected = true;
      activatePowerUp(p.type);
      powerUps.splice(i,1);
    } else if (p.y > canvas.height) {
      powerUps.splice(i,1);
    }
  }
}

// ======== DRAW POWER-UPS ========
function drawPowerUps() {
  powerUps.forEach(p => {
    if (!p.collected) {
      ctx.fillStyle = p.type === 'slow' ? '#ffd24d' : p.type === 'bomb' ? '#ff4d4d' : '#00e6ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(p.type[0].toUpperCase(), p.x, p.y+4);
      ctx.textAlign = 'left';
    }
  });
}

// ======== ACTIVATE POWER-UP ========
function activatePowerUp(type) {
  if (type === 'slow') {
    effects.slow = 300; // 5 seconds at 60fps
  } else if (type === 'bomb') {
    enemies.forEach(e => addParticles(e.x, e.y, 20));
    enemies = [];
    score += 100;
  } else if (type === 'shield') {
    effects.shield = 300;
  }
  updateHUD();
}

// ======== UPDATE ENEMY ========
function updateEnemy(e, index) {
  const speedMult = effects.slow > 0 ? 0.5 : 1;
  e.y += e.speed * speedMult;

  const shipY = canvas.height - 60;

  if (!e.hasDamaged && e.y > shipY) {
    e.hasDamaged = true;

    if (effects.shield <= 0) {
      hp = Math.max(0, hp - 5);
    }
    // Fix: If the falling enemy was the target, clear it so we can type others
    if (e === currentTarget) {
      currentTarget = null;
    }
    enemies.splice(index, 1);
    updateHUD();
  }
}

// ======== DRAW SHIP ========
function drawShip() {
  const x = canvas.width / 2;
  const y = canvas.height - 60;

  if (effects.shield > 0) {
    ctx.shadowColor = '#00e6ff';
    ctx.shadowBlur = 15;
  }

  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#00e6ff";
  ctx.lineWidth = 2;

  // body
  ctx.beginPath();
  ctx.roundRect(x - 28, y, 56, 20, 10);
  ctx.fill();
  ctx.stroke();

  // top
  ctx.fillStyle = "#88cfff";
  ctx.beginPath();
  ctx.roundRect(x - 20, y - 6, 40, 6, 3);
  ctx.fill();

  ctx.shadowBlur = 0;
}

// ======== INPUT HANDLING (FINAL) ========
window.addEventListener("keydown", (ev) => {
  if (!running || paused) return;

  const char = ev.key.toLowerCase();

  if (char.length === 1 && char.match(/[a-z]/)) {
    typedChars++;

    if (currentTarget) {
      // Check if matches current target
      const expected = currentTarget.word[currentTarget.typed.length];
      if (char === expected) {
        consecutiveMistakes = 0; // Reset consecutive mistakes
        currentTarget.typed += char;
        correctChars++;
        combo++;

        // kill enemy
        if (currentTarget.typed === currentTarget.word) {
          score += Math.floor(currentTarget.word.length * 10 * (1 + level * 0.05) * (1 + combo * 0.1));
          wordsCompleted++;
          hp = Math.min(100, hp + 6);

          addParticles(currentTarget.x, currentTarget.y);

          if (combo >= 50 && !achievements.includes('Combo Novice')) achievements.push('Combo Novice');
          if (combo >= 200 && !achievements.includes('Combo Master')) achievements.push('Combo Master');
          if (wordsCompleted === 1 && !achievements.includes('First Word')) achievements.push('First Word');
          if (score >= 1000 && !achievements.includes('Score Hunter')) achievements.push('Score Hunter');

          enemies.splice(enemies.indexOf(currentTarget), 1);
          currentTarget = null;

          // Level progression
          if (wordsCompleted >= level * 5) level++;

          updateHUD();
        }
      } else {
        // Wrong letter, penalize but keep target
        combo = 0;
        consecutiveMistakes++;
        const damage = 1.5 * consecutiveMistakes; // Progressive damage
        hp = Math.max(0, hp - damage);
        updateHUD();
      }
    } else {
      // No current target, find one that starts with this char
      const candidates = enemies.filter(e => e.word.startsWith(char) && e.typed.length === 0);
      if (candidates.length > 0) {
        // Pick the closest (lowest y)
        consecutiveMistakes = 0;
        currentTarget = candidates.reduce((a, b) => (a.y > b.y ? a : b));
        currentTarget.typed += char;
        correctChars++;
        combo++;
      } else {
        // No matching word starts with this char
        combo = 0;
        consecutiveMistakes++;
        const damage = 1.5 * consecutiveMistakes;
        hp = Math.max(0, hp - damage);
        updateHUD();
      }
    }
  } else if (ev.key === 'Backspace') {
    if (currentTarget && currentTarget.typed.length > 0) {
      const lastChar = currentTarget.typed.slice(-1);
      currentTarget.typed = currentTarget.typed.slice(0, -1);
      typedChars--;
      if (lastChar === currentTarget.word[currentTarget.typed.length]) {
        correctChars--;
      }
      combo = 0;

      // Allow switching target if fully deleted
      if (currentTarget.typed.length === 0) {
        currentTarget = null;
      }
      
      updateHUD();
    }
  }
});

// ======== MAIN LOOP ========
function loop() {
  if (!running || paused) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // background
  ctx.fillStyle = "#001726";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Multi-enemy system
  // Fix: Spawn timer instead of instant refill
  spawnTimer++;
  // Spawn faster as level increases, but cap it
  const currentSpawnRate = Math.max(30, SPAWN_RATE - (level * 2)); 
  
  if (enemies.length < 3 && spawnTimer > currentSpawnRate) {
    spawnEnemy();
    spawnTimer = 0;
  }
  spawnPowerUp();

  for (let i = enemies.length - 1; i >= 0; i--) {
    updateEnemy(enemies[i], i);
    drawEnemy(enemies[i]);
  }

  updatePowerUps();
  drawPowerUps();

  updateParticles();
  drawParticles();

  drawShip();
  updateHUD();

  // decrement effects
  effects.slow = Math.max(0, effects.slow - 1);
  effects.shield = Math.max(0, effects.shield - 1);

  if (hp <= 0) {
    running = false;
    endGame();
    return;
  }

  requestAnimationFrame(loop);
}

// ======== START GAME ========
function startGame() {
  running = true;
  paused = false;

  hp = 100;
  score = 0;
  wordsCompleted = 0;
  typedChars = 0;
  correctChars = 0;
  enemies = [];
  particles = [];
  powerUps = [];
  combo = 0;
  effects = { slow: 0, shield: 0 };
  level = 1;

  gameOverScreen.style.display = "none";

  mobileInput.style.display = "block";
  enableGameKeyboard();

  startTime = Date.now();
  updateHUD();

  requestAnimationFrame(loop);
}

// ======== END GAME ========
function endGame() {
  running = false;
  paused = false;

  // disable gameplay keyboard
  mobileInput.blur();
  mobileInput.style.display = "none";

  finalScore.textContent = score;
  finalAccuracy.textContent =
    typedChars === 0 ? 0 : Math.round((correctChars / typedChars) * 100);
  finalWords.textContent = wordsCompleted;
  finalAchievements.textContent = achievements.length ? `Achievements: ${achievements.join(', ')}` : '';

  gameOverScreen.style.display = "flex";
  usernameInput.focus();
}

// ======== SUBMIT SCORE ========
async function submitScore() {
  const name = usernameInput.value.trim().slice(0, 32) || "Anonymous";

  const payload = {
    name,
    score,
    accuracy:
      typedChars === 0 ? 0 : Math.round((correctChars / typedChars) * 100),
    words: wordsCompleted,
    duration: Math.round((Date.now() - startTime) / 1000),
    achievements: achievements.join(', ')
  };

  // Try server
  try {
    const res = await fetch("/api/leaderboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error("Server error");
  } catch (err) {
    // Local fallback
    const key = "elemental_scores";
    const arr = JSON.parse(localStorage.getItem(key) || "[]");
    arr.push({ created_at: new Date().toISOString(), ...payload });
    localStorage.setItem(key, JSON.stringify(arr));
  }

  location.href = "leaderboard.html";
}

// Auto start
window.addEventListener("load", () => {
  gameOverScreen.style.display = "none";
  startGame();
});