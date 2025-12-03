// Fetch analytics from server
async function fetchAnalytics(){
  try {
    const res = await fetch('/api/analytics');
    if(!res.ok) throw new Error('Failed to fetch analytics');
    const json = await res.json();
    return json;
  } catch(e){
    console.error('Error fetching analytics:', e);
    return null;
  }
}

function renderAnalytics(data){
  const container = document.getElementById('analyticsContainer');
  if(!data) {
    container.innerHTML = '<div class="error">Failed to load analytics data</div>';
    return;
  }

  container.innerHTML = `
    <div class="analytics-section">
      <h2>Overview</h2>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Total Games Played</div>
          <div class="stat-value">${data.totalGames}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Players</div>
          <div class="stat-value">${data.uniquePlayersCount}</div>
        </div>
      </div>
    </div>

    <div class="analytics-section">
      <h2>Score Statistics</h2>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Minimum</div>
          <div class="stat-value">${data.scoreStats.min}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Maximum</div>
          <div class="stat-value">${data.scoreStats.max}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Mean</div>
          <div class="stat-value">${data.scoreStats.mean}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Median</div>
          <div class="stat-value">${data.scoreStats.median}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Standard Deviation</div>
          <div class="stat-value">${data.scoreStats.stdDev}</div>
        </div>
      </div>
    </div>

    <div class="analytics-section">
      <h2>Accuracy Statistics (%)</h2>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Minimum</div>
          <div class="stat-value">${data.accuracyStats.min}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Maximum</div>
          <div class="stat-value">${data.accuracyStats.max}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Mean</div>
          <div class="stat-value">${data.accuracyStats.mean}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Median</div>
          <div class="stat-value">${data.accuracyStats.median}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Standard Deviation</div>
          <div class="stat-value">${data.accuracyStats.stdDev}</div>
        </div>
      </div>
    </div>

    <div class="analytics-section">
      <h2>WPM Statistics</h2>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Minimum</div>
          <div class="stat-value">${data.wpmStats.min}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Maximum</div>
          <div class="stat-value">${data.wpmStats.max}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Mean</div>
          <div class="stat-value">${data.wpmStats.mean}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Median</div>
          <div class="stat-value">${data.wpmStats.median}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Standard Deviation</div>
          <div class="stat-value">${data.wpmStats.stdDev}</div>
        </div>
      </div>
    </div>
    
    <div class="analytics-section">
      <h2>Achievements Frequency</h2>
      <div class="achievements-list">
        ${data.achievements.length ? data.achievements.map(item => `
          <div class="achievement-item">
            <span class="achievement-name">${item.achievement}</span>
            <span class="achievement-count">${item.count}</span>
          </div>
        `).join('') : '<div class="no-achievements">No achievements recorded</div>'}
      </div>
    </div>

    <div class="analytics-section">
      <h2>Correlations</h2>
      <div class="correlation-note">Correlation values range from -1 (perfect negative) to 1 (perfect positive). 0 means no correlation.</div>
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">Score vs Accuracy</div>
          <div class="stat-value">${data.correlations.scoreAccuracy}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Score vs WPM</div>
          <div class="stat-value">${data.correlations.scoreWpm}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Accuracy vs WPM</div>
          <div class="stat-value">${data.correlations.accuracyWpm}</div>
        </div>
      </div>
    </div>
  `;
}

document.getElementById('backHomeBtn').addEventListener('click', ()=> location.href='index.html');
document.getElementById('refreshBtn').addEventListener('click', loadAnalytics);

async function loadAnalytics(){
  document.getElementById('analyticsContainer').innerHTML = '<div id="loading">Loading analytics...</div>';
  const data = await fetchAnalytics();
  renderAnalytics(data);
}

window.addEventListener('load', loadAnalytics);