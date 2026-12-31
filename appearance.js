'use strict';
(() => {
  const key = 'bens-wacky-world.appearance.v1';
  const defaults = {background:'custom',customBackground:'#000503',accent:'#20C568',effect:'pixelated',speed:1,amount:1,musicSensitivity:1,musicPosition:53,snow:true,secondaryAccent:'#389AFF',accentMode:'split'};
  const effects = ['pixelated','aurora','ripple','presents','none','audio-bars','nova','snow','matrix','constellation','topography','starfield','casino','cherry-blossom','halloween'];

  // Pixel glyphs on a 12x12 grid. Keep the original links, labels and avatars.
  const glyphs = {
    '.nav-quests,.home-quests':'M0 5H3V6H4V7H5V6H6V5H7V4H8V3H9V2H12V5H11V6H10V7H9V8H8V9H7V10H6V11H3V10H2V9H1V8H0Z',
    '.nav-home':'M5 1H7V2H8V3H9V1H11V5H12V7H10V11H8V7H6V11H2V7H0V6H1V5H2V4H3V3H4V2H5ZM3 7H5V9H3Z',
    '.nav-music,.music-tile':'M4 1H8V2H10V3H11V5H12V10H11V11H8V6H10V4H9V3H3V4H2V6H4V11H1V10H0V5H1V3H2V2H4ZM1 7H2V9H1ZM10 7H11V9H10Z',
    '.nav-game,.launch-tile[href="#all"]':'M2 3h8v1h1v3h1v3H9V9H8V8H4v1H3v1H0V7h1V4h1ZM3 4v1H2v1h1v1h1V6h1V5H4V4ZM8 4v1h1V4ZM9 6v1h1V6Z',
    '.nav-messages,.launch-tile[href="#messages"]':'M2 1h8v1h1v6h-1v1H5v1H4v1H2V8H1V2h1ZM3 4v1h6V4ZM3 6v1h4V6Z',
    '.nav-ai,.launch-tile[href="#ai"]':'M4 2h1v2h1v1h1v1h2v1H7v1H6v1H5v2H4V9H3V8H2V7H0V6h2V5h1V4h1ZM9 0h1v1h1v1h-1v1H9V2H8V1h1ZM10 8h1v1h1v1h-1v1h-1v-1H9V9h1Z',
    '.nav-stream,.launch-tile[data-stream]':'M2 2h8v1h1v6H1V3h1ZM5 4v4h1V7h2V5H6V4ZM3 10h6v1H3Z',
    '.nav-leaderboard,.launch-tile[href="#leaderboard"]':'M3 1h6v1h3v3h-1v1H9v1H8v1H7v2h2v1H3v-1h2V8H4V7H3V6H1V5H0V2h3ZM1 3v2h2V3ZM9 3v2h2V3ZM4 2v3h1V2Z',
    '.nav-basic,.launch-tile[href="#settings"]':'M5 0h2v2h1V1h2v1h1v2h-1v1h2v2h-2v1h1v2h-1v1H8v-1H7v2H5v-2H4v1H2v-1H1V8h1V7H0V5h2V4H1V2h1V1h2v1h1ZM5 4v1H4v2h1v1h2V7h1V5H7V4Z',
    '.nav-instagram':'M2 1h8v1h1v8h-1v1H2v-1H1V2h1ZM3 2v1H2v6h1v1h6V9h1V3H9V2ZM5 4h2v1h1v2H7v1H5V7H4V5h1ZM5 5v2h2V5ZM8 3h1v1H8Z',
    '.launch-tile[href^="https://sites.google.com"]':'M0 2h2v6h2V5h1V4h2v1h1v3h2V2h2v7h-1v1H8V9H7V7H5v2H4v1H1V9H0Z'
  };
  // The deferred music script creates its buttons after this script runs.
  document.addEventListener('DOMContentLoaded',()=>{
    for (const [selector,path] of Object.entries(glyphs)) {
      document.querySelectorAll(selector).forEach(link=>{
        link.insertAdjacentHTML('afterbegin','<svg class="pixel-glyph" viewBox="0 0 12 12" aria-hidden="true"><path fill-rule="evenodd" d="'+path+'"/></svg>');
      });
    }
  },{once:true});
  document.querySelector('.effect-options').insertAdjacentHTML('afterbegin',
    '<button type="button" data-effect="pixelated" aria-pressed="false"><span class="effect-sample pixelated" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 12 12" fill="currentColor"><path d="'+glyphs['.nav-game,.launch-tile[href="#all"]']+'" fill-rule="evenodd"/></svg></span>Pixelated</button>'+
    '<button type="button" data-effect="aurora" aria-pressed="false"><span class="effect-sample" aria-hidden="true"><svg width="26" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 9Q7 2 12 7T22 5M2 14Q7 7 12 12T22 10M2 19Q7 12 12 17T22 15"/></svg></span>Aurora</button>'+
    '<button type="button" data-effect="ripple" aria-pressed="false"><span class="effect-sample" aria-hidden="true"><svg width="26" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="10"/></svg></span>Ripple</button>');
  const customBackground=document.querySelector('#custom-background');
  const backgrounds = ['midnight','obsidian','slate','mocha','moss','crimson','violet','snow','mustard','custom'];
  const root = document.documentElement;
  const layer = document.querySelector('#snow');
  const warning = document.querySelector('#appearance-notice');
  // Apply the owner's new default once per browser; later choices remain saved.
  const resetKey = key + '.reset';
  const resetVersion = '2026-12-01-holiday-presents';
  function read() {
    try {
      if (localStorage.getItem(resetKey) !== resetVersion) {
        localStorage.setItem(key, JSON.stringify(defaults));
        localStorage.setItem(resetKey, resetVersion);
        return {...defaults};
      }
      const saved = JSON.parse(localStorage.getItem(key) || '{}');
      return {
        customBackground:/^#[0-9a-f]{6}$/i.test(saved?.customBackground)?saved.customBackground.toUpperCase():defaults.customBackground,
        background:backgrounds.includes(saved?.background) ? saved.background : defaults.background,
        accent:saved?.accent==='RAINBOW' ? 'RAINBOW' : /^#[0-9a-f]{6}$/i.test(saved?.accent) ? (saved.accent.toUpperCase()==='#FFAE00'?'#FFDD00':saved.accent.toUpperCase()) : defaults.accent,
        secondaryAccent:/^#[0-9a-f]{6}$/i.test(saved?.secondaryAccent)?saved.secondaryAccent.toUpperCase():defaults.secondaryAccent,
        accentMode:saved?.accent!=='RAINBOW'&&['split','fade'].includes(saved?.accentMode)?saved.accentMode:'single',
        speed:Number.isFinite(saved?.speed) ? Math.max(.25,Math.min(5,saved.speed)) : 1,
        amount:Number.isFinite(saved?.amount) ? Math.max(.25,Math.min(3,saved.amount)) : 1,
        musicSensitivity:Number.isFinite(saved?.musicSensitivity)?Math.max(.25,Math.min(5,saved.musicSensitivity)):1,
        musicPosition:Number.isFinite(saved?.musicPosition)?Math.max(0,Math.min(100,saved.musicPosition)):53,
        effect:saved?.effect==='jellyfish'?'ripple':['pixel-city','pixel-peaks'].includes(saved?.effect)?'pixelated':effects.includes(saved?.effect) ? saved.effect : defaults.effect,
        snow:typeof saved?.snow === 'boolean' ? saved.snow : defaults.snow
      };
    } catch (_) {return {...defaults};}
  }
  let appearance = read();
  const fragment = document.createDocumentFragment();
  for (let i=0;i<240;i++) {
    const flake = document.createElement('span');
    flake.className = 'snowflake';
    const size = i % 9 === 0 ? 7+Math.random()*4 : 1.5+Math.random()*2.5;
    flake.style.cssText = '--x:'+Math.random()*100+'%;--size:'+size+'px;--duration:'+(16+Math.random()*24)+'s;--delay:-'+Math.random()*40+'s;--drift:'+(Math.random()*100-50)+'px;--opacity:'+(0.16+Math.random()*0.38)+';--blur:'+(size>6?2:0.3)+'px';
    fragment.append(flake);
  }
  layer.append(fragment);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let colorTime=0,colorFrame=0,colorLast=0,colorSignature='';
  function currentAccent(){
    if(appearance.accent!=='RAINBOW'){
      if(appearance.accentMode!=='fade'||reducedMotion.matches)return appearance.accent;
      const blend=(1-Math.cos(colorTime/1000*Math.PI/4))/2;
      return '#'+appearance.accent.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-blend)+parseInt(appearance.secondaryAccent.slice(1+i*2,3+i*2),16)*blend).toString(16).padStart(2,'0')).join('');
    }
    if(reducedMotion.matches)return '#3399FF';
    const hue=(210+colorTime/1000*12)%360;
    const channel=n=>{const k=(n+hue/30)%12;return Math.round((.6-.32*Math.max(-1,Math.min(k-3,9-k,1)))*255).toString(16).padStart(2,'0');};
    return '#'+channel(0)+channel(8)+channel(4);
  }
  function paintAccent(accent,updateIcon=false){
    root.style.setProperty('--accent',accent);
    const rgb = accent.slice(1).match(/../g).map(x=>parseInt(x,16));
    root.style.setProperty('--accent-rgb',rgb.join(' '));
    const effectColor=root.dataset.background==='snow' && appearance.effect!=='cherry-blossom' ? '#'+rgb.map(v=>Math.round(v*.5).toString(16).padStart(2,'0')).join('') : accent;
    root.style.setProperty('--effect-color',effectColor);
    root.style.setProperty('--accent-ink',rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>145?'#101014':'#ffffff');
    document.querySelector('meta[name="theme-color"]').content = accent;
    if(updateIcon){
    const favicon = document.querySelector('link[rel="icon"]');
    const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="'+accent+'"/><text x="16" y="23" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="23" fill="'+root.style.getPropertyValue('--accent-ink')+'">W</text></svg>';
    favicon.href = 'data:image/svg+xml,' + encodeURIComponent(icon);
    }
    return effectColor;
  }
  function colorAnimationEnabled(){return (appearance.accent==='RAINBOW'||appearance.accentMode==='fade')&&!reducedMotion.matches&&!document.hidden&&!document.body.classList.contains('playing');}
  function colorTick(now){
    colorFrame=0;if(!colorAnimationEnabled())return;
    colorTime+=Math.min(64,Math.max(0,now-colorLast));colorLast=now;
    const accent=currentAccent(),effectColor=paintAccent(accent);
    window.setBackgroundEffectColor(effectColor);
    colorFrame=requestAnimationFrame(colorTick);
  }
  function syncColorAnimation(){cancelAnimationFrame(colorFrame);colorFrame=0;colorLast=performance.now();if(colorAnimationEnabled())colorFrame=requestAnimationFrame(colorTick);}
  new MutationObserver(syncColorAnimation).observe(document.body,{attributes:true,attributeFilter:['class']});

  function apply(save=false) {
    const signature=[appearance.accent,appearance.secondaryAccent,appearance.accentMode].join('|');
    if(signature!==colorSignature){colorTime=0;colorSignature=signature;}
    root.dataset.accentMode=appearance.accentMode;
    const custom=appearance.background==='custom';
    const hex=appearance.customBackground;
    const [r,g,b]=hex.slice(1).match(/../g).map(pair=>{
      const v=parseInt(pair,16)/255;
      return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
    });
    const luminance=.2126*r+.7152*g+.0722*b;
    const bright=custom&&luminance>.18;
    // Keep light-mode controls while giving Custom its own interface palette.
    root.dataset.background=bright?'snow':appearance.background;
    root.style.setProperty('--custom-bg',hex);
    if(custom)root.dataset.customTheme=bright?'light':luminance<.06?'dark':'mid';
    else delete root.dataset.customTheme;
    customBackground.value=hex;
    document.querySelector('#background-hex').textContent=hex;
    root.dataset.effect = appearance.effect;
    document.querySelector('#music-reactivity-settings').hidden=appearance.effect!=='audio-bars';
    document.querySelector('#music-sensitivity').value=appearance.musicSensitivity;
    document.querySelector('#music-sensitivity-value').textContent=appearance.musicSensitivity+'×';
    document.querySelector('#music-position').value=appearance.musicPosition;
    document.querySelector('#music-position-value').textContent=appearance.musicPosition+'%';
    root.dataset.animateEffects = String(appearance.snow);
    root.style.setProperty('--effect-speed',appearance.speed);
    document.querySelector('#effect-speed').value=appearance.speed;
    document.querySelector('#speed-value').textContent=appearance.speed.toFixed(2).replace(/0+$/,'').replace(/\.$/,'')+'×';
    const accent=currentAccent(),effectColor=paintAccent(accent,true);
    document.querySelector('#effect-amount').value=appearance.amount;
    document.querySelector('#amount-value').textContent=Number(appearance.amount.toFixed(2))+'×';
    Array.from(layer.children).forEach((flake,i)=>{flake.hidden=i>=Math.round(80*appearance.amount);});
    document.querySelectorAll('button[data-background]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.background===appearance.background)));
    document.querySelectorAll('[data-accent]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.accent.toUpperCase()===appearance.accent)));
    document.querySelector('#custom-accent').value = appearance.accent==='RAINBOW'?accent:appearance.accent;
    document.querySelector('#accent-mode').value=appearance.accentMode;
    syncColorModeMenu();
    document.querySelector('#secondary-accent-controls').hidden=appearance.accentMode==='single';
    document.querySelector('#secondary-accent').value=appearance.secondaryAccent;
    document.querySelector('#secondary-accent-value').textContent=appearance.secondaryAccent;
    document.querySelectorAll('[data-secondary-accent]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.secondaryAccent===appearance.secondaryAccent)));
    const secondaryEffectColor=root.dataset.background==='snow'&&appearance.effect!=='cherry-blossom'?'#'+appearance.secondaryAccent.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*.5).toString(16).padStart(2,'0')).join(''):appearance.secondaryAccent;
    root.style.setProperty('--effect-secondary',secondaryEffectColor);
    document.querySelector('#accent-value').textContent = appearance.accent==='RAINBOW'?'Rainbow':appearance.accent;
    document.querySelector('#snow-enabled').checked = appearance.snow;
    layer.hidden = appearance.effect !== 'snow';
    layer.classList.toggle('still',!appearance.snow);
    document.querySelectorAll('button[data-effect]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.effect===appearance.effect)));
    window.setBackgroundEffect({...appearance,background:root.dataset.background,accent,effectColor,secondaryEffectColor});
    syncColorAnimation();
    window.dispatchEvent(new Event('bww:appearance'));
    if(save) {
      try {localStorage.setItem(key,JSON.stringify(appearance));warning.hidden=true;}
      catch (_) {warning.hidden=false;}
    }
  }
  document.querySelectorAll('button[data-background]').forEach(button=>button.addEventListener('click',()=>{appearance.background=button.dataset.background;apply(true);if(appearance.background==='custom')customBackground.click();}));
  document.querySelectorAll('button[data-effect]').forEach(button=>button.addEventListener('click',()=>{appearance.effect=button.dataset.effect;apply(true);}));
  customBackground.addEventListener('input',()=>{
    appearance.background='custom';
    appearance.customBackground=customBackground.value.toUpperCase();
    apply(true);
  });
  document.querySelectorAll('[data-accent]').forEach(button=>button.addEventListener('click',()=>{appearance.accent=button.dataset.accent.toUpperCase();if(appearance.accent==='RAINBOW')appearance.accentMode='single';apply(true);}));
  const modeSelect=document.querySelector('#accent-mode'),modeTrigger=document.querySelector('#accent-mode-trigger'),modeMenu=document.querySelector('#accent-mode-menu'),modeWrap=modeTrigger.parentElement;
  const modeOptions=[...modeMenu.querySelectorAll('[data-color-mode]')];
  function syncColorModeMenu(){document.querySelector('#accent-mode-value').textContent=modeSelect.selectedOptions[0].textContent;modeOptions.forEach(o=>o.setAttribute('aria-selected',String(o.dataset.colorMode===modeSelect.value)));}
  function closeColorMode(focus=false){modeMenu.hidden=true;modeTrigger.setAttribute('aria-expanded','false');if(focus)modeTrigger.focus();}
  function openColorMode(){modeMenu.hidden=false;modeTrigger.setAttribute('aria-expanded','true');modeOptions.find(o=>o.dataset.colorMode===modeSelect.value).focus();}
  modeTrigger.addEventListener('click',()=>modeMenu.hidden?openColorMode():closeColorMode());
  modeTrigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openColorMode();}});
  modeOptions.forEach(o=>o.addEventListener('click',()=>{modeSelect.value=o.dataset.colorMode;modeSelect.dispatchEvent(new Event('change',{bubbles:true}));closeColorMode(true);}));
  modeMenu.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeColorMode(true);}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const i=modeOptions.indexOf(document.activeElement);modeOptions[e.key==='Home'?0:e.key==='End'?modeOptions.length-1:(i+(e.key==='ArrowDown'?1:-1)+modeOptions.length)%modeOptions.length].focus();}});
  modeWrap.addEventListener('focusout',e=>{if(!modeWrap.contains(e.relatedTarget))closeColorMode();});document.addEventListener('click',e=>{if(!modeWrap.contains(e.target))closeColorMode();});window.addEventListener('hashchange',()=>closeColorMode());
  const secondOptions=document.querySelector('#secondary-accent-options');
  document.querySelectorAll('[data-accent]:not([data-accent="RAINBOW"])').forEach(original=>{const button=original.cloneNode(true);button.dataset.secondaryAccent=button.dataset.accent;delete button.dataset.accent;button.setAttribute('aria-label',original.getAttribute('aria-label').replace('accent','second accent'));button.addEventListener('click',()=>{appearance.secondaryAccent=button.dataset.secondaryAccent;apply(true);});secondOptions.append(button);});
  document.querySelector('#secondary-accent').addEventListener('input',e=>{appearance.secondaryAccent=e.target.value.toUpperCase();apply(true);});
  document.querySelector('#accent-mode').addEventListener('change',e=>{appearance.accentMode=e.target.value;if(appearance.accentMode!=='single'&&appearance.accent==='RAINBOW')appearance.accent='#3399FF';apply(true);});
  reducedMotion.addEventListener('change',()=>apply());
  document.querySelector('#custom-accent').addEventListener('input',event=>{appearance.accent=event.target.value.toUpperCase();apply(true);});
  document.querySelector('#music-sensitivity').addEventListener('input',event=>{appearance.musicSensitivity=Number(event.target.value);apply(true);});
  document.querySelector('#music-position').addEventListener('input',event=>{appearance.musicPosition=Number(event.target.value);apply(true);});
  document.querySelector('#effect-speed').addEventListener('input',event=>{appearance.speed=Number(event.target.value);apply(true);});
  document.querySelector('#effect-amount').addEventListener('input',event=>{appearance.amount=Number(event.target.value);apply(true);});
  document.querySelector('#snow-enabled').addEventListener('change',event=>{appearance.snow=event.target.checked;apply(true);});
  document.querySelector('#reset-appearance').addEventListener('click',()=>{appearance={...defaults};apply(true);});
  window.addEventListener('storage',event=>{if(event.key===key || event.key===null){appearance=read();apply();}});
  document.addEventListener('visibilitychange',()=>{layer.classList.toggle('paused',document.hidden);syncColorAnimation();});
  apply();
})();
