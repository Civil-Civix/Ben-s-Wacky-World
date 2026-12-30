import {friendFilter} from './friends.mjs';
import {arcadeGames} from './arcade.mjs';
import {progressPreview,syncProgress} from './progression.mjs';
import tracks from './poly-tracks.mjs';

const threshold=n=>(n-1)*(210+5*(n-2));
const active='u.banned=0 AND u.suspended_until<=?';
const awards=new Map(progressPreview(0).lifetime.filter(a=>a.id!=='playtime').map(({id,title,game,target,xp})=>[id,{id,title,game,target,xp}]));
const pinSQL="SELECT p.pins FROM achievement_pins p WHERE p.user_id=?";
function pinned(row){
 return JSON.parse(row?.pins||'[]').filter(id=>awards.has(id));
}
export async function publicPins(db,userId){
 return pinned(await db.prepare(pinSQL).bind(userId).first()).map(id=>awards.get(id));
}
const keys=[...awards.keys()].map(id=>'milestone:'+id);
// Each user can earn an event key once. Include eligible users with zero XP in the denominator.
const raritySQL='WITH eligible AS (SELECT u.id FROM users u WHERE '+active+') '+
 'SELECT event_key,100.0*COUNT(*)/(SELECT COUNT(*) FROM eligible) AS percent FROM xp_events e '+
 'JOIN eligible u ON u.id=e.user_id WHERE event_key IN ('+keys.map(()=>'?').join(',')+') GROUP BY event_key';
