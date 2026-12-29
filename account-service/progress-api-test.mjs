import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {progressAPI,featuredId} from './progress-api.mjs';
import tracks from './poly-tracks.mjs';
import {syncProgress} from './progression.mjs';
const file=f=>readFileSync(new URL(f,import.meta.url),'utf8');
test('migration, XP board, guest preview, thresholds and cosmetic locks',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,username,username_key,banned,suspended_until,play_ms INTEGER); INSERT INTO users VALUES('a','Alpha','alpha',0,0,0),('b','Beta','beta',0,0,0),('c','Guest','guest',0,0,0); CREATE TABLE friendships(user_a,user_b,state); INSERT INTO friendships VALUES('a','b','accepted');");
 for(const f of ['arcade.sql','krillion.sql','score-schema.sql','progression.sql'])db.exec(file(f));
 db.exec("INSERT INTO arcade_scores VALUES('slope','a',83,1),('slope','b',100,1)");
 for(let i=0;i<2;i++)for(const f of ['progression-backfill.sql','records.sql'])db.exec(file(f));
 const env={DB:{prepare:sql=>({bind:(...args)=>({all:()=>({results:db.prepare(sql).all(...args)}),run:()=>({meta:db.prepare(sql).run(...args)}),first:()=>db.prepare(sql).get(...args)})}),batch:stmts=>stmts.map(s=>s.all())}};
 const now=Date.UTC(2026,11,29);
 const get=(url,extra={})=>progressAPI({env,now,me:{id:'a'},path:url.split('?')[0],url:new URL('https://test'+url),fail:(status,msg)=>{throw Error(msg)},json:x=>x,publicUser:u=>({id:u.id}),...extra});
 assert.equal(featuredId(now),'slope');
 assert.equal((await get('/progression')).xp,700);
 assert.equal((await get('/progression',{me:null})).xp,0);
 assert.equal((await get('/progression')).rank,2);
 assert.equal((await get('/leaderboard',{friendId:'a'})).users.length,2);
 assert.equal((await get('/leaderboard?q=alp')).users[0].rank,2);
 await assert.rejects(get('/progression/equip',{body:()=>({equipped:5})}),/Reach/);
 await get('/progression/equip',{me:{id:'b'},body:()=>({equipped:5})});
 assert.equal((await get('/progression/levels?ids=b')).players[0].equipped,5);
 assert.equal((await syncProgress(env,'b',now)).xp,1450);
 assert.deepEqual((await get('/progression',{me:null})).heldRecords,[]);
 assert.deepEqual((await get('/progression')).heldRecords,[]);
 db.exec("INSERT INTO arcade_scores VALUES('bigtowertinysquare2','a',62000,1),('bigtowertinysquare2','b',67000,1),('slope','c',100,1)");
 assert.deepEqual((await get('/progression',{me:{id:'b'}})).heldRecords,[]);
 const poly=db.prepare("INSERT INTO poly_records(user_id,track,frames,recording,car_style,updated) VALUES(?,?,?,'','',1)");
 poly.run('a',tracks[0].id,15005);
 poly.run('b',tracks[0].id,16000);
 assert.deepEqual((await get('/progression')).heldRecords,[
  {title:'Big Tower Tiny Square 2',game:'bigtowertinysquare2',display:'1:02'},
  {title:'Poly Track · '+tracks[0].name,game:'polytrack',display:'15.005s'}
 ]);
 poly.run('c',tracks[0].id,15005);
 db.exec("UPDATE arcade_scores SET score=60000 WHERE game='bigtowertinysquare2' AND user_id='b'");
 assert.deepEqual((await get('/progression')).heldRecords,[]);
 db.exec("UPDATE users SET banned=1 WHERE id='c'");
 assert.equal((await get('/progression',{me:{id:'b'}})).heldRecords.length,2);
 db.close();
});
