CREATE Table if not EXISTS users (
    id int AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

CREATE Table if not EXISTS score (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    score INT NOT NULL,
    accuracy FLOAT NOT NULL,
    wpm FLOAT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX idx_user_id ON score(user_id);
CREATE INDEX idx_created_at ON score(created_at);
CREATE INDEX idx_score ON score(score);
CREATE INDEX idx_accuracy ON score(accuracy);
CREATE INDEX idx_wpm ON score(wpm);

CREATE Table if not EXISTS achievements (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    achievement_name VARCHAR(100) NOT NULL,
    achieved_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);