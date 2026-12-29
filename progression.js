(() => {
 'use strict';
 const panel=document.querySelector('#progression-panel');
 if(!panel)return;
 const P=()=>window.WackyProgress;
 let state=null,tab='daily',request=0,busy=false,selected=0;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const button=(text,cls,action)=>{const n=el('button',cls,text);n.type='button';n.addEventListener('click',action);return n;};
 const fmt=n=>Math.max(0,Number(n)||0).toLocaleString();
 const timeFormat=n=>{const ms=Math.max(0,Math.round(Number(n)||0)),m=Math.floor(ms/60000),s=Math.floor(ms/1000)%60;return m+':'+String(s).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');};
 function emblem(index,large=false){
  const palettes=[['#83a5b9','#405a70','#cde5ee'],['#65b9aa','#287269','#b8f2dc'],['#78a4ff','#3952ad','#c9ddff'],['#b68bff','#6c41ad','#e7d5ff'],['#f1b44f','#a86423','#ffe4a0'],['#ff7c91','#a73462','#ffd1d9'],['#52d8e7','#247a9d','#bdf9ff'],['#f6d45b','#ab7427','#fff3ae']];
  const i=Math.max(0,index|0),p=palettes[Math.floor(i/2)%palettes.length];
  const wrap=el('span','wp-emblem'+(large?' wp-emblem-large':''));
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 48 48');svg.setAttribute('shape-rendering','crispEdges');svg.setAttribute('aria-hidden','true');
  const path=(d,c)=>{const n=document.createElementNS(ns,'path');n.setAttribute('d',d);n.setAttribute('fill',c);svg.append(n);};
  path('M12 4h24v4h4v4h4v21h-4v5h-6v4h-5v4h-6v-4h-5v-4h-6v-5H4V12h4V8h4z', '#171522');
  path('M12 8h24v4h4v19h-4v5h-5v4h-5v3h-4v-3h-5v-4h-5v-5H8V12h4z',p[1]);
  path('M12 10h24v4h2v15h-4v5h-5v4h-5v3h-2v-3h-5v-4h-5v-5h-2V14h2z',p[0]);
  path('M14 12h20v3H16v4h-4v-5h2z',p[2]);
  const motifs=[
   'M22 15h4v3h2v4h-2v3h3v4h3v3H16v-3h3v-4h3v-3h-2v-4h2z',
   'M15 18h4v5h4v-5h3v5h4v-5h4v9h-4v3h-4v-3h-4v3h-4v-3h-3z',
   'M21 16h5v3h4v4h3v4h-5v3h-9v-3h-4v-4h3v-4h3z',
   'M15 17h4v4h4v-4h3v4h4v-4h4v11h-4v3H18v-3h-3z',
   'M23 15h3v5h5v4h-5v6h-4v-6h-5v-4h6z',
   'M16 17h4v4h4v-4h4v4h4v7h-4v3h-4v-3h-4v3h-4z',
   'M23 15h3v4h3v3h4v3h-4v3h-3v4h-3v-4h-3v-3h-4v-3h4v-3h3z',
   'M16 18h4v3h4v-5h3v5h4v-3h3v10h-4v3H19v-3h-3z',
   'M18 16h4v5h4v-5h4v10h-4v5h-4v-5h-4z',
   'M15 19h4v-3h3v6h4v-6h3v3h4v8h-4v4h-3v-4h-4v4h-3v-4h-4z',
   'M22 15h4v4h4v3h3v5h-3v3h-4v2h-4v-2h-4v-3h-3v-5h3v-3h4z M21 22v4h7v-4z',
   'M16 16h4v5h4v-5h4v5h4v-5h3v12h-4v3H19v-3h-3z',
   'M23 15h3v4h4v4h3v4h-4v4h-9v-4h-5v-4h4v-4h4z M21 23v3h7v-3z',
   'M16 18h4v4h4v-6h3v6h4v-4h3v9h-4v4H20v-4h-4z M22 25v3h5v-3z',
   'M22 15h5v3h4v4h3v5h-4v4h-4v-3h-4v3h-4v-4h-4v-5h4v-4h4z M21 22v4h8v-4z',
   'M20 16h9v3h4v4h2v5h-5v3h-5v-4h3v-4h-3v-3h-3v3h-3v4h3v4h-8v-4h-2v-5h3v-3h5z'
  ];
  path(motifs[i%motifs.length],p[1]);
  if(i>=4)path('M2 18h4v9h4v4H6v-3H2zm40 0h4v10h-4v3h-4v-4h4z',p[0]);
  if(i>=8)path('M15 3h4v4h4V2h3v5h4V3h4v6H15z',p[2]);
  wrap.append(svg);return wrap;
 }
 function sectionTitle(kicker,title,desc){
  const box=el('div','wp-section-heading');if(kicker)box.append(el('p','wp-kicker',kicker));box.append(el('h2','',title));
  if(desc)box.append(el('p','wp-muted',desc));return box;
 }
 function rankIndex(level){const ranks=P().ranks||[];let i=0;ranks.forEach((r,j)=>{if(level>=r.level)i=j;});return i;}
 function render(){
  if(!P())return;
  const previousScroll=panel.querySelector('.wp-levels')?.scrollLeft; panel.classList.add('wacky-progression');panel.replaceChildren();
  const header=el('header','wp-page-heading'),intro=el('div');
  const user=window.WackyAccount?.user;
  intro.append(el('h1','','Career'));
  header.append(intro);
  if(user){
   const profile=el('div','career-identity'),name=el('strong','',user.username);
   P().tint(name,P().level(state?.xp||0));
   profile.append(window.WackyAccount.avatar(user),name);
   const link=button('View profile','wp-action',()=>window.WackyAccount.openProfile(user.id));
   header.append(profile,link,button('Edit profile','wp-action',()=>window.WackyAccount.open()));
  }
  panel.append(header);
  if(!state){
   const box=el('div','wp-message');box.setAttribute('role','status');box.append(el('p','','Progression is unavailable right now.'),button('Try again','wp-action',load));panel.append(box);return;
  }
  const xp=Number(state.xp)||0,level=P().level(xp),r=P().rank(level),ranks=P().ranks||[],idx=rankIndex(level),next=ranks[idx+1],start=P().threshold(level),end=level<100?P().threshold(level+1):start;
  const hero=el('section','wp-hero');hero.setAttribute('aria-label','Current progression');
  const texture=el('div','wp-hero-pattern');texture.setAttribute('aria-hidden','true');hero.append(texture);
  const rank=el('div','wp-rank-display');rank.append(emblem(idx,true));
  const identity=el('div','wp-identity');identity.append(el('p','wp-kicker','Current rank'),el('h2','',r?.name||'Rookie'),el('p','wp-muted','Level '+level+' of 100'));
  rank.append(identity);hero.append(rank);
  const progress=el('div','wp-xp');const line=el('div','wp-xp-label');line.append(el('strong','','Level progress'),el('span','',level>=100?'Maximum level':fmt(xp-start)+' / '+fmt(end-start)+' XP'));
  const bar=el('div','wp-bar');bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Level progress');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');
  const percent=level>=100?100:Math.min(100,Math.max(0,100*(xp-start)/Math.max(1,end-start)));bar.setAttribute('aria-valuenow',String(Math.round(percent)));const fill=el('span');fill.style.width=percent+'%';bar.append(fill);
  progress.append(line,bar,el('p','wp-muted',fmt(xp)+' total XP'));hero.append(progress);
  const upcoming=el('div','wp-next');upcoming.append(el('p','wp-kicker','Next rank'));
  if(next){const nr=el('div','wp-next-rank');nr.append(emblem(idx+1),el('strong','',next.name));upcoming.append(nr,el('p','wp-muted','Unlocks at level '+next.level));}
  else upcoming.append(el('strong','','Highest rank reached'));
  hero.append(upcoming);panel.append(hero);
  const actions=el('div','wp-toolbar');
  if(!window.WackyAccount?.user){actions.append(el('span','wp-guest','Guest preview · Sign in to save progress'),button('Sign in','wp-action',()=>window.WackyAccount?.open()));}
  else if(Number.isInteger(state.rank)&&state.rank>0){actions.append(el('span','wp-guest','Global XP rank #'+fmt(state.rank)),button('XP leaderboard','wp-action',()=>P().board()));}
  else actions.append(button('XP leaderboard','wp-action',()=>P().board()));
  panel.append(actions);
  const challenges=el('section','wp-section');challenges.append(sectionTitle('','Challenges','Daily goals reset at midnight Arizona time. Weekly goals reset on Mondays. Lifetime goals use your personal bests.'));
  const tabs=el('div','wp-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Challenge period');
  for(const [key,label] of [['daily','Daily'],['weekly','Weekly'],['lifetime','Lifetime'],['records','Records']]){
   const b=button(label,'',()=>{tab=key;render();panel.querySelector('[data-wp-tab="'+key+'"]')?.focus();});b.dataset.wpTab=key;b.setAttribute('aria-pressed',String(tab===key));tabs.append(b);
  }
  challenges.append(tabs);
  const list=el('div','wp-challenges');
  const items=Array.isArray(state[tab])?state[tab]:[];
  if(tab==='lifetime')list.append(el('p','wp-muted','Earn 5 XP per 10 minutes of play and 10 bonus XP for playing the Game of the Week each day.'));
  if(tab==='records')list.append(el('p','wp-muted','Take first place outright on a board with at least five players. Earn 250 to 5,000 XP once per board, including each Poly Track track. Krillion, playtime and Showdown are excluded.'));
  if(!items.length)list.append(el('p','wp-muted','No '+(tab==='records'?'records':'challenges')+' available yet.'));
  for(const item of items){
   const card=el('article','wp-challenge');const top=el('div','wp-challenge-top');top.append(el('h3','',item.title||'Challenge'));
   if(item.completed)top.append(el('span','wp-complete','Complete · +'+fmt(item.xp)+' XP'));else if(item.xp)top.append(el('span','wp-xp-tag','+'+fmt(item.xp)+' XP'));
   card.append(top);
   const cur=Number(item.current)||0,target=Number(item.target)||0;
   if(target>0&&tab!=='records'){
    const amount=item.lower?(cur>0?Math.min(100,target/cur*100):0):Math.min(100,Math.max(0,cur/target*100));
    const bar=el('div','wp-bar wp-small-bar');const fill=el('span');fill.style.width=(item.completed?100:amount)+'%';bar.append(fill);card.append(bar);
    card.append(el('p','wp-muted',item.lower?(cur?timeFormat(cur)+' / '+timeFormat(target)+' best':'No time recorded'):fmt(cur)+' / '+fmt(target)));
   }
   const game=(window.WACKY_GAMES||[]).find(g=>g.id===(item.game==='showdown'?'pokemonshowdown':item.game));
   if(game)card.append(button('Play '+(game.id==='cleggycar'?'Eggy Car':game.title),'wp-link',()=>P().play(game.id)));
   list.append(card);
  }
  challenges.append(list);panel.append(challenges);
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
  const id=++request;panel.classList.add('wacky-progression');if(!state){panel.replaceChildren(el('p','wp-message','Loading progression…'));}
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
 window.addEventListener('wacky-progression-open',()=>{void load();});
 window.addEventListener('wacky-account-change',()=>{if(!panel.hidden){state=null;selected=0;void load();}else{state=null;}});
})();
