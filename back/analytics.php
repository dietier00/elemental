<?php
header('Content-Type: application/json');
require_once 'db_con.php';

// Helper functions
function mean($arr) {
    return count($arr) ? array_sum($arr) / count($arr) : 0;
}

function median($arr) {
    if (empty($arr)) return 0;
    sort($arr);
    $count = count($arr);
    $mid = floor($count / 2);
    return $count % 2 ? $arr[$mid] : ($arr[$mid - 1] + $arr[$mid]) / 2;
}

function stdDev($arr) {
    if (count($arr) < 2) return 0;
    $m = mean($arr);
    $variance = array_sum(array_map(function($x) use ($m) { return pow($x - $m, 2); }, $arr)) / count($arr);
    return sqrt($variance);
}

function pearsonCorrelation($x, $y) {
    if (count($x) !== count($y) || count($x) < 2) return null;
    $n = count($x);
    $sumX = array_sum($x);
    $sumY = array_sum($y);
    $sumXY = array_sum(array_map(function($a, $b) { return $a * $b; }, $x, $y));
    $sumX2 = array_sum(array_map(function($a) { return $a * $a; }, $x));
    $sumY2 = array_sum(array_map(function($a) { return $a * $a; }, $y));
    $numerator = $n * $sumXY - $sumX * $sumY;
    $denominator = sqrt(($n * $sumX2 - $sumX * $sumX) * ($n * $sumY2 - $sumY * $sumY));
    return $denominator == 0 ? null : $numerator / $denominator;
}

try {
    // Fetch scores
    $stmt = $pdo->query("SELECT score, accuracy, wpm FROM score");
    $scoresData = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Fetch unique players
    $stmt = $pdo->query("SELECT COUNT(DISTINCT user_id) as unique_players FROM score");
    $uniquePlayers = $stmt->fetch(PDO::FETCH_ASSOC)['unique_players'];

    // Fetch achievements
    $stmt = $pdo->query("SELECT achievement_name FROM achievements");
    $achievementsData = $stmt->fetchAll(PDO::FETCH_COLUMN);

    $scores = array_column($scoresData, 'score');
    $accuracies = array_column($scoresData, 'accuracy');
    $wpms = array_column($scoresData, 'wpm');

    $totalGames = count($scores);

    // Score stats
    $scoreStats = [
        'min' => $scores ? min($scores) : 0,
        'max' => $scores ? max($scores) : 0,
        'mean' => number_format(mean($scores), 2),
        'median' => number_format(median($scores), 2),
        'stdDev' => number_format(stdDev($scores), 2)
    ];

    // Accuracy stats
    $accuracyStats = [
        'min' => $accuracies ? min($accuracies) : 0,
        'max' => $accuracies ? max($accuracies) : 0,
        'mean' => number_format(mean($accuracies), 2),
        'median' => number_format(median($accuracies), 2),
        'stdDev' => number_format(stdDev($accuracies), 2)
    ];

    // WPM stats
    $wpmStats = [
        'min' => $wpms ? min($wpms) : 0,
        'max' => $wpms ? max($wpms) : 0,
        'mean' => number_format(mean($wpms), 2),
        'median' => number_format(median($wpms), 2),
        'stdDev' => number_format(stdDev($wpms), 2)
    ];

    // Achievements frequency
    $achievementFreq = array_count_values($achievementsData);
    $sortedAchievements = array_map(function($ach, $count) {
        return ['achievement' => $ach, 'count' => $count];
    }, array_keys($achievementFreq), $achievementFreq);
    usort($sortedAchievements, function($a, $b) { return $b['count'] <=> $a['count']; });

    // Correlations
    $scoreAccuracyCorr = pearsonCorrelation($scores, $accuracies);
    $scoreWpmCorr = pearsonCorrelation($scores, $wpms);
    $accuracyWpmCorr = pearsonCorrelation($accuracies, $wpms);

    $analytics = [
        'totalGames' => $totalGames,
        'uniquePlayersCount' => $uniquePlayers,
        'scoreStats' => $scoreStats,
        'accuracyStats' => $accuracyStats,
        'wpmStats' => $wpmStats,
        'achievements' => $sortedAchievements,
        'correlations' => [
            'scoreAccuracy' => $scoreAccuracyCorr !== null ? number_format($scoreAccuracyCorr, 2) : 'N/A',
            'scoreWpm' => $scoreWpmCorr !== null ? number_format($scoreWpmCorr, 2) : 'N/A',
            'accuracyWpm' => $accuracyWpmCorr !== null ? number_format($accuracyWpmCorr, 2) : 'N/A'
        ]
    ];

    echo json_encode($analytics);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}
?>