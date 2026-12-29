CREATE TABLE IF NOT EXISTS achievement_pins (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 pins TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS xp_events_by_key ON xp_events(event_key,user_id);
