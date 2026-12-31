import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {casinoWin,syncProgress,progressPreview,progressPeriods,captureRun,activityProgress} from './progression.mjs';
function fixture(){
 const db=new DatabaseSync(':memory:');
 db.exec(`
 CREATE TABLE users(id TEXT PRIMARY KEY,play_ms INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE arcade_scores(game TEXT,user_id TEXT,score INTEGER,PRIMARY KEY(game,user_id));
 CREATE TABLE krillion_results(user_id TEXT,score INTEGER,finished INTEGER);
 CREATE TABLE poly_records(user_id TEXT,track TEXT,frames INTEGER,updated INTEGER,PRIMARY KEY(user_id,track));
 CREATE TABLE battle_results(winner TEXT,finished INTEGER,voided INTEGER DEFAULT 0);
 INSERT INTO users(id) VALUES('a'),('b');`);
 db.exec(readFileSync(new URL('./progression.sql',import.meta.url),'utf8'));
 const prepare=sql=>({bind:(...args)=>({
  all:()=>({results:db.prepare(sql).all(...args)}),
  first:()=>db.prepare(sql).get(...args)||null,
  run:()=>({meta:db.prepare(sql).run(...args)})
 })});
 const env={DB:{prepare,batch:async statements=>statements.map(s=>s.run? // read and write statements use the same adapter
   null:null)}};
 env.DB.batch=async statements=>statements.map(s=>s.execute());
 const realPrepare=sql=>({bind:(...args)=>{
  const s=db.prepare(sql);
  return {all:()=>({results:s.all(...args)}),first:()=>s.get(...args)||null,
   run:()=>({meta:s.run(...args)}),
   execute:()=>/^\s*(SELECT|WITH)/i.test(sql)?{results:s.all(...args)}:{meta:s.run(...args),results:[]}};
 }});
 env.DB.prepare=realPrepare;
 return {db,env};
}
const now=Date.parse('2026-12-28T18:00:00Z');
test('Arizona periods and identical guest challenges',()=>{
 assert.deepEqual(progressPeriods(Date.parse('2026-12-28T06:59:59Z')).day,'2026-12-27');
 assert.equal(progressPeriods(Date.parse('2026-12-28T07:00:00Z')).week,'2026-12-28');
 const p=progressPreview(now);
 assert.equal(p.daily.length,3);assert.equal(p.weekly.length,6);
 assert.deepEqual(p,progressPreview(now));
});
test('Krillion is the third daily, awards once at 300 and resets at Arizona midnight',async()=>{
 for(let i=0;i<365;i++){
  const {daily}=progressPreview(now+i*86400000);
  assert.equal(new Set(daily.map(c=>c.game)).size,3);
  assert.equal(daily[2].game,'krillion');
  assert.equal(daily[2].target,300);
  assert.equal(daily[2].xp,300);
 }
 const {db,env}=fixture(),midnight=Date.parse('2026-12-29T07:00:00Z');
 const submit=db.prepare('INSERT INTO krillion_results VALUES(?,?,?)');
 submit.run('b',299,now);
 assert.equal((await syncProgress(env,'b',now)).daily[2].completed,false);
 submit.run('a',300,now);
 const first=await syncProgress(env,'a',now);
 assert.equal(first.daily[2].completed,true);
 assert.equal((await syncProgress(env,'a',midnight-1)).xp,first.xp);
 const next=await syncProgress(env,'a',midnight);
 assert.equal(next.daily[2].completed,false);
 assert.equal(next.daily[2].current,0);
 submit.run('a',301,midnight);
 assert.equal((await syncProgress(env,'a',midnight)).xp,first.xp+300);
 db.close();
});
test('retroactive personal bests, idempotent awards and recurring playtime',async()=>{
 const {db,env}=fixture();
 db.exec("INSERT INTO arcade_scores VALUES('slope','a',83); UPDATE users SET play_ms=1200000 WHERE id='a'");
 const a=await syncProgress(env,'a',now),b=await syncProgress(env,'a',now);
 assert.equal(a.xp,360);assert.equal(b.xp,360);
 assert.equal(a.lifetime.filter(x=>x.game==='slope'&&x.completed).length,4);
 db.exec("UPDATE users SET play_ms=1800000 WHERE id='a'");
 assert.equal((await syncProgress(env,'a',now)).xp,365);
 assert.equal((await syncProgress(env,'b',now)).xp,0);
 db.close();
});
test('fresh non-best runs, timed scores, and period awards survive rollover',async()=>{
 const {db,env}=fixture(),p=progressPreview(now);
 const c=p.daily[0];
 if(c.game!=='polytrack'&&c.game!=='showdown'&&c.game!=='krillion'){
  await captureRun(env,'a',now,c.game,c.target);
  await captureRun(env,'a',now,c.game,c.lower?c.target+1:c.target-1);
  const first=await syncProgress(env,'a',now);
  assert.equal(first.daily[0].completed,true);
  assert.equal(first.xp,c.xp);
  assert.equal((await syncProgress(env,'a',now+86400000)).xp,c.xp);
 }
 await captureRun(env,'b',now,'bigtowertinysquare2',80000);
 await captureRun(env,'b',now,'bigtowertinysquare2',90000);
 assert.equal(db.prepare("SELECT score FROM xp_scores WHERE user_id='b'").get().score,80000);
 db.close();
});
test('Krillion and Poly Track triggers preserve daily results and featured bonus is unique',async()=>{
 const {db,env}=fixture();
 db.prepare('INSERT INTO krillion_results VALUES(?,?,?)').run('a',500,now);
 const poly=db.prepare('INSERT INTO poly_records VALUES(?,?,?,?)');
 poly.run('a','track1',10000,now);
 db.prepare('INSERT INTO poly_records VALUES(?,?,?,?) ON CONFLICT(user_id,track) DO UPDATE SET frames=excluded.frames WHERE excluded.frames<poly_records.frames').run('a','track1',12000,now);
 assert.equal(db.prepare("SELECT score FROM xp_scores WHERE game='polytrack:track1'").get().score,10000);
 await activityProgress(env,'a',now,'slope',30,'slope');
 await activityProgress(env,'a',now,'slope',30,'slope');
 assert.equal(db.prepare("SELECT seconds FROM xp_activity WHERE user_id='a'").get().seconds,60);
 assert.equal(db.prepare("SELECT xp FROM xp_events WHERE event_key LIKE 'featured:%'").get().xp,50);
 const result=await syncProgress(env,'a',now);
 assert.equal(result.lifetime.find(c=>c.id==='krillion:500').completed,true);
 assert.equal(result.lifetime.find(c=>c.id==='polytrack:1').completed,true);
 db.close();
});

