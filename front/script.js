import { submitScoreToServer, fetchTopFromServer, saveLocalScore, getLocalTop } from './analytics.js';

// Canvas + HUD
const canvas = gameOverScreen.classList.add("show");
const ctx = canvas.getContext('2d');
let running = false, paused = false;
let score = 0, wordsCompleted = 0, typedChars = 0, correctChars = 0;
let hp = 100, startTime = null, activeEnemy = null, level = 1;

// UI refs
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const leaderBtn = document.getElementById('leaderBtn');
const scoreDisplay = document.getElementById('scoreDisplay');
const wordsDisplay = document.getElementById('wordsDisplay');
const accuracyDisplay = document.getElementById('accuracyDisplay');
const hpBar = document.getElementById('hpBar');

const usernameModal = document.getElementById('usernameModal');
const leaderModal = document.getElementById('leaderModal');
const finalScore = document.getElementById('finalScore');
const finalAccuracy = document.getElementById('finalAccuracy');
const usernameInput = document.getElementById('usernameInput');
const submitScoreBtn = document.getElementById('submitScoreBtn');
const retryBtn = document.getElementById('retryBtn');
const leaderList = document.getElementById('leaderList');
const closeLeader = document.getElementById('closeLeader');

startBtn.onclick = startGame;
pauseBtn.onclick = togglePause;
leaderBtn.onclick = () => fetchAndShowLeaderboard();
retryBtn.onclick = () => { usernameModal.style.display='none'; startGame(); };
closeLeader.onclick = () => leaderModal.style.display='none';
submitScoreBtn.onclick = () => handleSubmitScore();

window.addEventListener('keydown', (e) => {
  if(!running || paused) return;
  if(e.key.length === 1){
    handleInput(e.key.toLowerCase());
  } else if(e.key === 'Backspace'){
    handleInput(null, true);
  }
});

// WORDS: tweak or load from a file later
const WORDS = ["element","fire","water","earth","air","plasma","quake","bolt","lumen","shift",
  "ember","sprout","crystal","gale","torrent","flare","glow","pulse","stone","aurora",
  "shadow","ripple","frost","magma","thunder","cinder","nova","storm","arcane","glyph"
];

function startGame(){
  resetGame();
  running = true;
  paused = false;
  startTime = Date.now();
  spawnEnemy();
  requestAnimationFrame(loop);
  pauseBtn.textContent = 'Pause';
}

function resetGame(){
  score = 0; wordsCompleted = 0; typedChars = 0; correctChars = 0;
  hp = 100; activeEnemy = null; level = 1;
  updateUI();
}

function togglePause(){
  if(!running) return;
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  if(!paused) requestAnimationFrame(loop);
}

function spawnEnemy(){
  if(activeEnemy) return; // enforce single active enemy
  const word = WORDS[Math.floor(Math.random()*WORDS.length)];
  activeEnemy = { word, typed: '', x: Math.random()*(canvas.width-160)+80, y: -24, speed: 0.6 + Math.random()*0.9 + level*0.05 };
}

function handleInput(char, backspace=false){
  if(!activeEnemy) return;
  if(backspace){
    activeEnemy.typed = activeEnemy.typed.slice(0,-1);
  } else {
    typedChars++;
    if(activeEnemy.word[activeEnemy.typed.length] === char){
      activeEnemy.typed += char;
      correctChars++;
    } else {
      hp = Math.max(0, hp - 1); // wrong char penalty
    }
    if(activeEnemy.typed === activeEnemy.word){
      // defeated
      score += Math.floor(activeEnemy.word.length * 10 * (1 + level*0.05));
      wordsCompleted++;
      hp = Math.min(100, hp + 5);
      activeEnemy = null;
      if(wordsCompleted % 5 === 0) level += 0.6;
      setTimeout(()=>{ if(running && !paused) spawnEnemy(); }, 300);
    }
  }
  updateUI();
}