function rarity(rows){
 const rates=new Map(rows.results.map(r=>[r.event_key,r.percent]));
 return Object.fromEntries([...awards.keys()].map(id=>[id,rates.get('milestone:'+id)??0]));
}
const joins=' FROM users u LEFT JOIN xp_totals x ON x.user_id=u.id LEFT JOIN xp_cosmetics c ON c.user_id=u.id ';
const xp='COALESCE(x.xp,0)';
const read='SELECT u.id,'+xp+' AS xp,COALESCE(c.equipped,0) AS equipped'+joins;
const gameNames={deathrun3d:'Death Run 3D',bigtowertinysquare:'Big Tower Tiny Square',snowrider3d:'Snow Rider 3D',crossyroad:'Crossy Road',chromedino:'Dino Game',colorswitch:'Color Switch',slope:'Slope',cleggycar:'Eggy Car',reincarnage:'Reincarnage',stack:'Stack',subwaysurfers:'Subway Surfers',flappybird:'Flappy Bird',bigtowertinysquare2:'Big Tower Tiny Square 2'};
// Record awards are permanent. Only show a record as held while no active rival matches or beats it.
const heldSQL=[
 ['arcade_scores','game','score','>=',"a.game NOT IN ('bigtowertinysquare','bigtowertinysquare2')"],
 ['arcade_scores','game','score','<=',"a.game IN ('bigtowertinysquare','bigtowertinysquare2')"],
 ['poly_records','track','frames','<=','1']
].map(([table,board,value,comparison,filter])=>
 "SELECT "+(board==='track'?"'polytrack'":"a.game")+" AS game,a."+board+" AS board,a."+value+" AS value FROM "+table+" a "+
 "WHERE a.user_id=? AND "+filter+" AND NOT EXISTS (SELECT 1 FROM "+table+" b JOIN users u ON u.id=b.user_id "+
 "WHERE b."+board+"=a."+board+" AND b."+value+comparison+"a."+value+" AND b.user_id<>a.user_id AND "+active+")"
).join(' UNION ALL ')+' ORDER BY game,board';
function heldRecord({game,board,value}){
 if(game==='polytrack'){
  const track=tracks.find(t=>t.id===board);
  return track?{title:'Poly Track · '+track.name,game,display:(value/1000).toFixed(3)+'s'}:null;
 }
 if(!Object.hasOwn(gameNames,game))return null;
 const display=(game==='bigtowertinysquare'||game==='bigtowertinysquare2')?Math.floor(value/60000)+':'+String(Math.floor(value/1000)%60).padStart(2,'0')+(game==='bigtowertinysquare'?'.'+String(value%1000).padStart(3,'0'):''):value.toLocaleString('en-US')+(game==='cleggycar'?' m':' points');
 return {title:gameNames[game],game,display};
}
export async function publicCareer(db,userId,now){
 const [total,held,events,saved]=await db.batch([
  db.prepare('SELECT xp FROM xp_totals WHERE user_id=?').bind(userId),
  db.prepare(heldSQL).bind(userId,now,userId,now,userId,now),
  db.prepare('SELECT event_key FROM xp_events WHERE user_id=? AND event_key IN ('+keys.map(()=>'?').join(',')+')').bind(userId,...keys),
  db.prepare(pinSQL).bind(userId)
 ]);
 const earned=new Set(events.results.map(e=>e.event_key.slice('milestone:'.length)));
 const lifetime=progressPreview(now).lifetime.filter(a=>awards.has(a.id)).map(({current,...item})=>({...item,completed:earned.has(item.id)}));
 return {xp:total.results[0]?.xp||0,heldRecords:held.results.map(heldRecord).filter(Boolean),lifetime,pins:pinned(saved.results[0]).filter(id=>earned.has(id))};
}
export function featuredId(now){
 const order=id=>{let h=2166136261;for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
 const pool=[...arcadeGames,'polytrack','pokemonshowdown','krillion'].sort((a,b)=>order(a)-order(b));
 const week=Math.max(0,Math.floor((now-Date.UTC(2026,11,28,7))/604800000));
 return pool[(pool.indexOf('slope')+week)%pool.length];
}
export async function progressAPI({path,request,url,env,me,now,json,fail,body,publicUser,friendId}){
 const db=env.DB,q=url.searchParams;
 if(path==='/leaderboard'){
  const search=(q.get('q')||'').toLowerCase().slice(0,20).replace(/[^a-z0-9_]/g,'');
  const offset=Math.min(100000,Math.max(0,parseInt(q.get('offset'))||0));
  const cte='WITH board AS (SELECT u.*,'+xp+' AS xp,RANK() OVER(ORDER BY '+xp+' DESC) AS rank'+joins+' WHERE '+active+(friendId?' AND '+friendFilter('u'):'')+') ';
  const args=[now,...(friendId?[friendId,friendId,friendId]:[])];
  const [rows,top]=await db.batch([db.prepare(cte+'SELECT * FROM board WHERE instr(lower(username),?)>0 ORDER BY rank,username_key LIMIT 51 OFFSET ?').bind(...args,search,offset),db.prepare(cte+'SELECT * FROM board ORDER BY rank,username_key LIMIT 3').bind(...args)]);
  const map=r=>({...publicUser(r),rank:r.rank,xp:r.xp});
  return json({users:rows.results.slice(0,50).map(map),top:top.results.map(map),hasMore:rows.results.length>50});
 }
 if(path==='/progression/levels'){
  const ids=[...new Set((q.get('ids')||'').split(',').filter(x=>/^[a-zA-Z0-9_-]{1,64}$/.test(x)))].slice(0,60);
  if(!ids.length)return json({players:[]});
  const rows=await db.prepare(read+' WHERE '+active+' AND u.id IN ('+ids.map(()=>'?').join(',')+')').bind(now,...ids).all();
  return json({players:rows.results});
 }
 if(path==='/progression/equip'){
  const {equipped}=await body(request,128);
  if(!Number.isInteger(equipped)||equipped<0||equipped>100||equipped%5)fail(400,'Choose a valid reward.');
  const row=await db.prepare('SELECT xp FROM xp_totals WHERE user_id=?').bind(me.id).first();
  if(equipped&&(row?.xp||0)<threshold(equipped))fail(403,'Reach this level to unlock the reward.');
  await db.prepare('INSERT INTO xp_cosmetics(user_id,equipped) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET equipped=excluded.equipped').bind(me.id,equipped).run();
  return json({equipped});
 }
 if(path==='/progression/pins'){
  if(!me)fail(401,'Sign in to pin achievements.');
  const pins=(await body(request,512))?.pins;
  if(!Array.isArray(pins)||pins.length>3||new Set(pins).size!==pins.length||pins.some(id=>!awards.has(id)))fail(400,'Choose up to three distinct achievements.');
  if(pins.length){
   const earned=await db.prepare('SELECT COUNT(*) AS n FROM xp_events WHERE user_id=? AND event_key IN ('+pins.map(()=>'?').join(',')+')').bind(me.id,...pins.map(id=>'milestone:'+id)).first();
   if(earned.n!==pins.length)fail(403,'Earn each achievement before pinning it.');
  }
  await db.prepare('INSERT INTO achievement_pins(user_id,pins) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET pins=excluded.pins').bind(me.id,JSON.stringify(pins)).run();
  return json({pins});
 }
 const rates=db.prepare(raritySQL).bind(now,...keys);
 if(!me)return json({...progressPreview(now),rank:null,equipped:0,records:[],heldRecords:[],pins:[],rarity:rarity(await rates.all())});
 const progress=await syncProgress(env,me.id,now);
 const [rank,cosmetic,events,held,saved,stats]=await db.batch([
  db.prepare('SELECT COUNT(*)+1 AS position'+joins+' WHERE '+active+' AND '+xp+'>?').bind(now,progress.xp),
  db.prepare('SELECT equipped FROM xp_cosmetics WHERE user_id=?').bind(me.id),
  db.prepare("SELECT event_key,xp FROM xp_events WHERE user_id=? AND event_key LIKE 'record:%' ORDER BY created DESC").bind(me.id),
  db.prepare(heldSQL).bind(me.id,now,me.id,now,me.id,now),db.prepare(pinSQL).bind(me.id),rates
 ]);
 const records=events.results.map(e=>{
  const [,game,track]=e.event_key.split(':');
  const title=track?'Poly Track · '+(tracks.find(t=>t.id===track)?.name||'Track'):gameNames[game]||game;
  return {id:e.event_key,title:title+' world record',game,xp:e.xp,target:1,current:1,completed:true};
 });
 return json({...progress,pins:pinned(saved.results[0]),rarity:rarity(stats),rank:rank.results[0].position,equipped:cosmetic.results[0]?.equipped||0,records,heldRecords:held.results.map(heldRecord).filter(Boolean)});
}
