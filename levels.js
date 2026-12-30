(() => {
 'use strict';
 const names=['Pawn','Bum','Goon','Prodigy','Wannabe Gangster','Tough','Ascending','Manipulator','Master Manipulator','Mafia Boss','Elite Baller','Myth','Legend','Divine','Wacky','Wacky Ω'];
 const ranks=[1,6,11,16,21,26,31,38,45,52,59,66,73,80,90,100].map((level,i)=>({level,name:names[i]}));
 const threshold=level=>(level-1)*(210+5*(level-2));
 function level(xp){let n=1;while(n<100 && xp>=threshold(n+1))n++;return n;}
 const rank=n=>ranks.filter(r=>r.level<=n).at(-1)||ranks[0];
 const rewards=['Green Circuit','Afterglow','Sunset Strip','High Roller','Mint Signal','Hot Wire','Frostbite','Midnight Grid','Untouchable','Ultraviolet','Solar Flare','Cherry Pop','Northern Lights','The Oracle','Blue Hour','Celestial','Supernova','Aurora','Beyond Legendary','Omega'].map((name,i)=>({
   name,level:5*(i+1),type:['border','glow','banner','title','theme'][i%5],
   color:['#38e89c','#ff995d','#ff6787','#ffe68c','#44f3cb','#ff5e57','#87e7ff','#9488ff','#ffce58','#b995ff','#ffbe64','#ff74b3','#57ecc9','#d4aaff','#76a8ff','#fbe287','#ffc560','#61ffbc','#ffb6ea','#ceacff'][i]
 }));
 const colors=['#b4c4d5','#8aced0','#76d6a5','#7ab9ff','#b9e975','#ff9969','#68e2fc','#c49aff','#e18aff','#ff676f','#ffbf5e','#a696ff','#ffe575','#f9ccff','#50f6ce','#ffdf83'];
 function tint(node,n){
  const i=ranks.indexOf(rank(n));
  node.classList.add('rank-name');
  node.classList.toggle('omega',n===100);
  if(n===100){node.style.removeProperty('--rank-color');node.style.removeProperty('--rank-dark');return;}
  node.style.setProperty('--rank-color',colors[i]);
  node.style.setProperty('--rank-dark','color-mix(in srgb,'+colors[i]+' 48%,black)');
 }
 const hud=document.querySelector('#career-hud');
 let owner=null,lastXp=-1,stamp=0;
 function paint(xp){
  const user=window.WackyAccount?.user;
  if(!user||!Number.isSafeInteger(xp))return;
  const n=level(xp),r=rank(n);
  lastXp=xp;
  tint(hud,n);
  hud.querySelector('strong').textContent=r.name;
  hud.querySelector('b').textContent='Lv. '+n;
  hud.querySelector('small').textContent=n===100?'Max level':(threshold(n+1)-xp).toLocaleString()+' XP to next level';
  hud.style.setProperty('--fill',(n===100?100:100*(xp-threshold(n))/(threshold(n+1)-threshold(n)))+'%');
  hud.hidden=false;
 }
 async function refresh(force=false){
  const id=window.WackyAccount?.user?.id;
  if(!id){owner=null;lastXp=-1;hud.hidden=true;return;}
  if(owner!==id){owner=id;lastXp=-1;hud.hidden=true;}
  if(!force&&lastXp>=0&&Date.now()-stamp<45000)return;
  stamp=Date.now();
  try{
   const {players}=await WackyAccount.api('/progression/levels?ids='+encodeURIComponent(id));
   if(owner===id&&players[0]?.xp>=lastXp)paint(players[0].xp);
  }catch{}
 }
 window.addEventListener('wacky-account-change',()=>refresh());
 window.addEventListener('wacky-game-change',e=>{if(!e.detail.playing)setTimeout(()=>refresh(true),1200);});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
 setInterval(()=>{if(!document.hidden&&!document.body.classList.contains('playing'))refresh();},60000);
 const cache=new Map(),queue=new Map();
 let timer;
 function decorate(node,info){
  const n=level(info.xp),r=rank(n),reward=rewards.find(x=>x.level===info.equipped && x.level<=n);
  node.querySelector('.xp-tag')?.remove();
  const tag=document.createElement('span');tag.className='xp-tag';
  tag.textContent='Lv. '+n;tag.title=r.name+' · '+info.xp.toLocaleString()+' XP';
  tint(node,n);
  node.append(tag);
  const wrap=node.closest('.public-profile-identity,.leaderboard-person,.podium-person,.message-heading')?.parentElement;
  if(!reward)return;
  node.style.setProperty('--reward',reward.color);
  if(reward.type==='title'&&node.id!=='public-profile-name'&&node.id!=='my-name')tag.textContent+=' · '+reward.name;
  if(reward.type==='glow'||reward.type==='theme')node.classList.add('xp-lit');
  if(reward.type==='border'||reward.type==='theme'){
   const avatar=(node.closest('button,.message-heading')||wrap)?.querySelector('.profile-avatar')||wrap?.querySelector('.profile-avatar');
   if(avatar)avatar.style.outline='2px solid '+reward.color;
  }
  if(node.id==='public-profile-name'&&['banner','theme'].includes(reward.type)){
   const banner=document.querySelector('#public-profile .public-profile-banner');
   banner.style.backgroundImage='repeating-linear-gradient(135deg,transparent 0 14px,#0002 14px 17px),linear-gradient(120deg,'+reward.color+',#101022)';
  }
 }
 async function flush(){
  const group=[...queue].slice(0,60);
  for(const [id] of group)queue.delete(id);
  if(queue.size)timer=setTimeout(flush,40);
  try{
   const {players}=await WackyAccount.api('/progression/levels?ids='+encodeURIComponent(group.map(([id])=>id).join(',')));
   for(const row of players)cache.set(row.id,{...row,until:Date.now()+45000});
   for(const [id,nodes] of group)for(const node of nodes)if(node.isConnected&&cache.has(id))decorate(node,cache.get(id));
  }catch{ /* Account and chat remain usable while offline. */ }
 }
 function badge(node,id){
  if(!id)return;
  const cached=cache.get(id);
  if(cached?.until>Date.now()){queueMicrotask(()=>decorate(node,cached));return;}
  if(!queue.has(id))queue.set(id,[]);
  queue.get(id).push(node);clearTimeout(timer);timer=setTimeout(flush,35);
 }
 window.addEventListener('wacky-equipped',()=>cache.clear());
 window.addEventListener('wacky-game-change',e=>{if(!e.detail.playing)cache.clear();});
 window.WackyProgress={paint,tint,ranks,rank,level,threshold,rewards,badge,
  play(id){const game=window.WACKY_GAMES.find(g=>g.id===id);if(game)openGame(game);},
  board(){location.hash='leaderboard';setTimeout(()=>document.querySelector('[data-ranking="xp"]').click(),50);}
 };
})();