function loop(){
  if(!running || paused) return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  drawBackground();

  if(activeEnemy){
    activeEnemy.y += activeEnemy.speed;
    drawEnemy(activeEnemy);
    if(activeEnemy.y > canvas.height - 100){
      // enemy hits ship
      hp = Math.max(0, hp - 22);
      activeEnemy = null;
      setTimeout(()=>{ if(running && !paused) spawnEnemy(); }, 600);
    }
  } else {
    spawnEnemy();
  }

  drawShip();
  hpBar.style.width = hp + '%';
  if(hp <= 0){
    endGame();
    return;
  }
  requestAnimationFrame(loop);
}

function drawEnemy(e){
  ctx.fillStyle = "#111";
  ctx.fillRect(e.x - 70, e.y - 22, 140, 44);
  ctx.font = "18px monospace";
  ctx.textBaseline = "middle";
  const typed = e.typed;
  const rem = e.word.slice(typed.length);
  ctx.fillStyle = "#00e6ff";
  ctx.fillText(typed, e.x - 60, e.y + 0);
  ctx.fillStyle = "#ddd";
  ctx.fillText(rem, e.x - 60 + ctx.measureText(typed).width, e.y + 0);
}

function drawShip(){
  const w=36,h=24;
  const x = canvas.width/2 - w/2;
  const y = canvas.height - 56;
  ctx.fillStyle = "#fff";
  ctx.fillRect(x,y,w,h);
  ctx.fillStyle = "#888";
  ctx.fillRect(x+4,y+6,w-8,6);
}

function updateUI(){
  scoreDisplay.textContent = "Score: " + score;
  wordsDisplay.textContent = "Words: " + wordsCompleted;
  const accuracy = typedChars === 0 ? 100 : Math.round((correctChars/typedChars)*100);
  accuracyDisplay.textContent = "Accuracy: " + accuracy + "%";
}

function endGame(){
  running = false;
  finalScore.textContent = score;
  finalAccuracy.textContent = (typedChars === 0 ? 0 : Math.round((correctChars/typedChars)*100)) + '%';
  usernameModal.style.display = 'flex';
}

// --- analytics submission flow ---
async function handleSubmitScore(){
  const username = (usernameInput.value || 'Anonymous').trim().slice(0,32);
  const payload = {
    username,
    score,
    accuracy: typedChars === 0 ? 0 : Math.round((correctChars/typedChars)*100),
    words: wordsCompleted,
    duration: Math.round((Date.now() - startTime)/1000)
  };
  const ok = await submitScoreToServer(payload);
  if(!ok) saveLocalScore(payload);
  usernameModal.style.display = 'none';
  await fetchAndShowLeaderboard();
}

async function fetchAndShowLeaderboard(){
  leaderList.innerHTML = '<li>Loading...</li>';
  leaderModal.style.display = 'flex';
  const serverTop = await fetchTopFromServer(20);
  if(serverTop && serverTop.length){
    renderLeader(serverTop);
  } else {
    const local = getLocalTop(20);
    renderLeader(local);
  }
}

function renderLeader(list){
  leaderList.innerHTML = '';
  if(!list || list.length === 0){
    leaderList.innerHTML = '<li>No scores yet</li>';
    return;
  }
  list.forEach((r, idx) => {
    const li = document.createElement('li');
    const time = r.created_at ? (' • ' + new Date(r.created_at).toLocaleString()) : '';
    li.innerHTML = `<strong>${idx+1}. ${escapeHtml(r.username || 'Anon')}</strong> — ${r.score} pts — ${r.accuracy}% — ${r.words}w${time}`;
    leaderList.appendChild(li);
  });
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m];}); }

// create minimal starfield background
function drawBackground(){
  const g = ctx.createLinearGradient(0,0,0,canvas.height);
  g.addColorStop(0,'#001219'); g.addColorStop(1,'#001726');
  ctx.fillStyle = g;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  for(let i=0;i<6;i++){
    const x = (i*97 + (Date.now()/300 + i*13) % canvas.width) % canvas.width;
    const y = (i*43 + (Date.now()/400 + i*21) % canvas.height) % canvas.height;
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(x,y,2,2);
  }
}

// expose spawn for debugging
window.spawnEnemy = spawnEnemy;
