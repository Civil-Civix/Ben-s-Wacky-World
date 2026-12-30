import {awardRecords,isNewRecord} from './records.mjs';
import {friendFilter} from './friends.mjs';
const timed=new Set(['bigtowertinysquare','bigtowertinysquare2']);
export const arcadeGames=new Set(['slope','cleggycar','reincarnage',...timed,'snowrider3d','crossyroad','deathrun3d','chromedino','colorswitch','subwaysurfers','stack','flappybird']);

export async function saveArcade({env,me,now,data,fail,json,progressionEnabled=false}){
 const {game,score}=data||{};
 if(!arcadeGames.has(game)||!Number.isSafeInteger(score)||score<=0||score>2147483647||
    (game==='bigtowertinysquare2'&&score%1000!==0))fail(400,'Invalid game or score.');
 const comparison=timed.has(game)?'<':'>';
 const newRecord=progressionEnabled && await isNewRecord(env,now,game,me.id,score);
 const result=await env.DB.prepare(
  'INSERT INTO arcade_scores(game,user_id,score,updated) VALUES(?,?,?,?) '+
  'ON CONFLICT(game,user_id) DO UPDATE SET score=excluded.score,updated=excluded.updated '+
  'WHERE excluded.score '+comparison+' arcade_scores.score'
 ).bind(game,me.id,score,now).run();
 if(newRecord && result.meta.changes>0) await awardRecords(env,now,game,null,me.id);
 return json({improved:result.meta.changes>0});
}

export async function arcadeBoard({url,env,now,json,publicUser,friendId}){
 const game=url.searchParams.get('mode');
 const order=timed.has(game)?'ASC':'DESC';
 const q=(url.searchParams.get('q')||'').slice(0,20).toLowerCase().replace(/[^a-z0-9_]/g,''),offset=Math.min(100000,Math.max(0,parseInt(url.searchParams.get('offset'))||0));
 const cte='WITH ranked AS (SELECT u.*,k.score,RANK() OVER(ORDER BY k.score '+order+') AS rank FROM arcade_scores k JOIN users u ON u.id=k.user_id WHERE k.game=? AND u.banned=0 AND u.suspended_until<=?'+(friendId?' AND '+friendFilter('u'):'')+') ';
 const args=[game,now,...(friendId?[friendId,friendId,friendId]:[])];
 const rows=await env.DB.prepare(cte+'SELECT * FROM ranked WHERE instr(lower(username),?)>0 ORDER BY rank,username_key LIMIT 51 OFFSET ?').bind(...args,q,offset).all();
 const top=await env.DB.prepare(cte+'SELECT * FROM ranked ORDER BY rank,username_key LIMIT 3').bind(...args).all();
 const out=r=>({...publicUser(r),score:r.score,rank:r.rank});
 return json({users:rows.results.slice(0,50).map(out),top:top.results.map(out),hasMore:rows.results.length>50});
}
