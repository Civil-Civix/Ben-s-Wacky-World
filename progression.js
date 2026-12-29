(() => {
 'use strict';
 const panel=document.querySelector('#progression-panel');
 if(!panel)return;
 const P=()=>window.WackyProgress;
 let state=null,tab='daily',request=0,busy=false,selected=0;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const button=(text,cls,action)=>{const n=el('button',cls,text);n.type='button';n.addEventListener('click',action);return n;};
 const fmt=n=>Math.max(0,Number(n)||0).toLocaleString();
 function sectionTitle(kicker,title,desc){
  const box=el('div','wp-section-heading');if(kicker)box.append(el('p','wp-kicker',kicker));box.append(el('h2','',title));
  if(desc)box.append(el('p','wp-muted',desc));return box;
 }
 function rankIndex(level){const ranks=P().ranks||[];let i=0;ranks.forEach((r,j)=>{if(level>=r.level)i=j;});return i;}
 function appendStats(panel,hero,state,user,visitor){
   const xp=Number(state.xp)||0,level=P().level(xp),start=P().threshold(level),end=level<100?P().threshold(level+1):start;
   const progress=el('div','career-progress'),line=el('div','wp-xp-label');
   line.append(el('strong','','Level '+level),el('span','',level===100?'Maximum level':fmt(end-xp)+' XP to go'));
   if(level<100)line.append(el('strong','','Level '+(level+1)));
  const bar=el('div','wp-bar');bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Level progress');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');
  const percent=level>=100?100:Math.min(100,Math.max(0,100*(xp-start)/Math.max(1,end-start)));bar.setAttribute('aria-valuenow',String(Math.round(percent)));const fill=el('span');fill.style.width=percent+'%';bar.append(fill);
   progress.append(line,bar);
   const stats=el('div','career-stats');stats.append(el('strong','',fmt(xp)+' XP'));
   if(user)stats.append(el('span','',Math.floor(user.playSeconds/3600||0)+'h '+Math.floor(user.playSeconds/60%60||0)+'m played'));
   if(!visitor)stats.append(button(state.rank?'#'+fmt(state.rank)+' on XP leaderboard':'XP leaderboard','wp-link',()=>P().board()));
   hero.append(progress,stats);panel.append(hero);
   const records=el('section','trophy-room'),held=state.heldRecords||[];
   records.append(sectionTitle('','Trophy shelf · '+held.length));
   const grid=el('div','trophy-shelf');
   function cup(){
    const wrap=el('div');wrap.innerHTML='<svg class="cup" viewBox="0 0 64 72" aria-hidden="true"><path d="M18 12H5q0 24 21 24M46 12h13q0 24-21 24" fill="none" stroke="#ef9f3a" stroke-width="5"/><path fill="#ffc43c" d="M14 6h36q0 30-15 35v11h9v5H20v-5h9V41Q14 37 14 6"/><path fill="#f39130" d="M42 6h8q0 31-18 36 9-12 10-36"/><path fill="#fff3b3" d="M12 5h40v5H12zm20 9 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/><path fill="#844631" d="M16 56h32v10H16z"/><path fill="#ffde70" d="M23 58h18v5H23z"/></svg>';return wrap.firstChild;
   }
   for(const item of held){const card=el('article');card.append(cup(),el('h3','',item.title),el('strong','wp-kicker',item.display));grid.append(card);}
   if(!held.length)grid.append(cup(),el('p','wp-muted',visitor?'No records held right now.':user?'Take the top spot outright to display a record here.':'Sign in to see your records.'));
   records.append(grid);
   if(state.records?.length){
    const history=el('details','career-history');history.append(el('summary','','Record awards · '+state.records.length));
    for(const a of state.records)history.append(el('p','wp-muted',a.title+' · +'+fmt(a.xp)+' XP'));
    records.append(history);
   }
   panel.append(records);

 }
 window.showPlayerCareer=(host,user,parts)=>{
  const {top,identity,pronouns,status,roles,bio,favorite,details}=parts;
  const data=user.career,level=P().level(data.xp),rank=P().rank(level);
  const hero=el('section','career-card'),main=el('div','career-main'),photo=el('div','career-photo'),copy=el('div','career-copy');
  const crest=el('span','wp-emblem');crest.append(window.careerRank(rankIndex(level)));
  hero.style.setProperty('--banner',user.bannerColor||'#24242c');
  photo.append(top.firstElementChild);identity.className='career-name';identity.append(crest);
  const title=el('strong','career-rank',rank.name);P().tint(title,level);
  copy.append(identity,title,pronouns,bio,roles);top.className='visitor-tools';top.prepend(status);
  main.append(photo,copy,top);hero.append(main);
  host.className='wacky-progression';host.replaceChildren();
  appendStats(host,hero,data,user,true);
  window.careerGallery(host,data,true);host.append(favorite,details);
 };
 function render(){
  if(!P())return;
  const draft=panel.querySelector('.career-main');const previousScroll=panel.querySelector('.wp-levels')?.scrollLeft; panel.classList.add('wacky-progression');panel.replaceChildren();
  const header=el('header','wp-page-heading'),intro=el('div');
  const user=window.WackyAccount?.user;
  const quests=location.hash==='#quests';
  panel.setAttribute('aria-label',quests?'Quests':'Career');
  intro.append(el('h1','',quests?'Quests':'Career'));
  const jump=el('a','wp-action',quests?'Career':'Quests');jump.href=quests?'#career':'#quests';
  header.append(intro,jump);panel.append(header);
  if(!state){
   const box=el('div','wp-message');box.setAttribute('role','status');box.append(el('p','','Progression is unavailable right now.'),button('Try again','wp-action',load));panel.append(box);return;
  }
  const xp=Number(state.xp)||0,level=P().level(xp),r=P().rank(level),ranks=P().ranks||[],idx=rankIndex(level),next=ranks[idx+1],start=P().threshold(level),end=level<100?P().threshold(level+1):start;
  if(!quests){
   const hero=el('section','career-card'),main=el('form','career-main'),account=window.WackyAccount;
   const ink=el('div','career-copy'),avatar=button('','career-photo',()=>document.querySelector('#avatar-upload').click());
   avatar.append(account.avatar(user,'large'));avatar.disabled=!user;avatar.title='Change profile photo';avatar.setAttribute('aria-label',avatar.title);
   const title=el('div','career-name'),name=el('input',''),bio=el('textarea',''),pronouns=el('input',''),banner=el('input','career-color');
   name.value=user?.username||'Guest';name.required=true;name.maxLength=20;name.pattern='[A-Za-z0-9_]{3,20}';name.spellcheck=false;name.size=1;
   name.oninput=()=>name.style.setProperty('--chars',Math.max(3,name.value.length));name.oninput();P().tint(name,level);const seal=el('span','wp-emblem');seal.append(window.careerRank(idx));title.append(name,seal);
   const rank=el('div','career-rank',r.name);P().tint(rank,level);
   bio.value=user?.bio||'';bio.rows=2;bio.maxLength=280;bio.placeholder='Add a bio…';
   pronouns.value=user?.pronouns||'';pronouns.maxLength=40;pronouns.placeholder='Add pronouns';
   banner.type='color';banner.value=user?.bannerColor||'#24242c';
   const paint=()=>hero.style.setProperty('--banner',banner.value);paint();banner.oninput=paint;
   for(const [field,label] of [[name,'Username'],[bio,'Bio'],[pronouns,'Pronouns'],[banner,'Banner color']]){
    field.setAttribute('aria-label',label);field.title=label;field.disabled=!user;
   }
   ink.append(title,rank);
   const tools=el('div','career-tools'),save=el('button','wp-action','Save changes'),feedback=el('small','wp-muted');
   feedback.id='career-feedback';feedback.setAttribute('role','status');
   save.hidden=true;main.oninput=()=>{save.hidden=false;feedback.textContent='';};
   main.onsubmit=async e=>{
    e.preventDefault();if(!user||save.disabled||save.hidden)return;
    save.disabled=true;
    try{await account.saveCareer({username:name.value.trim(),bio:bio.value,pronouns:pronouns.value,bannerColor:banner.value});}
    catch(err){feedback.textContent=err.message;}finally{save.disabled=false;}
   };
   if(user){
    ink.append(pronouns,bio);const pen=button('','career-pen',()=>{name.focus();name.select();});pen.title='Change username';pen.setAttribute('aria-label',pen.title);pen.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><path d="m4 16 12-12 4 4-12 12H4zM14 6l4 4"/></svg>';title.append(pen);
    const picker=el('label','career-picker');picker.title='Change banner color';picker.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c4 0-2-6 4-6 7 0 6-12-4-12Z"/><path stroke-linecap="round" d="M7 12h.1M9 8h.1M14 7h.1M17 10h.1"/></svg>';picker.append(banner);tools.append(picker,button('Account settings','wp-action',()=>account.open()),button('Public profile','wp-action',()=>account.openProfile(user.id)),save);
   }else tools.append(button('Sign in','wp-action',()=>account.open()));
   main.dataset.uid=user?.id||'';if(user&&draft?.dataset.uid===String(user.id)&&draft.querySelector('button[type=submit]:not([hidden]):enabled')){for(const field of [name,bio,pronouns,banner])field.value=draft.querySelector('[aria-label="'+field.getAttribute('aria-label')+'"]').value;paint();name.oninput();save.hidden=false;}main.append(avatar,ink,tools);hero.append(main,feedback);
   appendStats(panel,hero,state,user,false);
  }
  if(quests){window.renderQuests(panel,state);return;}
  window.careerGallery(panel,state);
  const track=el('section','wp-section');const heading=sectionTitle('','Level track','Explore all 100 levels. Cosmetic rewards unlock every five levels.');track.append(heading);
  const rewards=P().rewards||[],equipped=Number(state.equipped)||0;
  const control=el('div','wp-equipped');const active=rewards.find(x=>x.level===equipped);
  control.append(el('span','wp-muted','Equipped'),el('strong','',active?.name||'Default appearance'));
  if(active){const b=button('Unequip','wp-action',()=>equip(0));b.disabled=busy;control.append(b);}
  track.append(control);
  const rail=el('div','wp-levels');rail.tabIndex=0;rail.setAttribute('aria-label','Scrollable level rewards');
  for(let l=1;l<=100;l++){
   const reward=rewards.find(x=>x.level===l),cell=el('article','wp-level');cell.dataset.level=String(l);
   if(l<=level)cell.classList.add('is-unlocked');if(l===level)cell.classList.add('is-current');
   cell.append(el('span','wp-level-number','Level '+l));
   if(reward){
    const icon=el('span','wp-reward-icon');icon.style.setProperty('--reward-color',/^#[0-9a-f]{6}$/i.test(reward.color||'')?reward.color:'var(--accent)');
    icon.textContent=({border:'▣',glow:'✦',banner:'⚑',title:'T',theme:'▦'})[reward.type]||'◆';icon.setAttribute('aria-hidden','true');
    cell.append(icon,el('strong','',reward.name),el('small','wp-muted',reward.type));
    const b=button(equipped===l?'Equipped':l<=level?'Equip':'Locked','wp-equip-button',()=>equip(l));b.disabled=l>level||equipped===l||busy||!window.WackyAccount?.user;cell.append(b);
   }else {cell.append(el('span','wp-level-dot','·'),el('small','wp-muted',l===level?'Current level':l<level?'Reached':'Upcoming'));}
   rail.append(cell);
  }
  const arrows=el('div','wp-tabs');for(const [direction,label] of [[-1,'Previous levels'],[1,'Next levels']])arrows.append(button(label,'wp-action',()=>rail.scrollBy({left:direction*rail.clientWidth*0.85,behavior:'smooth'})));track.append(arrows,rail);panel.append(track);
  if(previousScroll!==undefined)rail.scrollLeft=previousScroll; if(selected===0){selected=level;requestAnimationFrame(()=>{const cell=rail.querySelector('[data-level="'+level+'"]');if(cell)rail.scrollLeft=Math.max(0,cell.offsetLeft-12);});}
 }
 async function load(){
  const id=++request;panel.classList.add('wacky-progression');if(!state&&!panel.querySelector('.career-main')){panel.replaceChildren(el('p','wp-message','Loading progression…'));}
  try{const result=await window.WackyAccount.api('/progression');if(id!==request)return;state=result;if(window.WackyAccount.user)P().paint(result.xp);selected=0;render();}
  catch(error){if(id!==request)return;state=null;render();}
 }
 async function equip(level){
  if(busy||!window.WackyAccount?.user)return;
  busy=true;const scroll=panel.querySelector('.wp-levels')?.scrollLeft||0;render();
  try{const result=await window.WackyAccount.api('/progression/equip',{method:'POST',data:{equipped:level}});state.equipped=result.equipped;window.dispatchEvent(new CustomEvent('wacky-equipped',{detail:{equipped:result.equipped}}));}
  catch(error){const note=el('p','wp-error',error.message||'Could not save your cosmetic.');note.setAttribute('role','alert');panel.prepend(note);}
  finally{busy=false;const error=panel.querySelector('.wp-error')?.textContent;render();if(error){const n=el('p','wp-error',error);n.setAttribute('role','alert');panel.prepend(n);}const rail=panel.querySelector('.wp-levels');if(rail)rail.scrollLeft=scroll;}
 }
 window.addEventListener('wacky-game-change',e=>{if(!e.detail.playing&&!panel.hidden)setTimeout(()=>{if(!panel.hidden)void load();},1000);});
 window.addEventListener('wacky-progression-open',()=>{if(state)render();void load();});
 window.addEventListener('wacky-account-change',()=>{if(!panel.hidden){state=null;selected=0;void load();}else{state=null;}});
})();
