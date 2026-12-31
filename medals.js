(() => {
  'use strict';
  const ink='#10132d', white='#fffbe5', gold='#ffcf47', red='#ff5369', ice='#57f6ff';
  const path=(d,fill=white,width=0,stroke=ink)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const dot=(x,y,r,fill=white,width=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="'+width+'"/>';
  const group=(transform,body)=>'<g transform="'+transform+'">'+body+'</g>';
  const scale=(k,body)=>group('translate(50 50) scale('+k+') translate(-50 -50)',body);
  const mirror=body=>body+group('translate(100 0) scale(-1 1)',body);
  const star=(x,y,k,color=gold)=>group('translate('+x+' '+y+') scale('+k+')',path('M0-10 3-3 10-3 5 2 6 9 0 5-6 9-5 2-10-3-3-3Z',color,1.6));
  const bolt=path('M54 24 30 54H46L40 75 70 42H54L62 24Z',gold,3);
  const crown=path('M28 36 42 46 50 29 58 46 72 36 66 63H34Z',gold,3)+path('M34 58H66V66H34Z',white,2)+dot(50,50,4,red);
  const eye=path('M24 50Q50 20 76 50Q50 80 24 50Z',white,3)+dot(50,50,11,ice,2)+dot(50,50,6,ink)+dot(47,47,2);
  const clock=dot(50,50,20,white,3)+path('M50 36V50L60 56','none',5);
  // Same 17-pixel rings, center stamp and glint as the casino wallet.
  function coinRing(radius,color){
    let d='';
    for(let y=-radius;y<=radius;y++){
      const x=Math.floor(Math.sqrt(radius*radius-y*y));
      d+='M'+(8-x)+' '+(8+y)+'h'+(2*x+1)+'v1H'+(8-x)+'Z';
    }
    return path(d,color);
  }
  const icons={
    casino:group('translate(20.25 19) scale(3.5)',
      coinRing(8,'#a74c16')+coinRing(7,'#ffbf30')+coinRing(5,'#cf6419')+coinRing(4,'#ffda43')+
      path('M7 5h3v7H7Z','#db7220')+path('M2 3h5v1H2ZM4 1h1v5H4Z','#fff4d3')),
    deathrun3d:path('M20 23H80V76H20Z','#502269',3)+path('M20 23L43 43H57L80 23M20 76L43 55H57L80 76M43 43V55M57 43V55','none',3,ice)+path('M24 62H42V78H24ZM59 22H77V39H59ZM23 30H34V44H23Z',red,3)+path('M52 67H62V77H52Z',gold,2),
    snowrider3d:path('M22 63 43 28 52 44 60 34 78 63Z',ice,3)+path('M33 45 43 28 53 45 45 41 40 46Z',white)+path('M29 66H65L73 58','none',5,red),
    crossyroad:path('M31 67V41H39V31H58V44H68V53H58V67Z',white,3)+path('M40 30V24H53V30Z',red)+dot(51,39,3,ink)+path('M58 45H69V51H58Z',gold),
    chromedino:path('M25 42 36 53H44V31H69V44H54V50H61V54H53L47 64V72H42V65H36V72H31V61L25 56Z','#60e58f',3)+dot(51,37,2,ink),
    colorswitch:dot(50,50,20,'none',7,red)+path('M30 50A20 20 0 0 1 50 30','none',7,ice)+path('M50 70A20 20 0 0 1 30 50','none',7,gold)+dot(50,50,6,'#c38bff'),
    bigtowertinysquare:path('M35 69V30H43V37H48V30H54V37H60V30H67V69Z',ice,3)+path('M43 69V55H56V69Z',ink)+path('M25 58H36V69H25Z',red,2),
    slope:path('M23 58 70 42 80 54 33 71Z','#50ff89',3)+path('M28 60 72 46M35 66 77 51M43 52 55 64M58 47 69 59','none',2)+dot(45,40,14,'#20dd79',3)+path('M32 40Q45 44 56 32M40 28Q53 38 49 52','none',2)+dot(40,35,3),
    cleggycar:path('M35 44C35 33 43 23 48 23S61 34 61 44A13 12 0 1 1 35 44Z',white,3)+path('M23 44 31 45 35 50H58L65 42 76 48V61H25Z',red,3)+mirror(dot(36,61,8,ink)+dot(36,61,4))+path('M64 50H73V54H64Z',gold),
    reincarnage:path('M36 57C12 21 88 21 64 57L60 59V67H40V59Z',white,3)+mirror(path('M35 44 47 48Q39 61 35 44Z',red,2)+path('M46 62V66','none',2))+path('M50 53 46 58H54Z',ink),
    bigtowertinysquare2:path('M33 68V30H41V37H48V30H56V37H63V30H70V68Z','#b99bff',3)+path('M48 68V56Q53 48 58 56V68M42 42H48V49H42Z',ink)+path('M24 51H41V68H24Z',gold,3)+dot(35,57,2,ink),
    subwaysurfers:path('M37 60 29 71M63 60 71 71M34 67H66','none',4,white)+path('M31 55V38Q31 28 50 28T69 38V55L62 62H38Z',gold,3)+path('M35 37H65V48H35Z',ice,2)+mirror(dot(40,55,3,white,1))+path('M45 33H55M50 37V48','none',2),
    stack:[59,48,37].map((y,i)=>group('translate(0 '+y+')',path('M28 0 50-10 72 0V7L50 17 28 7Z',[red,gold,ice][i],2)+path('M28 0 50 10 72 0V7L50 17 28 7Z','#14164366')+path('M50 10V17','none',2))).join(''),
    flappybird:dot(49,48,18,gold,3)+path('M42 47Q12 35 28 55Q44 64 42 47Z',white,3)+dot(60,41,9,white,2)+dot(64,41,3,ink)+path('M55 50H75V58H55Z',red,2),
    krillion:path('M61 51Q70 38 56 31C33 20 16 60 48 66L59 72 58 61 69 59 60 53 50 60Q40 55 42 48Z','#ff8199',3)+path('M56 32Q69 19 73 36M32 40 42 45M31 53 41 51M37 61 45 56','none',2,white)+dot(55,40,4,ink)+dot(54,39,1.5),
    polytrack:group('rotate(12 50 50)',path('M34 71V29','none',5,white)+path('M34 29H74V53H34Z',white,2)+path('M34 29H44V41H34ZM54 29H64V41H54ZM44 41H54V53H44ZM64 41H74V53H64Z',ink)),
    showdown:mirror(path('M31 28 42 32 63 57 58 62 33 39Z',white,2)+path('M50 63 64 49M58 57 69 68','none',5,gold))+star(50,47,.85,red),
    playtime:clock
  };
  const ranks=[
    dot(50,38,11,white,3)+path('M42 48H58L61 59H67V67H33V59H39Z',white,3),
    path('M29 49Q30 23 52 31T70 49Z',ice,3)+path('M26 47H74V58H26Z',white,3)+dot(55,29,6),
    icons.reincarnage,star(50,49,2.3,white),
    path('M25 42H75L70 57Q58 67 50 49Q42 67 30 57Z',ink,3,white)+mirror(path('M33 51 38 46','none',3,ice)),
    path('M30 40H38V32H46V29H55V33H64V38H71V53L60 68H41L30 54Z',gold,3)+path('M38 40V48M46 32V47M55 33V47M64 38V47M30 49H51L44 57','none',3),
    [0,14].map(y=>group('translate(0 '+y+')',path('M29 45 50 29 71 45V56L50 41 29 56Z',white,2))).join(''),
    eye,scale(.85,eye)+star(50,30,.88)+star(50,70,.67),
    path('M29 49 38 30 50 35 62 30 71 49Z',white,3)+path('M34 42H66V50H34Z',red)+path('M26 50H74M40 62 50 57 60 62','none',6,white),
    dot(50,50,21,'#ff9447',3)+path('M29 50H71M50 29V71M35 35Q56 50 35 65M65 35Q44 50 65 65','none',3),
    path('M55 27A23 23 0 1 0 72 57Q42 63 55 27Z',white,2)+star(63,39,1),
    crown,mirror(path('M48 48 23 33 30 51 44 60Z',white,2))+star(50,51,1.8),
    path('M23 34 37 67H46L50 54 55 67H64L77 34H64L59 50 55 34H45L41 50 36 34Z',white,3),
    path('M30 57V67H47V57C28 33 72 33 53 57V67H70V57H64C85 18 15 18 36 57Z',white,2)
  ];
  const frames=[
    'M50 6 84 19 89 54 74 79 50 95 26 79 11 54 16 19Z',
    'M50 4 90 27V73L50 96 10 73V27Z',
    'M31 8H69L92 31V69L69 92H31L8 69V31Z',
    'M50 3 68 15 88 12 92 53 79 78 50 97 21 78 8 53 12 12 32 15Z'
  ];
  let omegaId=0;
  function badge(icon,tier,color,locked,rank=false){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 100 100');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('class',rank?'career-rank-icon':'career-medal');
    const frame=frames[tier%4], bright=locked?'#8591a6':color;
    const trim=locked?'#485268':tier>=3?gold:white;
    const count=rank?1+tier%4:tier+1;
    const wings=mirror(path('M3 24 29 34 25 69 9 56 18 55 6 43 16 44Z',trim,3)+path('M5 28 28 39 23 45Z',bright));
    let body=path(frame,bright,4)+path('M50 8 50 92 15 53 20 25Z','#ffffff42')+
      scale(.88,path(frame,ink,2))+scale(.81,path(frame,bright))+scale(.75,path(frame,'#10132dc9'))+
      path('M22 41 50 19 78 41 50 33Z','#ffffff21')+
      group('translate(0 -2)',icon)+
      Array.from({length:count},(_,i)=>{
        const dx=(i-(count-1)/2)*(count>5?8:11);
        return star(50+dx,81-dx*dx/70,count>5?.46:.62,trim);
      }).join('')+mirror(path('M26 18 28 23 33 25 28 27 26 32 24 27 19 25 24 23Z',white));
    if(rank && tier>=4) body=wings+scale(.84,body);
    if(rank && tier>=12) body=body+star(50,12,1,trim)+mirror(star(32,15,.6,bright));
    if(rank && tier===15){
      svg.classList.add('omega-crest');
      const prism='omega-prism-'+(++omegaId),shine='url(#'+prism+')';
      const flight=mirror(path('M29 34 2 21 8 42 17 47 8 46 16 60 24 63 17 65 34 79Z',shine,3)+
        path('M7 28 28 39 26 49Z','#fffbe5')+path('M15 51 26 54 28 62Z','#482988'));
      const shield='M50 13 83 27 78 65 68 82 50 97 32 82 22 65 17 27Z';
      body='<defs><linearGradient id="'+prism+'" x2="100%" y2="80%"><stop stop-color="#fff6ae"/><stop offset=".28" stop-color="#ffc84a"/><stop offset=".5" stop-color="#fff"/><stop offset=".66" stop-color="#58f6ff"/><stop offset="1" stop-color="#a66cff"/></linearGradient></defs>'+
        flight+path(shield,shine,3)+scale(.84,path(shield,'#160e38',2))+
        path('M50 24 75 34 70 63 50 86 30 63 25 34Z','#372275',1,'#9c83ff')+
        path('M50 24 75 34 50 86Z','#21174d')+
        path('M27 26 21 7 39 17 50 2 61 17 79 7 73 26 50 20Z',gold,3)+
        path('M50 6 57 15 50 23 43 15Z','#66faff',2)+
        group('translate(0 3)',scale(.91,icon))+star(50,83,.94,white)+mirror(star(35,75,.54,gold));
    }
    svg.innerHTML='<g stroke-linejoin="round" stroke-linecap="round">'+body+'</g>';
    if(locked){
      svg.style.filter='grayscale(1)';
      svg.style.opacity='.58';
    }
    return svg;
  }
  const colors=['#b4c4d5','#8aced0','#76d6a5','#7ab9ff','#b9e975','#ff9969','#68e2fc','#c49aff','#e18aff','#ff676f','#ffbf5e','#a696ff','#ffe575','#f9ccff','#50f6ce','#ffdf83'];
  window.careerRank=index=>{
    const i=Math.min(15,Math.max(0,index|0));
    return badge(ranks[i],i,colors[i],false,true);
  };
  window.careerMedal=(item={},locked=false)=>{
    const tier=[50,100,175,300,500,750].filter(x=>item.xp>=x).length;
    const key=item.game||item.id;
    return badge(Object.hasOwn(icons,key)?icons[key]:bolt,tier,['#f29761','#96d6ff','#ffca41','#42f4be','#ba93ff','#ff5d98','#ffec73'][tier],locked);
  };
})();
