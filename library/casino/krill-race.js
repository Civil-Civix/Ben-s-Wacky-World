// Krillion's krill.svg, packed as x,y,length,r,g,b scanlines. Recolor the shell only.
const krillMeet=(()=>{
 const run=atob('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')
 const colors=['#ff426b','#ffe35a','#61ef8a','#bc85ff']
 const colorsByName=['Pink','Gold','Green','Purple']
 const labels=['Pip','Sunny','Kiwi','Plum']
 const racers=colors.map((color,i)=>{
  const a=document.createElement('canvas'),g=a.getContext('2d')
  a.width=a.height=64
  const tint=[1,3,5].map(k=>parseInt(color.slice(k,k+2),16))
  for(let n=0;n<run.length;n+=6){
   const [x,y,w,r,v,b]=Array.from(run.slice(n,n+6),ch=>ch.charCodeAt(0))
   const rgb=i&&r>115&&b>v&&r>b?tint.map(c=>Math.round(c*r/250)):[r,v,b]
   g.fillStyle='rgb('+rgb.join(',')+')';g.fillRect(64-x-w,y,w,1)
  }
  return a
 })
 const pale=racers.map(sprite=>{
  const a=document.createElement('canvas'),g=a.getContext('2d')
  a.width=a.height=64
  g.filter='saturate(.43) brightness(1.12)'
  g.drawImage(sprite,0,0)
  g.globalCompositeOperation='source-atop';g.fillStyle='#f4fadc43';g.fillRect(0,0,64,64)
  return a
 })
 const team=()=>casinoDecay()?pale:racers
 function icon(c,t){
  c.clearRect(0,0,100,70)
  c.imageSmoothingEnabled=false
  for(let i=0;i<3;i++){
   const y=5+i*29,x=i===1?0:20
   for(let j=0;j<4;j++)rect(c,x+5*j,y+3,12,2,j%2?'#bffeff':'#45cdeb')
  }
  for(let x=0;x<6;x++)for(let y=0;y<4;y++)
   rect(c,72+x*4,9+y*4,4,4,(x+y)%2?'#fffbea':'#19152e')
  rect(c,70,9,2,47,'#fff2aa')
  c.drawImage(team()[1],0,20,54,54)
  c.drawImage(team()[0],14,Math.round(2+2*Math.sin(t/280)),76,76)
 }
 const width=440,height=182,finishX=403
 function init(){
  const board=$('board')
  board.innerHTML=`<style>
   #board:has(#raceWater){background:linear-gradient(#117890,#072d54);display:grid;place-content:center;justify-items:center;padding:12px 0 62px;gap:12px}
   #raceWater{display:block;width:min(96vw,110dvh,1200px);height:auto;image-rendering:pixelated}
   #raceColors{display:flex;gap:clamp(4px,1vw,12px);justify-content:center;width:min(96vw,710px)}
   #raceColors button{flex:1;padding:9px 0;min-width:0;min-height:38px;color:var(--lane);background:#0d2245;border:2px solid var(--lane);font-size:clamp(11px,2.8vw,19px);box-shadow:0 4px #041a37}
   #raceColors button small{display:block;font-size:.78em;margin-top:4px;color:inherit}
   #raceColors button[aria-pressed=true]{background:var(--lane);color:#100f2f;box-shadow:0 0 0 2px #fff,0 5px #041a37}
   #raceColors button:disabled{opacity:.8}
  </style><canvas id="raceWater" width="440" height="182" role="img" aria-label="Four krill swimming toward the checkered finish"></canvas><div id="raceColors" role="group" aria-label="Back a krill"></div>`
  $('rules').textContent='Pick a racer and place your bet. First across the line wins. Each color has a 1 in 4 chance and returns 4× your bet, including your stake.'
  const canvas=$('raceWater'),c=canvas.getContext('2d'),strip=$('raceColors')
  c.imageSmoothingEnabled=false
  let pick=0,paths=null,winner=-1
  function choose(i){
   if(playing)return
   pick=i
   for(const b of strip.children)b.setAttribute('aria-pressed',String(b===strip.children[i]))
   statusLine(labels[i]+' selected · 4× return')
  }
  labels.forEach((name,i)=>{
   const b=document.createElement('button')
   b.textContent=(i+1)+' '+name;const color=document.createElement('small');color.textContent=colorsByName[i];b.append(color);b.style.setProperty('--lane',colors[i])
   b.onclick=()=>{tone(450+100*i);choose(i)}
   strip.append(b)
  })
  choose(0)
  function paint(ms){
   const t=reduced?0:ms/1000
   // Pool coping and the boardwalk start rail.
   rect(c,0,0,width,height,'#102345')
   for(let i=0;i<width;i+=16){
    for(const y of [1,175]){
     rect(c,i,y,15,6,'#efb86d');rect(c,i,y,15,4,'#ffe1a2')
    }
   }
   for(let i=0;i<4;i++){
    const y=29+i*41
    rect(c,2,y-20,436,40,casinoDecay()?(i%2?'#273c30':'#385036'):i%2?'#096f99':'#087da1')
    for(let j=0;j<85;j++){
     const x=23+((j*41+Math.round(Math.sin(t*2+j)*5))%406)
     rect(c,x,y-17+(j*53+i*7)%34,2+j%7,1,casinoDecay()?'#a4be5c55':j%3?'#50e5ea38':'#03487561')
    }
    for(let x=28;x<435;x+=9){
     rect(c,x,y+17,8,2,'#075073')
     rect(c,x,y+16,8,2,(x<66||x>370)?'#ff6452':x%2?'#f2feff':'#58d6db')
    }
    if(casinoDecay()){
     rect(c,2,y-20,436,40,'#1a211e55')
     poolScum(c,26,y-17,365,32,45+i)
    }
    rect(c,60,y-18,1,34,'#dfffffaa')
    for(let k=0;k<8;k++)for(let j=0;j<3;j++)
     rect(c,finishX+4*j,y-16+k*4,4,4,(j+k)%2?'#22304a':'#f1ffff')
    rect(c,4,y-12,18,24,i===pick?colors[i]:'#0c3654')
    text(c,String(i+1),8,y-7,2,i===pick?'#121332':colors[i])
    const route=paths?.[i],p=route?Math.min(1,ms/route.duration):0
    const u=p*10,j=Math.min(9,Math.floor(u)),v=u-j
    const progress=route?route.points[j]*(1-v)+route.points[j+1]*v:0
    const x=42+Math.floor(progress*(finishX-42-14))
    const bob=Math.round(2*Math.sin(t*10+i*2))
    if(route&&p<1){
     for(let m=0;m<16;m++){
      const d=(m*7+Math.floor(t*90))%44
      const py=y+Math.sin(m*8+t*6)*(3+d*.21)
      if(x-d>35)rect(c,x-10-d,py,2+m%5,1,m%2?'#caffff':'#44edef')
     }
    }
    rect(c,x-12,y+11,25,3,'#06304c80')
    c.drawImage(team()[i],x-23,y-23+bob,46,46)
    if(winner===i){
     rect(c,x-65,y-10,45,20,'#122144')
     text(c,'1ST',x-59,y-7,2,colors[i])
     star(c,x+17,y-9,5,'#fffba2')
    }
   }
  }
  paint(0)
  function race(){
   if(playing||!start())return
   for(const button of strip.children)button.disabled=true
   $('actions').replaceChildren()
   winner=-1
   // Identical independent distributions make each lane equally likely.
   // Use the same finish times for animation and settlement at any frame rate.
   paths=colors.map(()=>{
    const points=[0]
    for(let j=0;j<10;j++)points.push(points[j]+.22+Math.random())
    return {duration:4100+Math.random()*1250,points:points.map(x=>x/points[10])}
   })
   const first=paths.reduce((a,b)=>a.duration<b.duration?a:b)
   const begin=performance.now()
   statusLine('Go, '+labels[pick]+'!')
   tone(760)
   function frame(now){
    const ms=reduced?first.duration:Math.max(0,now-begin)
    if(ms<first.duration){paint(ms);gameFrame(frame);return}
    winner=paths.indexOf(first)
    for(const button of strip.children)button.disabled=false
    finish(winner===pick?4*stake:0,labels[winner]+' wins')
    paint(first.duration)
   }
   gameFrame(frame)
  }
  canvas.beginRace=race
 }
 function readyRace(){
  if(!$('raceWater'))init()
  action('Race',$('raceWater').beginRace)
 }
 return {icon,readyRace,get racers(){return team()}}
})()
function krillRace(){krillMeet.readyRace()}
function krillIcon(c,t){krillMeet.icon(c,t)}
