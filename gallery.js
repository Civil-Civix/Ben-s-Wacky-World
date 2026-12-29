(()=>{
 const make=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n};
 function medal(item,locked=false){
  const slot=make('span','award-art');slot.append(window.careerMedal(item,locked));slot.title=item.title;slot.setAttribute('aria-label',item.title);slot.setAttribute('role','img');return slot;
 }
 window.publicAwards=items=>{
  const shelf=make('div','public-awards');shelf.hidden=!items?.length;
  for(const item of items||[])shelf.append(medal(item));return shelf;
 };
 window.careerGallery=(panel,state,visitor=false)=>{
  const items=state.lifetime.filter(i=>i.game),won=items.filter(i=>i.completed);
  const gallery=make('section','collection'),head=make('div','collection-head'),detail=make('div','award-detail'),grid=make('div','award-grid'),pins=make('div','pin-row');
  const btn=(title,action)=>{const b=make('button','',title);b.type='button';b.onclick=action;return b};
  const access=window.WackyAccount;
  const pinned=()=>items.filter(i=>state.pins?.includes(i.id));
  let selected=won[0]||items[0],saving=false;
  function drawPins(){
   pins.replaceChildren(make('span','','Showcase'));
   for(const item of pinned()){
    const b=btn('',()=>{filter.value='all';selected=item;draw();detail.scrollIntoView({block:'nearest'})});b.append(medal(item));b.title=item.title;pins.append(b);
   }
   if(visitor){pins.hidden=!pinned().length;return;}for(let i=pinned().length;i<3;i++){
    const b=btn('+',()=>{filter.value=won.length?'earned':'all';selected=won.find(x=>!state.pins?.includes(x.id))||selected;draw();detail.scrollIntoView({block:'center'});detail.querySelector('button')?.focus({preventScroll:true})});
    b.title='Choose an achievement to pin';b.setAttribute('aria-label',b.title);pins.append(b);
   }
  }
  const filter=make('select','award-filter');filter.setAttribute('aria-label','Filter achievements');
  for(const [value,label] of [['all','All badges'],['earned','Earned'],['locked','Locked'],['rare','Rarest first']])filter.add(new Option(label,value));
  filter.onchange=()=>{selected=null;draw()};
  head.append(make('h2','','Achievements'),make('span','award-count',won.length+' / '+items.length),filter);
  const pct=i=>state.rarity?.[i.id];
  function draw(){
   drawPins();
   const view=items.filter(i=>filter.value==='earned'?i.completed:filter.value==='locked'?!i.completed:true);
   if(filter.value==='rare')view.sort((a,b)=>(pct(a)??101)-(pct(b)??101));
   selected=selected||view[0];grid.replaceChildren();detail.replaceChildren();
   if(!selected){detail.append(make('p','wp-muted',filter.value==='earned'?'Complete a milestone to earn your first badge.':'All badges earned.'));return}
   for(const item of view){
    const b=btn('',()=>{selected=item;show();if(detail.getBoundingClientRect().top<60)detail.scrollIntoView({block:'center'})});b.dataset.id=item.id;b.title=item.title;
    b.setAttribute('aria-label',item.title+(item.completed?', earned':', locked'));
    b.append(medal(item,!item.completed));grid.append(b);
   }
   show();
  }
  function show(){
   const i=selected;
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.dataset.id===i.id));
   detail.replaceChildren();const copy=make('div','award-copy'),actions=make('div','award-actions');
   const rare=pct(i);const rate=typeof rare==='number'?(rare>0&&rare<0.1?'<0.1':+rare.toFixed(1))+'% of players earned this':'';
   const format=n=>i.lower?Math.floor(n/60000)+':'+String(Math.floor(n/1000)%60).padStart(2,'0'):Number(n).toLocaleString();
   copy.append(make('small','', (i.completed?'Earned':'Locked')+'  ·  '+i.xp+' XP'),make('h3','',i.title),make('p','wp-muted',[i.completed||visitor?'':(i.lower?'Best time ':'')+format(i.current||0)+' / '+format(i.target),rate].filter(Boolean).join('  ·  ')));
   if(visitor){detail.append(medal(i),copy);return;}if(i.completed){
    const pinnedNow=state.pins?.includes(i.id),full=!pinnedNow&&state.pins?.length>=3;
    const pin=btn(pinnedNow?'Unpin':full?'Showcase full':'Pin to profile',async()=>{
     if(saving||full)return;saving=true;pin.disabled=true;
     const ids=state.pins||[];
     try{const res=await access.api('/progression/pins',{method:'POST',data:{pins:pinnedNow?ids.filter(id=>id!==i.id):[...ids,i.id]}});state.pins=res.pins;}
     catch(e){actions.append(make('p','wp-muted',e.message));saving=false;pin.disabled=false;return}
     saving=false;drawPins();show();
    });pin.disabled=full||saving;actions.append(pin);
    if(full)actions.append(make('small','','Unpin a badge first.'));
   }else{
    const game=(window.WACKY_GAMES||[]).find(g=>g.id===(i.game==='showdown'?'pokemonshowdown':i.game));
    if(game)actions.append(btn('Play now',()=>window.WackyProgress.play(game.id)));
   }
   detail.append(medal(i),copy,actions);
  }
  gallery.append(head,pins,detail,grid);panel.append(gallery);draw();
 };
})();