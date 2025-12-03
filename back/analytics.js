import fs from 'fs';

// Load data
const data = JSON.parse(fs.readFileSync('db.json', 'utf8'));
const leaderboard = data.leaderboard;

// Helper: Calculate WPM
function calculateWPM(words, durationSeconds) {
  const minutes = durationSeconds / 60;
  return minutes > 0 ? parseFloat((words / minutes).toFixed(2)) : 0;
}

// Helper: Calculate mean
function mean(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

// Helper: Calculate median
function median(arr) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Helper: Calculate standard deviation
function stdDev(arr) {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance = arr.reduce((a, b) => a + Math.pow(b - m, 2), 0) / arr.length;
  return Math.sqrt(variance);
}

// Helper: Calculate Pearson correlation
function pearsonCorrelation(x, y) {
  if (x.length !== y.length || x.length < 2) return null;
  const n = x.length;
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((a, b, i) => a + b * y[i], 0);
  const sumX2 = x.reduce((a, b) => a + b * b, 0);
  const sumY2 = y.reduce((a, b) => a + b * b, 0);
  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX ** 2) * (n * sumY2 - sumY ** 2));
  return denominator === 0 ? null : numerator / denominator;
}

// Function to compute analytics
export function getAnalytics() {
  // Prepare data arrays
  const scores = [];
  const accuracies = [];
  const wpms = [];
  const wordsList = [];
  const durations = [];
  const achievementsList = [];
  const uniquePlayers = new Set();

  leaderboard.forEach(entry => {
    scores.push(entry.score);
    accuracies.push(entry.accuracy);
    wpms.push(calculateWPM(entry.words, entry.duration));
    wordsList.push(entry.words);
    durations.push(entry.duration);
    if (entry.achievements) {
      achievementsList.push(...entry.achievements.split(', '));
    }
    uniquePlayers.add(entry.name || 'Anon');
  });

  // Basic stats
  const totalGames = leaderboard.length;
  const uniquePlayersCount = uniquePlayers.size;

  // Score stats
  const scoreStats = {
    min: Math.min(...scores),
    max: Math.max(...scores),
    mean: mean(scores).toFixed(2),
    median: median(scores).toFixed(2),
    stdDev: stdDev(scores).toFixed(2)
  };

  // Accuracy stats
  const accuracyStats = {
    min: Math.min(...accuracies),
    max: Math.max(...accuracies),
    mean: mean(accuracies).toFixed(2),
    median: median(accuracies).toFixed(2),
    stdDev: stdDev(accuracies).toFixed(2)
  };

  // WPM stats
  const wpmStats = {
    min: Math.min(...wpms),
    max: Math.max(...wpms),
    mean: mean(wpms).toFixed(2),
    median: median(wpms).toFixed(2),
    stdDev: stdDev(wpms).toFixed(2)
  };

  // Words stats
  const wordsStats = {
    min: Math.min(...wordsList),
    max: Math.max(...wordsList),
    mean: mean(wordsList).toFixed(2),
    median: median(wordsList).toFixed(2),
    stdDev: stdDev(wordsList).toFixed(2)
  };

  // Duration stats
  const durationStats = {
    min: Math.min(...durations),
    max: Math.max(...durations),
    mean: mean(durations).toFixed(2),
    median: median(durations).toFixed(2),
    stdDev: stdDev(durations).toFixed(2)
  };

  // Achievements frequency
  const achievementFreq = {};
  achievementsList.forEach(ach => {
    achievementFreq[ach] = (achievementFreq[ach] || 0) + 1;
  });
  const sortedAchievements = Object.entries(achievementFreq)
    .sort((a, b) => b[1] - a[1])
    .map(([ach, count]) => ({ achievement: ach, count }));

  // Correlations
  const scoreAccuracyCorr = pearsonCorrelation(scores, accuracies);
  const scoreWpmCorr = pearsonCorrelation(scores, wpms);
  const accuracyWpmCorr = pearsonCorrelation(accuracies, wpms);

  return {
    totalGames,
    uniquePlayersCount,
    scoreStats,
    accuracyStats,
    wpmStats,
    wordsStats,
    durationStats,
    achievements: sortedAchievements,
    correlations: {
      scoreAccuracy: scoreAccuracyCorr !== null ? scoreAccuracyCorr.toFixed(2) : 'N/A',
      scoreWpm: scoreWpmCorr !== null ? scoreWpmCorr.toFixed(2) : 'N/A',
      accuracyWpm: accuracyWpmCorr !== null ? accuracyWpmCorr.toFixed(2) : 'N/A'
    }
  };
}

// If run directly, print to console
if (import.meta.url === `file://${process.argv[1]}`) {
  const analytics = getAnalytics();
  console.log('=== ELEMENTAL GAME ANALYTICS ===');
  console.log(`Total Games Played: ${analytics.totalGames}`);
  console.log(`Unique Players: ${analytics.uniquePlayersCount}`);
  console.log('');

  console.log('SCORE STATISTICS:');
  console.log(`  Min: ${analytics.scoreStats.min}, Max: ${analytics.scoreStats.max}, Mean: ${analytics.scoreStats.mean}, Median: ${analytics.scoreStats.median}, Std Dev: ${analytics.scoreStats.stdDev}`);
  console.log('');

  console.log('ACCURACY STATISTICS (%):');
  console.log(`  Min: ${analytics.accuracyStats.min}, Max: ${analytics.accuracyStats.max}, Mean: ${analytics.accuracyStats.mean}, Median: ${analytics.accuracyStats.median}, Std Dev: ${analytics.accuracyStats.stdDev}`);
  console.log('');

  console.log('WPM STATISTICS:');
  console.log(`  Min: ${analytics.wpmStats.min}, Max: ${analytics.wpmStats.max}, Mean: ${analytics.wpmStats.mean}, Median: ${analytics.wpmStats.median}, Std Dev: ${analytics.wpmStats.stdDev}`);
  console.log('');

  console.log('WORDS COMPLETED STATISTICS:');
  console.log(`  Min: ${analytics.wordsStats.min}, Max: ${analytics.wordsStats.max}, Mean: ${analytics.wordsStats.mean}, Median: ${analytics.wordsStats.median}, Std Dev: ${analytics.wordsStats.stdDev}`);
  console.log('');

  console.log('GAME DURATION STATISTICS (seconds):');
  console.log(`  Min: ${analytics.durationStats.min}, Max: ${analytics.durationStats.max}, Mean: ${analytics.durationStats.mean}, Median: ${analytics.durationStats.median}, Std Dev: ${analytics.durationStats.stdDev}`);
  console.log('');

  console.log('ACHIEVEMENTS FREQUENCY:');
  if (analytics.achievements.length) {
    analytics.achievements.forEach(item => console.log(`  ${item.achievement}: ${item.count}`));
  } else {
    console.log('  No achievements recorded');
  }
  console.log('');

  console.log('CORRELATIONS:');
  console.log(`  Score vs Accuracy: ${analytics.correlations.scoreAccuracy}`);
  console.log(`  Score vs WPM: ${analytics.correlations.scoreWpm}`);
  console.log(`  Accuracy vs WPM: ${analytics.correlations.accuracyWpm}`);
  console.log('');
  console.log('Note: Correlation values range from -1 (perfect negative) to 1 (perfect positive). 0 means no correlation.');
}