import {progressAPI,featuredId,publicCareer} from './progress-api.mjs';
import {casinoWin,activityProgress,captureRun,syncProgress} from './progression.mjs';
import {arcadeGames,arcadeBoard,saveArcade} from './arcade.mjs';
import {inappropriate,maskPublicFields} from '../moderation.mjs';
import {phone} from './phone.mjs';
export {PhoneRoom} from './phone-room.mjs';
import {krillionBoard} from './krillion.mjs';
import {communityMusic} from './community-music.mjs';
import {musicPlaylists} from './music-playlists.mjs';
import {musicAudio} from './music.mjs';
import {featurePoll} from './feature-poll.mjs';
import {friends,friendFilter} from './friends.mjs';
import {battleResult,scoreRead,polySubmit} from './scores.mjs';
import {battle,verifyBattle} from './battle.mjs';
import {admin,reportGame} from './admin.mjs';
import {ai} from './ai.mjs';
import {chat} from './chat.mjs';
import {scrypt,createHmac,timingSafeEqual,randomBytes,createHash} from 'node:crypto';
import gameIds from './game-ids.mjs';
const games=new Set(gameIds);
const SESSION_AGE=180*86400000;
const PUBLIC="id,username,bio,owner,created,play_ms,avatar_version,presence,banner_color,roles,pronouns,favorite_game,(SELECT MAX(s.last_seen) FROM sessions s WHERE s.user_id=users.id AND s.expires>CAST(strftime('%s','now') AS INTEGER)*1000) AS last_seen";
class HTTPError extends Error {constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new HTTPError(status,message);};
export const digest=value=>createHash('sha256').update(value).digest('hex');
export function passwordHash(password,salt,pepper){
 const input=createHmac('sha256',pepper).update(password).digest();
 return new Promise((resolve,reject)=>scrypt(input,Buffer.from(salt,'hex'),32,{N:16384,r:8,p:5,maxmem:32*1024*1024},(error,key)=>error?reject(error):resolve(key.toString('hex'))));
}
function publicUser(row){return {id:row.id,username:row.username,bio:row.bio,owner:!!row.owner,created:row.created,playSeconds:Math.floor(row.play_ms/1000),avatarVersion:row.avatar_version,pronouns:row.pronouns||'',favoriteGame:row.favorite_game||'',bannerColor:row.banner_color||'#24242c',roles:JSON.parse(row.roles||'[]'),presence:row.presence||'online',status:row.presence==='offline'||!(row.last_seen>Date.now()-90000)?'offline':row.presence||'online'};}
function permitted(user,now){if(user.banned)fail(403,'This account is banned.');if(user.suspended_until>now)fail(403,'This account is suspended until '+new Date(user.suspended_until).toISOString()+'.');}
function cookie(token,age=SESSION_AGE/1000){return '__Host-wacky_session='+token+'; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age='+age;}
async function bounded(request,max=4096){
 if(Number(request.headers.get('Content-Length'))>max)fail(413,'Upload is too large.');
 const reader=request.body?.getReader();if(!reader)fail(400,'A request body is required.');
 const chunks=[];let size=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();fail(413,'Upload is too large.');}chunks.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}return bytes;
}
async function body(request,max=4096){
 if(request.headers.get('Content-Type')?.split(';')[0]!=='application/json')fail(415,'JSON is required.');
 try{return JSON.parse(new TextDecoder().decode(await bounded(request,max)));}catch(e){if(e instanceof HTTPError)throw e;fail(400,'Invalid request.');}
}
function username(value){if(typeof value!=='string'||!/^[A-Za-z0-9_]{3,20}$/.test(value))fail(400,'Username must be 3–20 letters, numbers or underscores.');return value;}
async function session(request,env,now){
 const token=/(?:^|;\s*)__Host-wacky_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('Cookie')||'')?.[1];
 if(!token)fail(401,'Please log in.');
 const row=await env.DB.prepare('SELECT users.*,sessions.token_hash,sessions.last_seen FROM sessions JOIN users ON users.id=sessions.user_id WHERE token_hash=? AND expires>?').bind(digest(token),now).first();
 if(!row)fail(401,'Please log in again.');return row;
}
async function newSession(env,id,now){
 const token=randomBytes(32).toString('hex');
 await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires) VALUES(?,?,?)').bind(digest(token),id,now+SESSION_AGE).run();
 return token;
}
export function validJPEG(bytes,maxDimension=256){
 if(bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return false;
 let p=2;
 while(p+4<=bytes.length){
  if(bytes[p++]!==255)return false;
  const marker=bytes[p++];if(marker===218)break;
  const length=(bytes[p]<<8)|bytes[p+1];if(length<2||p+length>bytes.length)return false;
  if([192,193,194].includes(marker)){
   const height=(bytes[p+3]<<8)|bytes[p+4],width=(bytes[p+5]<<8)|bytes[p+6];
   return length>=8&&width>0&&width<=maxDimension&&height>0&&height<=maxDimension;
  }p+=length;
 }return false;
}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url),path=url.pathname,now=Date.now();
  const origin=request.headers.get('Origin');
  const allowedOrigin=origin===env.ALLOWED_ORIGIN||
   (Boolean(env.ADDITIONAL_ALLOWED_ORIGIN)&&origin===env.ADDITIONAL_ALLOWED_ORIGIN)||
   (Boolean(env.GITLAB_ALLOWED_ORIGIN)&&origin===env.GITLAB_ALLOWED_ORIGIN);
  const publicGet=url.searchParams.get('scope')!=='friends'&&request.method==='GET'&&(path==='/game-boosts'||path==='/leaderboard'||['/poly/tracks','/poly/board','/poly/replays'].includes(path)||path.startsWith('/profiles/')||path.startsWith('/avatars/'));
  const cors=allowedOrigin?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true','Vary':'Origin'}:publicGet?{'Access-Control-Allow-Origin':'*'}:{};
  const json=(data,status=200,extra={})=>Response.json(maskPublicFields(data,path),{status,headers:{...cors,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
  try{
   if(!['/battle/verify','/battle/results'].includes(path)&&!publicGet&&!allowedOrigin)fail(403,'Origin not allowed.');
   if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'Access-Control-Allow-Methods':'GET, POST, PATCH, DELETE, PUT, OPTIONS','Access-Control-Allow-Headers':'Content-Type, X-Wacky-Client, Range','Access-Control-Max-Age':'86400'}});
   if(request.method!=='GET'&&request.headers.get('X-Wacky-Client')!=='1')fail(403,'Invalid client.');
   const ip=digest(now.toString().slice(0,5)+':'+(request.headers.get('CF-Connecting-IP')||'unknown'));
   if(!(await env.REQUEST_LIMIT.limit({key:ip})).success)fail(429,'Too many requests. Please try again in a minute.');
   if(path==='/music/audio'){if(await env.DB.prepare('SELECT song_id FROM music_blocks WHERE song_id=?').bind(url.searchParams.get('id')).first())return json({error:'This song was removed from the library.',code:'SOURCE_MISSING'},404);return await musicAudio(request,cors);}
   // Anonymous presence deliberately uses the same browser ID before and after login.
   if(path==='/visitors'&&request.method==='POST'){
    if(origin!==env.ADDITIONAL_ALLOWED_ORIGIN)fail(403,'Origin not allowed.');
    const data=await body(request,256);
    if(typeof data.visitor!=='string'||! /^[a-f0-9]{32}$/.test(data.visitor))fail(400,'Invalid visitor.');
    const results=await env.DB.batch([
     env.DB.prepare('INSERT INTO online_visitors(visitor_hash,last_seen) VALUES(?,?) ON CONFLICT(visitor_hash) DO UPDATE SET last_seen=excluded.last_seen WHERE online_visitors.last_seen<?').bind(digest(data.visitor),now,now-45000),
     env.DB.prepare('SELECT COUNT(*) AS online FROM online_visitors WHERE last_seen>?').bind(now-150000)
    ]);
    return json({online:results[1].results[0].online});
   }
   let friendId=null;if(url.searchParams.get('scope')==='friends'&&['/leaderboard','/poly/board'].includes(path)){const viewer=await session(request,env,now);permitted(viewer,now);friendId=viewer.id;}
   const progressArgs={path,request,url,env,now,json,fail,body,publicUser,friendId};
   const settle=async task=>{
    const safe=task.catch(error=>console.error('Progression sync failed',error.message));
    if(ctx?.waitUntil)ctx.waitUntil(safe);else await safe;
   };
   if(request.method==='GET'&&(path==='/progression'||path==='/progression/levels'||(path==='/leaderboard'&&url.searchParams.get('mode')==='xp'))){
    let viewer=null;
    if(path==='/progression'){
     try{viewer=await session(request,env,now);permitted(viewer,now);}catch(e){if(e.status!==401)throw e;}
    }
    return await progressAPI({...progressArgs,me:viewer});
   }
   if(path==='/leaderboard'&&request.method==='GET'&&arcadeGames.has(url.searchParams.get('mode')))return await arcadeBoard({url,env,now,json,publicUser,friendId});
   if(path==='/leaderboard'&&request.method==='GET'&&url.searchParams.get('mode')==='krillion')return await krillionBoard({url,env,now,json,publicUser,friendId});
   if(path==='/battle/results')return await battleResult({request,env,now,body,fail,json,onWin:id=>settle(syncProgress(env,id,now))});
   if(request.method==='GET'&&(['/poly/tracks','/poly/board','/poly/replays'].includes(path)||(path==='/leaderboard'&&url.searchParams.get('mode')==='showdown')))return await scoreRead({url,env,now,fail,json,publicUser,friendId});
   if(path==='/battle/verify')return await verifyBattle({request,env,now,body,fail,json});
   if(path==='/game-boosts'&&request.method==='GET'){const rows=await env.DB.prepare('SELECT game_id AS id,bonus FROM game_boosts WHERE bonus>0').all();return json({games:rows.results});}
   if(path==='/leaderboard'&&request.method==='GET'){
    const q=(url.searchParams.get('q')||'').slice(0,20).toLowerCase().replace(/[^a-z0-9_]/g,'');
    const offset=Math.min(100000,Math.max(0,parseInt(url.searchParams.get('offset')||'0',10)||0));
    const where=' WHERE banned=0 AND suspended_until<=?'+(friendId?' AND '+friendFilter('users'):'');
    const params=[now,...(friendId?[friendId,friendId,friendId]:[])];
    const cte='WITH ranked AS (SELECT '+PUBLIC+',ROW_NUMBER() OVER(ORDER BY play_ms DESC,username_key ASC) AS rank FROM users'+where+') ';
    const rows=await env.DB.prepare(cte+"SELECT * FROM ranked WHERE instr(lower(username),?)>0 ORDER BY rank LIMIT 51 OFFSET ?").bind(...params,q,offset).all();
    const top=await env.DB.prepare(cte+'SELECT * FROM ranked ORDER BY rank LIMIT 3').bind(...params).all();
    return json({users:rows.results.slice(0,50).map(r=>({...publicUser(r),rank:r.rank})),hasMore:rows.results.length>50,top:top.results.map((r,i)=>({...publicUser(r),rank:i+1}))});
   }
   if(path.startsWith('/profiles/')&&request.method==='GET'){
    const row=await env.DB.prepare('SELECT '+PUBLIC+' FROM users WHERE id=?').bind(path.slice(10)).first();
    if(!row)fail(404,'Profile not found.');return json({user:{...publicUser(row),career:await publicCareer(env.DB,row.id,now)}});
   }
   if(path.startsWith('/avatars/')&&request.method==='GET'){
    const row=await env.DB.prepare('SELECT data FROM avatars WHERE user_id=?').bind(path.slice(9)).first();
    if(!row)fail(404,'Photo not found.');
    return new Response(new Uint8Array(row.data),{headers:{...cors,'Content-Type':'image/jpeg','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'public,max-age=300'}});
   }
   if(['/signup','/login'].includes(path)&&request.method==='POST'){
    const data=await body(request),name=username(data.username),key=name.toLowerCase();
    if(typeof data.password!=='string'||data.password.length<1||data.password.length>128)fail(400,'Enter your password (up to 128 characters).');
    if(!(await env.AUTH_LIMIT.limit({key:'ip:'+ip})).success||!(await env.LOGIN_LIMIT.limit({key:'user:'+digest(key)})).success)fail(429,'Too many login attempts. Wait a minute and try again.');
    if(path==='/signup'){
     if(inappropriate(name))fail(400,'Please choose a different username.');
     if(data.password.length<8)fail(400,'Use a password with at least 8 characters.');
     if(data.noRecovery!==true)fail(400,'Acknowledge that passwords cannot be recovered.');
     if(key==='wackyben')fail(409,'That username is unavailable.');
     if(await env.DB.prepare('SELECT id FROM users WHERE username_key=?').bind(key).first())fail(409,'That username is unavailable.');
     const id=crypto.randomUUID(),salt=randomBytes(16).toString('hex'),hash=await passwordHash(data.password,salt,env.PASSWORD_PEPPER);
     try{await env.DB.prepare('INSERT INTO users(id,username,username_key,salt,password_hash,created) VALUES(?,?,?,?,?,?)').bind(id,name,key,salt,hash,now).run();}
     catch(e){if(String(e).includes('UNIQUE'))fail(409,'That username is unavailable.');throw e;}
     const token=await newSession(env,id,now);
     const row=await env.DB.prepare('SELECT '+PUBLIC+' FROM users WHERE id=?').bind(id).first();
     return json({user:publicUser(row)},201,{'Set-Cookie':cookie(token)});
    }
    const row=await env.DB.prepare('SELECT * FROM users WHERE username_key=?').bind(key).first();
    const candidate=await passwordHash(data.password,row?.salt||'00000000000000000000000000000000',env.PASSWORD_PEPPER);
    if(!row||!timingSafeEqual(Buffer.from(candidate,'hex'),Buffer.from(row.password_hash,'hex')))fail(401,'Incorrect username or password.');
    permitted(row,now);const token=await newSession(env,row.id,now);return json({user:publicUser(row)},200,{'Set-Cookie':cookie(token)});
   }
   if(request.method==='GET'&&(path==='/chat/public'||path==='/chat/public/mentions'||path.startsWith('/chat/public/photos/')))return await chat({request,url,env,me:null,now,body,fail,json,validJPEG});
   if(path==='/feature-poll'&&request.method==='GET'){
    let viewer=null;try{viewer=await session(request,env,now);}catch(error){if(error.status!==401)throw error;}
    return await featurePoll({request,env,me:viewer,now,body,fail,json});
   }
   if(path.startsWith('/music/playlists/')&&request.method==='GET')return await musicPlaylists({request,url,env,me:null,now,body,fail,json,validJPEG});
   if(['/music/community','/music/community/audio'].includes(path)&&request.method==='GET')return await communityMusic({request,url,env,me:null,now,body,fail,json,cors});
   const me=await session(request,env,now);
   if(path!=='/logout')permitted(me,now);
   if((path==='/progression/equip'||path==='/progression/pins')&&request.method==='POST')return await progressAPI({...progressArgs,me});
   if(path==='/progression/casino'&&request.method==='POST'){
    const awards=await casinoWin(env,me.id,now,await body(request,256),fail);
    return json({awards});
   }
   if(path==='/arcade/score'&&request.method==='POST'){
    const data=await body(request,256);
    const result=await saveArcade({env,me,now,data,fail,json,progressionEnabled:true});
    await captureRun(env,me.id,now,data.game,data.score);
    await settle(syncProgress(env,me.id,now));
    return result;
   }
   if(path.startsWith('/phone/'))return await phone({request,url,env,me,now,body,fail,json});
   if(path==='/krillion/ticket'&&request.method==='POST'){
    const ticket=randomBytes(32).toString('hex'),expires=now+86400000;
    await env.DB.batch([env.DB.prepare('DELETE FROM krillion_tickets WHERE expires<?').bind(now),env.DB.prepare('INSERT INTO krillion_tickets VALUES(?,?,?,?)').bind(digest(ticket),me.id,me.token_hash,expires)]);
    return json({ticket,expires});
   }
   if(path.startsWith('/music/community'))return await communityMusic({request,url,env,me,now,body,fail,json,cors});
   if(path==='/music/playlists'||path.startsWith('/music/playlists/'))return await musicPlaylists({request,url,env,me,now,body,fail,json,validJPEG});
   if(path==='/feature-poll')return await featurePoll({request,env,me,now,body,fail,json});
   if(path==='/friends'||path==='/friends/search')return await friends({request,url,env,me,now,body,fail,json,publicUser});
   if(path==='/game-reports')return await reportGame({request,env,me,now,body,fail,json,games});
   if(path==='/admin/reset-password'){
    if(!me.owner)fail(403,'Only the owner can reset passwords.');
    if(request.method!=='POST')fail(405,'Use POST.');
    const data=await body(request,2048);
    if(!data||typeof data.password!=='string'||data.password.length<8||data.password.length>128)fail(400,'Use a password with 8–128 characters.');
    const reason=typeof data.reason==='string'?data.reason.trim():'';
    if(!reason||reason.length>280)fail(400,'Add a short reason (up to 280 characters).');
    const target=await env.DB.prepare('SELECT id,username,owner FROM users WHERE id=?').bind(typeof data.userId==='string'?data.userId:'').first();
    if(!target)fail(404,'Account not found.');
    if(target.owner)fail(403,'The owner account is protected.');
    const salt=randomBytes(16).toString('hex'),hash=await passwordHash(data.password,salt,env.PASSWORD_PEPPER);
    await env.DB.batch([
     env.DB.prepare('UPDATE users SET salt=?,password_hash=? WHERE id=? AND owner=0').bind(salt,hash,target.id),
     env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(target.id),
     env.DB.prepare('INSERT INTO admin_log(actor,target,action,details,created) VALUES(?,?,?,?,?)').bind(me.id,target.id,'reset-password',JSON.stringify({username:target.username,reason}),now)
    ]);
    return json({ok:true,username:target.username});
   }
   if(path.startsWith('/admin/'))return await admin({request,url,env,me,now,body,fail,json,games});
   if(path==='/poly/best'){
    const result=await polySubmit({request,env,me,now,body,fail,json,progressionEnabled:true});
    await settle(syncProgress(env,me.id,now));
    return result;
   }
   if(path.startsWith('/battle/'))return await battle({request,url,env,me,now,body,fail,json});
   if(path==='/ai')return await ai({request,url,env,me,now,body,fail,json});
   if(path.startsWith('/chat/')){const response=await chat({request,url,env,me,now,body,fail,json,validJPEG});if(response)return response;}
   if(path==='/presence'&&request.method==='POST'){
    await env.DB.prepare('UPDATE sessions SET last_seen=? WHERE token_hash=?').bind(now,me.token_hash).run();
    return json({presence:me.presence||'online',status:me.presence==='offline'?'offline':me.presence||'online'});
   }
   if(path==='/me'&&request.method==='GET')return json({user:publicUser(me)});
   if(path==='/logout'&&request.method==='POST'){
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(me.token_hash).run();
    return json({ok:true},200,{'Set-Cookie':cookie('',0)});
   }
   if(path==='/me'&&request.method==='PATCH'){
    const data=await body(request),name=username(data.username),key=name.toLowerCase();
    if(inappropriate(name))fail(400,'Please choose a different username.');
    if((me.owner&&key!=='wackyben')||(!me.owner&&key==='wackyben'))fail(400,'That username is reserved.');
    if(data.pronouns!==undefined&&(typeof data.pronouns!=='string'||data.pronouns.length>40))fail(400,'Pronouns must be 40 characters or fewer.');
    if(data.favoriteGame!==undefined&&(typeof data.favoriteGame!=='string'||(data.favoriteGame!==''&&!games.has(data.favoriteGame))))fail(400,'Choose a game from the catalog.');
    if(data.bannerColor!==undefined&&(typeof data.bannerColor!=='string'||!/^#[0-9a-f]{6}$/i.test(data.bannerColor)))fail(400,'Choose a valid banner color.');
    if(data.presence!==undefined&&!['online','offline','dnd'].includes(data.presence))fail(400,'Choose a valid status.');
    if(typeof data.bio!=='string'||data.bio.length>280)fail(400,'Bio must be 280 characters or fewer.');
    if(inappropriate(data.bio)||inappropriate(data.pronouns))fail(400,'Please reword your profile.');
    try{await env.DB.prepare('UPDATE users SET username=?,username_key=?,bio=?,presence=?,banner_color=?,pronouns=?,favorite_game=? WHERE id=?').bind(name,key,data.bio.trim(),data.presence??me.presence??'online',data.bannerColor??me.banner_color??'#24242c',data.pronouns?.trim()??me.pronouns??'',data.favoriteGame??me.favorite_game??'',me.id).run();}
    catch(e){if(String(e).includes('UNIQUE'))fail(409,'That username is unavailable.');throw e;}
    const row=await env.DB.prepare('SELECT '+PUBLIC+' FROM users WHERE id=?').bind(me.id).first();return json({user:publicUser(row)});
   }
   if(path==='/avatar'&&['PUT','DELETE'].includes(request.method)){
    if(request.method==='PUT'){
     if(request.headers.get('Content-Type')!=='image/jpeg')fail(415,'Use a JPEG photo.');
     const bytes=await bounded(request,49152);if(!validJPEG(bytes))fail(400,'Use a JPEG photo no larger than 256 × 256.');
     await env.DB.batch([env.DB.prepare('INSERT INTO avatars(user_id,data) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data').bind(me.id,bytes.buffer),env.DB.prepare('UPDATE users SET avatar_version=? WHERE id=?').bind(now,me.id)]);
    }else await env.DB.batch([env.DB.prepare('DELETE FROM avatars WHERE user_id=?').bind(me.id),env.DB.prepare('UPDATE users SET avatar_version=0 WHERE id=?').bind(me.id)]);
    const row=await env.DB.prepare('SELECT '+PUBLIC+' FROM users WHERE id=?').bind(me.id).first();return json({user:publicUser(row)});
   }
   if(path==='/play/start'&&request.method==='POST'){
    const data=await body(request);if(!games.has(data.gameId))fail(400,'Choose a game.');
    const lease=crypto.randomUUID()+':'+data.gameId;
    const result=await env.DB.prepare('INSERT INTO activity(user_id,lease,last_seen,seq,accrued) VALUES(?,?,?,0,0) ON CONFLICT(user_id) DO UPDATE SET lease=excluded.lease,last_seen=excluded.last_seen,seq=0,accrued=0 WHERE activity.lease IS NULL OR activity.last_seen<?').bind(me.id,lease,now,now-65000).run();
    if(!result.meta.changes)fail(409,'Playtime is counting in another tab or device.');
    return json({lease});
   }
   if(path==='/play/pulse'&&request.method==='POST'){
    const data=await body(request);
    if(typeof data.lease!=='string'||!Number.isSafeInteger(data.seq)||data.seq<1||!Number.isFinite(data.elapsed)||data.elapsed<0||data.elapsed>60000||typeof data.stop!=='boolean')fail(400,'Invalid timer update.');
    const result=await env.DB.prepare('UPDATE activity SET accrued=CASE WHEN ?-last_seen BETWEEN 0 AND 65000 THEN MIN(?-last_seen,?) ELSE 0 END,last_seen=?,seq=?,lease=CASE WHEN ? THEN NULL ELSE lease END WHERE user_id=? AND lease=? AND seq=? RETURNING accrued').bind(now,now,Math.floor(data.elapsed),now,data.seq,data.stop?1:0,me.id,data.lease,data.seq-1).first();
    if(!result)fail(409,'This timer is no longer active.');
    const gameId=data.lease.split(':')[1];
    await settle((async()=>{
     if(gameId&&result.accrued>=1000)await activityProgress(env,me.id,now,gameId,Math.floor(result.accrued/1000),featuredId(now));
     if(data.stop||Math.floor((me.play_ms+result.accrued)/600000)>Math.floor(me.play_ms/600000))await syncProgress(env,me.id,now);
    })());
    const row=await env.DB.prepare('SELECT '+PUBLIC+' FROM users WHERE id=?').bind(me.id).first();return json({user:publicUser(row)});
   }
   fail(404,'Not found.');
  }catch(e){
   if(e instanceof HTTPError)return json({error:e.message},e.status);
   console.error(JSON.stringify({event:'account_error',route:path}));
   return json({error:'Account service is temporarily unavailable. Please try again.'},503);
  }
 },
 async scheduled(controller,env){await env.DB.batch([env.DB.prepare('DELETE FROM online_visitors WHERE last_seen<?').bind(Date.now()-150000),env.DB.prepare('DELETE FROM battle_tickets WHERE expires<=?').bind(Date.now()),env.DB.prepare('DELETE FROM battle_invites WHERE expires<=?').bind(Date.now()),env.DB.prepare('DELETE FROM sessions WHERE expires<?').bind(Date.now()),env.DB.prepare('DELETE FROM chat_messages WHERE expires<=?').bind(Date.now()),env.DB.prepare('DELETE FROM ai_requests WHERE expires<=?').bind(Date.now())]);}
};
