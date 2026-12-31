const resortSlime=["R0lGODlhIAAgAHcAACH5BAUKAAAALAAAAAAgACAAggAAALA3QrA3bdlXY7A3g9dQgdd7ugAAAAPaCLrc/jDKKYm9NN/AbZ4EZxgd8T1bMJIBdgIXIXAqWZSmlg4DHRS3EiU24/E4wFsvIMhFQrSC8ZgMGFtOB9QKXPqA3GW2EVJKaysk9zxmbK1ekW3day8sKjgyyOIcW09vUWB+cR4QKSN7QVNYhygwglU8UnUukDA0S4QDZ45DhX+aRx52d1BTqZpYME+FnqmigBVwlbWVPV6md3B/nUlHV6yIPq/AS8K7MaiUx6GzKMvGuF51IJGhjR00u24hfcU4jyBoWL2O47SK5nqA3WQ+MYXuH8v2AvjpDAkAOw==","R0lGODlhIAAgAHcAACH5BAkKAAAALAAAAAAgACAAggAAALA3QrA3bdlXY7A3g9dQgdd7ugAAAAPbCLrc/jDKKYm9NN/AbZ4EZxgd8T1bMJIBdgIXIXAqWZSmlg4DHRS3EiU24/E4wFsvIMhFQrSC8ZgMGFtOB9QKXPqA3GW2EVJKaysk9zxmbK1ekW3day8sKjgyyOIcW09vUWB+cR4QKSN7QVNYhygwglU8UnUukDA0S4QDZ46PKIV/mkcxl25QU6qaPkJkhZ6qo3CWWnCVt5U9srWvjWtdu7OAtq2USX+zoHcxokm4NDGIprDBpdIVkaK/n3ZaIX2tOMtPaFi03R/gLHh6gN6h0Tt1MOqmpgL55AsJADs=","R0lGODlhIAAgAHcAACH5BAUKAAAALAAAAAAgACAAggAAALA3QrA3bdlXY7A3g9dQgdd7ugAAAAPeCLrc/jDKKYm9NN/AbZ4EZxgd8T1bMJIBdgIXIXAqWZSmlg4DHRS3EiU24/E4wFsvIMhFQrSC8ZgMGFtOB9QKXPqA3GW2EVJKaysk9zxeWHxH3+i37rUVG1IcrIKLISk+P3xWXliAKXODQVNYHloxW0hgPFJ2LgyRbxxLfANnjiiShVd+lzCihZxTjZyHd2+sS7KGd26rcZWWPV62eFCln0lHpY+prrpds3G+MTRGSZa4LU+Rq8OlVtQVMMCyNFu+mSEsguAxH+RzsUeR6TUlqx2o7+eb7fRDmkQCTb4JADs=","R0lGODlhIAAgAHcAACH5BAkKAAAALAAAAAAgACAAggAAALA3QrA3bdlXY7A3g9dQgdd7ugAAAAPcCLrc/jDKKYm9NN/AbZ4EZxgd8T1bMJIBdgIXIXAqWZSmlg4DHRS3EiU24/E4wFsvIMhFQrSC8ZgMGFtOB9QKXPqA3GW2EVJKaysk9zxeWHxH3+i37rUVG1IcrIKLISk+P3xWXliAKXODQVNYHloxW0hgPFJ2LgyRbxxLfANnjiiShVd+l49kIXFTrDSGHJCkpaxxnEcotquflj20PaK5nEmWpIKIroXDuj5PgUbKhpiQMbZJjZEgMFC+NNhDISyC3TEf4HNvV95DNSW2HTAnktSFLfA6mhcC+qgOCQA7","R0lGODlhIAAgAHcAACH5BAkKAAAALAAAAAAgACAAggAAALA3QrA3bdlXY7A3g9dQgdd7ugAAAANZCLrc/jDKSau9OOvNu/9gKI5kaZ5oqq5s6ypELHsyIQS4YQQFPlcEXmBQGAR0SFyPWAwQIrUYblqoDokDY+0hzXqN1y8Y5w1IosFrtViOXoI6XzrrAzxfowQAOw=="].map(frame=>{
 const img=new Image()
 img.onload=()=>{if(document.readyState==="complete"&&reduced&&currentFloor===3)room(0)}
 img.src='data:image/gif;base64,'+frame
 return img
})
const volleyFish=[2,3].map(frame=>{
 const img=new Image()
 img.onload=()=>{if(document.readyState==="complete"&&reduced&&currentFloor===3)room(0)}
 img.src='puffer-'+frame+'.png'
 return img
})
// Pixel beach club. Shared projection for tile seams, sand borders and furniture.
function resortRoom(c,h,t){
 const d=h-85, pitch=y=>26+31*(y-85)/d
 const row=f=>85+Math.round(f*d), X=(i,y)=>Math.round(320+pitch(y)*i)
 const top=row(.12),bottom=row(.92),edge=y=>X(3.5,y)-320
 const white='#fff7d5',pink='#ff557e',wine='#8c3357',gold='#ffba3c',navy='#153450'
 let g=c
 const r=(x,y,w,k,col)=>rect(g,x,y,Math.round(w),Math.round(k),col)
 function oval(x,y,w,k,col){
  for(let j=-k;j<=k;j++){
   const a=Math.round(w*Math.sqrt(1-(j/(k+.3))**2))
   r(x-a,y+j,2*a+1,1,col)
  }
 }
 function stroke(x,y,u,v,size,col){
  const n=Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y)))||1
  for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,size,size,col)
 }
 function palm(x,y,s){
  g.save();g.translate(x,y);g.scale(s,Math.abs(s))
  oval(5,0,24,5,'#8c385345')
  for(let i=0;i<15;i++){
   const a=6*Math.sin(i*.18)-4
   r(a,-i*5-4,9,6,'#783d49');r(a+1,-i*5-4,6,4,'#c46d45');r(a+1,-i*5-4,2,3,'#ffb15f')
  }
  g.translate(4,-74)
  for(const sign of [-1,1]){
   g.save();g.scale(sign,1)
   for(const [len,lift,drop] of [[39,19,10],[26,30,-7],[27,6,27],[14,2,32]]){
    for(let i=0;i<len;i++){
     const f=i/len,j=-lift*4*f*(1-f)+drop*f
     const b=Math.sin(Math.PI*f)*10
     r(i,j,2,4+b,'#07505c');r(i,j,2,2+b*(i%7===2?.36:.89),'#0a977e')
     r(i,j,2,1+b*.4,'#43cd7b');if(i%7!==0)r(i,j,1,2,'#a2ed85')
    }
   }
   g.restore()
  }
  for(const [a,b] of [[-5,2],[4,0],[1,7]]){
   dot(g,a,b,5,'#63344b');dot(g,a-1,b-1,4,'#a85a3e');dot(g,a-2,b-2,1,'#ed9450')
  }
  g.restore()
 }
 function float(x,y,col){
  oval(x,y+4,16,7,ruined?'#0e201ebb':'#066ebc88')
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32
   dot(g,Math.cos(a)*12+x,Math.sin(a)*5+y,4,i%16<8?col:ruined?'#a39f74':white)
  }
  if(ruined){
   for(let i=0;i<6;i++)oval(x-13+i*5,y+5+i%3,4,2,i%2?'#566722':'#394c26')
   return
  }
  for(let j=0;j<3;j++)oval(x-9+j*9,y+1+(j===1?3:0),2,1,'#ffffffbd')
 }
 function lounger(x,y,s,col){
  // Raised back at the left, foot end facing the water.
  g.save();g.translate(x,y);g.scale(s,s)
  oval(0,2,45,7,'#89413454')
  for(const j of [-23,27]){
   stroke(j,-11,j-4,0,3,'#824039');stroke(j-5,-10,j+3,0,3,'#f7c583')
  }
  for(let i=0;i<17;i++){
   const dx=-i*.5,dy=i*.63,tone=i%6<3?col:white
   stroke(-33+dx,-43+dy,-19+dx,-21+dy,2,tone)
   stroke(-19+dx,-21+dy,39+dx,-21+dy,2,tone)
  }
  for(const [a,b,u,v] of [[-42,-33,-28,-11],[-28,-11,31,-11],[31,-11,39,-21]]){
   stroke(a,b+2,u,v+2,3,'#974c42');stroke(a,b,u,v,3,white)
  }
  stroke(-33,-38,-38,-32,5,'#eeb37e');stroke(-34,-39,-39,-33,5,white)
  g.restore()
 }
 const ruined=casinoDecay(),sunset=resortSunset()
 let layer=resortRoom.layer
 if(!layer||layer.height!==h||layer.ruined!==ruined||layer.sunset!==sunset){
  layer=resortRoom.layer=document.createElement('canvas')
  layer.ruined=ruined;layer.sunset=sunset;layer.width=640;layer.height=h;g=layer.getContext('2d')
  const rand=random(690)
  if(sunset)fade(g,65,'#632877','#ff8a5e')
  else fade(g,85,'#079ddd','#84f1ed')
  for(let [x,y] of [[4,31],[80,16],[175,37],[414,20],[511,36],[598,22]]){
   for(let [a,b] of [[0,0],[8,-6],[14,-11],[24,-7],[31,-3],[39,0]])r(x+a,y+b,15,5-b,sunset?'#ffb888':'#effffc')
   r(x,y+3,54,3,sunset?'#ec6888':'#baf4ff')
  }
  if(sunset){
   const glow=g.createRadialGradient(443,48,12,443,48,72)
   glow.addColorStop(0,'#ffdb6d');glow.addColorStop(1,'#ff402800')
   r(380,0,145,64,glow);dot(g,443,47,20,'#fff6ab')
  }else dot(g,475,46,23,'#ffbd45')
  for(let y=46;y<=63;y+=4)r(sunset?420:450,y,49,2,'#ff875e')
  for(let x=0;x<640;x++){
   const y=55+Math.round(Math.sin(x*.09)*3)
   r(x,y,1,28,sunset?'#ffac70':'#b1fbff');r(x,y+3,1,25,sunset?'#ab427d':'#19b2d6');r(x,y+14,1,13,sunset?'#642b76':'#1286b8')
  }
  for(let i=0;i<120;i++)r(rand()*640,60+rand()*20,1+rand()*10,1,'#bdffffaa')
  for(let x=0;x<640;x+=40)r(x,0,1,85,'#105a9422')
  // The rays are printed on the wallpaper beneath the tears.
  if(!ruined)for(const side of [-1,1])for(let j=0;j<5;j++){
   const x=101+side*(31+Math.abs(2-j)*3),y=29+j*8
   stroke(x,y,x+side*10,y+(j-2)*3,2,j%2?white:gold)
  }
  if(ruined){
   r(0,0,640,82,'#18263588')
   // Vertical strips of mural torn back to damp masonry.
   const wear=random(482)
   for(const [left,width,depth,base] of [[0,72,52,0],[107,36,32,0],[161,68,48,1],[206,37,60,0],[398,54,56,0],[459,39,32,1],[516,66,29,0],[592,48,67,0]]){
    let rough=0
    for(let j=0;j<width;j++){
     const x=left+j
     rough=rough*.84+wear()*7-3
     const length=Math.round(depth*(.48+.52*Math.sin(j*Math.PI/width))+rough)
     const lip=base?80-length:length
     r(x,lip-(base?4:1),1,6,'#271e31aa')
     r(x,lip-(base?2:0),1,3,j%6?'#c3b595':'#847668')
     for(let y=base?lip:0;y<(base?80:lip);y++){
      const seam=y%7===0||(x+Math.floor(y/7)*8)%16===0
      r(x,y,1,1,seam?'#292637':y%7===1?'#655357':(x+y)%9?'#493940':'#58474a')
     }
    }
   }
  }
  r(0,80,640,5,navy);r(0,80,640,2,white)
  r(244,0,152,85,navy);r(250,0,140,83,'#08788e')
  for(let x of [242,390]){r(x,0,8,85,white);r(x+2,0,4,85,gold)}
  // A continuous sloping grid around the tile-lined basin.
  r(0,85,640,d,'#edaf68')
  for(let y=85;y<h;y++){
   const span=Math.round(pitch(y)*4.5)
   r(320-span,y,span*2,1,'#fae4b4')
   for(let i=-4.5;i<=4.5;i++)r(X(i,y),y,1,1,'#db946f')
  }
  for(let i=0;i<14;i++){
   const y=row((1.13**i-1)/(1.13**13-1)),span=Math.round(pitch(y)*4.5)
   r(320-span,y,2*span,1,'#da9876');r(320-span,y+1,2*span,1,white)
  }
  for(let i=0;i<h*3;i++){
   const y=85+rand()*d,x=rand()*640
   if(Math.abs(x-320)>pitch(y)*4.5)r(x,y,rand()*3+1,1,i%2?'#ffe198':'#d38a60')
  }
  const water=g.createLinearGradient(0,top,0,bottom)
  water.addColorStop(0,ruined?'#101d23':sunset?'#ef846f':'#0a7cb5');water.addColorStop(.36,ruined?'#32462b':sunset?'#aa427a':'#03bacd');water.addColorStop(1,ruined?'#66743a':sunset?'#412d75':'#38e7de')
  for(let y=top-6;y<=bottom+6;y++){
   const e=edge(y)-Math.max(0,10-Math.min(y-top,bottom-y))
   r(320-e-7,y,e*2+14,1,'#24669a')
   if(y>=top-4&&y<=bottom+4)r(320-e-6,y,e*2+12,1,white)
   if(y>=top&&y<=bottom){
    r(320-e,y,e*2,1,water)
    for(let s of [-1,1]){
     r(320+s*(e+3),y,2,1,y%6<4?'#3dcfd4':'#126d95')
     r(320+s*(e-4),y,3,1,'#70ffeb')
    }
   }
  }
  for(let y of [top-3,bottom+2])for(let x=320-edge(y)+14;x<320+edge(y)-15;x+=7)r(x,y,5,2,'#14abbc')
  for(let i=0;i<d*2;i++){
   const y=top+rand()*(bottom-top),x=320+(rand()-.5)*(edge(y)-14)*2
   r(x,y,2+rand()*9,1,ruined?(i%2?'#a9bd543b':'#121e2859'):i%2?'#aaffff42':'#055da331')
  }
  for(let i=0;i<4;i++)r(289+i*4,top+i*4,62-i*8,3,'#90ffff85')
  for(let x of [288,350]){
   r(x,top-9,3,20,navy);r(x,top-10,2,20,white)
   r(x+2,top-12,4,3,white);r(x+6,top-10,2,6,white)
  }
  // Tiled plinth under the interactive jukebox.
  for(let i=0;i<3;i++)oval(101,87-i*2,39-i*3,6,['#70374a88','#bd694a','#ffdf9a'][i])
  // Twin striped changing huts.
  for(let x of [510,552]){
   g.save();g.translate(0,3)
   const col=x===510?pink:'#14639e'
   r(x,49,39,36,navy)
   for(let i=0;i<9;i++)r(x+1+i*4,50,4,33,i%2?col:white)
   for(let i=0;i<21;i++)r(x-2+i,49-i,43-2*i,2,col)
   stroke(x-3,49,x+19,27,3,white);stroke(x+19,27,x+40,49,3,white)
   dot(g,x+19,43,4,navy);dot(g,x+19,43,2,white)
   r(x+9,52,20,32,navy);r(x+11,54,16,30,col);dot(g,x+24,71,1,gold)
   for(let i=0;i<4;i++)r(x+13,56+i*3,12,1,'#00000044')
   r(x-2,84,43,2,navy);r(x+6,84,27,1,white);g.restore()
  }
  palm(16,110,.98);palm(169,95,-.68);palm(473,95,.70);palm(619,105,-.98)
  // Follow the receding left edge of the tile grid.
  for(let i=0;i<4;i++){
   const y=row(.20+i*.212),deck=X(-4.5,y)
   const s=Math.min(.87+i*.035,d/246,(deck-10)/93)
   const x=deck-Math.round(48*s)
   lounger(x,y,s,i%2?pink:'#0abed1')
  }
  if(h>650)palm(10,h-5,.88)
  const sandX=592,sandY=Math.min(row(.21),155)
  g.save();g.translate(sandX,sandY);g.scale(.85,.85)
  oval(0,0,34,5,'#86445055')
  for(const side of [-1,1]){
   for(let j=0;j<48;j++){
    const dx=side*(9+Math.round(j*.2)),v=Math.round(Math.sqrt(1-((j-19)/29)**2)*8)
    r(dx-v,-j,v*2+1,1,navy)
    if(v>1)r(dx-v+1,-j,v*2-1,1,j>11&&j<17||j===20?white:side<0?pink:'#0fb8c4')
    r(dx,-j,1,1,white)
   }
  }
  g.restore()
  if(ruined){
   const decay=random(665)
   for(let i=0;i<d*.8;i++){
    const y=Math.round(top+7+decay()*(bottom-top-14)),side=i%2?1:-1
    const x=Math.round(320+side*(edge(y)-12-decay()**3*edge(y)))
    const w=3+Math.floor(decay()*13)
    oval(x,y,w,2,'#192c23aa');oval(x,y-1,w-2,2,i%3?'#62792c':'#839531')
    r(x-w+2,y-2,w,1,'#b9bc5688')
   }
   for(let i=0;i<105;i++){
    const side=i%2?1:-1,y=top+decay()*(bottom-top)
    const x=320+side*(edge(y)+8+decay()*pitch(y)*.82)
    r(x,y,decay()*4+1,2,'#53453177')
    if(i%4===0)for(let j=0;j<6;j++)r(x+j,y+Math.floor(j*.55)+j%2,1,2,'#473a3e')
   }
   r(0,0,640,h,'#0b222a70')
   const mist=g.createLinearGradient(0,0,0,h)
   mist.addColorStop(0,'#0b132942');mist.addColorStop(.36,'#82985824');mist.addColorStop(1,'#11152769')
   r(0,0,640,h,mist)
  }
  if(sunset){
   const tint=g.createLinearGradient(0,85,0,h)
   tint.addColorStop(0,'#ff79343d');tint.addColorStop(1,'#51116e69')
   r(0,85,640,d,tint)
  }
  if(d>405)palm(629,h-8,-.91)
  g=c
 }
 c.drawImage(layer,0,0)
 const phase=reduced?0:t*.001,rand=random(141)
 if(sunset){
  const shine=random(812)
  for(let i=0;i<d*.36;i++){
   const f=shine(),y=top+4+f*(bottom-top-12)
   const x=320+edge(y)*(.54-.26*f)+(shine()-.5)*(34+f*55)
   r(x+Math.sin(phase*2+i)*4,y,4+shine()*14,1,i%3?'#ffbc7177':'#ffef9bad')
  }
 }
 for(let i=0;i<d*.5;i++){
  const y=top+12+rand()*(bottom-top-24),x=320+(rand()-.5)*(edge(y)-16)*2
  const wave=Math.sin(i*7+phase*(1.8+rand()))
  if(ruined){
   if(wave>.84){
    const w=Math.round(2+20*(wave-.84))
    oval(x,y,w,1,'#92af584d');r(x-1,y-w,2,2,'#c2d87c99')
   }else if(wave<-.8)r(x,y,6,1,'#171a2177')
   continue
  }
  if(wave>.93)star(c,x,y,2,'#fffcec')
  else if(wave>0)r(x+wave*3,y,8*wave,1,'#c2ffffa9')
 }
 for(let side of [-1,1]){
  const y=row(side===1?.34:.44)+Math.sin(phase*1.8+side)*2
  float(320+side*(edge(y)-28)+Math.sin(phase*.75)*5,y,ruined?(side===1?'#844546':'#997438'):side===1?pink:gold)
 }
 // The puddle spreads when she melts. The aura moves independently of her face.
 const melted=ruined,gesture=phase%8
 // Only lift one arm every few bars, alternating sides.
 const arm=gesture>4&&gesture<5.25?(Math.floor(phase/8)%2?3:1):0
 const slime=resortSlime[melted?4:arm]
 const sx=542,sy=85+Math.min(40,Math.round(.21*d)),sw=melted?20:16
 oval(sx,sy,sw+3,3,'#73244166')
 for(let i=-sw;i<=sw;i++){
  const pulse=Math.sin(i*.39+phase*2)+Math.cos(i*.62-phase*3)
  const k=Math.max(1,Math.round((1-i*i/(sw*sw))*(4+pulse)))
  r(sx+i,sy-k,1,k+Math.ceil(k*.56),'#bb225cbb')
  if(k>=4)r(sx+i,sy+1,1,1,'#ff82ad')
 }
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,drift=Math.sin(phase*2.6+i*3)
  const x=sx+Math.round((sw-4+drift*1.8)*Math.cos(a))
  const y=sy-Math.round((melted?4:13)*(1+Math.sin(a)))
  oval(x,y,3,3,'#ff658d40')
  if(i===1)oval(x,y+4+Math.round(drift*3),1,2,'#e9276855')
 }
 if(slime.naturalWidth){
  // Rock from foot to foot, keeping the arms in the same pose.
  const beat=reduced?0:phase*Math.PI*1.8
  const sway=melted?0:Math.sin(beat)
  const dip=melted?0:Math.round(3*sway*sway)
  c.save();c.translate(sx+Math.round(sway*3),sy)
  c.rotate(sway*.095)
  c.drawImage(slime,-16,-32+dip,32,32-dip);c.restore()
 }
 // Two teams share one rally clock. Every arc joins the next hitter at its apex jump.
 // Project both sidelines through the same vanishing point as the deck seams.
 const center=row(d>580 ? .39 : .51),depth=Math.round(Math.min(100,d*.21))
 const far=center-depth,near=center+depth
 const inner=4.68,outer=(631-320)/pitch(near)
 const courtX=(col,y)=>X(inner+(outer-inner)*(col+1)/2,y)
 // Equal distances on the sand are linear in reciprocal projected scale.
 function courtY(f){
  const scale=1/((1-f)/pitch(far)+f/pitch(near))
  return Math.round(85+d*(scale-26)/31)
 }
 const chalk=ruined?'#ada482':'#eed8a6'
 const cy=courtY(.5),sz=Math.min(1.04,d/223,(courtX(1,cy)-courtX(-1,cy))/84)
 for(let y=far;y<=near;y++){
  const left=courtX(-1,y),right=courtX(1,y)
  r(left,y,right-left,1,ruined?'#372e211a':'#bb723610')
  for(let k of [-1,1])r(courtX(k,y),y,2,1,chalk)
 }
 for(const y of [far,cy,near])r(courtX(-1,y),y,courtX(1,y)-courtX(-1,y)+2,2,chalk)
 const seq=[0,3,1,2,0,2,1,3],beat=phase/1.07,n=Math.floor(beat),u=beat-n
 const from=seq[n%8],to=seq[(n+1)%8]
 const players=krillMeet.racers.map((sprite,i)=>{
  const y=courtY(i<2 ? .19 : .81)+Math.sin(phase*3+i)*2
  const size=sz*pitch(y)/pitch(cy)
  const x=courtX((i%2?1:-1)*.51,y)+Math.sin(phase*2+i*3)*5
  const delta=i===from?u:i===to?1-u:1
  const lift=size*13*Math.max(0,1-(delta/.24)**2)
  return {x,y,lift,sprite,size}
 })
 function team(start){
  for(let i=start;i<start+2;i++){
   const {x,y,lift,sprite,size:scale}=players[i]
   oval(x,y,Math.round(12*scale),3,'#81383865')
   c.save();c.translate(Math.round(x),Math.round(y-lift));if(i%2)c.scale(-1,1)
   const size=Math.round(43*scale)
   c.drawImage(sprite,-Math.floor(size/2),-Math.floor(size*.79),size,size);c.restore()
  }
 }
 team(0)
 const l=courtX(-1,cy),end=courtX(1,cy),netTop=cy-Math.round(sz*19)
 for(let x=l;x<end;x+=5)r(x,netTop,1,16*sz,'#393146aa')
 for(let j=0;j<16*sz;j+=4)r(l,netTop+j,end-l,1,'#393146aa')
 r(l,netTop,end-l,2,chalk)
 for(const x of [l,end]){
  r(x-1,netTop-5,4,cy-netTop+6,navy);r(x,netTop-5,2,cy-netTop+5,gold)
  r(x-1,netTop-6,4,4,pink)
 }
 team(2)
 const a=players[from],b=players[to],ballX=a.x+(b.x-a.x)*u,ground=a.y+(b.y-a.y)*u
 const impact=Math.max(0,1-Math.min(u,1-u)*8)
 const fishScale=sz*pitch(ground)/pitch(cy)
 const ballY=ground-fishScale*(44+35*4*u*(1-u))
 const fish=volleyFish[impact>.1?1:0]
 oval(ballX,ground,Math.round(8*fishScale),2,'#90374066')
 if(fish.naturalWidth){
  const radius=Math.round(fishScale*12)
  c.save()
  c.translate(Math.round(ballX),Math.round(ballY))
  c.rotate((to%2?1:-1)*Math.sin(u*pi)*.53)
  c.scale((b.x>a.x?-1:1)*(1+impact*.14),1-impact*.2)
  if(ruined)c.filter='grayscale(.28) brightness(.91)'
  c.drawImage(fish,-radius,-radius,radius*2,radius*2)
  c.restore()
 }

 if(ruined){
  // Low banks of drifting mist and tiny swamp lights.
  c.save();c.beginPath();c.moveTo(320-edge(top),top);c.lineTo(320+edge(top),top);c.lineTo(320+edge(bottom),bottom);c.lineTo(320-edge(bottom),bottom);c.clip()
  for(let i=0;i<11;i++){
   const x=(phase*9+i*137)%900-130,y=85+d*(.1+.82*rand())+Math.sin(phase+i)*4
   c.save();c.translate(x,y);c.scale(5,1)
   const fog=c.createRadialGradient(0,0,0,0,0,29)
   fog.addColorStop(0,'#c8e49d3b');fog.addColorStop(1,'#a5d89100')
   r(-29,-29,58,58,fog);c.restore()
  }
  c.restore()
  for(let i=0;i<18;i++){
   const x=320+Math.sin(i*37)*edge(top)*.96+Math.sin(phase+i)*7
   const y=top+(bottom-top)*rand()+Math.sin(phase*1.5+i)*4
   if(Math.sin(phase*2+i)>.1){oval(x,y,3,3,'#cafb5b25');r(x,y,1,1,'#dcff84')}
  }
 }
}

