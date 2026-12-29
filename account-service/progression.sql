CREATE TABLE IF NOT EXISTS xp_events (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 event_key TEXT NOT NULL, xp INTEGER NOT NULL CHECK(xp>0), created INTEGER NOT NULL,
 PRIMARY KEY(user_id,event_key)
);
CREATE VIEW IF NOT EXISTS xp_totals AS SELECT user_id,SUM(xp) AS xp FROM xp_events GROUP BY user_id;
CREATE TABLE IF NOT EXISTS xp_cosmetics (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 equipped INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS xp_activity (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL, game TEXT NOT NULL, seconds INTEGER NOT NULL DEFAULT 0 CHECK(seconds>=0),
 PRIMARY KEY(user_id,day,game)
);
CREATE TABLE IF NOT EXISTS xp_scores (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 day TEXT NOT NULL, game TEXT NOT NULL, score INTEGER NOT NULL CHECK(score>0),
 PRIMARY KEY(user_id,day,game)
);
CREATE INDEX IF NOT EXISTS xp_krillion_user_score ON krillion_results(user_id,score);
CREATE TRIGGER IF NOT EXISTS xp_krillion_score AFTER INSERT ON krillion_results
WHEN NEW.score>0 BEGIN
 INSERT INTO xp_scores(user_id,day,game,score)
 VALUES(NEW.user_id,date(NEW.finished/1000,'unixepoch','-7 hours'),'krillion',NEW.score)
 ON CONFLICT(user_id,day,game) DO UPDATE SET score=MAX(score,excluded.score);
END;
CREATE TRIGGER IF NOT EXISTS xp_poly_score BEFORE INSERT ON poly_records BEGIN
 INSERT INTO xp_scores(user_id,day,game,score)
 VALUES(NEW.user_id,date(NEW.updated/1000,'unixepoch','-7 hours'),'polytrack:'||NEW.track,NEW.frames)
 ON CONFLICT(user_id,day,game) DO UPDATE SET score=MIN(score,excluded.score);
END;
