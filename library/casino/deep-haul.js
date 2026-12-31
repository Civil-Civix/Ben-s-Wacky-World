// Deep Haul: two currents, one winch. Use the casino's round and audio lifecycle.
const deepHaul=(()=>{
 const fee=300,deck=49,center=210
 const edge='#211534',brass='#ffb541',light='#fff4b1'
 function chest(c,x,y){
  c.save();c.translate(Math.round(x),Math.round(y))
  const box=(...args)=>rect(c,...args)
  box(-16,-7,32,17,edge);box(-13,-10,26,3,edge)
  box(-14,-6,28,14,'#923f29');box(-12,-8,24,3,'#f98134')
  box(-14,2,28,5,'#602239');box(-14,-4,28,3,'#bd5226')
  for(const u of [-12,9]){
   box(u,-7,3,15,brass);box(u,-6,1,12,light);box(u,5,2,2,'#bb6233')
  }
  box(-15,-1,30,2,brass);box(-15,-1,30,1,light)
  box(-4,-2,8,7,edge);box(-3,-2,6,6,brass);box(-1,0,2,3,edge)
  box(-3,-2,6,1,light)
  c.restore()
 }
 function icon(c,t){
  c.clearRect(0,0,100,70);c.imageSmoothingEnabled=false
  const y=42+Math.round(Math.sin(t/410)*3)
  rect(c,47,0,3,y-14,brass);rect(c,48,0,1,y-14,light)
  dot(c,48,y-14,6,edge);dot(c,48,y-14,4,brass);dot(c,48,y-14,2,edge)
  c.save();c.translate(48,y);c.scale(2,2);chest(c,0,0);c.restore()
  const fish=volleyFish[0]
  if(fish.naturalWidth)c.drawImage(fish,61,y-29,34,34)
  for(const x of [9,20,84])star(c,x,32+Math.round(Math.sin(t/320+x)*13),3,light)
 }
 function ready(){
  let canvas=$('haulWater')
  if(!canvas){
   canvas=document.createElement('canvas');canvas.id='haulWater';canvas.width=420;canvas.height=236
   canvas.ariaLabel='Deep Haul. Drop the hook with Space or tap the water.'
   $('board').replaceChildren(canvas)
   $('rules').textContent='Tap or press Space to drop. Deeper chests pay more. Pufferfish knock catches loose. Three hits end the round.'
   statusLine('Time your drop between the pufferfish')
   canvas.preview=create();paint(canvas,canvas.preview)
  }
  const play=action('Play 300 WC',()=>begin(canvas))
  play.disabled=maxWager()<fee
  if(play.disabled)cap(play,'Need 300 WC')
 }
 function create(){
  const offsets=[Math.random()*440,Math.random()*440]
  function prizes(min,step){
   const values=[min,min+step,min+2*step]
   for(let i=2;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[values[i],values[j]]=[values[j],values[i]]
   }
   return values
  }
  const [a,b,c]=prizes(140,60)
  return {hits:0,hit:false,time:0,y:deck,dir:0,loot:null,bank:0,flash:0,items:[
   [...prizes(40,20),0,0],[a,0,b,0,c]
  ].flatMap((values,row)=>values.map((value,i)=>({row,value,offset:i*88+offsets[row],hiddenUntil:0})))}
 }
 function position(item,t){
  const {row,value,offset}=item
  const speed=value?(row?67:-52):(row?89:-74)
  // Pufferfish patrol above the chests, in the same current.
  const x=(((offset+t*speed)%440+440)%440)-10
  const y=(row?196:121)+(value?0:-27)+Math.sin(offset+t*3)*2
  return {x,y}
 }
 function begin(canvas){
  if(playing||mode!==9||!start())return
  const s=canvas.preview||create()
  let previous=performance.now(),done=false
  canvas.preview=null
  $('actions').replaceChildren()
  const button=action('Drop',drop)
  const leave=action('Cash out',()=>{if(!s.dir&&!done)end('Cashed out')},false)
  function key(e){
   if(e.code!=='Space'||document.querySelector('dialog[open]'))return
   e.preventDefault();if(!e.repeat)drop()
  }
  function drop(){
   if(done||s.dir||s.hits===3)return
   s.hit=false;s.dir=1;leave.disabled=button.disabled=true;cap(button,'Lowering');tone(350)
   statusLine('Hook descending')
  }
  function reel(msg){
   s.dir=-1;cap(button,'Reeling');statusLine(msg)
  }
  function tick(dt){
   s.time+=dt
   if(!s.dir)return
   s.y+=dt*s.dir*(s.dir>0?142:107)
   for(const item of s.items){
    if(item.hiddenUntil>s.time)continue
    const {x,y}=position(item,s.time)
    if(item.value){
     if(s.dir===1&&Math.abs(x-center)<17&&Math.abs(s.y-y)<9){
      item.hiddenUntil=s.time+3;s.loot=item
      reel('Chest hooked!');tone(750)
     }
    }else if(!s.hit&&Math.abs(x-center)<(s.loot?23:15)&&Math.abs(s.y+(s.loot?6:0)-y)<(s.loot?16:11)){
     s.hit=true;s.hits++;s.loot=null;s.flash=s.time+.32
     s.strike={x,y,at:s.time}
     reel('Pufferfish hit!');tone(115);break
    }
   }
   if(s.hits===3)return
   if(s.y>=215&&s.dir>0)reel('Empty hook')
   if(s.y<=deck&&s.dir<0){
    s.y=deck;s.dir=0
    if(s.loot){s.bank+=s.loot.value;s.reward=s.loot.value;s.until=s.time+1.1;statusLine('+'+s.reward);tone(1050);s.loot=null}
    else statusLine('Ready to drop')
    leave.disabled=button.disabled=false;cap(button,'Drop')
   }
  }
  function frame(now){
   if(done)return
   const elapsed=s.time+Math.min(.15,Math.max(0,now-previous)/1000)
   previous=now
   while(s.time<elapsed-1e-7){
    const dt=Math.min(1/90,elapsed-s.time)
    if(s.hits===3)s.time+=dt
    else tick(dt)
   }
   paint(canvas,s)
   if(s.hits===3&&s.time-s.strike.at>=.95)end('Three hits!')
   else gameFrame(frame)
  }
  function end(message){
   done=true
   canvas.onclick=null;document.removeEventListener('keydown',key)
   finish(s.bank,message)
   paint(canvas,s)
  }
  canvas.onclick=drop;document.addEventListener('keydown',key)
  statusLine('Watch the currents');gameFrame(frame)
 }
 function paint(canvas,s){
  const c=canvas.getContext('2d'),box=(...args)=>rect(c,...args)
  c.imageSmoothingEnabled=false
  const dusk=resortSunset(),storm=casinoDecay(),t=s.time
  const sea=c.createLinearGradient(0,43,0,236)
  sea.addColorStop(0,dusk?'#eb8580':'#1dc3ca');sea.addColorStop(.25,dusk?'#663b86':'#136699');sea.addColorStop(1,'#060e32')
  box(0,0,420,236,sea)
  fade(c,43,dusk?'#602672':'#1886cb',dusk?'#ffae5a':'#a4fcff')
  dot(c,309,34,15,light)
  for(let i=0;i<6;i++){
   const x=i*86+Math.sin(t*.4+i)*9
   c.fillStyle='#98fafa0f';c.beginPath();c.moveTo(x,44);c.lineTo(x+16,44);c.lineTo(x-25,221);c.lineTo(x-89,221);c.fill()
  }
  for(let x=0;x<420;x+=3){
   const y=42+Math.round(1.7*Math.sin(x*.14-t*3))
   box(x,y,3,4,dusk?'#faab76':'#52edde');box(x,y,3,1,'#fff9c8')
   const sand=224+Math.sin(x*.06)*3
   box(x,sand,3,20,'#633864');box(x,sand,3,3,'#de786a')
  }
  for(let i=0;i<55;i++){
   const x=i*157%420,y=222-((i*71+t*10)%170)
   box(x,y,2,2,'#a9f6ff56')
  }
  for(let i=0;i<34;i++){
   const x=(i*113)%420
   for(let j=0;j<5+i%10;j++)box(x+Math.sin(t*1.5+i+j*.38)*j*.28,226-2*j,3,3,['#f47383','#1d9b96','#4e607d'][i%3])
  }
  if(storm){box(0,0,420,236,'#283e2aab');poolScum(c,0,44,420,180,84)}
  for(let i=0;i<7;i++){
   box(center,62+i*23,1,7,'#ffffff46')
   for(const y of [121,196]){
    const x=24+i*62
    for(let j=-3;j<=3;j++)box(x+(y===121?1:-1)*Math.abs(j),y+j,2,1,'#dafbff55')
   }
  }
  for(const item of s.items){
   if(s.time<item.hiddenUntil)continue
   const {x,y}=position(item,t)
   if(item.value)chest(c,x,y)
   else{
    const hit=s.flash>s.time&&Math.abs(x-center)<48,fish=volleyFish[hit?1:0]
    if(fish.naturalWidth){
     c.save();c.translate(Math.round(x),Math.round(y));if(item.row)c.scale(-1,1)
     const size=hit?38:29;c.drawImage(fish,-14,-14,size,size);c.restore()
    }
   }
  }
  const bob=Math.round(Math.sin(t*3)*1.5)
  c.save();c.translate(center,41+bob)
  for(let i=0;i<9;i++)box(-30+i,i-5,60-i*2,1,i<2?light:i<6?'#b74240':edge)
  box(-15,-17,21,12,edge);box(-13,-15,17,9,brass);box(-10,-14,7,5,'#18395c')
  box(-18,-19,27,3,'#ff6450');box(-6,-27,2,8,edge);box(-4,-27,9,5,'#ff425a')
  dot(c,0,-4,5,edge);dot(c,0,-4,3,brass);c.restore()
  const y=Math.round(s.y)
  box(209,37+bob,3,y-37-bob,edge);box(210,37+bob,1,y-37-bob,light)
  for(let i=0;i<=14;i++)box(center-5+Math.cos(i*Math.PI/14)*5,y-3+Math.sin(i*Math.PI/14)*5,2,2,light)
  box(209,y-4,2,5,light);box(200,y-6,2,5,light)
  if(s.loot)chest(c,center,y+7)
  if(s.flash>t)star(c,center,y+12,7,'#ff7083')
  if(s.strike){
   const age=t-s.strike.at
   if(age<.94){
    const x=s.strike.x+23,y=s.strike.y-8-age*12
    c.save();c.globalAlpha=Math.min(1,age/.14,(.94-age)/.25)
    for(const [size,color] of [[7,edge],[4,'#ff344e'],[2,'#fff4cf']]){
     for(let i=-7;i<=7;i++)for(const sign of [-1,1])
      box(x+i-size/2,y+sign*i-size/2,size,size,color)
    }
    c.restore()
   }
  }
  if(s.until>t){
   const top=Math.round(8+(s.until-t)*15)
   box(240,top-3,51,20,edge);box(244,top+6,9,2,light);box(248,top+2,2,10,light)
   text(c,String(s.reward),255,top,2,brass)
  }
 }
 return {ready,icon}
})()
