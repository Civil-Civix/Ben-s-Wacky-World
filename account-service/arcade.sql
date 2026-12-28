CREATE TABLE IF NOT EXISTS arcade_scores (
 game TEXT NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 score INTEGER NOT NULL CHECK(score>0),
 updated INTEGER NOT NULL,
 PRIMARY KEY(game,user_id)
);
CREATE INDEX IF NOT EXISTS arcade_rank ON arcade_scores(game,score);
