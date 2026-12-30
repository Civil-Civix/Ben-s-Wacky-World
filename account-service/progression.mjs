const standard=[25,50,100,200],extended=[...standard,350];
// Preserve the original event and pin identifiers even when the displayed target changes.
const games={
 slope:{name:'Slope',daily:25,weekly:70,tiers:[10,25,50,70,100,150,200],rewards:[25,50,100,175,300,500,750]},
 cleggycar:{name:'Eggy Car',daily:150,weekly:350,tiers:[50,100,250,500,1000],rewards:extended},
 reincarnage:{name:'Reincarnage',daily:30,weekly:50,tiers:[50,100,500,1000]},
 bigtowertinysquare2:{name:'Big Tower Tiny Square 2',daily:2100000,weekly:1500000,lower:true,tiers:[2400000,1800000,1320000,960000],ids:[1200000,900000,600000,300000]},
 subwaysurfers:{name:'Subway Surfers',daily:2000,weekly:7500,tiers:[500,1000,5000,10000]},
 stack:{name:'Stack',daily:25,weekly:65,tiers:[10,25,50,80,125],ids:[5,10,25,50,125],rewards:extended},
 flappybird:{name:'Flappy Bird',daily:7,weekly:15,tiers:[3,7,15,25],ids:[3,5,15,30]},
 krillion:{name:'Krillion',daily:300,tiers:[120,200,300,420],ids:[100,300,500,700]},
 polytrack:{name:'Poly Track',daily:1,weekly:3,tiers:[1,3,7,12,17],rewards:extended},
 showdown:{name:'Pokémon Showdown',daily:1,weekly:3,tiers:[1,3,10,25,50],rewards:extended},
 snowrider3d:{name:'Snow Rider 3D',daily:50,weekly:100,tiers:[25,50,100,150]},
 deathrun3d:{name:'Death Run 3D',daily:100,weekly:250,tiers:[100,250,500,750,1000],rewards:extended},
 crossyroad:{name:'Crossy Road',daily:50,weekly:120,tiers:[25,50,100,200]},
 chromedino:{name:'Dino Game',daily:500,weekly:1200,tiers:[200,500,1000,2000]},
 colorswitch:{name:'Color Switch',daily:5,weekly:12,tiers:[3,6,12,20]},
 bigtowertinysquare:{name:'Big Tower Tiny Square',daily:2100000,weekly:1500000,lower:true,tiers:[2400000,1800000,1320000,960000]}
};
function challengeTitle(game,target){
 const name=games[game].name;
 if(games[game].lower)return 'Finish '+name+' in '+target/60000+' minutes or less';
 if(game==='polytrack')return target===1?'Finish a Poly Track race':'Finish '+target+' different Poly Track tracks';
 if(game==='showdown')return 'Win '+target+' Pokémon Showdown '+(target===1?'battle':'battles');
 if(game==='cleggycar')return 'Drive '+target+' m in Eggy Car';
 if(game==='stack')return 'Stack '+target+' blocks';
 return 'Score '+target.toLocaleString('en-US')+' or more in '+name;
}
const keys=Object.keys(games),rotation=keys.filter(k=>!["slope","colorswitch","snowrider3d"].includes(k)),legacyRotation=rotation.slice(0,rotation.indexOf("deathrun3d")),dayMs=86400000,zoneOffset=7*3600000;
export function progressPeriods(now){
 const dayIndex=Math.floor((now-zoneOffset)/dayMs);
 const day=new Date(dayIndex*dayMs).toISOString().slice(0,10);
 const monday=dayIndex-(new Date(dayIndex*dayMs).getUTCDay()+6)%7;
 return {day,week:new Date(monday*dayMs).toISOString().slice(0,10),dayIndex,monday};
}
function challenges(now){
 const p=progressPeriods(now);
 // Add new games at the next Arizona Monday boundary to keep active quests intact.
 const challengeKeys=p.week<'2027-01-04'?legacyRotation:rotation;
 function make(count,seed,period,kind){
  const start=((seed%challengeKeys.length)+challengeKeys.length)%challengeKeys.length;
  const ordered=challengeKeys.slice(start).concat(challengeKeys.slice(0,start));
  // Fill only the vacated weekly slot so the other quests keep their XP amounts.
  const selected=kind==='daily'
   ? ordered.filter(game=>game!=='krillion').slice(0,count-1).concat('krillion')
   : ordered.slice(0,count).map(game=>game==='krillion'?ordered[count]:game);
  return selected.map((game,i)=>{
   const g=games[game];
   const target=g[kind], xp=kind==='daily'?[100,200,300][i]:[400,500,600,700,800,900][i];
   const title=challengeTitle(game,target);
   return {id:kind+':'+period+':'+game,game,title,target,xp,...(g.lower?{lower:true}:{})};
  });
 }
 return {daily:make(3,p.dayIndex,p.day,'daily'),weekly:make(6,Math.floor(p.monday/7),p.week,'weekly'),period:p};
}
function lifetime(values={},playMs=0){
 return keys.flatMap(game=>{
  const g=games[game],value=values[game]||0;
  return g.tiers.map((target,i)=>{
   const completed=value>0&&(g.lower?value<=target:value>=target);
   return {id:game+':'+(g.ids?.[i]??target),title:challengeTitle(game,target),game,current:value,target,xp:(g.rewards||standard)[i],completed,...(g.lower?{lower:true}:{})};
  });
 }).concat([{id:'playtime',title:'Every 10 minutes of play',game:null,current:Math.floor(playMs/60000)%10,target:10,xp:5,completed:false}]);
}
export function progressPreview(now){
 const {daily,weekly}=challenges(now),empty=c=>({...c,current:0,completed:false});
 return {xp:0,daily:daily.map(empty),weekly:weekly.map(empty),lifetime:lifetime()};
}
const event=(db,user,key,xp,now)=>db.prepare('INSERT OR IGNORE INTO xp_events(user_id,event_key,xp,created) VALUES(?,?,?,?)').bind(user,key,xp,now);
// Call for each server-validated arcade submission, including non-PBs.
export async function captureRun(env,userId,now,game,score){
 if(!games[game]||['krillion','polytrack','showdown'].includes(game)||!Number.isSafeInteger(score)||score<=0||score>2147483647)return;
 const {day}=progressPeriods(now),op=games[game].lower?'MIN':'MAX';
 await env.DB.prepare('INSERT INTO xp_scores(user_id,day,game,score) VALUES(?,?,?,?) ON CONFLICT(user_id,day,game) DO UPDATE SET score='+op+'(score,excluded.score)').bind(userId,day,game,score).run();
}
export async function activityProgress(env,userId,now,game,seconds,featuredId){
 if(typeof game!=='string'||!Number.isSafeInteger(seconds)||seconds<=0)return;
 const db=env.DB,{day}=progressPeriods(now);
 const statements=[db.prepare('INSERT INTO xp_activity(user_id,day,game,seconds) VALUES(?,?,?,?) ON CONFLICT(user_id,day,game) DO UPDATE SET seconds=seconds+excluded.seconds').bind(userId,day,game,seconds)];
 if(game===featuredId)statements.push(event(db,userId,'featured:'+day,50,now));
 await db.batch(statements);
}
export async function syncProgress(env,userId,now){
 const db=env.DB,config=challenges(now),p=config.period,weekStart=p.monday*dayMs+zoneOffset,dayStart=p.dayIndex*dayMs+zoneOffset;
 const possible=[...lifetime(),...config.daily,...config.weekly].filter(c=>c.id!=='playtime').map(c=>'milestone:'+c.id);
 const [scores,arcade,krillion,poly,wins,user,existing]=await db.batch([
  db.prepare('SELECT day,game,score FROM xp_scores WHERE user_id=? AND day>=? AND day<=?').bind(userId,p.week,p.day),
  db.prepare('SELECT game,score FROM arcade_scores WHERE user_id=?').bind(userId),
  db.prepare('SELECT MAX(score) AS score FROM krillion_results WHERE user_id=?').bind(userId),
  db.prepare('SELECT COUNT(DISTINCT track) AS n FROM poly_records WHERE user_id=?').bind(userId),
  db.prepare('SELECT COUNT(*) AS total,COUNT(CASE WHEN finished>=? THEN 1 END) AS weekly,COUNT(CASE WHEN finished>=? THEN 1 END) AS daily FROM battle_results WHERE winner=? AND voided=0').bind(weekStart,dayStart,userId),
  db.prepare('SELECT play_ms FROM users WHERE id=?').bind(userId),
  db.prepare('SELECT event_key,xp FROM xp_events WHERE user_id=? AND (event_key=? OR event_key IN ('+possible.map(()=>'?').join(',')+'))').bind(userId,'playtime',...possible)
 ]);
 const values=Object.fromEntries(arcade.results.filter(r=>games[r.game]).map(r=>[r.game,r.score]));
 values.krillion=krillion.results[0]?.score||0;values.polytrack=poly.results[0]?.n||0;values.showdown=wins.results[0]?.total||0;
 const periodScores={daily:new Map(),weekly:new Map()},polySets={daily:new Set(),weekly:new Set()};
 for(const row of scores.results){
  const game=row.game.startsWith('polytrack:')?'polytrack':row.game;
  if(!games[game])continue;
  for(const kind of row.day===p.day?['daily','weekly']:['weekly']){
   if(game==='polytrack'){polySets[kind].add(row.game);continue;}
   const map=periodScores[kind],old=map.get(game);
   map.set(game,old===undefined?row.score:games[game].lower?Math.min(old,row.score):Math.max(old,row.score));
  }
 }
 for(const kind of ['daily','weekly']){
  periodScores[kind].set('polytrack',polySets[kind].size);
  periodScores[kind].set('showdown',wins.results[0]?.[kind]||0);
 }
 const progress=(list,kind)=>list.map(c=>{
  const value=periodScores[kind].get(c.game)||0;
  return {...c,current:value,completed:value>0&&(c.lower?value<=c.target:value>=c.target)};
 });
 const daily=progress(config.daily,'daily'),weekly=progress(config.weekly,'weekly'),playMs=user.results[0]?.play_ms||0,life=lifetime(values,playMs);
 const saved=new Map(existing.results.map(r=>[r.event_key,r.xp]));
 const earned=[];
 for(const c of [...life,...daily,...weekly]){
  const key='milestone:'+c.id;
  if(saved.has(key)){
   c.completed=true;
   c.xp=saved.get(key);
  }else if(c.completed)earned.push(c);
 }
 const writes=[];
 for(let i=0;i<earned.length;i+=20){
  const chunk=earned.slice(i,i+20);
  writes.push(db.prepare('INSERT OR IGNORE INTO xp_events(user_id,event_key,xp,created) VALUES '+chunk.map(()=>'(?,?,?,?)').join(',')).bind(...chunk.flatMap(c=>[userId,'milestone:'+c.id,c.xp,now])));
 }
 const timeXp=Math.floor(playMs/600000)*5+(playMs%600000>=300000?2:0);
 if(timeXp>(saved.get('playtime')||0))writes.push(db.prepare("INSERT INTO xp_events(user_id,event_key,xp,created) VALUES(?,'playtime',?,?) ON CONFLICT(user_id,event_key) DO UPDATE SET xp=MAX(xp,excluded.xp)").bind(userId,timeXp,now));
 if(writes.length)await db.batch(writes);
 const total=await db.prepare('SELECT xp FROM xp_totals WHERE user_id=?').bind(userId).first();
 return {xp:total?.xp||0,daily,weekly,lifetime:life};
}