test('full quest rotations use balanced targets and preserve XP and multiplayer goals',()=>{
 const targets={
  cleggycar:[150,350],reincarnage:[30,50],deathrun3d:[100,250],bigtowertinysquare2:[2100000,1500000],
  subwaysurfers:[2000,7500],stack:[25,65],flappybird:[7,15],krillion:[300,null],
  crossyroad:[50,120],chromedino:[500,1200],bigtowertinysquare:[2100000,1500000],
  polytrack:[1,3],showdown:[1,3]
 };
 for(const [index,period] of ['daily','weekly'].entries()){
  const seen=new Set();
  for(let i=0;i<14;i++){
   const list=progressPreview(now+7*86400000+i*86400000*(index?7:1))[period];
   assert.deepEqual(list.map(c=>c.xp),index?[400,500,600,700,800,900]:[100,200,300]);
   assert.equal(new Set(list.map(c=>c.game)).size,index?6:3);
   for(const c of list){
    assert.equal(c.target,targets[c.game]?.[index],c.game);
    assert.equal(!!c.lower,c.game.startsWith('bigtowertinysquare'));
    seen.add(c.game);
   }
  }
  assert.deepEqual(seen,new Set(Object.keys(targets).filter(game=>targets[game][index]!==null)));
 }
});

test('grandfather awards without reissuing XP when targets change',async()=>{
 const {db,env}=fixture();
 db.exec("INSERT INTO arcade_scores VALUES('stack','a',5); INSERT INTO xp_events(user_id,event_key,xp,created) VALUES('a','milestone:stack:5',50,1)");
 const result=await syncProgress(env,'a',now);
 const badge=result.lifetime.find(c=>c.id==='stack:5');
 assert.equal(badge.target,10);
 assert.equal(badge.completed,true);
 assert.equal(badge.xp,50);
 assert.equal(result.xp,50);
 db.exec("UPDATE arcade_scores SET score=25 WHERE game='stack'");
 assert.equal((await syncProgress(env,'a',now)).xp,100);
 assert.equal((await syncProgress(env,'a',now)).xp,100);
 db.close();
});

