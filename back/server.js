import express from 'express';
import cors from 'cors';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { fileURLToPath } from 'url';
import { getAnalytics } from './analytics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// DB (lowdb)
const dbFile = path.join(__dirname, 'db.json');
const adapter = new JSONFile(dbFile);
const db = new Low(adapter, { leaderboard: [] });

// ensure data loaded
await db.read();
db.data ||= { leaderboard: [] };

// POST new score
app.post('/api/leaderboard', async (req, res) => {
  const { name='Anonymous', score=0, accuracy=0, words=0, duration=0, achievements='' } = req.body || {};
  db.data.leaderboard.push({ name, score: Number(score), accuracy: Number(accuracy), words: Number(words), duration: Number(duration), achievements, date: new Date().toISOString() });
  await db.write();
  res.json({ ok:true });
});

// In the leaderboard endpoint, e.g., app.get('/api/leaderboard/top/:n', ...)
const calculateWPM = (words, durationSeconds) => {
  const minutes = durationSeconds / 60;
  return minutes > 0 ? parseFloat((words / minutes).toFixed(2)) : 0;
};

// GET top N
app.get('/api/leaderboard/top/:n', async (req, res) => {
  const n = Math.min(200, parseInt(req.params.n || '50'));
  await db.read();
  const sorted = (db.data.leaderboard || []).slice().sort((a,b)=> (b.score - a.score) || (b.accuracy - a.accuracy));
  // When sending data:
  const dataWithWPM = sorted.map(entry => ({
    ...entry,
    wpm: calculateWPM(entry.words, entry.duration)
  }));

  res.json(dataWithWPM.slice(0, n));
});

// GET analytics
app.get('/api/analytics', async (req, res) => {
  try {
    const analytics = getAnalytics();
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to compute analytics' });
  }
});

// serve static frontend (if you place front above back)
app.use('/', express.static(path.join(__dirname, '..', 'front')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log(`Elemental backend listening on http://localhost:${PORT}`));
