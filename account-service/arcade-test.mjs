import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {arcadeBoard,saveArcade,arcadeGames} from './arcade.mjs';
test('arcade rankings and personal bests',async()=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,username,username_key,banned,suspended_until); CREATE TABLE friendships(user_a,user_b,state); INSERT INTO friendships VALUES('a','b','accepted');");
 for(const id of ['a','b','c','d'])db.prepare('INSERT INTO users VALUES(?,?,?,?,0)').run(id,id,id,Number(id==='d'));
 db.exec(readFileSync(new URL('arcade.sql',import.meta.url),'utf8'));
 const ctx={now:1,json:x=>x,publicUser:u=>({id:u.id}),fail:()=>{throw Error('invalid');},env:{DB:{prepare:sql=>({bind:(...args)=>({
  all:()=>({results:db.prepare(sql).all(...args)}),run:()=>({meta:db.prepare(sql).run(...args)})
 })})}}};
 const save=(game,id,score)=>saveArcade({...ctx,me:{id},data:{game,score}});
 const board=(game,friendId,q='')=>arcadeBoard({...ctx,url:new URL('https://example.org/?mode='+game+'&q='+q),friendId});
 assert.equal(arcadeGames.size,13);
 for(const game of arcadeGames){
  const timed=game.startsWith('bigtowertinysquare'),best=timed?10000:90000;
  await save(game,'a',50000);
  assert.equal((await save(game,'a',best)).improved,true);
  assert.equal((await save(game,'a',50000)).improved,false);
  await save(game,'b',50000);await save(game,'c',best);await save(game,'d',best);
  assert.deepEqual((await board(game)).users.map(r=>[r.id,r.rank,r.score]),[['a',1,best],['c',1,best],['b',3,50000]]);
  assert.equal((await board(game,'a')).users[1].rank,2);
  assert.equal((await board(game,null,'b')).users[0].rank,3);
 }
 for(const value of [0,-1,1.2,'2',null,Infinity])await assert.rejects(save('stack','a',value),/invalid/);
 await assert.rejects(save('bad','a',100),/invalid/);
 await assert.rejects(save('bigtowertinysquare2','a',123),/invalid/);
 assert.equal((await save('bigtowertinysquare','b',42001)).improved,true);
 db.close();
});