test('new rotation starts Monday in Arizona and both tower games retain fastest times',async()=>{
 const {db,env}=fixture();
 const start=Date.parse('2027-01-04T07:00:00Z');
 assert.deepEqual(progressPreview(start-1).weekly.map(c=>c.game),['subwaysurfers','stack','flappybird','cleggycar','polytrack','showdown']);
 for(const game of ['bigtowertinysquare','bigtowertinysquare2']){
  await captureRun(env,'a',start,game,1500000);
  await captureRun(env,'a',start,game,2100000);
  assert.equal(db.prepare("SELECT score FROM xp_scores WHERE game=?").get(game).score,1500000);
  db.prepare("INSERT INTO arcade_scores VALUES(?,'a',1500000)").run(game);
  const tiers=(await syncProgress(env,'a',start)).lifetime.filter(c=>c.game===game);
  assert.deepEqual(tiers.map(c=>c.target/60000),[40,30,22,16]);
  assert.deepEqual(tiers.map(c=>c.completed),[true,true,false,false]);
 }
 db.close();
});

test('extra milestones keep existing keys and grant each award once',async()=>{
 const {db,env}=fixture();
 for(const [game,score] of [['deathrun3d',1000],['stack',125],['cleggycar',1000]]){
  db.prepare('INSERT INTO arcade_scores VALUES(?,?,?)').run(game,'a',score);
  const state=await syncProgress(env,'a',now);
  const list=state.lifetime.filter(i=>i.game===game);
  assert.equal(list.at(-1).target,score);
  assert.equal(list.filter(i=>i.completed).length,5);
  assert.equal((await syncProgress(env,'a',now)).xp,state.xp);
 }
 db.close();
});

test('casino milestones lead Career, award once and preserve retired XP',async()=>{
 const {env,db}=fixture(),fail=()=>{throw Error('invalid')};
 const submit=data=>casinoWin(env,'a',now,data,fail);
 db.exec("INSERT INTO xp_events VALUES('a','milestone:casino:win:2',50,1)");
 const spin={mode:4,net:29,streak:1,reels:[5,5,5]};
 for(const data of [{floor:1},{floor:4},{...spin,net:0},{...spin,mode:10}])await assert.rejects(submit(data),/invalid/);
 for(const data of [{...spin,reels:[3,3,3]},{...spin,mode:2},{...spin,net:14}])assert.deepEqual(await submit(data),[]);
 assert.equal((await submit({...spin,streak:5})).length,2);
 for(const floor of [2,3])assert.equal((await submit({floor})).length,1);
 for(const data of [spin,{floor:2},{floor:3},{...spin,streak:25}])assert.deepEqual(await submit(data),[]);
 const cases=[
  [0,10,10,[0,1,2,3,4]],[1,10,350],[2,10,90],[3,10,10,[4,4,4,4,3]],[5,10,110],[9,300,700]
 ];
 for(const [mode,stake,net,cards] of cases){
  const run={mode,stake,net,cards,streak:1};
  assert.deepEqual(await submit({...run,net:net-1}),[]);
  assert.equal((await submit(run)).length,1);
  assert.deepEqual(await submit(run),[]);
 }
 const a=await syncProgress(env,'a',now),b=await syncProgress(env,'b',now);
 assert.ok(a.lifetime.slice(0,10).every(i=>i.game==='casino'&&i.completed&&i.current===i.target));
 assert.equal(a.lifetime.filter(i=>i.game==='casino').length,10);
 assert.equal(a.xp,3850);
 assert.equal(b.xp,0);
 assert.ok(!b.lifetime.some(i=>i.game==='casino'&&i.completed));
 assert.ok(![...a.daily,...a.weekly].some(i=>i.game==='casino'));
});
