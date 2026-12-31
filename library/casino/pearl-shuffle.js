// Pearl Shuffle. Shell identities travel with the pearl through each crossing.
function pearlSprite(c,x,y,shell){
 c.save()
 c.translate(Math.round(x),Math.round(y))
 if(shell){
  // Scalloped edge, fluted ribs, ivory lip and a hinge at the crown.
  const rim='#482145'
  for(let pass=0;pass<2;pass++){
   for(let j=0;j<32;j++){
    const reach=Math.round(7+Math.sqrt(j/32)*22-Math.max(0,j-23)*1.9)
    rect(c,-reach, j-32,2*reach+1,1,pass?'#f47881':rim)
    if(!pass)rect(c,-reach-2,j-34,2*reach+5,4,rim)
   }
   for(let i=-3;i<=3;i++)dot(c,i*9,-2-i*i,pass?6:8,pass?'#ffc1ae':rim)
  }
  for(let i=-3;i<=3;i++){
   for(let j=0;j<32-i*i;j++){
    const w=1+Math.floor(j/9),u=Math.round(i*(1+j*2/(31-i*i)))
    rect(c,u-w,j-32,w*2+1,1,j<6?'#ffad85':j<23?'#ff8d89':'#ffb29b')
    rect(c,u-w,j-32,1,1,'#ffe3bd')
    rect(c,u+w,j-32,1,1,'#c94571')
    if(j>9&&j<13)rect(c,u-1,j-32,2,1,'#fff6ca')
   }
   rect(c,i*9-3,1-i*i,6,2,'#fff7cd')
  }
  rect(c,-6,-34,13,4,rim);rect(c,-5,-34,11,2,'#ffcd92')
 }else{
  for(const [dx,dy,r,col] of [[0,0,11,'#552751'],[0,0,10,'#d481cc'],[0,-1,9,'#a4ddff'],[-1,-2,8,'#f5e4ff'],[-3,-4,5,'#ffffec'],[4,3,3,'#ffd3ee']])dot(c,dx,dy,r,col)
  star(c,-6,-7,5,'#ffffff')
 }
 c.restore()
}
function pearlIcon(c,t=0){
 c.clearRect(0,0,100,70)
 const beat=reduced?0:Math.sin(t*.003)
 for(let j=0;j<7;j++)rect(c,15+Math.abs(j-3)*3,60+j,70-Math.abs(j-3)*6,1,'#180e3144')
 pearlSprite(c,50,37+beat*2,true)
 pearlSprite(c,50,53,false)
 for(const [x,y] of [[11,30],[84,14],[79,53]])star(c,x,y,4+Math.round(beat),'#fff9bf')
}
function pearlShuffle(){
 const board=$('board'),actions=$('actions')
 actions.replaceChildren()
 $('rules').textContent='Follow the pearl. Pick a shell by tapping it or pressing 1, 2 or 3. A win returns 2× your bet.'
 if(!$('pearlSurf')){
  board.innerHTML=`<style>
   #board:has(#pearlSurf){background:linear-gradient(#134864,#18758a 44%,#0c485f);padding:16px 0 68px;display:grid;place-items:center}
   #pearlSurf{position:relative;width:min(98vw,111dvh,1280px);border:3px solid #14203c;box-shadow:0 0 0 3px #eab579,0 8px #092034;overflow:hidden}
   #pearlSurf canvas{display:block;width:100%;image-rendering:pixelated}
   #pearlSurf button{position:absolute;top:37%;width:25%;height:50%;padding:0;background:transparent;border:0;box-shadow:none;transform:none;translate:none;cursor:pointer}
   #pearlSurf button:hover,#pearlSurf button:focus-visible{outline:3px dashed white;outline-offset:-4px;background:#fff2}
  </style><div id="pearlSurf"><canvas width="360" height="172" role="img" aria-label="Three shells on the beach"></canvas></div>`
  paint([0,1,2],1,25)
  statusLine('Place your bet and watch the pearl')
 }
 const launch=action('Shuffle',begin)
 function paint(order,prize,lift,move=null,t=0,chosen=-1){
  const c=$('pearlSurf').querySelector('canvas').getContext('2d')
  const x=i=>80+i*100
  const rng=random(729)
  for(const [y,col] of [[0,'#77e6ff'],[12,'#a7edff'],[23,'#fff0b9'],[28,'#1c94b5'],[33,'#22bfcc'],[42,'#58dccd'],[51,'#ffe29e'],[69,'#ffcf87'],[142,'#ecae72']])rect(c,0,y,360,172-y,col)
  dot(c,180,19,13,'#fff8c4');rect(c,162,28,37,6,'#209fc0')
  for(const [u,v] of [[38,13],[119,19],[289,9],[341,18]]){
   for(let i=0;i<6;i++)dot(c,u+i*5,v,Math.floor(rng()*5)+2,'#fffaf0')
   rect(c,u-6,v,39,4,'#fffaf0')
  }
  for(let j=0;j<108;j++)rect(c,rng()*360,29+rng()*20,2+Math.floor(rng()*10),1,'#d8fffca6')
  for(let u=0;u<360;u++){
   const v=48+3*Math.sin(u*.071)+2*Math.sin(u*.14)
   rect(c,u,v-5,1,10,'#7ce8d3');rect(c,u,v+2,1,4,'#fffeed');rect(c,u,v+6,1,2,'#f1b472')
  }
  for(let j=0;j<280;j++)rect(c,rng()*360,60+rng()*112,1+Math.floor(rng()*3),1,j%2?'#e4a269':'#ffecae')
  for(const side of [0,1]){
   c.save();if(side){c.translate(360,0);c.scale(-1,1)}
   for(let n=0;n<6;n++)for(let j=0;j<42;j++){
    const u=j*(1-n*.13),v=j*n*.21+Math.sin(j*.075)*4
    rect(c,u,v,3,Math.round(8-j*.16),n%2?'#0f766a':'#1b996e')
    if(j%4)rect(c,u,v,2,2,'#64c671')
   }
   c.restore()
  }
  if(casinoDecay()){
   rect(c,0,0,360,172,'#14221ecc')
   rect(c,0,28,360,27,'#374e31')
   poolScum(c,0,28,360,27,143)
   for(let j=0;j<70;j++)rect(c,rng()*350,33+rng()*17,3+rng()*6,1,'#a2ba5d66')
   poolScum(c,0,55,360,114,420)
  }
  for(let i=0;i<3;i++){
   const fill=chosen===i?(i===prize?'#10a978':'#dc4964'):'#613853'
   dot(c,x(i),145,11,'#984c50');dot(c,x(i),143,11,fill)
   text(c,String(i+1),x(i)-5,136,2,'#fff9dd')
  }
  const bodies=order.map((id,i)=>{
   const dx=move?move.dest[i]-i:0
   // Parallel shells share a lane. A long crossing clears a stationary middle shell.
   const arc=dx?Math.sign(dx)*move.lane*Math.sin(Math.PI*t):0
   return {i,u:x(i)+dx*100*t,v:109+arc*(move?.height||0)}
  }).sort((a,b)=>a.v-b.v)
  for(const {i,u,v} of bodies){
   for(let j=-5;j<=5;j++)rect(c,u-29+j*j*.6,v+6+j,Math.round(59-j*j*1.2),1,'#ab584d80')
   if(lift&&i===prize)pearlSprite(c,u,v-6,false)
   pearlSprite(c,u,v-(i===prize?lift:0),true)
  }
 }
 function begin(){
  if(playing||!start())return
  launch.disabled=true
  const order=[0,1,2],target=Math.floor(Math.random()*3)
  statusLine('Keep your eye on the pearl')
  tone(760)
  // dest maps each starting slot to its landing slot, independent of the prize.
  const routes=[[1,0,2],[0,2,1],[2,1,0],[1,2,0],[2,0,1]]
  const moves=[]
  let last=-1
  const count=reduced?5:10+Math.floor(Math.random()*3)
  for(let j=0;j<count;j++){
   const cycle=!reduced&&(j%3===1||Math.random()<.2)
   const options=(cycle?[3,4]:[0,1,2]).filter(n=>n!==last)
   const n=options[Math.floor(Math.random()*options.length)]
   const lane=Math.random()<.5?1:-1
   if(!reduced&&(j===3||j===7)){
    moves.push({dest:routes[Math.floor(Math.random()*2)],lane,height:24,feint:true,ms:280})
   }
   const pace=340-110*j/count+Math.random()*75
   moves.push({dest:routes[n],lane,height:n===2?46:27,ms:reduced?900:j>=count-3?145+32*(count-j-1)+(n>=2?20:0):pace+(n>=2?85:0)})
   last=n
  }
  const ease=t=>t*t*(3-2*t)
  function animateFor(ms,draw,done){
   let first
   function step(now){
    first??=now
    const t=Math.min(1,(now-first)/ms)
    draw(t)
    if(t<1)gameFrame(step);else done()
   }
   gameFrame(step)
  }
  function shuffle(){
   if(!moves.length){pick();return}
   const move=moves.shift()
   tone(370+moves.length*28)
   if(reduced){
    const a=move.dest.findIndex((d,i)=>d!==i)
    statusLine('Swap '+(a+1)+' and '+(move.dest[a]+1))
   }
   animateFor(move.ms,t=>{
    const progress=move.feint ? .42*Math.sin(Math.PI*t)**2 : ease(t)
    paint(order,-1,0,move,reduced?0:progress)
   },()=>{
    if(!move.feint){
     const before=order.slice()
     move.dest.forEach((d,i)=>{order[d]=before[i]})
    }
    shuffle()
   })
  }
  function pick(){
   paint(order,-1,0)
   statusLine('Where is the pearl?')
   actions.replaceChildren()
   const surf=$('pearlSurf')
   const controls=[]
   function keys(e){
    if(!e.repeat&&['1','2','3'].includes(e.key))choose(Number(e.key)-1)
   }
   let decided=false
   function choose(n){
    if(decided)return
    decided=true
    document.removeEventListener('keydown',keys)
    for(const btn of controls)btn.remove()
    const prize=order.indexOf(target),win=n===prize
    animateFor(reduced?160:640,t=>paint(order,prize,27*(reduced?1:ease(Math.min(1,t*2))),null,0,n),()=>{
     finish(win?stake*2:0,win?'Pearl found!':'Under shell '+(prize+1))
     // Repaint the revealed shell using the settled balance.
     paint(order,prize,27,null,0,n)
    })
   }
   for(let i=0;i<3;i++){
    const btn=document.createElement('button')
    btn.ariaLabel='Shell '+(i+1)
    btn.style.left=((80+100*i)/3.6-12.5)+'%'
    btn.onclick=()=>choose(i)
    surf.append(btn);controls.push(btn)
   }
   document.addEventListener('keydown',keys)
   controls[0].focus({preventScroll:true})
  }
  animateFor(1450,t=>paint(order,target,27*(reduced?1:1-ease(Math.max(0,(t-.72)/.28)))),shuffle)
 }
}