let shower
function drawResortRain(t){
 if(!document.body.classList.contains('storm')||!resortStorm()){
  if(shower)shower.hidden=true
  return
 }
 if(!shower){
  shower=document.createElement('canvas')
  shower.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;image-rendering:pixelated'
  shower.setAttribute('aria-hidden','true');document.body.append(shower)
 }
 shower.hidden=false
 const w=640,h=Math.round(w*innerHeight/innerWidth),c=shower.getContext('2d')
 if(shower.width!==w||shower.height!==h){shower.width=w;shower.height=h}
 c.clearRect(0,0,w,h)
 const rand=random(510),time=reduced?0:t*.001
 for(let i=0;i<h*.62;i++){
  const travel=time*(182+rand()*130),x=(rand()*w+travel*.27)%w,y=(rand()*h+travel)%h
  const col=i%3?'#b4ecee44':'#d6f7ff77'
  rect(c,x,y,1,3,col);rect(c,x+1,y+3,1,3,col)
  if(i%3===0)rect(c,x+2,y+6,1,2,col)
 }
}
function poolScum(c,x,y,w,h,seed){
 const rand=random(seed)
 for(let j=0;j<w/9;j++){
  const u=x+rand()*(w-14),v=y+(j%2?h-5:0)+rand()*3
  rect(c,u,v,5+rand()*9,2,j%3?'#5f772c':'#819645')
  rect(c,u+2,v-1,5,1,'#9ca44c')
  rect(c,u+6,v+2,3,1,'#293c29')
 }
}
