(() => {
 'use strict';
 const API='https://bens-wacky-accounts.mr-ellis1009.workers.dev';
 const $=s=>document.querySelector(s);
 const person='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/></svg>';
 let me=null,mode='login',sessionReady=false,game=null,lease=null,sequence=0,checkpoint=0;
 let boardMode='polytrack',boardAudience='everyone';
 let queue=Promise.resolve(),listGeneration=0,offset=0,searchTimer,retryAt=0,authGeneration=0,profileGeneration=0;
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('wacky-account'):null;
 const note=(text,error=false)=>{const feedback=$('#career-feedback');if(feedback&&!$('#account-dialog').open)feedback.textContent=text;$('#account-message').textContent=text;$('#account-message').classList.toggle('is-error',error);};
 const duration=seconds=>{const minutes=Math.floor(seconds/60);return Math.floor(minutes/60)+'h '+(minutes%60)+'m';};
 const avatarURL=user=>API+'/avatars/'+encodeURIComponent(user.id)+'?v='+user.avatarVersion;
 function avatar(user,size=''){
  const el=document.createElement('span');el.className='profile-avatar '+size;if(user){el.dataset.status=['online','dnd'].includes(user.status)?user.status:'offline';el.title=el.dataset.status==='dnd'?'Do not disturb':el.dataset.status==='online'?'Online':'Offline';}
  if(user?.avatarVersion){const img=document.createElement('img');img.src=avatarURL(user);img.alt='';img.addEventListener('error',()=>{el.innerHTML=person;},{once:true});el.append(img);}
  else el.innerHTML=person;
  return el;
 }
 function badge(user){const b=document.createElement('span');b.className='owner-badge';b.textContent='Owner';b.hidden=!user.owner;return b;}
 async function api(path,{method='GET',data,raw,keepalive=false,timeout=20000}={}){
  const response=await fetch(API+path,{method,credentials:'include',headers:{'X-Wacky-Client':'1',...(raw?{'Content-Type':'image/jpeg'}:data!==undefined?{'Content-Type':'application/json'}:{})},
   ...(raw?{body:raw}:data!==undefined?{body:JSON.stringify(data)}:{}),keepalive,signal:AbortSignal.timeout(timeout)});
  const result=await response.json();
  if(!response.ok){const error=new Error(result.error||'Please try again.');error.status=response.status;throw error;}
  return result;
 }
 window.WackyAccount={api,avatar,saveCareer,profileIcon,openProfile,open:openAccount,get user(){return me;}};
 async function saveCareer(data){
  const id=me.id;
  const result=await api('/me',{method:'PATCH',data});
  if(me?.id!==id)return;
  me=result.user;renderAccount();channel?.postMessage('changed');
 }
 const accountDialog=$('#account-dialog');
 function openAccount(){renderAccount();note('');if(!accountDialog.open)accountDialog.showModal();$('.nav-settings').setAttribute('data-active','');if(!me)$('#auth-username').focus();}
 document.querySelectorAll('[data-open-account]').forEach(button=>button.addEventListener('click',e=>{e.preventDefault();if(button.matches('.nav-settings')){location.hash='career';return;}openAccount();}));
 $('#account-dialog-close').addEventListener('click',()=>accountDialog.close());
 document.querySelectorAll('[data-close-account]').forEach(button=>button.addEventListener('click',()=>accountDialog.close()));
 accountDialog.addEventListener('close',()=>{$('#auth-password').value='';$('#auth-confirm').value='';$('.nav-settings').removeAttribute('data-active');});
 function previewProfile(){
  if(!me)return;
  $('#my-name').textContent=$('#profile-username').value||me.username;
  $('#account-preview-banner').style.backgroundColor=$('#profile-banner').value;
  $('#account-preview-pronouns').textContent=$('#profile-pronouns').value;
  $('#account-preview-bio').textContent=$('#profile-bio').value||'No bio yet.';
  const favorite=(window.WACKY_GAMES||[]).find(g=>g.id===$('#profile-favorite-game').value);
  $('#account-preview-favorite').textContent=favorite?'Favorite game · '+favorite.title:'';
  const roles=$('#account-preview-roles');roles.replaceChildren();for(const role of me.roles||[]){const pill=document.createElement('span');pill.className='profile-role';pill.textContent=role.name;if(/^#[0-9a-f]{6}$/i.test(role.color))pill.style.setProperty('--role-color',role.color);roles.append(pill);}
 }
 $('#profile-form').addEventListener('input',previewProfile);
 function renderAccount(fill=true){
  window.dispatchEvent(new Event('wacky-account-change'));
  document.querySelectorAll('[data-account-avatar]').forEach(el=>el.replaceChildren(avatar(me)));
  $('#account-auth').hidden=!!me;$('#account-profile').hidden=!me;accountDialog.dataset.signedIn=String(!!me);
  $('#account-dialog-title').textContent=me?'Edit profile':mode==='login'?'Welcome back':'Create your account';
  if(me){
   paintStatus();
   $('#my-avatar').replaceChildren(avatar(me,'large'));
   $('#my-name').textContent=me.username;window.WackyProgress.badge($('#my-name'),me.id);$('#my-badge').replaceChildren(badge(me));
   $('#my-playtime').textContent=duration(me.playSeconds);
   if(fill){$('#profile-username').value=me.username;$('#profile-bio').value=me.bio;$('#profile-pronouns').value=me.pronouns||'';$('#profile-favorite-game').value=me.favoriteGame||'';$('#favorite-trigger').textContent=$('#profile-favorite-game').selectedOptions[0]?.textContent||'None selected';$('#profile-presence').value=me.presence||'online';$('#profile-banner').value=me.bannerColor||'#24242c';$('#profile-banner-preview').style.backgroundColor=me.bannerColor||'#24242c';}
   previewProfile();
  }
 }
 async function restore(){
  const generation=++authGeneration;
  try{const result=await api('/me');if(generation!==authGeneration)return;me=result.user;note('');}
  catch(error){if(generation!==authGeneration)return;me=null;if(error.status!==401)note(error.status===403?error.message:'Accounts are temporarily unavailable. You can still play as a guest.',true);}
  sessionReady=true;renderAccount();syncTimer();
 }
 function changeMode(next){
  mode=next;$('#auth-submit').textContent=mode==='login'?'Log in':'Create account';
  $('#auth-password').autocomplete=mode==='login'?'current-password':'new-password';
  $('#auth-password').minLength=mode==='login'?1:8;
  $('#signup-notice').hidden=mode!=='signup';$('#no-recovery').required=mode==='signup';
  document.querySelectorAll('[data-auth-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.authMode===mode)));
  $('#auth-confirm-label').hidden=mode!=='signup';$('#auth-confirm').required=mode==='signup';$('#auth-confirm').value='';$('#auth-confirm').setCustomValidity('');
  $('#account-dialog-title').textContent=mode==='login'?'Welcome back':'Create your account';
  $('#auth-description').textContent=mode==='login'?'Log in to save your playtime, chat, and use Ben AI.':'Create a profile to save your playtime and join the Wacky crowd.';
  $('#auth-switch-label').textContent=mode==='login'?'Need an account?':'Already have an account?';$('#auth-switch').textContent=mode==='login'?'Sign up':'Log in';$('#auth-switch').dataset.authMode=mode==='login'?'signup':'login';
  $('#auth-password').value='';note('');
 }
 document.querySelectorAll('[data-auth-mode]').forEach(b=>b.addEventListener('click',()=>changeMode(b.dataset.authMode)));
 $('#auth-form').addEventListener('submit',async event=>{
  event.preventDefault();if(mode==='signup'&&$('#auth-password').value!==$('#auth-confirm').value){note('Passwords do not match.',true);$('#auth-confirm').focus();return;}++authGeneration;const button=$('#auth-submit');button.disabled=true;note('Signing in…');
  try{
   const result=await api('/'+mode,{method:'POST',data:{username:$('#auth-username').value.trim(),password:$('#auth-password').value,noRecovery:$('#no-recovery').checked}});
   // Verify persistence rather than pretending a blocked cookie signed the user in.
   me=(await api('/me')).user;
   $('#auth-password').value='';$('#auth-confirm').value='';sessionReady=true;renderAccount();note(mode==='signup'?'Account created. Welcome!':'Welcome back!');
   channel?.postMessage('changed');syncTimer();
  }catch(error){note(error.status===401?'Login could not be kept, or your credentials are incorrect. Check your username/password and allow this site’s sign-in cookies.':error.message,true);}
  finally{button.disabled=false;}
 });
 $('#profile-form').addEventListener('submit',async event=>{
  event.preventDefault();const button=$('#profile-save');button.disabled=true;
  try{me=(await api('/me',{method:'PATCH',data:{username:$('#profile-username').value.trim(),bio:$('#profile-bio').value,bannerColor:$('#profile-banner').value,pronouns:$('#profile-pronouns').value}})).user;renderAccount();note('Profile saved.');channel?.postMessage('changed');}
  catch(error){note(error.message,true);}finally{button.disabled=false;}
 });
 $('#account-logout').addEventListener('click',async()=>{
  $('#account-logout').disabled=true;++authGeneration;
  try{await enqueue(()=>pulse(true));await api('/logout',{method:'POST',data:{}});me=null;lease=null;renderAccount();note('Logged out.');channel?.postMessage('changed');}
  catch(error){note(error.message,true);}finally{$('#account-logout').disabled=false;}
 });
 $('#my-public-profile').addEventListener('click',()=>{if(me)void openProfile(me.id);});
 async function resizePhoto(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw new Error('Choose a JPG, PNG or WebP photo under 5 MB.');
  const image=await createImageBitmap(file);
  try{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
   const ctx=canvas.getContext('2d'),side=Math.min(image.width,image.height);ctx.fillStyle='#101014';ctx.fillRect(0,0,256,256);
   ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,256,256);
   let blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.8));
   if(blob?.size>49152)blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.55));
   if(!blob||blob.size>49152)throw new Error('This photo is too detailed. Choose a smaller image.');
   return blob;
  }finally{image.close();}
 }
 $('#avatar-upload').addEventListener('change',async event=>{
  const input=event.target,file=input.files[0];if(!file)return;input.disabled=true;note('Uploading photo…');
  try{const blob=await resizePhoto(file);me=(await api('/avatar',{method:'PUT',raw:blob})).user;renderAccount(false);note('Photo updated.');channel?.postMessage('changed');}
  catch(error){note(error.message,true);}finally{input.value='';input.disabled=false;}
 });
 $('#avatar-remove').addEventListener('click',async()=>{try{me=(await api('/avatar',{method:'DELETE'})).user;renderAccount(false);note('Photo removed.');channel?.postMessage('changed');}catch(error){note(error.message,true);}});
 // Only one server-issued lease can earn time for an account, even across devices.
 const active=()=>sessionReady&&me&&game&&!document.hidden&&!document.prerendering;
 function enqueue(fn){queue=queue.then(fn).catch(error=>{lease=null;retryAt=Date.now()+65000;if(error.status===401){me=null;renderAccount();}$('#playtime-state').textContent=error.status===409?'Playtime is counting in another tab or device.':'Playtime could not sync. It will retry automatically.';});return queue;}
 async function pulse(stop=false,endedAt){
  if(!lease)return;
  const elapsed=Math.max(0,Math.min(60000,(endedAt??performance.now())-checkpoint));
  const data={lease,seq:++sequence,elapsed,stop};
  const response=await api('/play/pulse',{method:'POST',data,keepalive:stop});
  checkpoint=performance.now();if(stop)lease=null;
  if(me&&response.user.id===me.id){me=response.user;renderAccount(false);}
 }
 async function sync(){
  if(!active()){await pulse(true);$('#playtime-state').textContent=me?'Open a game to start counting.':'Log in to save your playtime.';return;}
  if(lease||Date.now()<retryAt)return;
  const response=await api('/play/start',{method:'POST',data:{gameId:game}});
  lease=response.lease;sequence=0;checkpoint=performance.now();
  if(!active()){await pulse(true);return;}
  $('#playtime-state').textContent='Counting while your game tab is visible.';
 }
 function syncTimer(){void enqueue(sync);}
 window.addEventListener('wacky-game-change',event=>{game=event.detail.playing&&event.detail.isGame?event.detail.id:null;if(!game){const ended=performance.now();void enqueue(()=>pulse(true,ended));}syncTimer();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){const ended=performance.now();void enqueue(()=>pulse(true,ended));}syncTimer();});
 window.addEventListener('pagehide',()=>{const ended=performance.now();void enqueue(()=>pulse(true,ended));});
 window.addEventListener('pageshow',syncTimer);
 setInterval(()=>{void enqueue(async()=>{if(active()&&lease)await pulse(false);else await sync();});},30000);
 channel?.addEventListener('message',()=>{void enqueue(()=>pulse(true)).then(restore);});
 const profileDialog=$('#public-profile');
 $('#public-profile-close').addEventListener('click',()=>profileDialog.close());
 function profileIcon(button,kind,label){
  const paths={message:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-3 3V11.5A8.5 8.5 0 0 1 9.5 3h3a8.5 8.5 0 0 1 8.5 8.5Z"/><path d="M6 9h10M6 13h7"/>',challenge:'<path d="m14 3 7-1-1 7-10 10-5-5Z"/><path d="m4 13 7 7M7.5 17.5 3 22M2 20l3 3M10 14l7-7"/>',request:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 11-5M18 14v8M14 18h8"/>',accept:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 11-5m1 5 3 3 5-6"/>',remove:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 11-5M15 15l6 6m0-6-6 6"/>',cancel:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0 1 11-5M14 18h8"/>',decline:'<path d="m6 6 12 12M18 6 6 18"/>'};
  button.classList.add('profile-icon-button');button.title=label;button.setAttribute('aria-label',label);
  button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[kind]+'</svg>';
 }
 async function openProfile(id){
  const generation=++profileGeneration;
  $('#public-profile-content').textContent='Loading career…';if(!profileDialog.open)profileDialog.showModal();
  try{
   const user=(await api('/profiles/'+encodeURIComponent(id))).user;
   if(generation!==profileGeneration)return;
   const top=document.createElement('div');top.className='public-profile-top';top.append(avatar(user,'large'));
   if(me&&me.id!==user.id){const dm=document.createElement('button');dm.type='button';dm.className='profile-message-button';profileIcon(dm,'message','Message');dm.addEventListener('click',()=>{profileDialog.close();window.WackyMessages?.dm(user);});const actions=document.createElement('div');actions.className='public-profile-buttons';const challenge=document.createElement('button');challenge.type='button';challenge.className='profile-challenge-button';profileIcon(challenge,'challenge','Challenge');challenge.title='Challenge to a 6v6 random battle';challenge.setAttribute('aria-label','Challenge '+user.username);challenge.addEventListener('click',()=>void window.WackyBattles?.challenge(user));actions.append(dm,challenge);window.WackyFriends?.mount(actions,user);top.append(actions);}
   if(me?.owner&&!user.owner){const manage=document.createElement('button');manage.type='button';manage.className='profile-message-button';manage.textContent='Manage';manage.addEventListener('click',()=>{profileDialog.close();window.WackyAdmin?.open(user.username);});(top.querySelector('.public-profile-buttons')||top).append(manage);}
   const name=document.createElement('h2');name.id='public-profile-name';name.textContent=user.username;window.WackyProgress.tint(name,window.WackyProgress.level(user.career.xp));
   const identity=document.createElement('div');identity.className='public-profile-identity';identity.append(name,badge(user));
   const roles=document.createElement('div');roles.className='profile-roles';for(const role of user.roles||[]){const pill=document.createElement('span');pill.className='profile-role';pill.textContent=role.name;if(/^#[0-9a-f]{6}$/i.test(role.color))pill.style.setProperty('--role-color',role.color);roles.append(pill);}
   const pronouns=document.createElement('p');pronouns.className='public-pronouns';pronouns.textContent=user.pronouns||'';pronouns.hidden=!user.pronouns;
   const status=document.createElement('p');status.className='public-profile-status';status.textContent=user.status==='online'?'Online':user.status==='dnd'?'Do not disturb':'Offline';
   const bio=document.createElement('p');bio.className='public-bio';bio.textContent=user.bio||'No bio yet.';
   const details=document.createElement('dl');details.className='public-profile-details';
   for(const [label,value] of [['Total playtime',duration(user.playSeconds)],['Joined',Number.isFinite(user.created)?new Date(user.created).toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'}):'—']]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;details.append(dt,dd);}
   const favorite=document.createElement('div');favorite.className='public-favorite-game';const favoriteGame=(window.WACKY_GAMES||[]).find(g=>g.id===user.favoriteGame);if(favoriteGame){const label=document.createElement('small'),title=document.createElement('strong');label.textContent='Favorite game';title.textContent=favoriteGame.title;favorite.append(label,title);}else favorite.hidden=true;
   window.showPlayerCareer($('#public-profile-content'),user,{top,identity,pronouns,status,roles,bio,favorite,details});profileDialog.scrollTop=0;
  }catch(error){if(generation===profileGeneration)$('#public-profile-content').textContent=error.message;}
 }
 function personRow(user,podium=false,position=user.rank){
  const button=document.createElement('button');button.type='button';button.className=podium?'podium-person place-'+position:'leaderboard-person';
  const rank=document.createElement('span');rank.className='rank';rank.textContent='#'+user.rank;
  const name=document.createElement('strong');name.textContent=user.username;window.WackyProgress.badge(name,user.id);
  const time=document.createElement('span');time.className='rank-time';time.textContent=boardMode==='xp'?user.xp.toLocaleString()+' XP':Object.hasOwn(arcade,boardMode)?arcadeLabel(boardMode,user.score):boardMode==='krillion'?user.score.toLocaleString()+' points':boardMode==='showdown'?user.elo.toLocaleString()+' Elo':boardMode==='polytrack'?(user.frames/1000).toFixed(3)+'s':duration(user.playSeconds);
  if(boardMode==='showdown')time.title=user.wins+' wins · '+user.losses+' losses';
  button.append(rank,avatar(user),name,badge(user),time);button.addEventListener('click',()=>void openProfile(user.id));
  if(podium||boardMode==='polytrack') {const row=document.createElement('div');row.className=podium?'podium-slot place-'+position:'replay-ranking';row.append(button);if(boardMode!=='polytrack')return row;const watch=document.createElement('button');watch.type='button';watch.className='watch-replay';watch.textContent='Watch replay';watch.addEventListener('click',()=>window.WackyPolyGame?.watch(user.replayId));row.append(watch);return row;}return button;
 }
 async function loadBoard(reset=true){
  const generation=++listGeneration;if(reset){offset=0;$('#leaderboard-list').replaceChildren();$('#leaderboard-podium').replaceChildren();}$('#leaderboard-more').hidden=true;
  $('#leaderboard-status').textContent='Loading leaderboard…';$('#leaderboard-more').disabled=true;
  try{
   if(boardAudience==='friends'&&!me){$('#leaderboard-status').textContent='Log in to compare scores with your friends.';return;}
   const query='q='+encodeURIComponent($('#leaderboard-search').value.trim())+'&offset='+offset+(boardAudience==='friends'?'&scope=friends':'');
   let data;
   if(boardMode==='polytrack'){
    await ensureTracks();if(generation!==listGeneration)return;
    const result=await api('/poly/board?track='+encodeURIComponent($('#leaderboard-track').value)+'&'+query);
    const map=r=>({...r.profile,rank:r.position,frames:r.frames,replayId:r.id});data={users:result.entries.map(map),top:result.top.map(map),hasMore:result.hasMore};
   }else data=await api('/leaderboard?mode='+boardMode+'&'+query);
   if(generation!==listGeneration)return;
   $('#leaderboard-podium').replaceChildren(...data.top.map((u,i)=>personRow(u,true,i+1)));
   data.users.forEach(user=>$('#leaderboard-list').append(personRow(user)));
   offset+=data.users.length;$('#leaderboard-more').hidden=!data.hasMore;
   $('#leaderboard-status').textContent=(boardMode==='xp'?'Lifetime XP. Players keep earning XP after level 100.':Object.hasOwn(arcade,boardMode)?arcadeInfo(boardMode):boardMode==='krillion'?'Daily Krillion · '+data.date+'. First signed-in daily dive counts. Ties share a rank; practice does not count. Resets at midnight New York time.':boardMode==='showdown'?'Ranked battles start at 1,000 Elo. Wins raise your rating; losses lower it. Past battles count. Friend challenges are unranked.':boardMode==='polytrack'?'Best time per player on this track. Community submissions with replays; times are not server-verified.':'All-time game playtime. Select a player to view their profile.')+(offset?'':' No results yet.');
  }catch(error){if(generation===listGeneration)$('#leaderboard-status').textContent=error.message;}
  finally{if(generation===listGeneration)$('#leaderboard-more').disabled=false;}
 }
 document.querySelectorAll('[data-audience]').forEach(button=>button.addEventListener('click',()=>{boardAudience=button.dataset.audience;document.querySelectorAll('[data-audience]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));void loadBoard();}));
 window.addEventListener('wacky-account-change',()=>{if(boardAudience==='friends'&&!$('#leaderboard-panel').hidden)void loadBoard();});
 window.addEventListener('wacky-friends-change',()=>{if(boardAudience==='friends'&&!$('#leaderboard-panel').hidden)void loadBoard();});
 const timedGame=id=>id==='bigtowertinysquare'||id==='bigtowertinysquare2';
 const arcade={deathrun3d:'Death Run 3D',bigtowertinysquare:'Big Tower Tiny Square',snowrider3d:'Snow Rider 3D',crossyroad:'Crossy Road',chromedino:'Dino Game',colorswitch:'Color Switch',slope:'Slope',cleggycar:'Eggy Car',reincarnage:'Reincarnage',bigtowertinysquare2:'Big Tower Tiny Square 2',subwaysurfers:'Subway Surfers',stack:'Stack',flappybird:'Flappy Bird'};
 function arcadeLabel(id,score){
  if(timedGame(id))return Math.floor(score/60000)+':'+String(Math.floor(score/1000)%60).padStart(2,'0')+(id==='bigtowertinysquare'?'.'+String(score%1000).padStart(3,'0'):'');
  return score.toLocaleString()+(id==='cleggycar'?' m':' points');
 }
 function arcadeInfo(id){
  if(['snowrider3d','colorswitch','slope'].includes(id))return 'Log in and beat the best saved in this browser to post a score. Scores are not server-verified.';
  return (timedGame(id)?'Fastest completion (minutes:seconds).':'Highest score per player.')+' Saved from the game while logged in. Scores are not server-verified.';
 }
 for(const [id,title] of Object.entries(arcade)){
  const tab=document.createElement('button');
  tab.type='button';tab.dataset.ranking=id;tab.textContent=title;tab.setAttribute('aria-pressed','false');
  $('.leaderboard-tabs').append(tab);
 }
 async function postBest(id,score){
  return api('/arcade/score',{method:'POST',data:{game:id,score},keepalive:true});
 }
 // Batch live distance/block events. Keep the best until it is acknowledged.
 const pending=new Map();
 function flushScore(entry){
  clearTimeout(entry.timer);
  entry.timer=null;
  if(entry.sending||entry.best===entry.saved||entry.owner!==me?.id)return;
  const score=entry.best;
  entry.sending=true;
  postBest(entry.id,score).then(()=>{entry.saved=score;entry.errors=0;})
   .catch(error=>{entry.errors++;console.warn('Score save failed',error.message);})
   .finally(()=>{
    entry.sending=false;
    if(entry.best!==entry.saved&&entry.errors<3)entry.timer=setTimeout(()=>flushScore(entry),3000);
   });
 }
 function flushAll(){pending.forEach(flushScore);}
 window.addEventListener('pagehide',flushAll);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAll();});
 window.addEventListener('wacky-game-change',flushAll);
 window.addEventListener('message',event=>{
  const data=event.data;
  if(!me||!game||!Object.hasOwn(arcade,game)||data?.type!=='bww:arcade-score'||data.game!==game||
   event.origin!==location.origin||!event.source||event.source!==$('#game-stage iframe')?.contentWindow||
   !Number.isSafeInteger(data.score)||data.score<1||data.score>2147483647)return;
  const key=me.id+':'+game+':'+Math.floor((Date.now()-25200000)/86400000);
  const entry=pending.get(key)||{owner:me.id,id:game,best:0,saved:0,errors:0};
  if(entry.best&&(timedGame(game)?data.score>=entry.best:data.score<=entry.best))return;
  entry.best=data.score;entry.errors=0;pending.set(key,entry);
  if(['chromedino','snowrider3d','crossyroad','colorswitch'].includes(game)||game==='stack'||game==='cleggycar'||(game==='reincarnage'&&entry.saved>0)){
   if(!entry.timer&&!entry.sending)entry.timer=setTimeout(()=>flushScore(entry),3000);
  }else flushScore(entry);
 });
 document.querySelectorAll('[data-ranking]').forEach(button=>button.addEventListener('click',()=>{boardMode=button.dataset.ranking;document.querySelectorAll('[data-ranking]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));$('#leaderboard-track-label').hidden=boardMode!=='polytrack';void loadBoard();}));
 const boards=$('.leaderboard-tabs'),picker=document.createElement('div'),choose=document.createElement('button'),menu=document.createElement('div'),filter=document.createElement('input'),options=document.createElement('div'),empty=document.createElement('p');
 picker.className='board-picker';choose.className='board-trigger';choose.type='button';
 menu.id='board-options';menu.hidden=true;choose.setAttribute('aria-controls',menu.id);choose.setAttribute('aria-expanded','false');
 filter.type='search';filter.placeholder='Find a game…';filter.setAttribute('aria-label','Find a leaderboard');filter.autocomplete='off';
 empty.textContent='No matching games';empty.hidden=true;
 const gameBoards=[...boards.querySelectorAll('[data-ranking]')].filter(b=>!['xp','playtime'].includes(b.dataset.ranking)).sort((a,b)=>a.textContent.localeCompare(b.textContent));
 options.className='board-grid';options.append(...gameBoards);menu.append(filter,options,empty);picker.append(choose,menu);boards.prepend(picker);
 const art=new Map();
 fetch('game-images.json').then(r=>r.json()).then(map=>{
  for(const b of gameBoards){
   const src=map[b.dataset.ranking==='showdown'?'pokemonshowdown':b.dataset.ranking];
   if(!src?.startsWith('images/'))continue;
   const image=document.createElement('img');image.alt='';image.src=src;image.loading='lazy';image.onerror=()=>image.remove();b.prepend(image);art.set(b,src);
  }
  paintBoard();
 }).catch(()=>{});
 function paintBoard(){
  const current=gameBoards.find(b=>b.dataset.ranking===boardMode);
  choose.textContent=current?.textContent||'Game leaderboards';choose.setAttribute('aria-pressed',String(!!current));
  if(art.has(current)){const icon=document.createElement('img');icon.alt='';icon.src=art.get(current);choose.prepend(icon);}
 }
 function closeBoards(){menu.hidden=true;choose.setAttribute('aria-expanded','false');}
 function searchBoards(){
  const q=filter.value.toLowerCase().trim();for(const b of gameBoards)b.hidden=!b.textContent.toLowerCase().includes(q);
  empty.hidden=gameBoards.some(b=>!b.hidden);
 }
 filter.oninput=searchBoards;
 choose.onclick=()=>{
  if(!menu.hidden){closeBoards();return;}
  filter.value='';searchBoards();menu.hidden=false;choose.setAttribute('aria-expanded','true');filter.focus();
 };
 picker.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeBoards();choose.focus();}
  if(e.target===filter&&['ArrowDown','Enter'].includes(e.key)){
   e.preventDefault();const b=gameBoards.find(b=>!b.hidden);if(e.key==='Enter')b?.click();else b?.focus();
  }
 });
 document.addEventListener('click',e=>{if(!picker.contains(e.target))closeBoards();});
 picker.addEventListener('focusout',e=>{if(e.relatedTarget&&!picker.contains(e.relatedTarget))closeBoards()});
 boards.addEventListener('click',e=>{if(e.target.closest('[data-ranking]')){if(!menu.hidden)choose.focus();closeBoards();paintBoard();}});
 paintBoard();
 const trackTrigger=$('#track-trigger'),trackOptions=$('#track-options'),trackSelect=$('#leaderboard-track');
 let tracksPromise=null,weekly=null;const seenWeeks=new Map();
 const weeklyKey=()=> 'wacky-weekly-track-seen:'+(me?.id||'guest');
 function weeklySeen(){const key=weeklyKey();try{return localStorage.getItem(key)===String(weekly.week);}catch{return seenWeeks.get(key)===weekly.week;}}
 function paintWeekly(markSeen=false){
  if(!weekly)return;
  const key=weeklyKey();if(markSeen){seenWeeks.set(key,weekly.week);try{localStorage.setItem(key,String(weekly.week));}catch{}}
  const unread=!weeklySeen();$('#leaderboard-unread-badge').hidden=!unread;
  $('.nav-leaderboard').setAttribute('aria-label',unread?'Leaderboard — new track of the week':'Leaderboard');
  paintWeeklyControls();
 }
 function syncWeekly(){
  const next=window.WackyWeeklyTrack.pick(Array.from(trackSelect.options,o=>({id:o.value,name:o.textContent})));
  if(!next)return;const changed=!weekly||weekly.week!==next.week;weekly=next;
  if(changed){trackSelect.value=weekly.track.id;renderTrackOptions();}
  paintWeekly(!$('#leaderboard-panel').hidden);
  if(changed&&!$('#leaderboard-panel').hidden)void loadBoard();
 }
 async function ensureTracks(){
  if(!tracksPromise)tracksPromise=api('/poly/tracks').then(list=>{for(const track of list.tracks){const option=document.createElement('option');option.value=track.id;option.textContent=track.name;trackSelect.append(option);}syncWeekly();}).catch(error=>{tracksPromise=null;throw error;});
  await tracksPromise;
 }
 $('#weekly-track-open').addEventListener('click',()=>{if(!weekly)return;document.querySelector('[data-ranking="polytrack"]').click();trackSelect.value=weekly.track.id;renderTrackOptions();void loadBoard();});
 window.addEventListener('wacky-account-change',()=>paintWeekly(!$('#leaderboard-panel').hidden));
 window.addEventListener('storage',()=>paintWeekly());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(trackSelect.options.length)syncWeekly();else void ensureTracks().catch(()=>{});}});
 setInterval(()=>{if(!document.hidden){if(trackSelect.options.length)syncWeekly();else void ensureTracks().catch(()=>{});}},60000);
 void ensureTracks().catch(()=>{});

 function closeTrackPicker(restoreFocus=false){trackOptions.hidden=true;trackTrigger.setAttribute('aria-expanded','false');if(restoreFocus)trackTrigger.focus();}
 function paintWeeklyControls(){
  const featured=!!weekly&&trackSelect.value===weekly.track.id;
  $('#weekly-track-badge').hidden=!featured;$('#weekly-track-open').hidden=!weekly||featured;
  if(weekly)$('#weekly-track-open').setAttribute('aria-label','View featured track: '+weekly.track.name);
 }
 function renderTrackOptions(){
  paintWeeklyControls();
  $('#track-value').textContent=trackSelect.selectedOptions[0]?.textContent||'Choose a track';
  trackOptions.replaceChildren(...Array.from(trackSelect.options,option=>{
   const button=document.createElement('button');button.type='button';button.role='option';button.tabIndex=-1;button.textContent=option.textContent;button.setAttribute('aria-selected',String(option.selected));
   button.addEventListener('click',()=>{trackSelect.value=option.value;renderTrackOptions();closeTrackPicker(true);trackSelect.dispatchEvent(new Event('change'));});return button;
  }));
 }
 function openTrackPicker(){if(!trackSelect.options.length)return;trackOptions.hidden=false;trackTrigger.setAttribute('aria-expanded','true');const selected=trackOptions.querySelector('[aria-selected="true"]');selected?.focus();selected?.scrollIntoView({block:'nearest'});}
 trackTrigger.addEventListener('click',()=>trackOptions.hidden?openTrackPicker():closeTrackPicker());
 trackTrigger.addEventListener('keydown',event=>{if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();openTrackPicker();}});
 trackOptions.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();closeTrackPicker(true);return;}
  const buttons=Array.from(trackOptions.children),index=buttons.indexOf(document.activeElement);let next;
  if(event.key==='ArrowDown')next=(index+1)%buttons.length;else if(event.key==='ArrowUp')next=(index-1+buttons.length)%buttons.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;
  if(next!==undefined){event.preventDefault();buttons[next]?.focus();}
 });
 document.addEventListener('pointerdown',event=>{if(!event.target.closest('.track-picker'))closeTrackPicker();});
 $('.track-picker').addEventListener('focusout',event=>{if(!event.currentTarget.contains(event.relatedTarget))closeTrackPicker();});
 document.querySelectorAll('[data-ranking]').forEach(button=>button.addEventListener('click',()=>closeTrackPicker()));
 trackSelect.addEventListener('change',()=>{renderTrackOptions();void loadBoard();});
 $('#leaderboard-search').addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>void loadBoard(),250);});
 $('#leaderboard-more').addEventListener('click',()=>void loadBoard(false));
 $('#leaderboard-refresh').addEventListener('click',()=>void loadBoard());
 window.showAccountPages=view=>{
  $('#leaderboard-panel').hidden=view!=='leaderboard';
  if(view==='leaderboard'){if(weekly&&!weeklySeen()){boardMode='polytrack';trackSelect.value=weekly.track.id;renderTrackOptions();}document.querySelectorAll('[data-ranking]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ranking===boardMode)));$('#leaderboard-track-label').hidden=boardMode!=='polytrack';paintBoard();paintWeekly(true);void loadBoard();}
 };
 const favoriteSelect=$('#profile-favorite-game'),favoriteTrigger=$('#favorite-trigger'),favoritePicker=$('#favorite-picker');
 function favoriteLabel(){favoriteTrigger.textContent=favoriteSelect.selectedOptions[0]?.textContent||'None selected';favoriteTrigger.disabled=favoriteSelect.disabled;}
 function paintFavoriteOptions(){const query=$('#favorite-search').value.trim().toLowerCase();const options=Array.from(favoriteSelect.options).filter(o=>!query||o.textContent.toLowerCase().includes(query));$('#favorite-options').replaceChildren(...options.map(o=>{const b=document.createElement('button');b.type='button';b.textContent=o.textContent;b.setAttribute('aria-pressed',String(o.selected));b.addEventListener('click',()=>{if(favoriteSelect.disabled)return;favoriteSelect.value=o.value;favoriteLabel();favoritePicker.close();favoriteSelect.dispatchEvent(new Event('change'));});return b;}));if(!options.length)$('#favorite-options').textContent='No matching games.';}
 favoriteTrigger.addEventListener('click',()=>{$('#favorite-search').value='';paintFavoriteOptions();favoritePicker.showModal();$('#favorite-search').focus();});
 $('#favorite-search').addEventListener('input',paintFavoriteOptions);
 new MutationObserver(favoriteLabel).observe(favoriteSelect,{attributes:true,attributeFilter:['disabled']});
 window.addEventListener('wacky-account-change',favoriteLabel);

 for(const game of [...(window.WACKY_GAMES||[])].sort((a,b)=>a.title.localeCompare(b.title))){const option=document.createElement('option');option.value=game.id;option.textContent=game.title;favoriteSelect.append(option);}
 favoriteSelect.addEventListener('change',async()=>{
  if(!me)return;const id=me.id,favoriteGame=favoriteSelect.value;favoriteSelect.disabled=true;
  try{const current=(await api('/me')).user;if(me?.id!==id)return;const result=await api('/me',{method:'PATCH',data:{username:current.username,bio:current.bio,favoriteGame}});if(me?.id!==id)return;me=result.user;renderAccount(false);note('Favorite game saved.');channel?.postMessage('changed');}
  catch(error){if(me?.id===id){favoriteSelect.value=me.favoriteGame||'';note(error.message,true);}}finally{favoriteSelect.disabled=false;favoriteLabel();}
 });
 $('#profile-banner').addEventListener('input',e=>{$('#profile-banner-preview').style.backgroundColor=e.target.value;});
 const statusPicker=$('#status-picker');let statusTarget='profile-presence';
 document.querySelectorAll('[data-status-target]').forEach(button=>button.addEventListener('click',()=>{statusTarget=button.dataset.statusTarget;document.querySelectorAll('[data-status-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.statusChoice===(me?.presence||'online'))));statusPicker.showModal();}));
 document.querySelectorAll('[data-status-choice]').forEach(button=>button.addEventListener('click',()=>{statusPicker.close();const select=$('#'+statusTarget);select.value=button.dataset.statusChoice;select.dispatchEvent(new Event('change'));}));
 let statusBusy=false;
 function paintStatus(){
  if(!me)return;for(const id of ['profile-presence','chat-presence']){$('#'+id).value=me.presence||'online';$('#'+id).disabled=statusBusy;}
  document.querySelectorAll('[data-status-target]').forEach(button=>{const value=me.presence||'online';button.querySelector('i').dataset.status=value;button.querySelector('span').textContent=value==='online'?'Online':value==='dnd'?'Do not disturb':'Appear offline';button.disabled=statusBusy;});
  $('#chat-self-avatar').replaceChildren(avatar(me));$('#chat-self-name').textContent=me.username;
 }
 async function changeStatus(value){
  if(!me||statusBusy)return;const id=me.id;statusBusy=true;paintStatus();$('#chat-presence-note').textContent='';
  try{const current=(await api('/me')).user;if(me?.id!==id)return;const result=await api('/me',{method:'PATCH',data:{username:current.username,bio:current.bio,presence:value}});if(me?.id!==id)return;me=result.user;renderAccount(false);note('Status updated.');channel?.postMessage('changed');}
  catch(error){note(error.message,true);$('#chat-presence-note').textContent=error.message;}
  finally{statusBusy=false;paintStatus();}
 }
 for(const id of ['profile-presence','chat-presence'])$('#'+id).addEventListener('change',e=>void changeStatus(e.target.value));
 let presenceBusy=false;
 async function heartbeat(){
  if(!me||presenceBusy)return;const id=me.id;presenceBusy=true;
  try{const state=await api('/presence',{method:'POST',data:{}});if(me?.id===id){const changed=me.presence!==state.presence;me={...me,...state};document.querySelectorAll('[data-account-avatar]').forEach(el=>el.replaceChildren(avatar(me)));$('#my-avatar').replaceChildren(avatar(me,'large'));paintStatus();if(changed)window.dispatchEvent(new Event('wacky-account-change'));}}
  catch{}finally{presenceBusy=false;}
 }
 window.addEventListener('wacky-account-change',()=>void heartbeat());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)void heartbeat();});
 window.addEventListener('pageshow',()=>void heartbeat());
 setInterval(()=>void heartbeat(),30000);

 window.addEventListener('message',async event=>{
  if(event.origin!=='https://bens-wacky-krillion.mr-ellis1009.workers.dev'||event.data?.type!=='bww:krillion-ready')return;
  const frame=[...document.querySelectorAll('iframe')].find(f=>f.contentWindow===event.source&&f.src.startsWith(event.origin+'/'));if(!frame)return;
  let ticket=null,error=null;try{ticket=(await api('/krillion/ticket',{method:'POST',data:{}})).ticket;}catch(e){if(e.status!==401&&me)error='Account connection unavailable. Reopen the game to retry.';}
  if(frame.isConnected)event.source.postMessage({type:'bww:krillion-account',ticket,error},event.origin);
 });
 renderAccount();void restore();
})();
