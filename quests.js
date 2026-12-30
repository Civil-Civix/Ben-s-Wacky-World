(() => {
 'use strict';
 let period='daily', timer, artwork;
 const node=(tag,cls,text)=>{
  const n=document.createElement(tag);
  n.className=cls;
  if(text!==undefined)n.textContent=text;
  return n;
 };
 const fmt=value=>Number(value||0).toLocaleString('en-US');
 const pad=n=>String(n).padStart(2,'0');
 const time=ms=>Math.floor(ms/60000)+':'+pad(Math.floor(ms/1000)%60)+'.'+String(ms%1000).padStart(3,'0');
 function action(label,cls,fn){
  const b=node('button',cls,label);
  b.type='button';
  b.addEventListener('click',fn);
  return b;
 }
 function meter(percent){
  const track=node('div','qb-track'),fill=node('div','qb-fill');
  fill.style.width=Math.max(0,Math.min(100,percent||0))+'%';
  track.append(fill);
  return track;
 }
 function countdown(panel,clock){
  clearInterval(timer);
  const day=86400000, offset=7*3600000;
  const today=Math.floor((Date.now()-offset)/day);
  const days=period==='daily'?1:7-(new Date(today*day).getUTCDay()+6)%7;
  const end=(today+days)*day+offset;
  function tick(){
   if(!clock.isConnected||panel.hidden||location.hash!=='#quests'){clearInterval(timer);return;}
   const left=Math.ceil((end-Date.now())/1000);
   if(left<=0){
    clearInterval(timer);
    clock.textContent='Refreshing…';
    window.dispatchEvent(new Event('wacky-progression-open'));
    return;
   }
   clock.textContent=(left>=86400?Math.floor(left/86400)+'d ':'')+
    pad(Math.floor(left/3600)%24)+':'+pad(Math.floor(left/60)%60)+':'+pad(left%60);
  }
  timer=setInterval(tick,1000);
  tick();
 }
 function mission(q){
  const id=q.game==='showdown'?'pokemonshowdown':q.game;
  const game=(window.WACKY_GAMES||[]).find(g=>g.id===id);
  const name=id==='cleggycar'?'Eggy Car':game?.title||q.game;
  const card=node('article','qb-card'+(q.completed?' qb-done':''));
  const banner=node('div','qb-banner');
  artwork.then(map=>{
   if(!map[id])return;
   const img=node('img','qb-art');
   img.alt='';
   img.onerror=()=>img.remove();
   img.src=map[id];
   banner.prepend(img);
  });
  banner.append(node('span','qb-game',name),node('strong','qb-prize','+'+fmt(q.xp)+' XP'));
  const body=node('div','qb-body');
  const current=Number(q.current)||0,target=Number(q.target)||0;
  const progress=q.lower?(current?target/current:0):current/target;
  const status=q.lower?(current?'Best '+time(current):'No time recorded'):fmt(current)+' / '+fmt(target);
  const foot=node('div','qb-row');
  foot.append(node('span','qb-status',q.completed?'✓ Complete':status));
  if(game){
   const play=action(q.completed?'Replay':'Play →','wp-action',()=>window.WackyProgress.play(id));
   play.setAttribute('aria-label',(q.completed?'Replay ':'Play ')+name);
   foot.append(play);
  }
  body.append(node('h3','qb-title',q.title),meter(q.completed?100:100*progress),foot);
  card.append(banner,body);
  return card;
 }
 window.renderQuests=(panel,state)=>{
  artwork??=fetch('./game-images.json?v=20261116-phone-art').then(r=>r.json()).catch(()=>({}));
  const board=node('section','qb-board');
  panel.append(board);
  function draw(){
   const weekly=period==='weekly', items=state[period]||[];
   const done=items.filter(q=>q.completed);
   const xp=list=>list.reduce((sum,q)=>sum+Number(q.xp||0),0);
   board.classList.toggle('qb-week',weekly);
   const controls=node('div','qb-row qb-controls'),tabs=node('div','wp-tabs');
   for(const key of ['daily','weekly']){
    const btn=action(key==='daily'?'Daily':'Weekly','',()=>{
     period=key;
     draw();
     board.querySelector('[data-wp-tab="'+key+'"]').focus();
    });
    btn.dataset.wpTab=key;
    btn.setAttribute('aria-pressed',String(period===key));
    tabs.append(btn);
   }
   controls.append(tabs);
   if(!window.WackyAccount.user)controls.append(action('Sign in to earn XP','wp-action',()=>window.WackyAccount.open()));
   const hero=node('div','qb-row qb-summary'),totals=node('div','qb-totals');
   totals.append(node('h2','qb-heading',weekly?'Weekly challenges':'Daily missions'),
    node('p','qb-count',done.length+' of '+items.length+' complete  ·  '+fmt(xp(done))+' / '+fmt(xp(items))+' XP'),meter(100*xp(done)/xp(items)));
   const reset=node('div','qb-reset'),clock=node('strong','qb-clock');
   reset.append(node('span','qb-label','Resets in'),clock,node('span','qb-zone',(weekly?'Monday at midnight':'Midnight')+' · Arizona time'));
   hero.append(totals,reset);
   const grid=node('div','qb-grid');
   for(const q of items)grid.append(mission(q));
   if(!items.length)grid.append(node('p','wp-muted','No quests available yet.'));
   board.replaceChildren(controls,hero,grid);
   countdown(panel,clock);
  }
  draw();
 };
})();

(()=>{
 const link=document.querySelector('.home-quests'),home=document.querySelector('#home-panel');
 if(!link||!home)return;
 let timer,seq=0,last=0,owner;
 const periods=['daily','weekly'];
 function paint(data){
  for(const key of periods){
   const node=link.querySelector('[data-home-period="'+key+'"]'),list=data?.[key]||[];
   const count=list.filter(q=>q.completed).length;
   node.textContent=key==='daily'?'Daily':'Weekly';
   if(!list.length)continue;
   const label=document.createElement('strong');
   label.textContent=count+' / '+list.length;
   node.append(label);
   node.style.setProperty('--done',100*count/list.length+'%');
  }
  link.setAttribute('aria-label','Quests. '+periods.map(key=>link.querySelector('[data-home-period="'+key+'"]').innerText).join(', '));
 }
 function queue(){
  clearTimeout(timer);
  timer=setTimeout(async()=>{
   if(home.hidden||document.hidden||!window.WackyAccount)return;
   const id=WackyAccount.user?.id||'guest';
   if(owner!==id){last=0;owner=id;paint(null)}
   if(Date.now()-last<30000)return;
   const generation=++seq;
   try{
    const data=await WackyAccount.api('/progression');
    if(generation!==seq||id!==(WackyAccount.user?.id||'guest'))return;
    paint(data);last=Date.now();
   }catch{last=0;}
  },200);
 }
 new MutationObserver(queue).observe(home,{attributes:true,attributeFilter:['hidden']});
 window.addEventListener('wacky-account-change',queue);
 window.addEventListener('wacky-game-change',e=>{if(!e.detail.playing){last=0;queue()}});
 document.addEventListener('visibilitychange',queue);
 function reset(){setTimeout(()=>{last=0;queue();reset()},86401000-((Date.now()-25200000)%86400000))}
 reset();queue();
})();
