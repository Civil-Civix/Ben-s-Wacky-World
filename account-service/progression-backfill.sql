-- Credit previously achieved milestones once, using the same ledger keys as live play.
WITH tiers(game,target,xp,lower_wins) AS (VALUES
('slope',10,50,0),
('slope',25,100,0),
('slope',50,200,0),
('slope',70,350,0),
('slope',100,750,0),
('slope',150,1500,0),
('slope',200,3000,0),
('cleggycar',50,50,0),
('cleggycar',100,100,0),
('cleggycar',250,200,0),
('cleggycar',500,400,0),
('reincarnage',50,50,0),
('reincarnage',100,100,0),
('reincarnage',500,200,0),
('reincarnage',1000,400,0),
('bigtowertinysquare2',1200000,50,1),
('bigtowertinysquare2',900000,100,1),
('bigtowertinysquare2',600000,200,1),
('bigtowertinysquare2',300000,400,1),
('subwaysurfers',500,50,0),
('subwaysurfers',1000,100,0),
('subwaysurfers',5000,200,0),
('subwaysurfers',10000,400,0),
('stack',5,50,0),
('stack',10,100,0),
('stack',25,200,0),
('stack',50,400,0),
('flappybird',3,50,0),
('flappybird',5,100,0),
('flappybird',15,200,0),
('flappybird',30,400,0),
('krillion',100,50,0),
('krillion',300,100,0),
('krillion',500,250,0),
('krillion',700,500,0),
('polytrack',1,50,0),
('polytrack',3,100,0),
('polytrack',7,200,0),
('polytrack',12,400,0),
('polytrack',17,750,0),
('showdown',1,50,0),
('showdown',3,100,0),
('showdown',10,200,0),
('showdown',25,400,0),
('showdown',50,750,0)
), best AS (
 SELECT user_id,game,score FROM arcade_scores
 UNION ALL SELECT user_id,'polytrack',COUNT(DISTINCT track) FROM poly_records GROUP BY user_id
 UNION ALL SELECT winner,'showdown',COUNT(*) FROM battle_results WHERE voided=0 GROUP BY winner
 UNION ALL SELECT user_id,'krillion',MAX(score) FROM krillion_results GROUP BY user_id
)
INSERT OR IGNORE INTO xp_events(user_id,event_key,xp,created)
SELECT b.user_id,'milestone:'||t.game||':'||t.target,t.xp,CAST(strftime('%s','now') AS INTEGER)*1000
FROM best b JOIN tiers t ON b.game=t.game JOIN users u ON u.id=b.user_id
WHERE b.score>0 AND ((t.lower_wins=0 AND b.score>=t.target) OR (t.lower_wins=1 AND b.score<=t.target));
INSERT OR IGNORE INTO xp_events(user_id,event_key,xp,created)
SELECT id,'playtime',CAST(play_ms/600000 AS INTEGER)*5+CASE WHEN play_ms%600000>=300000 THEN 2 ELSE 0 END,CAST(strftime('%s','now') AS INTEGER)*1000 FROM users WHERE play_ms>=300000;
