// tries server first, falls back to localStorage
async function fetchServerTop(n=20){
  try {
    const res = await fetch(`/api/leaderboard/top/${n}`);
    if(!res.ok) throw new Error('no server');
    const json = await res.json();
    return json;
  } catch(e){
    return null;
  }
}

function getLocalTop(n=20){
  const arr = JSON.parse(localStorage.getItem('elemental_scores') || '[]');
  arr.sort((a,b)=> (b.score - a.score) || (b.accuracy - a.accuracy));
  return arr.slice(0,n);
}

function renderList(list){
  const ul = document.getElementById('leaderList');
  ul.innerHTML = '';
  if(!list || list.length === 0) {
    ul.innerHTML = '<li class="no-scores">No scores yet</li>';
    return;
  }
  list.forEach((r, i) => {
    const li = document.createElement('li');
    const date = r.date || r.created_at || '';
    const ach = r.achievements || '';
    const formattedDate = date ? new Date(date).toLocaleString() : '';
    li.innerHTML = `
      <div class="entry-rank">${i+1}</div>
      <div class="entry-name">${escapeHtml(r.name || r.username || 'Anon')}</div>
      <div class="entry-stats">
        <div class="stat-item"><span class="stat-label">Score:</span> <span class="stat-value">${r.score}</span></div>
        <div class="stat-item"><span class="stat-label">Accuracy:</span> <span class="stat-value">${r.accuracy}%</span></div>
        <div class="stat-item"><span class="stat-label">WPM:</span> <span class="stat-value">${calculateWPM(r.words || 0, r.duration || 0)}</span></div>
      </div>
      ${ach ? `<div class="entry-achievements">${ach}</div>` : ''}
      ${formattedDate ? `<div class="entry-date">${formattedDate}</div>` : ''}
    `;
    ul.appendChild(li);
  });
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

document.getElementById('backHomeBtn').addEventListener('click', ()=> location.href='index.html');
document.getElementById('refreshBtn').addEventListener('click', loadLeaderboard);

async function loadLeaderboard(){
  document.getElementById('leaderList').innerHTML = '<li>Loading...</li>';
  const server = await fetchServerTop(50);
  if(server && server.length){
    renderList(server);
  } else {
    renderList(getLocalTop(50));
  }
}

window.addEventListener('load', loadLeaderboard);

function calculateWPM(words, durationSeconds) {
  const minutes = durationSeconds / 60;
  return minutes > 0 ? (words / minutes).toFixed(2) : 0;
}
