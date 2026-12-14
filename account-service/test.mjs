import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{digest} from './worker.mjs';
const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('./ai-schema.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('./visitors-schema.sql',import.meta.url),'utf8'));
const DB={
 prepare(sql){const wrapper={bind(...args){
  args=args.map(a=>a instanceof ArrayBuffer?new Uint8Array(a):a);
  return {
   async first(){return db.prepare(sql).get(...args)||null;},
   async all(){return {results:db.prepare(sql).all(...args)};},
   async run(){return {meta:db.prepare(sql).run(...args)};}
  };
 }};wrapper.all=()=>wrapper.bind().all();return wrapper;},
 async batch(items){return Promise.all(items.map(s=>s.run()));}
};
const yes={limit:async()=>({success:true})},env={DB,PASSWORD_PEPPER:'test-only-pepper',ALLOWED_ORIGIN:'https://civil-civix.github.io',ADDITIONAL_ALLOWED_ORIGIN:'https://bens-wacky-world.pages.dev',GITLAB_ALLOWED_ORIGIN:'https://wacky-project-84f094.gitlab.io',REQUEST_LIMIT:yes,AUTH_LIMIT:yes,LOGIN_LIMIT:yes};
let cookie='';
async function req(path,method='GET',data,extra={},bindings=env){
 const response=await worker.fetch(new Request('https://accounts.test'+path,{method,headers:{Origin:env.ALLOWED_ORIGIN,'X-Wacky-Client':'1',Cookie:cookie,'Content-Type':'application/json',...extra},...(data!==undefined?{body:JSON.stringify(data)}:{})}),bindings);
 return {status:response.status,data:await response.json(),cookie:response.headers.get('Set-Cookie'),headers:response.headers};
}
assert.equal((await req('/me')).status,401);
assert.equal((await req('/signup','POST',{username:'H1tler',password:'test-password-only',noRecovery:true})).status,400);
const registered=await req('/signup','POST',{username:'PlayerOne',password:'test-password-only',noRecovery:true});
assert.equal(registered.status,201);cookie=registered.cookie.split(';')[0];
assert(registered.cookie.includes('HttpOnly'));assert(registered.cookie.includes('Partitioned'));
assert(!JSON.stringify(registered.data).includes('password'));
const id=registered.data.user.id;
assert.equal((await req('/me')).data.user.username,'PlayerOne');
const pagesMe=await req('/me','GET',undefined,{Origin:env.ADDITIONAL_ALLOWED_ORIGIN});
assert.equal(pagesMe.status,200);
assert.equal(pagesMe.headers.get('Access-Control-Allow-Origin'),env.ADDITIONAL_ALLOWED_ORIGIN);
assert.equal(pagesMe.headers.get('Access-Control-Allow-Credentials'),'true');
assert.equal(pagesMe.headers.get('Vary'),'Origin');
const gitlabMe=await req('/me','GET',undefined,{Origin:env.GITLAB_ALLOWED_ORIGIN});
assert.equal(gitlabMe.status,200);
assert.equal(gitlabMe.headers.get('Access-Control-Allow-Origin'),env.GITLAB_ALLOWED_ORIGIN);
assert.equal(gitlabMe.headers.get('Access-Control-Allow-Credentials'),'true');
assert.equal((await req('/me','GET',undefined,{Origin:env.GITLAB_ALLOWED_ORIGIN+'.evil.test'})).status,403);
assert.equal((await req('/me','GET',undefined,{Origin:'null'})).status,403);
assert.equal((await req('/me','GET',undefined,{Origin:'https://bens-wacky-world.pages.dev.evil.test'})).status,403);
assert.equal((await req('/signup','POST',{username:'playerone',password:'another-password',noRecovery:true})).status,409);
assert.equal((await req('/signup','POST',{username:'WackyBen',password:'another-password',noRecovery:true})).status,409);
assert.equal((await req('/login','POST',{username:'PlayerOne',password:'incorrect'})).status,401);
assert.equal((await req('/login','POST',{username:'PlayerOne',password:'test-password-only'})).status,200);
assert.equal((await req('/me','PATCH',{username:'PlayerOne',bio:'<img src=x onerror=alert(1)>',owner:true,play_ms:99999})).status,200);
assert.equal((await req('/me')).data.user.owner,false);assert.equal((await req('/me')).data.user.playSeconds,0);
assert.equal((await req('/me','PATCH',{username:'WackyBen',bio:''})).status,400);
assert.equal((await req('/play/start','POST',{gameId:'stream-hub'})).status,400);
const started=await req('/play/start','POST',{gameId:'gangbeasts'});assert.equal(started.status,200);
assert.equal((await req('/play/start','POST',{gameId:'gangbeasts'})).status,409);
db.prepare('UPDATE activity SET last_seen=? WHERE user_id=?').run(Date.now()-30000,id);
const pulse={lease:started.data.lease,seq:1,elapsed:30000,stop:false};
assert.equal((await req('/play/pulse','POST',pulse)).status,200);
assert.equal((await req('/play/pulse','POST',pulse)).status,409);
assert.equal((await req('/me')).data.user.playSeconds,30);
assert.equal((await req('/play/pulse','POST',{...pulse,seq:2,elapsed:60001})).status,400);
db.prepare('UPDATE activity SET last_seen=?,accrued=0 WHERE user_id=?').run(Date.now()-100000,id);
await req('/play/pulse','POST',{...pulse,seq:2,stop:true});
assert.equal((await req('/me')).data.user.playSeconds,30);
assert.equal((await req('/play/start','POST',{gameId:'gangbeasts'})).status,200);
const board=await req('/leaderboard');assert.equal(board.status,200);assert.equal(board.data.users[0].rank,1);assert.equal(board.data.top.length,1);
assert.equal((await req('/profiles/'+id)).data.user.bio,'<img src=x onerror=alert(1)>');
assert.equal((await req('/me','GET',undefined,{Origin:'https://evil.example'})).status,403);
assert.equal((await req('/login','POST',{username:'PlayerOne',password:'test-password-only'},{},{...env,AUTH_LIMIT:{limit:async()=>({success:false})}})).status,429);
assert.equal((await req('/logout','POST',{})).status,200);assert.equal((await req('/me')).status,401);
db.exec(readFileSync(new URL('./chat-schema.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('./group-schema.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('./public-rooms.sql',import.meta.url),'utf8'));
db.exec(readFileSync(new URL('./chat-notifications.sql',import.meta.url),'utf8'));
const tokens=['a'.repeat(64),'b'.repeat(64),'c'.repeat(64)];
for(let i=0;i<3;i++){
 db.prepare('INSERT INTO users(id,username,username_key,salt,password_hash,created) VALUES(?,?,?,?,?,?)').run('chat'+i,'Chat'+i,'chat'+i,'salt','hash',Date.now());
 db.prepare('INSERT INTO sessions(token_hash,user_id,expires) VALUES(?,?,?)').run(digest(tokens[i]),'chat'+i,Date.now()+60000);
}
cookie='';assert.equal((await req('/chat/messages')).status,401);
cookie='__Host-wacky_session='+tokens[0];
for(const to of [null,'chat1'])assert.equal((await req('/chat/messages','POST',{to,text:'F.u.c.k',clientId:'blocked-message-001'})).status,400);
assert.equal((await req('/chat/messages','POST',{to:'chat1',text:'Private <script>text</script>',clientId:'private-message-0001'})).status,201);
assert.equal((await req('/chat/messages','POST',{to:null,text:'too fast',clientId:'public-message-0001'})).status,429);
assert.equal((await req('/chat/messages','POST',{to:'chat1',text:'Private',clientId:'private-message-0001'})).status,200);
assert.equal((await req('/chat/messages?to=chat1')).data.messages.length,1);
assert.equal((await req('/chat/messages')).data.messages.length,0);
cookie='__Host-wacky_session='+tokens[1];assert.equal((await req('/chat/messages?to=chat0')).data.messages.length,1);
cookie='__Host-wacky_session='+tokens[2];assert.equal((await req('/chat/messages?to=chat0')).data.messages.length,0);assert.equal((await req('/chat/messages?to=chat1')).data.messages.length,0);
assert.equal((await req('/chat/messages','POST',{to:null,text:'Room message',clientId:'public-message-0002',sender:'chat0'})).status,201);
assert.equal((await req('/chat/messages')).data.messages[0].user.id,'chat2');
assert.equal((await req('/chat/messages','POST',{to:'missing',text:'x',clientId:'invalid-message-01'})).status,404);
assert.equal((await req('/chat/messages','POST',{to:null,text:'x'.repeat(1001),clientId:'invalid-message-02'})).status,400);
const privateId=db.prepare('SELECT id FROM chat_messages WHERE recipient=?').get('chat1').id;
assert.equal((await req('/chat/unread')).data.count,0);
assert.equal((await req('/chat/read','POST',{to:'chat0',through:privateId})).status,400);
cookie='__Host-wacky_session='+tokens[1];
assert.equal((await req('/chat/unread')).data.count,1);
assert.equal((await req('/chat/read','POST',{to:'chat0',through:privateId})).status,200);
assert.equal((await req('/chat/unread')).data.count,0);
cookie='__Host-wacky_session='+tokens[2];
console.log('PASS: unread counts and private read receipts.');

db.prepare('UPDATE chat_messages SET created=?').run(Date.now()-3000);
assert.equal((await req('/chat/messages','POST',{to:null,text:'leak',replyTo:privateId,clientId:'reply-leak-public-01'})).status,400);
assert.equal((await req('/chat/messages','POST',{to:'chat0',text:'leak',replyTo:privateId,clientId:'reply-leak-dm-00001'})).status,400);
cookie='__Host-wacky_session='+tokens[1];
assert.equal((await req('/chat/messages','POST',{to:'chat0',text:'Valid reply',replyTo:privateId,clientId:'valid-reply-000001'})).status,201);
assert.equal((await req('/chat/messages?to=chat0')).data.messages.at(-1).reply.id,privateId);
db.prepare('UPDATE chat_messages SET expires=? WHERE id=?').run(Date.now()-1,privateId);
assert.equal((await req('/chat/messages?to=chat0')).data.messages.at(-1).reply.text,null);
console.log('PASS: replies stay in their conversation and expired quotes are hidden.');
db.prepare('UPDATE chat_messages SET expires=?').run(Date.now()-1);
assert.equal((await req('/chat/messages')).data.messages.length,0);
cookie='__Host-wacky_session='+tokens[0];assert.equal((await req('/chat/messages?to=chat1')).data.messages.length,0);
await worker.scheduled({},env);assert.equal(db.prepare('SELECT count(*) AS n FROM chat_messages').get().n,0);
console.log('PASS: chat auth, DM isolation, sender identity, throttling, retry deduplication, size validation, expiry and cleanup.');

// Presence is per session; old heartbeats and explicit invisibility stay offline.
cookie='__Host-wacky_session='+tokens[0];
assert.equal((await req('/presence','POST',{})).status,200);
assert.equal((await req('/profiles/chat0')).data.user.status,'online');
assert.equal((await req('/me','PATCH',{username:'Chat0',bio:'',presence:'dnd'})).status,200);
assert.equal((await req('/profiles/chat0')).data.user.status,'dnd');
assert.equal((await req('/me','PATCH',{username:'Chat0',bio:'',presence:'offline'})).status,200);
assert.equal((await req('/profiles/chat0')).data.user.status,'offline');
await req('/me','PATCH',{username:'Chat0',bio:'',presence:'online'});
db.prepare('UPDATE sessions SET last_seen=? WHERE user_id=?').run(Date.now()-91000,'chat0');
assert.equal((await req('/profiles/chat0')).data.user.status,'offline');
assert.equal((await req('/me','PATCH',{username:'Chat0',bio:'',presence:'bogus'})).status,400);
assert.equal((await req('/chat/people?conversations=1')).data.users.length,0);
assert.equal((await req('/chat/people?q=chat')).data.users.length,2);
// Minimal JPEG header fixture: enough for dimensions validation without external files.
const photo='data:image/jpeg;base64,'+Buffer.from([255,216,255,192,0,8,8,0,32,0,32,1,255,217]).toString('base64');
assert.equal((await req('/chat/messages','POST',{to:'chat1',text:'',photo,clientId:'photo-message-00001'})).status,201);
const photoMsg=(await req('/chat/messages?to=chat1')).data.messages[0];
assert.equal(photoMsg.hasPhoto,true);assert(!JSON.stringify(photoMsg).includes('base64'));
assert.equal((await req('/chat/people?conversations=1')).data.users[0].id,'chat1');
assert.equal((await req('/chat/photos/'+photoMsg.id)).data.photo,photo);
cookie='__Host-wacky_session='+tokens[1];
assert.equal((await req('/chat/photos/'+photoMsg.id)).status,200);
cookie='__Host-wacky_session='+tokens[2];
assert.equal((await req('/chat/photos/'+photoMsg.id)).status,404);
assert.equal((await req('/chat/messages','POST',{to:null,text:'',photo:'data:image/svg+xml;base64,AA==',clientId:'invalid-photo-00001'})).status,400);
assert.equal((await req('/chat/messages','POST',{to:null,text:'',photo:'x'.repeat(110001),clientId:'oversize-photo-0001'})).status,413);
db.prepare('UPDATE chat_messages SET expires=? WHERE id=?').run(Date.now()-1,photoMsg.id);
cookie='__Host-wacky_session='+tokens[1];assert.equal((await req('/chat/photos/'+photoMsg.id)).status,404);
console.log('PASS: presence preferences, stale heartbeat, conversations-only sidebar, photo-only messages, photo privacy and expiry.');


// Only an immutable server-owned owner flag grants moderation privileges.
cookie='__Host-wacky_session='+tokens[1];
assert.equal((await req('/admin/users')).status,403);
assert.equal((await req('/me','PATCH',{username:'Chat1',bio:'',owner:true,bannerColor:'#123abc',roles:[{name:'Admin',color:'#ffffff'}]})).status,200);
assert.equal((await req('/me')).data.user.owner,false);
assert.equal((await req('/profiles/chat1')).data.user.bannerColor,'#123abc');
assert.deepEqual((await req('/profiles/chat1')).data.user.roles,[]);
assert.equal((await req('/me','PATCH',{username:'Chat1',bio:'',bannerColor:'url(evil)'})).status,400);
db.prepare('UPDATE users SET owner=1 WHERE id=?').run('chat0');cookie='__Host-wacky_session='+tokens[0];
assert.equal((await req('/admin/users')).status,200);
const action=async(type,extra={})=>req('/admin/users/chat1','POST',{action:type,reason:'Automated test',hours:1,...extra});
assert.equal((await req('/admin/users/chat0','POST',{action:'ban',reason:'test'})).status,403);
assert.equal((await action('mute')).status,200);
cookie='__Host-wacky_session='+tokens[1];assert.equal((await req('/chat/messages','POST',{to:null,text:'muted',clientId:'muted-admin-test-01'})).status,403);assert.equal((await req('/chat/messages')).status,200);
cookie='__Host-wacky_session='+tokens[0];assert.equal((await action('unmute')).status,200);assert.equal((await action('suspend')).status,200);
cookie='__Host-wacky_session='+tokens[1];assert.equal((await req('/ai')).status,403);assert.equal((await req('/presence','POST',{})).status,403);
cookie='__Host-wacky_session='+tokens[0];assert.equal((await action('unsuspend')).status,200);assert.equal((await action('ban')).status,200);
cookie='__Host-wacky_session='+tokens[1];assert.equal((await req('/chat/messages')).status,403);
cookie='__Host-wacky_session='+tokens[0];assert.equal((await action('unban')).status,200);assert.equal((await action('roles',{roles:[{name:'Helper',color:'#00aabb'}]})).status,200);
assert.equal((await req('/profiles/chat1')).data.user.roles[0].name,'Helper');
assert.equal((await action('roles',{roles:[{name:'Bad',color:'red; color: white'}]})).status,400);
assert.equal((await req('/admin/boost','POST',{gameId:'gangbeasts',bonus:250,reason:'Test boost'})).status,200);
assert.equal((await req('/game-boosts')).data.games[0].bonus,250);
assert.equal((await req('/admin/boost','POST',{gameId:'gangbeasts',bonus:0,reason:'Remove test boost'})).status,200);
assert.equal((await req('/game-boosts')).data.games.length,0);
assert.equal((await req('/admin/log')).data.entries.length,9);
cookie='__Host-wacky_session='+tokens[1];assert.equal((await req('/admin/log')).status,403);assert.equal((await req('/admin/boost','POST',{gameId:'gangbeasts',bonus:999,reason:'Unauthorized'})).status,403);
console.log('PASS: owner-only access, no self-promotion, protected owner, mute/suspend/ban enforcement, reversal, role validation, banner validation, boosts and audit trail.');

assert.equal((await req('/me','PATCH',{username:'Chat1',bio:'',pronouns:'they/them',favoriteGame:'gangbeasts'})).status,200);
let profile=(await req('/profiles/chat1')).data.user;assert.equal(profile.pronouns,'they/them');assert.equal(profile.favoriteGame,'gangbeasts');
await req('/me','PATCH',{username:'Chat1',bio:'new bio'});profile=(await req('/profiles/chat1')).data.user;assert.equal(profile.favoriteGame,'gangbeasts');assert.equal(profile.pronouns,'they/them');
assert.equal((await req('/me','PATCH',{username:'Chat1',bio:'',pronouns:'x'.repeat(41)})).status,400);
assert.equal((await req('/me','PATCH',{username:'Chat1',bio:'',favoriteGame:'missing-game'})).status,400);
db.prepare('UPDATE chat_messages SET created=?').run(Date.now()-3000);
assert.equal((await req('/chat/messages','POST',{to:null,text:'Role label test',clientId:'role-label-test-0001'})).status,201);
assert.equal((await req('/chat/messages')).data.messages.at(-1).user.roles[0].name,'Helper');
assert.equal((await req('/me','PATCH',{username:'Chat1',bio:'',pronouns:'',favoriteGame:''})).status,200);
console.log('PASS: pronouns/favorite persistence, omitted-field preservation, validation, clearing, and chat role labels.');

const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'];
for(let i=0;i<2;i++){db.prepare('INSERT INTO users(id,username,username_key,salt,password_hash,created) VALUES(?,?,?,?,?,?)').run(ids[i],'BattleTest'+i,'battletest'+i,'salt','hash',Date.now());db.prepare('INSERT INTO sessions(token_hash,user_id,expires) VALUES(?,?,?)').run(digest(String(i+4).repeat(64)),ids[i],Date.now()+86400000);}
cookie='__Host-wacky_session='+ '4'.repeat(64);const challenge='a'.repeat(256);
const ticket=await req('/battle/session','POST',{challenge});assert.equal(ticket.status,200);assert.equal(ticket.data.name,'bww'+ids[0].replaceAll('-',''));
const payload={token:ticket.data.token,challenge,userid:ticket.data.name};assert.equal((await req('/battle/verify','POST',{...payload,challenge:'b'.repeat(256)})).status,401);assert.equal((await req('/battle/verify','POST',payload)).status,200);assert.equal((await req('/battle/verify','POST',payload)).status,401);
const invitation=await req('/battle/invites','POST',{to:ids[1]});assert.equal(invitation.status,201);assert.equal((await req('/battle/invites/'+invitation.data.id,'POST',{action:'accept'})).status,409);
cookie='__Host-wacky_session='+tokens[1];assert.equal((await req('/battle/invites/'+invitation.data.id,'POST',{action:'accept'})).status,409);
cookie='__Host-wacky_session='+ '5'.repeat(64);assert.equal((await req('/battle/invites')).data.invites[0].outgoing,false);assert.equal((await req('/battle/invites/'+invitation.data.id,'POST',{action:'accept'})).status,200);assert.equal((await req('/battle/invites/'+invitation.data.id,'POST',{action:'accept'})).status,409);
const ticket2=await req('/battle/session','POST',{challenge});db.prepare('UPDATE users SET banned=1 WHERE id=?').run(ids[1]);assert.equal((await req('/battle/verify','POST',{token:ticket2.data.token,challenge,userid:ticket2.data.name})).status,401);
console.log('PASS: profile-linked battle tickets, challenge binding, replay rejection, invitation privacy/acceptance and banned-account rejection.');
db.close();console.log('PASS: signup/login, sessions/logout, private fields, reserved owner, profile permissions, ranking, lease exclusion, replay, idle-gap rejection and rate limiting.');
