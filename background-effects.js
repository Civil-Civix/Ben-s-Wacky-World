'use strict';
(() => {
 const canvas=document.querySelector('#theme-canvas'),ctx=canvas.getContext('2d');
 let effect='none',color='#8B7BFF',ink='#382f66',highlight='#b4a8ff',animate=true,speed=1,amount=1,light=false,w=0,h=0,points=[],raf=0,last=0,time=0;
 let primaryPalette=null,secondaryPalette=null,splitColors=false;
 const barsReducedMotion=matchMedia('(prefers-reduced-motion: reduce)');let barLevels=[],musicSensitivity=1,musicPosition=53;
 barsReducedMotion.addEventListener('change',sync);
 let gas=[],pointer={x:-1000,y:-1000,active:false};
 window.addEventListener('pointermove',e=>{if(effect==='nova'){pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=true;}},{passive:true});
 const release=()=>{pointer.active=false;};
 document.documentElement.addEventListener('pointerleave',release);
 window.addEventListener('blur',release);window.addEventListener('pointercancel',release);
 window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')release();},{passive:true});
 function novaMove(p,dt,cloud=false){
  if(pointer.active){const dx=p.x-pointer.x,dy=p.y-pointer.y,d=Math.hypot(dx,dy),reach=cloud?330:190;
   if(d<reach&&d>0){const force=(1-d/reach)*(cloud?45:180);p.vx+=dx/d*force*dt;p.vy+=dy/d*force*dt;}}
  const damping=Math.exp(-dt*(cloud?.65:1.3));p.vx*=damping;p.vy*=damping;
  p.x+=dt*(p.vx+Math.cos(p.phase+time*.08)*(cloud?5:3));p.y+=dt*(p.vy+Math.sin(p.phase+time*.1)*(cloud?3:2));
  const pad=cloud?p.radius:8;if(p.x < -pad)p.x=w+pad;if(p.x>w+pad)p.x=-pad;if(p.y < -pad)p.y=h+pad;if(p.y>h+pad)p.y=-pad;
 }
 function resize(){
  waves.length=0;
  w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
  const baseCount=effect==='ripple'||effect==='aurora'?0:effect==='pixelated'?Math.max(14,Math.round(w*h/32000)):effect==='matrix'?Math.ceil(w/34):effect==='constellation'?65:effect==='presents'?36:effect==='casino'?38:effect==='cherry-blossom'?60:effect==='halloween'?24:150;
  points=Array.from({length:Math.round(baseCount*amount)},()=>({x:Math.random()*w,y:Math.random()*h,z:Math.random(),speed:12+Math.random()*22,phase:Math.random()*6.28,vx:0,vy:0}));
  gas=Array.from({length:Math.round(7*amount)},()=>({x:Math.random()*w,y:Math.random()*h,radius:Math.min(w,h)*(.22+Math.random()*.24),phase:Math.random()*6.28,vx:0,vy:0}));
  draw(0);
 }
 function dot(x,y,r,a){ctx.globalAlpha=Math.min(1,(a)*(light?1.65:1));ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 function motionPaused(){
  return barsReducedMotion.matches&&['audio-bars','pixelated','aurora','ripple'].includes(effect);
 }
 const sky=document.createElement('canvas'),lights=sky.getContext('2d');
 function aurora(){
  // Paint continuous columns at a fixed resolution, then interpolate across the viewport.
  const width=Math.min(960,Math.ceil(w)),height=Math.ceil(width*h/Math.max(w,1));
  if(!width||!height)return;
  if(sky.width!==width||sky.height!==height){sky.width=width;sky.height=height;}
  lights.clearRect(0,0,width,height);
  for(let layer=0;layer<3;layer++){
   selectPalette(layer);
   const t=time*.16+layer*2.7,glow=lights.createLinearGradient(0,-1,0,.22);
   glow.addColorStop(0,color+'00');
   glow.addColorStop(.42,color+'28');
   glow.addColorStop(.69,color+'96');
   glow.addColorStop(.8,light?ink:highlight);
   glow.addColorStop(.835,color+'b0');
   glow.addColorStop(.91,color+'22');
   glow.addColorStop(1,color+'00');
   lights.fillStyle=glow;
   for(let x=0;x<width;x++){
    const u=x/width*6.28;
    const fold=u+t+.76*Math.sin(1.5*u-t)+.21*Math.sin(3*u+t*.8);
    const y=height*(.36+.145*layer+.15*Math.sin(fold)+.052*Math.sin(3*fold-t)+.014*Math.sin(6*fold));
    const ray=.5+.3*Math.sin(49*fold+t)+.2*Math.sin(83*fold-t);
    const reach=height*(.34+.11*Math.cos(fold)+.09*ray)*Math.sqrt(amount);
    lights.globalAlpha=(.12+.09*ray+.085*Math.sin(fold+t))*(layer===2?.55:1)*Math.min(1.5,Math.sqrt(amount));
    lights.setTransform(1,0,0,reach,x,y);
    lights.fillRect(0,-1,1,1.22);
   }
   lights.resetTransform();
  }
  ctx.save();ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;
  ctx.drawImage(sky,0,0,w,h);ctx.restore();
 }
 const waves=[];
 function disturb(e){
  if(effect!=='ripple'||!animate||motionPaused()||paused())return;
  const x=e.clientX,y=e.clientY,click=e.type==='pointerdown',prev=waves.at(-1);
  if(!click&&prev&&!prev.click&&time-prev.start<.055&&Math.hypot(x-prev.x,y-prev.y)<44)return;
  waves.push({x,y,start:time,click});
  if(waves.length>16)waves.shift();
  if(!raf){last=performance.now();raf=requestAnimationFrame(tick);}
 }
 window.addEventListener('pointermove',disturb,{passive:true});
 window.addEventListener('pointerdown',disturb,{passive:true});
 function ripple(){
  const step=Math.max(17,28/Math.sqrt(amount),Math.sqrt(w*h/5600));
  for(let i=waves.length-1;i>=0;i--){
   const a=waves[i],age=time-a.start;
   a.life=1-age/(a.click?2.4:.85);
   if(a.life<=0){waves.splice(i,1);continue;}
   a.radius=age*(a.click?470:155);
   a.strength=(a.click?1.25:.68)*a.life;
  }
  ctx.save();
  for(let row=0,y=(h%step)/2;y<h;y+=step,row++){
   for(let col=0,x=(w%step)/2;x<w;x+=step,col++){
    let peak=0,dx=0,dy=0;
    for(const a of waves){
     const sx=x-a.x,sy=y-a.y,d=Math.sqrt(sx*sx+sy*sy),offset=d-a.radius;
     const k=offset/(a.click?91:126);
     if(Math.abs(k)>=1)continue;
     const strength=a.strength*(1-k*k)**2;
     if(strength>peak){
      peak=strength;
      const shift=18*k*peak/Math.max(1,d);
      dx=sx*shift;dy=sy*shift;
     }
    }
    const v=Math.min(1,peak);
    if(splitColors)selectPalette(row+col);
    ctx.fillStyle=v>.45&&!light?highlight:color;
    ctx.globalAlpha=.17+.68*v;
    ctx.beginPath();ctx.arc(x+dx,y+dy,1.27+2.9*v,0,Math.PI*2);ctx.fill();
   }
  }
  ctx.restore();
 }
 function draw(dt){
  dt*=speed*(effect==='halloween'?2:effect==='nova'?3:1);time+=dt;ctx.clearRect(0,0,w,h);selectPalette(0);ctx.lineWidth=.7;
  if(effect==='aurora')aurora();
  else if(effect==='ripple')ripple();
  else if(effect==='pixelated'){
   points.forEach((p,i)=>{
    selectPalette(i);
    const unit=p.z>.8?3:2;
    p.y-=dt*p.speed*.5;
    if(p.y < -20)p.y=h+20;
    const x=Math.round(p.x/unit)*unit,y=Math.round(p.y/unit)*unit;
    ctx.globalAlpha=(.13+.09*Math.sin(time*1.6+p.phase))*(light?1.5:1);
    if(i%3===0){
     ctx.fillRect(x-3*unit,y,7*unit,unit);
     ctx.fillRect(x-unit,y-unit,3*unit,unit);
     ctx.fillRect(x-unit,y+unit,3*unit,unit);
     ctx.fillRect(x,y-3*unit,unit,2*unit);
     ctx.fillRect(x,y+2*unit,unit,2*unit);
    }else ctx.fillRect(x,y,unit*2,unit*2);
   });
  }else if(effect==='audio-bars'){
   const moving=animate&&!barsReducedMotion.matches,spectrum=moving?window.getMusicSpectrum?.():null;
   const count=Math.max(24,Math.min(240,Math.round(w/9*amount))),step=w/count,barWidth=Math.max(1,step*.42),center=h*musicPosition/100,maxHeight=Math.min(h*.25,190);
   if(barLevels.length!==count)barLevels=Array(count).fill(0);
   ctx.save();
   for(let i=0;i<count;i++){
    selectPalette(i);const x=(i+.5)*step,position=i/(count-1),envelope=.3+.7*Math.pow(Math.sin(position*Math.PI),.7);
    const idle=(.19+.15*Math.sin(time*1.7+i*.63)+.1*Math.sin(time*.8+i*1.71))*envelope;
    const bin=spectrum?Math.min(spectrum.length-1,Math.floor(2*Math.pow(150,position))):0;
    const target=spectrum?Math.min(1,Math.pow(spectrum[bin]/255,1.3)*musicSensitivity)*envelope:Math.max(.035,idle);
    const blend=dt>0?1-Math.exp(-dt*12):1;barLevels[i]+=(target-barLevels[i])*blend;
    const height=3+barLevels[i]*maxHeight;
    const fade=ctx.createLinearGradient(0,center-height,0,center+height);fade.addColorStop(0,color+'00');fade.addColorStop(.3,color);fade.addColorStop(.5,light?color:highlight);fade.addColorStop(.7,color);fade.addColorStop(1,color+'00');
    ctx.fillStyle=fade;ctx.globalAlpha=light?.48:.5;ctx.fillRect(x-barWidth/2,center-height,barWidth,height*2);
    ctx.globalAlpha=light?.06:.08;ctx.fillStyle=color;ctx.fillRect(x-step*.7,center-height*.65,step*1.4,height*1.3);
    ctx.globalAlpha=light?.6:.7;ctx.fillStyle=light?color:highlight;ctx.fillRect(x-step/2,center-1,step+1,2);
   }ctx.restore();
  }else if(effect==='nova'){
   ctx.save();ctx.globalCompositeOperation=light?'source-over':'screen';
   gas.forEach((p,i)=>{selectPalette(i);novaMove(p,dt,true);const radius=p.radius*(1+Math.sin(time*.17+p.phase)*.1);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.phase+Math.sin(time*.04)*.15);ctx.scale(1,.65);const glow=ctx.createRadialGradient(0,0,0,0,0,radius);glow.addColorStop(0,i%3===0?highlight:color);glow.addColorStop(.38,color);glow.addColorStop(1,color+'00');
    ctx.globalAlpha=light?.12:.14;ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.restore();});
   points.forEach((p,i)=>{selectPalette(i);novaMove(p,dt);const twinkle=.45+.25*Math.sin(time*(.6+p.z)+p.phase),r=.5+p.z*1.6;
    ctx.fillStyle=light?color:(i%4===0?color:highlight);dot(p.x,p.y,r,twinkle);
    if(i%17===0){ctx.strokeStyle=light?color:highlight;ctx.globalAlpha=twinkle*.55;ctx.beginPath();ctx.moveTo(p.x-r*3,p.y);ctx.lineTo(p.x+r*3,p.y);ctx.moveTo(p.x,p.y-r*3);ctx.lineTo(p.x,p.y+r*3);ctx.stroke();}
   });ctx.restore();
  }else if(effect==='matrix'){
   ctx.font='13px monospace';
   points.forEach((p,i)=>{selectPalette(i);
    p.y=(p.y+dt*p.speed)%(h+220);
    for(let j=0;j<12;j++){ctx.globalAlpha=Math.min(1,((1-j/12)*.28)*(light?1.65:1));const char='01アイウエオカキクケコ'[Math.floor((i*13+j*7+Math.floor(time*2))%12)];ctx.fillText(char,i*w/points.length,p.y-j*19);}
   });
  }else if(effect==='constellation'){
   points.forEach(p=>{p.x=(p.x+dt*3)%w;p.y=(p.y+dt*2)%h;});
   for(let i=0;i<points.length;i++){
    selectPalette(i);const a=points[i];dot(a.x,a.y,1.5,.5);
    for(let j=i+1;j<points.length;j++){const b=points[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<155){ctx.globalAlpha=Math.min(1,((1-d/155)*.23)*(light?1.65:1));ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}
   }
  }else if(effect==='topography'){
   ctx.globalAlpha=Math.min(1,(.19)*(light?1.65:1));
   for(let k=-8;k<Math.ceil(h*amount/24)+8;k++){selectPalette(k);
    ctx.beginPath();
    for(let x=-20;x<=w+20;x+=12){
     const y=k*26/amount+Math.sin(x/180+k*.22+time*.04)*46+Math.cos(x/310-k*.17)*62+Math.sin(x/85+k*.1)*9;
     x===-20?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }ctx.stroke();
   }
  }else if(effect==='starfield'){
   points.forEach((p,i)=>{selectPalette(i);
    p.z+=dt*.014;if(p.z>1){p.z=.05;p.x=Math.random()*w;p.y=Math.random()*h;}
    const scale=.3+p.z*1.25,x=w/2+(p.x-w/2)*scale,y=h/2+(p.y-h/2)*scale;
    dot(x,y,.5+p.z*1.25,.18+p.z*.5);
   });
  }
  if(['casino','cherry-blossom','halloween','presents'].includes(effect)){
   points.forEach((p,i)=>{selectPalette(i);
    const size=(.65+p.z*.65)*(effect==='halloween'?.6:1);
    if(effect==='casino'||effect==='presents'){
     p.y+=dt*(p.speed+18);p.x+=Math.sin(time*.6+p.phase)*dt*6;
     if(p.y>h+45){p.y=-45;p.x=Math.random()*w;}
    }else{
     p.x+=dt*(p.speed+(effect==='halloween'?20:8));
     p.y+=Math.sin(time*.8+p.phase)*dt*7;
     if(p.x>w+55){p.x=-55;p.y=Math.random()*h;}
     if(p.y < -45)p.y=h+30;if(p.y>h+45)p.y=-30;
    }
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(size,size);ctx.globalAlpha=Math.min(1,(.45)*(light?1.65:1));
    if(effect==='presents'){
     ctx.rotate(Math.sin(time*.65+p.phase)*.32+p.phase*.12);
     const ribbon=light?ink:highlight;
     ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-13,-8,26,23,2);ctx.fill();
     ctx.fillStyle=ink;ctx.globalAlpha*=.35;ctx.fillRect(7,-7,6,22);ctx.globalAlpha/=.35;
     ctx.fillStyle=ribbon;ctx.fillRect(-2,-8,4,23);ctx.fillRect(-13,1,26,4);
     ctx.fillStyle=color;ctx.fillRect(-15,-12,30,6);ctx.fillStyle=ribbon;ctx.fillRect(-2,-12,4,6);
     ctx.strokeStyle=ribbon;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,-12);ctx.bezierCurveTo(-18,-14,-9,-28,0,-12);ctx.bezierCurveTo(9,-28,18,-14,0,-12);ctx.stroke();
    }else if(effect==='casino'){
     ctx.rotate(p.phase+time*.25);
     const detailColor=light?ink:highlight;
     if(i%3!==0){
      ctx.fillStyle=color;ctx.fillRect(-19,-9,38,18);ctx.strokeStyle=detailColor;ctx.lineWidth=light?1:.8;
      if(!light){ctx.strokeRect(-19,-9,38,18);ctx.save();ctx.globalAlpha*=.3;ctx.strokeRect(-16,-6,32,12);ctx.restore();}else ctx.strokeRect(-16,-6,32,12);
      ctx.save();ctx.beginPath();ctx.rect(-14,-5,28,10);ctx.clip();
      ctx.fillStyle=detailColor;ctx.font=light?'bold 14px Georgia':'bold 11px Georgia';ctx.textAlign='center';
      if(light){ctx.textBaseline='middle';ctx.fillText('$',0,1);}else{ctx.textBaseline='alphabetic';const glyph=ctx.measureText('$');ctx.fillText('$',0,(glyph.actualBoundingBoxAscent-glyph.actualBoundingBoxDescent)/2);}
      ctx.restore();
     }else{
      ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(-10,-10,20,20,4);ctx.fill();if(!light){ctx.strokeStyle=detailColor;ctx.lineWidth=.8;ctx.stroke();}ctx.fillStyle=detailColor;
      const value=Math.floor(i/3)%6+1,pips=[];
      if(value%2)pips.push([0,0]);if(value>1)pips.push([-5,-5],[5,5]);if(value>3)pips.push([5,-5],[-5,5]);if(value===6)pips.push([-5,0],[5,0]);
      pips.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,1.6,0,Math.PI*2);ctx.fill();});
     }
    }else if(effect==='cherry-blossom'){
     ctx.rotate(p.phase+time*.45);ctx.scale(1,.55+Math.abs(Math.sin(time*.6+p.phase))*.45);
     ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,10);ctx.bezierCurveTo(-17,-1,-9,-15,0,-7);ctx.bezierCurveTo(9,-15,17,-1,0,10);ctx.fill();
     ctx.strokeStyle=ink;ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(0,-4);ctx.stroke();
    }else{
     const flap=Math.sin(time*6+p.phase),wingY=-9-flap*9;
     ctx.rotate(Math.sin(time+p.phase)*.07);ctx.fillStyle=color;
     // One filled contour keeps the bat a clean silhouette throughout its wingbeat.
     ctx.beginPath();ctx.moveTo(-3,-5);ctx.lineTo(-4,-11);ctx.lineTo(0,-8);ctx.lineTo(4,-11);ctx.lineTo(3,-5);
     ctx.bezierCurveTo(10,-9,18,wingY-5,28,wingY);
     ctx.quadraticCurveTo(22,wingY+6,23,8);ctx.quadraticCurveTo(16,2,13,10);ctx.quadraticCurveTo(7,5,3,9);
     ctx.lineTo(0,14);ctx.lineTo(-3,9);
     ctx.quadraticCurveTo(-7,5,-13,10);ctx.quadraticCurveTo(-16,2,-23,8);ctx.quadraticCurveTo(-22,wingY+6,-28,wingY);
     ctx.bezierCurveTo(-18,wingY-5,-10,-9,-3,-5);ctx.closePath();ctx.fill();
    }
    ctx.restore();
   });
  }
  ctx.globalAlpha=Math.min(1,(1)*(light?1.65:1));
 }
 function paused(){return document.hidden||document.body.classList.contains('playing')||document.body.classList.contains('messages-open');}
 function tick(now){raf=0;if(paused()||!animate||(motionPaused())||effect==='none'||effect==='snow')return;
  if(now-last>=32){draw(Math.min((now-last)/1000,.06));last=now;}
  if(effect!=='ripple'||waves.length)raf=requestAnimationFrame(tick);
 }
 function updateChatMask(){
  const panel=document.querySelector('#ai-panel');
  if(panel.hidden)return;
  const content=document.querySelector('#ai-content'),bounds=content.getBoundingClientRect(),panelBounds=panel.getBoundingClientRect();
  const width=bounds.width||Math.min(820,panelBounds.width),center=(panelBounds.left+panelBounds.right)/2;
  const left=bounds.width?bounds.left:center-width/2,right=bounds.width?bounds.right:center+width/2;
  document.documentElement.style.setProperty('--chat-effect-left',left+'px');
  document.documentElement.style.setProperty('--chat-effect-right',right+'px');
 }
 new ResizeObserver(updateChatMask).observe(document.querySelector('#ai-content'));
 function sync(){
  updateChatMask();canvas.hidden=effect==='none'||effect==='snow';
  if(!animate||motionPaused())waves.length=0;
  const running=!paused()&&animate&&!canvas.hidden&&!(motionPaused());
  // Keep a running frame and its clock. Frequent UI updates must not reset elapsed time.
  if(!running){cancelAnimationFrame(raf);raf=0;}
  if(!paused())draw(0);
  if(running&&!raf){last=performance.now();raf=requestAnimationFrame(tick);}
 }
 function palette(next){return {color:next,highlight:'#'+next.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*.65+255*.35).toString(16).padStart(2,'0')).join(''),ink:'#'+next.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*.35).toString(16).padStart(2,'0')).join('')};}
 function selectPalette(i){const p=splitColors&&Math.abs(i%2)===1?secondaryPalette:primaryPalette;if(p){color=p.color;ink=p.ink;highlight=p.highlight;}ctx.fillStyle=color;ctx.strokeStyle=color;}
 function setPalette(next){primaryPalette=palette(next);selectPalette(0);}
 window.setBackgroundEffectColor=next=>{if(next===primaryPalette?.color)return;setPalette(next);if((!animate||(effect==='ripple'&&!raf))&&!paused())draw(0);};
 window.setBackgroundEffect=(settings)=>{musicSensitivity=Number.isFinite(settings.musicSensitivity)?Math.max(.25,Math.min(5,settings.musicSensitivity)):1;musicPosition=Number.isFinite(settings.musicPosition)?Math.max(0,Math.min(100,settings.musicPosition)):53;const changed=effect!==settings.effect||amount!==(settings.amount||1);amount=settings.amount||1;light=settings.background==='snow'&&settings.effect!=='cherry-blossom';effect=settings.effect;splitColors=settings.accentMode==='split';secondaryPalette=palette(settings.secondaryEffectColor||settings.effectColor||settings.accent);setPalette(settings.effectColor||settings.accent);animate=settings.snow;speed=settings.speed||1;if(changed)resize();sync();};
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);window.addEventListener('hashchange',sync);window.addEventListener('resize',()=>{resize();sync();});
 resize();
})();

