// analytics.js - helper functions for storing/fetching leaderboard & analytics
export async function submitScoreToServer(payload){
  // returns true if server accepted
  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    });
    if(!res.ok) throw new Error('Server rejected');
    return true;
  } catch(err){
    console.warn('Server submit failed:', err);
    return false;
  }
}

export async function fetchTopFromServer(n=20){
  try {
    const res = await fetch(`/api/leaderboard/top/${n}`);
    if(!res.ok) throw new Error('No server');
    const data = await res.json();
    return data;
  } catch(err){
    console.warn('Fetch top failed:', err);
    return null;
  }
}

const LOCAL_KEY = 'elemental_scores_v1';
export function saveLocalScore(payload){
  const arr = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  arr.push(Object.assign({created_at: new Date().toISOString()}, payload));
  localStorage.setItem(LOCAL_KEY, JSON.stringify(arr));
}
export function getLocalTop(n=20){
  const arr = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  arr.sort((a,b)=> (b.score - a.score) || (b.accuracy - a.accuracy) || (a.duration - b.duration));
  return arr.slice(0,n);
}
