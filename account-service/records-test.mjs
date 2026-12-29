import {saveArcade} from './arcade.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {awardRecords} from './records.mjs';
import tracks from './poly-tracks.mjs';

function fixture() {
 const db = new DatabaseSync(':memory:');
 db.exec('CREATE TABLE users(id TEXT PRIMARY KEY,banned INTEGER DEFAULT 0,suspended_until INTEGER DEFAULT 0); CREATE TABLE xp_events(user_id TEXT,event_key TEXT,xp INTEGER,created INTEGER,PRIMARY KEY(user_id,event_key));');
 for (const file of ['arcade.sql','score-schema.sql']) db.exec(readFileSync(new URL(file,import.meta.url),'utf8'));
 const env={DB:{prepare(sql){return {bind(...args){return {first(){return db.prepare(sql).get(...args)||null;},run(){return {meta:db.prepare(sql).run(...args)};}};}};}}};
 const user=db.prepare('INSERT INTO users(id) VALUES(?)');
 const arcade=db.prepare('INSERT INTO arcade_scores(game,user_id,score,updated) VALUES(?,?,?,1)');
 const poly=db.prepare("INSERT INTO poly_records(user_id,track,frames,recording,car_style,updated) VALUES(?,?,?,'r','',1)");
 const events=()=>db.prepare('SELECT * FROM xp_events ORDER BY event_key,user_id').all();
 return {db,env,user,arcade,poly,events};
}

test('record thresholds, eligibility, permanent deduplication and ties',async()=>{
 const f=fixture();
 for(let i=0;i<300;i++) f.user.run(String(i));
 const levels=[[4,0],[5,250],[9,250],[10,500],[24,500],[25,1000],[49,1000],[50,1750],[99,1750],[100,2750],[199,2750],[200,4000],[299,4000],[300,5000]];
 for(const [count,xp] of levels){
  f.db.exec('DELETE FROM arcade_scores; DELETE FROM xp_events');
  for(let i=0;i<count;i++) f.arcade.run('stack',String(i),count-i);
  await awardRecords(f.env,1,'stack');
  assert.equal(f.events()[0]?.xp||0,xp);
 }
 await awardRecords(f.env,2,'stack');
 assert.equal(f.events().length,1);
 f.db.exec('UPDATE arcade_scores SET score=300 WHERE user_id=\'1\'; DELETE FROM xp_events');
 await awardRecords(f.env,3,'stack');
 assert.equal(f.events().length,0);
 f.db.exec("UPDATE users SET banned=1 WHERE id='1'");
 await awardRecords(f.env,4,'stack');
 assert.equal(f.events()[0].user_id,'0');
 assert.equal(f.events()[0].xp,4000);
 f.db.close();
});

test('timed arcade and poly tracks use lower times and independent boards',async()=>{
 const f=fixture();
 for(let i=0;i<6;i++){
  f.user.run(String(i));
  f.arcade.run('bigtowertinysquare2',String(i),1000*(i+1));
  f.poly.run(String(i),tracks[0].id,1000*(i+1));
  if(i<4) f.poly.run(String(i),tracks[1].id,1000*(i+1));
 }
 await awardRecords(f.env,1,'polytrack',tracks[1].id);
 assert.equal(f.events().length,0);
 await awardRecords(f.env,2);
 assert.equal(f.events().length,2);
 assert(f.events().every(e=>e.user_id==='0'&&e.xp===250));
 assert(f.events().some(e=>e.event_key==='record:bigtowertinysquare2'));
 assert(f.events().some(e=>e.event_key==='record:polytrack:'+tracks[0].id));
 f.db.close();
});
test('submissions award only strict changes of holder',async()=>{
 const f=fixture();
 for(let i=0;i<6;i++) f.user.run(String(i));
 const submit=(id,score)=>saveArcade({env:f.env,now:1,me:{id},data:{game:'stack',score},progressionEnabled:true,json:x=>x,fail:()=>{throw Error('invalid');}});
 await submit('0',100);
 for(let i=1;i<5;i++) await submit(String(i),10-i);
 await submit('0',101);
 await submit('1',101);
 assert.equal(f.events().length,0);
 await submit('2',102);
 assert.equal(f.events()[0].user_id,'2');
 await submit('2',103);
 await submit('3',103);
 assert.equal(f.events().length,1);
 await submit('4',104);
 assert.equal(f.events().length,2);
 f.db.close();
});

test('retroactive SQL matches the runtime award',()=>{
 const f=fixture();
 for(let i=0;i<5;i++){f.user.run(String(i));f.arcade.run('stack',String(i),10-i);f.poly.run(String(i),tracks[0].id,1000+i);}
 const sql=readFileSync(new URL('records.sql',import.meta.url),'utf8');
 f.db.exec(sql); f.db.exec(sql);
 assert.equal(f.events().length,2);
 assert(f.events().every(e=>e.xp===250&&e.user_id==='0'));
 f.db.close();
});