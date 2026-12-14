import {inappropriate} from '../moderation.mjs';
// Authentication and origin checks run in worker.mjs before this handler.
export async function chat({request,url,env,me,now,body,fail,json,validJPEG}) {
 let path=url.pathname;
 const guest=!me;
 if(guest&&path==='/chat/public/mentions'&&request.method==='GET'){
  if(url.searchParams.has('to'))fail(403,'Only World chat is public.');
  const after=Number(url.searchParams.get('after')||0);if(!Number.isSafeInteger(after)||after<0)fail(400,'Invalid read receipt.');
  const result=await env.DB.prepare("SELECT id FROM chat_messages WHERE group_id IS NULL AND recipient IS NULL AND room='world' AND mentions_everyone=1 AND expires>? AND id>? ORDER BY id DESC LIMIT 100").bind(now,after).all();
  return json({count:result.results.length});
 }
 if(guest){
  if(request.method!=='GET'||(path!=='/chat/public'&&!/^\/chat\/public\/photos\/\d+$/.test(path)))fail(401,'Please log in.');
  if(url.searchParams.has('to'))fail(403,'Only World chat is public.');
  path=path.replace('/chat/public/photos/','/chat/photos/').replace('/chat/public','/chat/messages');
 }
 const notices=async()=>{
  const result=await env.DB.prepare(`SELECT m.id,m.text,u.username,m.group_id,g.name AS group_name,m.recipient,m.sender,m.mentions_everyone,
   CASE WHEN p.sender=? THEN 1 ELSE 0 END AS reply
   FROM chat_messages m JOIN users u ON u.id=m.sender
   LEFT JOIN chat_messages p ON p.id=m.reply_to AND p.expires>?
   LEFT JOIN chat_groups g ON g.id=m.group_id
   LEFT JOIN chat_group_members gm ON gm.group_id=m.group_id AND gm.user_id=?
   LEFT JOIN chat_reads dr ON dr.user_id=? AND dr.peer_id=m.sender
   LEFT JOIN chat_room_reads rr ON rr.user_id=? AND rr.room=m.room
   WHERE m.expires>? AND m.sender<>? AND m.created>=? AND (p.sender=? OR m.mentions_everyone=1)
   AND ((m.group_id IS NOT NULL AND gm.user_id IS NOT NULL AND m.id>gm.last_id)
    OR (m.group_id IS NULL AND m.recipient=? AND m.id>COALESCE(dr.last_id,0))
    OR (m.group_id IS NULL AND m.recipient IS NULL AND m.room='world' AND m.id>COALESCE(rr.last_id,0)))
   ORDER BY m.id DESC LIMIT 100`).bind(me.id,now,me.id,me.id,me.id,now,me.id,me.created,me.id,me.id).all();
  return result.results.map(r=>({id:r.id,text:r.text,username:r.username,kind:r.reply?'reply':'everyone',to:r.group_id?'group:'+r.group_id:r.recipient?r.sender:'room:world',name:r.group_name||(r.recipient?r.username:'World chat')}));
 };
 const person=u=>({id:u.id,username:u.username,avatarVersion:u.avatar_version,owner:!!u.owner,roles:JSON.parse(u.roles||'[]'),status:u.presence==='offline'||!(u.last_seen>now-90000)?'offline':u.presence||'online'});
 const member=async id=>typeof id==='string'&&await env.DB.prepare('SELECT 1 FROM chat_group_members WHERE group_id=? AND user_id=?').bind(id,me.id).first();
 if(path==='/chat/groups'&&request.method==='GET'){
  const groups=await env.DB.prepare(`SELECT g.id,g.name,(SELECT COUNT(*) FROM chat_group_members WHERE group_id=g.id) AS count FROM chat_groups g JOIN chat_group_members m ON m.group_id=g.id WHERE m.user_id=? ORDER BY g.created DESC`).bind(me.id).all();
  return json({groups:groups.results});
 }
 if(path==='/chat/groups'&&request.method==='POST'){
  if(me.muted_until>now)fail(403,'You cannot create groups while muted.');
  const data=await body(request);
  if(inappropriate(data.name))fail(400,'Please choose a different group name.');
  if(typeof data.name!=='string'||!data.name.trim()||data.name.trim().length>50||!Array.isArray(data.members)||data.members.length<2||data.members.length>9)fail(400,'Choose a name and 2–9 other people.');
  const ids=[...new Set([me.id,...data.members])];if(ids.length!==data.members.length+1||ids.some(id=>typeof id!=='string'||id.length>64))fail(400,'Choose different accounts.');
  const users=await env.DB.prepare('SELECT id FROM users WHERE id IN ('+ids.map(()=>'?').join(',')+') AND banned=0 AND suspended_until<=?').bind(...ids,now).all();
  if(users.results.length!==ids.length)fail(400,'One of those accounts is unavailable.');
  const id=crypto.randomUUID();
  // Batch is transactional: group and memberships are created together.
  const created=await env.DB.batch([
   env.DB.prepare('INSERT INTO chat_groups(id,name,creator,created) SELECT ?,?,?,? WHERE (SELECT COUNT(*) FROM chat_groups WHERE creator=?)<20 AND NOT EXISTS(SELECT 1 FROM chat_groups WHERE creator=? AND created>?)').bind(id,data.name.trim(),me.id,now,me.id,me.id,now-10000),
   ...ids.map(user=>env.DB.prepare('INSERT INTO chat_group_members(group_id,user_id) SELECT ?,? WHERE EXISTS(SELECT 1 FROM chat_groups WHERE id=?)').bind(id,user,id))
  ]);
  if(!created[0].meta.changes)fail(429,'Wait a moment or use an existing group (20 created groups maximum).');
  return json({group:{id,name:data.name.trim(),count:ids.length}},201);
 }
 const leave=/^\/chat\/groups\/([a-zA-Z0-9-]+)\/leave$/.exec(path);
 if(leave&&request.method==='POST'){
  if(!await member(leave[1]))fail(404,'Group unavailable.');
  await env.DB.batch([env.DB.prepare('DELETE FROM chat_group_members WHERE group_id=? AND user_id=?').bind(leave[1],me.id),env.DB.prepare('DELETE FROM chat_groups WHERE id=? AND NOT EXISTS(SELECT 1 FROM chat_group_members WHERE group_id=?)').bind(leave[1],leave[1])]);
  return json({ok:true});
 }
 if(path.startsWith('/chat/photos/')&&request.method==='GET'){
  const id=Number(path.slice('/chat/photos/'.length));if(!Number.isSafeInteger(id)||id<1)fail(404,'Photo unavailable.');
  if(guest){const row=await env.DB.prepare("SELECT photo,expires FROM chat_messages WHERE id=? AND expires>? AND group_id IS NULL AND recipient IS NULL AND room='world'").bind(id,now).first();if(!row?.photo)fail(404,'Photo unavailable.');return json({photo:row.photo,expires:row.expires});}
  const row=await env.DB.prepare('SELECT photo,expires FROM chat_messages WHERE id=? AND expires>? AND ((group_id IS NULL AND (recipient IS NULL OR sender=? OR recipient=?)) OR EXISTS(SELECT 1 FROM chat_group_members gm WHERE gm.group_id=chat_messages.group_id AND gm.user_id=?))').bind(id,now,me.id,me.id,me.id).first();
  if(!row?.photo)fail(404,'Photo unavailable.');return json({photo:row.photo,expires:row.expires});
 }
 if(path==='/chat/unread'&&request.method==='GET'){
  const rows=await env.DB.prepare(`SELECT m.sender,count(*) AS count FROM chat_messages m LEFT JOIN chat_reads r ON r.user_id=? AND r.peer_id=m.sender WHERE m.group_id IS NULL AND m.recipient=? AND m.expires>? AND m.id>COALESCE(r.last_id,0) GROUP BY m.sender`).bind(me.id,me.id,now).all();
  const groups=await env.DB.prepare("SELECT 'group:'||m.group_id AS sender,COUNT(*) AS count FROM chat_messages m JOIN chat_group_members gm ON gm.group_id=m.group_id AND gm.user_id=? WHERE m.sender<>? AND m.expires>? AND m.id>gm.last_id GROUP BY m.group_id").bind(me.id,me.id,now).all();
  rows.results.push(...groups.results);
  const notifications=await notices(),world=notifications.filter(n=>n.to==='room:world').length;
  if(world)rows.results.push({sender:'room:world',count:world});
  return json({count:rows.results.reduce((n,r)=>n+r.count,0),conversations:rows.results,notifications});
 }
 if(path==='/chat/read'&&request.method==='POST'){
  const data=await body(request);
  if(typeof data.to!=='string'||!Number.isSafeInteger(data.through)||data.through<1)fail(400,'Invalid read receipt.');
  if(data.to==='room:world'){
   const message=await env.DB.prepare("SELECT id FROM chat_messages WHERE id=? AND group_id IS NULL AND recipient IS NULL AND room='world' AND expires>?").bind(data.through,now).first();
   if(!message)fail(400,'Message unavailable.');
   await env.DB.prepare('INSERT INTO chat_room_reads(user_id,room,last_id) VALUES(?,?,?) ON CONFLICT(user_id,room) DO UPDATE SET last_id=MAX(chat_room_reads.last_id,excluded.last_id)').bind(me.id,'world',data.through).run();return json({ok:true});
  }
  if(data.to.startsWith('group:')){
   const group=data.to.slice(6);if(!await member(group))fail(404,'Group unavailable.');
   const row=await env.DB.prepare('SELECT id FROM chat_messages WHERE id=? AND group_id=? AND expires>?').bind(data.through,group,now).first();if(!row)fail(400,'Message unavailable.');
   await env.DB.prepare('UPDATE chat_group_members SET last_id=MAX(last_id,?) WHERE group_id=? AND user_id=?').bind(data.through,group,me.id).run();return json({ok:true});
  }
  const message=await env.DB.prepare('SELECT id FROM chat_messages WHERE id=? AND group_id IS NULL AND sender=? AND recipient=? AND expires>?').bind(data.through,data.to,me.id,now).first();
  if(!message)fail(400,'Message unavailable.');
  await env.DB.prepare('INSERT INTO chat_reads(user_id,peer_id,last_id) VALUES(?,?,?) ON CONFLICT(user_id,peer_id) DO UPDATE SET last_id=MAX(chat_reads.last_id,excluded.last_id)').bind(me.id,data.to,data.through).run();
  return json({ok:true});
 }
 if(path==='/chat/people'&&request.method==='GET'){
  const q=(url.searchParams.get('q')||'').slice(0,20).toLowerCase().replace(/[^a-z0-9_]/g,'');
  const rows=await env.DB.prepare(`SELECT u.id,u.username,u.avatar_version,u.owner,u.presence,u.roles,(SELECT MAX(s.last_seen) FROM sessions s WHERE s.user_id=u.id AND s.expires>?) AS last_seen,
   (SELECT MAX(m.id) FROM chat_messages m WHERE m.expires>? AND ((m.sender=? AND m.recipient=u.id) OR (m.recipient=? AND m.sender=u.id))) AS recent
   FROM users u WHERE u.id<>? AND instr(u.username_key,?)>0 AND (?=0 OR EXISTS(SELECT 1 FROM chat_messages c WHERE c.expires>? AND ((c.sender=? AND c.recipient=u.id) OR (c.recipient=? AND c.sender=u.id)))) ORDER BY recent DESC,u.username_key LIMIT 50`).bind(now,now,me.id,me.id,me.id,q,url.searchParams.get('conversations')==='1'?1:0,now,me.id,me.id).all();
  return json({users:rows.results.map(person)});
 }
 if(path!=='/chat/messages')return null;
 let data;
 if(request.method==='POST')data=await body(request,110000);
 else if(request.method!=='GET')return null;
 const target=request.method==='POST'?data.to:(url.searchParams.get('to')||null);
 const room=target==='room:poke'?'poke':'world';
 const group=typeof target==='string'&&target.startsWith('group:')?target.slice(6):null,to=group!==null||target==='room:poke'?null:target;
 if(group!==null&&!await member(group))fail(404,'Group unavailable.');
 if(to!==null&&(typeof to!=='string'||to.length>64||to===me.id))fail(400,'Choose another account.');
 if(to!==null&&!await env.DB.prepare('SELECT id FROM users WHERE id=?').bind(to).first())fail(404,'Account not found.');
 if(request.method==='POST'){
  if(me.muted_until>now)fail(403,'You are muted until '+new Date(me.muted_until).toISOString()+'.');
  if(typeof data.text!=='string'||data.text.length>1000||(!data.text.trim()&&!data.photo))fail(400,'Write a message or attach a photo.');
  if(inappropriate(data.text))fail(400,'Please reword your message before sending.');
  const everyone=/(^|[^a-z0-9_])@everyone(?![a-z0-9_])/i.test(data.text);
  if(everyone&&!me.owner)fail(403,'Only admins can use @everyone.');
  if(everyone&&to!==null)fail(400,'Use @everyone in World chat or a group.');
  let photo=null;
  if(data.photo!=null){
   if(typeof data.photo!=='string'||data.photo.length>100000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(data.photo)||!validJPEG(Buffer.from(data.photo.split(',')[1],'base64'),960))fail(400,'Use a JPEG photo under 960 pixels and 75 KB.');
   photo=data.photo;
  }
  if(typeof data.clientId!=='string'||! /^[a-zA-Z0-9-]{16,64}$/.test(data.clientId))fail(400,'Invalid message.');
  const existing=await env.DB.prepare('SELECT id FROM chat_messages WHERE sender=? AND client_id=?').bind(me.id,data.clientId).first();
  if(existing)return json({ok:true});
  const replyId=data.replyTo??null;
  if(replyId!==null){
   if(!Number.isSafeInteger(replyId)||replyId<1)fail(400,'Invalid reply.');
   const parent=await env.DB.prepare('SELECT sender,recipient,group_id,room FROM chat_messages WHERE id=? AND expires>?').bind(replyId,now).first();
   const allowed=parent&&(group!==null?parent.group_id===group:parent.group_id===null&&(to===null?parent.recipient===null&&parent.room===room:((parent.sender===me.id&&parent.recipient===to)||(parent.sender===to&&parent.recipient===me.id))));
   if(!allowed)fail(400,'That message is unavailable in this conversation.');
  }
  const result=await env.DB.prepare(`INSERT INTO chat_messages(sender,recipient,text,created,expires,client_id,reply_to,photo,group_id,room,mentions_everyone)
   SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (? IS NULL OR EXISTS(SELECT 1 FROM chat_group_members WHERE group_id=? AND user_id=?)) AND NOT EXISTS(SELECT 1 FROM chat_messages WHERE sender=? AND created>?)`).bind(me.id,to,data.text.trim()||'Photo',now,now+86400000,data.clientId,replyId,photo,group,room,everyone?1:0,group,group,me.id,me.id,now-2000).run();
  if(!result.meta.changes)fail(429,'Wait two seconds before sending another message.');
  return json({ok:true},201);
 }
 const before=Number(url.searchParams.get('before'))||Number.MAX_SAFE_INTEGER;
 if(!Number.isSafeInteger(before)||before<1)fail(400,'Invalid page.');
 const filter=group!==null?'m.group_id=?':to===null?'m.group_id IS NULL AND m.recipient IS NULL AND m.room=?':'m.group_id IS NULL AND ((m.sender=? AND m.recipient=?) OR (m.sender=? AND m.recipient=?))';
 const args=group!==null?[now,before,group]:to===null?[now,before,room]:[now,before,me.id,to,to,me.id];
 const rows=await env.DB.prepare(`SELECT m.id,m.text,m.mentions_everyone,(m.photo IS NOT NULL) AS has_photo,u.presence,u.roles,(SELECT MAX(s.last_seen) FROM sessions s WHERE s.user_id=u.id AND s.expires>${now}) AS last_seen,m.created,m.expires,u.id AS sender,u.username,u.avatar_version,u.owner,m.reply_to,r.sender AS reply_user,r.text AS reply_text,ru.username AS reply_name,r.expires AS reply_expires FROM chat_messages m JOIN users u ON u.id=m.sender LEFT JOIN chat_messages r ON r.id=m.reply_to LEFT JOIN users ru ON ru.id=r.sender WHERE m.expires>? AND m.id<? AND ${filter} ORDER BY m.id DESC LIMIT 101`).bind(...args).all();
 return json({messages:rows.results.slice(0,100).reverse().map(r=>({id:r.id,text:r.text,mentionsEveryone:!!r.mentions_everyone,hasPhoto:!!r.has_photo,created:r.created,expires:r.expires,reply:r.reply_to?{id:r.reply_to,userId:r.reply_expires>now?r.reply_user:null,text:r.reply_expires>now?r.reply_text:null,username:r.reply_expires>now?r.reply_name:null,expires:r.reply_expires}:null,user:person({...r,id:r.sender})})),hasMore:rows.results.length>100});
}
