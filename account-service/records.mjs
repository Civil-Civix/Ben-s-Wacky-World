import {arcadeGames} from './arcade.mjs';
import tracks from './poly-tracks.mjs';

const trackIds = new Set(tracks.map(track => track.id));

// The current personal bests identify a record only when the best value is unique.
// The event key permanently limits each player to one award per board.
export async function awardRecords(env, now, game = null, trackId = null, userId = null) {
 if (game !== null && game !== 'polytrack' && !arcadeGames.has(game)) return;
 if (trackId !== null && (game !== 'polytrack' || !trackIds.has(trackId))) return;
 const games = [...arcadeGames];
 const trackList = [...trackIds];
 const sql = `
 WITH entries AS (
   SELECT 'arcade' AS kind, a.game AS board, a.user_id,
     CASE WHEN a.game IN ('bigtowertinysquare','bigtowertinysquare2') THEN -a.score ELSE a.score END AS value
   FROM arcade_scores a JOIN users u ON u.id=a.user_id
   WHERE u.banned=0 AND u.suspended_until<=? AND a.game IN (${games.map(()=>'?').join(',')})
   UNION ALL
   SELECT 'polytrack', p.track, p.user_id, -p.frames
   FROM poly_records p JOIN users u ON u.id=p.user_id
   WHERE u.banned=0 AND u.suspended_until<=? AND p.track IN (${trackList.map(()=>'?').join(',')})
 ), ranked AS (
   SELECT *, COUNT(*) OVER(PARTITION BY kind,board) AS players,
     COUNT(*) OVER(PARTITION BY kind,board,value) AS ties,
     MAX(value) OVER(PARTITION BY kind,board) AS best
   FROM entries
   WHERE (? IS NULL OR (kind='arcade' AND board=?)
     OR (kind='polytrack' AND ?='polytrack' AND (? IS NULL OR board=?)))
 )
 INSERT OR IGNORE INTO xp_events(user_id,event_key,xp,created)
 SELECT user_id, CASE WHEN kind='polytrack' THEN 'record:polytrack:' || board ELSE 'record:' || board END,
   CASE WHEN players>=300 THEN 5000 WHEN players>=200 THEN 4000
        WHEN players>=100 THEN 2750 WHEN players>=50 THEN 1750
        WHEN players>=25 THEN 1000 WHEN players>=10 THEN 500
        WHEN players>=5 THEN 250 ELSE 0 END, ?
 FROM ranked WHERE value=best AND ties=1 AND players>=5 AND (? IS NULL OR user_id=?)
 `;
 return env.DB.prepare(sql).bind(now,...games,now,...trackList,game,game,game,trackId,trackId,now,userId,userId).run();
}
/** Check the previous eligible board before saving a submitted personal best. */
export async function isNewRecord(env, now, game, userId, score, trackId = null) {
 if (!Number.isSafeInteger(score) || score<=0) return false;
 let table, column, key, metric;
 if (game==='polytrack' && trackIds.has(trackId)) {
  table='poly_records'; column='frames'; key=trackId; metric=-score;
 } else if (arcadeGames.has(game) && trackId===null) {
  table='arcade_scores'; column='score'; key=game;
  metric=(game==='bigtowertinysquare'||game==='bigtowertinysquare2') ? -score : score;
 } else return false;
 const field=table==='poly_records'?'track':'game';
 const expression=(table==='poly_records'||(game==='bigtowertinysquare'||game==='bigtowertinysquare2'))?'-s.'+column:'s.'+column;
 const row=await env.DB.prepare(`SELECT MAX(${expression}) AS best,
   MAX(CASE WHEN s.user_id=? THEN ${expression} END) AS own
   FROM ${table} s JOIN users u ON u.id=s.user_id
   WHERE s.${field}=? AND u.banned=0 AND u.suspended_until<=?`).bind(userId,key,now).first();
 return row.best===null || (metric>row.best && row.own!==row.best);
}