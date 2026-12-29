'use strict';
const games = window.WACKY_GAMES || [];
const byId = new Map(games.map(game => [game.id, game]));
const grid = document.querySelector('#game-grid');
const search = document.querySelector('#search');
const player = document.querySelector('#player');
const stage = document.querySelector('#game-stage');
const amongUsNotice = document.querySelector('#among-us-notice');
document.querySelector('#dismiss-among-us-notice').addEventListener('click', () => {
  amongUsNotice.hidden = true;
  stage.querySelector('iframe')?.focus();
});
const status = document.querySelector('#player-status');
const fullscreen = document.querySelector('#fullscreen');
const favoriteButton = document.querySelector('#favorite');
const downloadButton = document.querySelector('#download-game');
downloadButton.addEventListener('click', async () => {
  const game = currentGame;
  if (!window.WackyDownloads.eligible(game)) return;
  downloadButton.disabled = true;
  try { await window.WackyDownloads.download(game); }
  catch (error) { if (currentGame === game) {status.textContent = error.message;status.hidden = false;} }
  finally { downloadButton.disabled = false; }
});
const hidePlayerBar = document.querySelector('#hide-player-bar');
const showPlayerBar = document.querySelector('#show-player-bar');
function setPlayerBarHidden(hidden, moveFocus=false) {
  document.querySelector('#player-toolbar').hidden=hidden;
  showPlayerBar.hidden=!hidden;
  hidePlayerBar.setAttribute('aria-expanded',String(!hidden));
  showPlayerBar.setAttribute('aria-expanded',String(!hidden));
  if(moveFocus)(hidden?showPlayerBar:hidePlayerBar).focus({preventScroll:true});
}
hidePlayerBar.addEventListener('click',()=>setPlayerBarHidden(true,true));
showPlayerBar.addEventListener('click',()=>setPlayerBarHidden(false,true));
const storageNotice = document.querySelector('#storage-notice');
const keys = {favorites:'bens-wacky-world.favorites.v1', recents:'bens-wacky-world.recents.v1'};
let currentGame = null, lastId = null, loadTimer, savedScroll = 0;
let imageMap = {};
let view = 'home';
let lastLaunch=null;
let gameSort='popular';try{const saved=localStorage.getItem('bens-wacky-world.game-sort');gameSort=['az','popular'].includes(saved)?saved:'popular';}catch(_){}
document.querySelector('#game-sort').value=gameSort;

function storageWarning() {
  storageNotice.hidden = false;
  document.querySelector('#player-storage-notice').hidden = false;
}
function readList(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return [];
    const value = JSON.parse(raw);
    if (!Array.isArray(value)) throw new Error('Invalid saved list');
    return [...new Set(value.filter(id => typeof id === 'string' && byId.has(id)))];
  } catch (_) { storageWarning(); return []; }
}
let favorites = new Set(readList(keys.favorites));
let recents = readList(keys.recents);
function saveList(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list)); }
  catch (_) { storageWarning(); }
}
function normalize(text) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

const searchTitles=new Map(games.map(game=>[game.id,normalize(game.title)]));
let randomArtTimer,randomArtObserver;
const randomMotion=matchMedia('(prefers-reduced-motion: reduce)');
function makeRandomCard(){
 const card=document.createElement('button');
 card.type='button';card.className='game-card random-card';card.setAttribute('aria-label','Play a random game');
 const img=document.createElement('img');img.alt='';img.decoding='async';
 const label=document.createElement('span');label.textContent='Random game';
 card.append(img,label);
 const art=games.map(g=>imageMap[g.id]).filter(p=>typeof p==='string'&&p.startsWith('images/')&&!p.includes('..')).slice(0,8);
 let visible=false;randomArtObserver=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;});randomArtObserver.observe(card);
 let previous=-1;
 function changeArt(){
  if(!art.length)return;
  let n=Math.floor(Math.random()*art.length);
  if(art.length>1&&n===previous)n=(n+1)%art.length;
  previous=n;img.src=art[n];card.classList.add('has-artwork');
 }
 img.addEventListener('error',()=>{card.classList.remove('has-artwork');img.hidden=true;});
 img.addEventListener('load',()=>{img.hidden=false;});
 changeArt();
 randomArtTimer=setInterval(()=>{
  if(visible&&!document.hidden&&!document.body.classList.contains('playing')&&!randomMotion.matches&&!navigator.connection?.saveData&&card.isConnected)changeArt();
 },1800);
 card.addEventListener('click',()=>openGame(games[Math.floor(Math.random()*games.length)]));
 return card;
}


function render() {
  clearInterval(randomArtTimer);randomArtObserver?.disconnect();
  if(view==='progression'){document.title=(location.hash==='#quests'?'Quests':'Career')+' | Wacky World';return;}
  if(view==='leaderboard'){document.title="Leaderboard | Ben's Wacky World";return;}
  if (view === "ai") {document.title="AI | Ben\'s Wacky World";return;}
  if (view === "messages") {document.title = "Chat | Ben\'s Wacky World"; return;}
  if (view === "home") {document.title = "Ben's Wacky World"; return;}
  if (view === "settings") {document.title = "Settings | Ben's Wacky World"; return;}
  const query = normalize(search.value);
  const pool = view === 'online' ? games.filter(game=>game.online) : view === 'new' ? games.filter(game=>game.collection==='new') : view === 'recents' ? recents.map(id => byId.get(id)).filter(Boolean)
    : view === 'favorites' ? games.filter(game => favorites.has(game.id)) : games;
  const matches = pool.filter(game => searchTitles.get(game.id).includes(query));
  const popularity=window.WackyPopularity;
  const popularSort=gameSort==='popular';
  const featured = weeklyPick();
  matches.sort((a,b)=>
    (view==='all' && !query ? Number(b===featured)-Number(a===featured) : 0) ||
    (view==='all' ? Number(Boolean(b.pinned))-Number(Boolean(a.pinned)) : 0) ||
    (popularSort && popularity.hasScores ? popularity.score(b.id)-popularity.score(a.id) : 0) ||
    (gameSort==='az'||popularSort ? a.title.localeCompare(b.title,undefined,{sensitivity:'base',numeric:true}) : 0));
  const popularityNote=document.querySelector('#popularity-note');
  popularityNote.hidden=!popularSort||popularity.state==='ready';
  popularityNote.textContent=popularity.state==='error' ?
    (popularity.hasScores?'Rankings could not refresh. Showing the last available ranking.':'Rankings are temporarily unavailable. Showing A–Z order.') :
    popularity.state!=='ready' ? 'Loading site-wide rankings…' :
    '';
  const fragment = document.createDocumentFragment();
  if(view==='all'&&!query&&games.length)fragment.append(makeRandomCard());
  for (const game of matches) {
    const card = document.createElement('button');
    card.type = 'button'; card.className = 'game-card'; card.dataset.game = game.id;
    card.setAttribute('aria-label', 'Play ' + game.title + (game===featured ? ' - Game of the Week' : ''));
    if (game===featured) {
      card.classList.add('weekly-game');
      const badge = document.createElement('small');
      badge.textContent='Game of the Week · +50 XP';badge.title='Play while signed in for 50 bonus XP once a day';
      card.append(badge);
    }
    const artwork = imageMap[game.id];
    if (typeof artwork === 'string' && artwork.startsWith('images/') && !artwork.includes('..')) {
      const img = document.createElement('img');
      img.src = artwork; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      card.classList.add('has-artwork');
      img.addEventListener('error', () => {img.remove();card.classList.remove('has-artwork');}, {once:true});
      card.append(img);
    }
    const label = document.createElement('span'); label.textContent = game.title; card.append(label);
    card.addEventListener('click', () => openGame(game));
    fragment.append(card);
  }
  grid.replaceChildren(fragment);
  const empty = document.querySelector('#empty');
  empty.hidden = matches.length > 0;
  empty.textContent = query ? 'No games found. Try another name.'
    : (view === 'favorites') ? 'No favorites yet. Open an item and select Favorite.'
    : (view === 'recents') ? 'No recent items yet. Open one to get started.'
    : 'No games available.';
  document.querySelector('#result-count').textContent = matches.length + ' games';
  const title = view === 'online' ? 'Online games' : view === 'new' ? 'New games' : view === 'all' ? 'All games' : view === 'favorites' ? 'Favorites' : 'Recents';
  grid.setAttribute('aria-label', title);
  document.querySelector('#page-title').textContent = title;
  document.title = title + ' | Wacky Games';
  document.querySelectorAll('[data-view]').forEach(link => {
    if (link.dataset.view === view) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
}
function updateFavorite() {
  const active = currentGame && favorites.has(currentGame.id);
  favoriteButton.setAttribute('aria-label', active ? 'Remove from favorites' : 'Add to favorites');
  favoriteButton.setAttribute('aria-pressed', String(Boolean(active)));
  favoriteButton.title = active ? 'Remove from favorites' : 'Add to favorites';
}
// Remove detached website badges without changing game UI or embedded canvas artwork.
function cleanGameOverlays(frame){
 try{const doc=frame.contentDocument;if(!doc)return;const selector='.noah-wmk,#bww-download-watermark,#watermark,.watermark';
  const clean=()=>doc.querySelectorAll(selector).forEach(node=>node.remove());clean();
  const observer=new MutationObserver(clean);observer.observe(doc.documentElement,{childList:true,subtree:true});
  frame.contentWindow.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 }catch{/* Cross-origin games manage their own presentation. */}
}
function loadGame() {
  clearTimeout(loadTimer); status.hidden = true;
  if(currentGame.openInNewTab){
    const panel=document.createElement('div');panel.style.cssText='display:grid;place-content:center;gap:18px;text-align:center;padding:32px;height:100%;box-sizing:border-box';
    const note=document.createElement('p');note.textContent=currentGame.title+' needs its own tab to run. Your Wacky World tab will stay open.';
    const link=document.createElement('a');link.href=currentGame.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Play '+currentGame.title;link.style.cssText='color:var(--accent);font-size:20px;font-weight:700';
    panel.append(note,link);stage.replaceChildren(panel);link.focus();return;
  }
  const frame = document.createElement('iframe');
  frame.title = currentGame.title;
  frame.allow = 'autoplay; fullscreen; gamepad; clipboard-write';
  frame.allowFullscreen = true;
  const sandbox = 'allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-downloads';
  // Stream Hub's Open Link and Open Folder actions launch external tabs.
  frame.setAttribute('sandbox', sandbox + (currentGame.kind === 'stream' ? ' allow-popups allow-popups-to-escape-sandbox' : ''));
  const gameURL=new URL(currentGame.url,location.href);
  if(currentGame.id==='pokemonshowdown')gameURL.searchParams.set('launch',Date.now().toString());
  frame.src = gameURL.href;
  frame.addEventListener('load', () => {cleanGameOverlays(frame);clearTimeout(loadTimer);status.hidden = true;sendBattleTheme();frame.focus();});
  frame.addEventListener('error', () => {
    clearTimeout(loadTimer);
    status.textContent = 'This content could not load. Try Reload, or close it and choose another game.';
    status.hidden = false;
  });
  stage.replaceChildren(frame);
  loadTimer = setTimeout(() => {
    status.textContent = 'Still loading. Some games download extra content and need an internet connection. You can reload or close this game.';
    status.hidden = false;
  },30000);
}
const battleOrigin = 'https://bens-pokemon.129-146-183-45.sslip.io';
function sendBattleTheme() {
  const frame = stage.querySelector('iframe');
  if (currentGame?.id !== 'pokemonshowdown' || !frame || new URL(frame.src).origin !== battleOrigin) return;
  frame.contentWindow.postMessage({type:'bww:theme',accent:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),background:document.documentElement.dataset.background},battleOrigin);
}
window.addEventListener('bww:appearance',sendBattleTheme);
window.addEventListener('message',event=>{
  if(event.origin===battleOrigin && event.source===stage.querySelector('iframe')?.contentWindow && event.data?.type==='bww:theme-ready') sendBattleTheme();
});
const alternateServers={
 'pokerogue':['https://pokerogue-tuon.onrender.com/','https://pokerogue-mxyt.onrender.com/'],
 'stream-hub':['https://stream-hub-pydm.onrender.com/','https://stream-hub-zuaa.onrender.com/']
};
const serverPicker=document.querySelector('#server-picker');
function openGame(game) {
 const urls=alternateServers[game.id];
 if(!urls){launchGame(game);return;}
 const opener=document.activeElement;
 document.querySelector('#server-heading').textContent=game.title;
 const choices=document.querySelector('#server-choices');
 choices.replaceChildren();
 urls.forEach((url,index)=>{
  const button=document.createElement('button');button.type='button';button.className='server-choice';
  const title=document.createElement('strong');title.textContent='Server '+(index+1);
  const detail=document.createElement('span');detail.textContent=index===0?'Original server':'Alternate server';
  button.append(title,detail);
  button.addEventListener('click',()=>{serverPicker.close();launchGame({...game,url},opener);});
  choices.append(button);
 });
 serverPicker.showModal();
}
document.querySelector('#server-cancel').addEventListener('click',()=>serverPicker.close());
function launchGame(game,opener=document.activeElement) {
  if(game.id==='pokemonshowdown'&&!window.WackyAccount?.user){window.WackyAccount.open();return;}
  amongUsNotice.hidden = game.id !== 'amongus';
  setPlayerBarHidden(false);
  hidePlayerBar.hidden=false;
  lastLaunch=opener;
  currentGame = game; lastId = game.id; savedScroll = window.scrollY;
  favoriteButton.hidden = game.kind === 'stream';
  document.querySelector('#report-game').hidden = game.kind === 'stream';
  downloadButton.hidden = !window.WackyDownloads.eligible(game);
  if (game.kind !== 'stream') {
    recents = [game.id,...recents.filter(id => id !== game.id)];
    saveList(keys.recents,recents);
    void window.WackyPopularity.track(game);
  }
  document.querySelector('#game-title').textContent = game.title;
  updateFavorite();
  document.body.classList.add('playing'); player.showModal(); loadGame();
  window.dispatchEvent(new CustomEvent('wacky-game-change',{detail:{id:game.id,playing:true,isGame:game.kind!=='stream'}}));
}
async function closeGame() {
  window.dispatchEvent(new CustomEvent('wacky-game-change',{detail:{playing:false}}));
  clearTimeout(loadTimer);
  if (document.fullscreenElement) {try {await document.exitFullscreen();} catch (_) {}}
  stage.replaceChildren(); player.close(); currentGame = null;
  document.body.classList.remove('playing');
  render();
  window.scrollTo({top:savedScroll,behavior:'instant'});
  const card = [...grid.children].find(card => card.dataset.game === lastId);
  (lastLaunch?.isConnected?lastLaunch:card || document.querySelector('[data-view][aria-current="page"]') || document.querySelector('.nav-home')).focus({preventScroll:true});
}
const newGamesSeenKey='bens-wacky-world.new-games-seen.v1';
const newGamesVersion=games.filter(g=>g.collection==='new').map(g=>g.id+'@'+g.url).sort().join('|');
let newGamesSeen='';
try{newGamesSeen=localStorage.getItem(newGamesSeenKey)||'';}catch(_){}
function updateNewGamesBadge(markSeen=false){
 if(markSeen&&newGamesVersion){newGamesSeen=newGamesVersion;try{localStorage.setItem(newGamesSeenKey,newGamesSeen);}catch(_){}}
 const unread=Boolean(newGamesVersion&&newGamesSeen!==newGamesVersion),link=document.querySelector('[data-new-collection]');
 document.querySelector('#new-games-badge').hidden=!unread;
 link.setAttribute('aria-label',unread?'New — new games available':'New');
 link.title=unread?'New games available':'New games';
}
window.addEventListener('storage',event=>{if(event.key===newGamesSeenKey||event.key===null){newGamesSeen=event.newValue||'';updateNewGamesBadge(view==='new');}});
function applyRoute() {
  let hash = location.hash.slice(1);
  if(hash==='career'||hash==='progression'){hash='progression';history.replaceState(null,'','#career');}
  if(hash==='quests')hash='progression';
  const openAccount=hash==='account';if(openAccount||hash==='request'){hash='home';history.replaceState(null,'','#home');}
  if(['apps','app-favorites','app-recents','chat'].includes(hash)){hash='messages';history.replaceState(null,'','#messages');}
  view = ['all','online','new','favorites','recents','settings','progression','leaderboard','messages','ai'].includes(hash) ? hash : 'home';
  updateNewGamesBadge(view==='new');
  const settingsOpen = view === 'settings';
  document.querySelector('#progression-panel').hidden=view!=='progression';
  if(view==='progression')window.dispatchEvent(new Event('wacky-progression-open'));
  window.showAccountPages(view);
  window.showMessages(view === 'messages');
  window.showAI(view === 'ai');
  document.querySelector('.collection-nav').hidden = false;
  const routes=['all','favorites','recents'];
  document.querySelectorAll('[data-view]:not([data-new-collection]):not([data-online-collection])').forEach((link,i)=>{link.dataset.view=routes[i];link.href='#'+routes[i];});
  document.querySelector('[data-new-collection]').hidden=false;
  document.querySelector('[data-online-collection]').hidden=false;
  document.querySelector('.collection-nav').setAttribute('aria-label','Game collections');
  document.querySelector('#sort-wrap').hidden=false;
  search.placeholder = 'Search games…';
  document.querySelector('.search-wrap .sr-only').textContent = 'Search games';
  document.querySelector('#catalog').hidden = settingsOpen || view === 'progression' || view === 'home' || view === 'leaderboard' || view === 'messages' || view === 'ai';
  document.querySelector('#home-panel').hidden = view !== 'home';
  if (view === 'home') window.startHomeTitle();
  document.querySelector('#settings-panel').hidden = !settingsOpen;
  document.querySelector('.nav-basic').toggleAttribute('data-active', settingsOpen);
  for (const [selector, active] of [['.nav-home', view === 'home'], ['.nav-settings', view==='progression'&&location.hash!=='#quests'], ['.nav-quests',location.hash==='#quests'], ['.nav-game', view!=='progression' && !settingsOpen && view !== 'home' && view !== 'leaderboard' && view !== 'messages' && view !== 'ai'], ['.nav-basic', settingsOpen], ['.nav-leaderboard', view === 'leaderboard'], ['.nav-messages', view === 'messages'], ['.nav-ai', view === 'ai']]) {
    const button = document.querySelector(selector);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  search.value = '';
  if(gameSort==='popular')void window.WackyPopularity.refresh();
  render(); window.scrollTo({top:0,behavior:'instant'});if(openAccount)window.WackyAccount.open();
}
let searchTimer;search.addEventListener('input',()=>{clearTimeout(searchTimer);searchTimer=setTimeout(render,100);});
document.querySelector('.nav-game').addEventListener('click', () => {
  if (location.hash !== '#all') location.hash = 'all';
  else {search.value = '';render();window.scrollTo({top:0,behavior:'instant'});}
});
favoriteButton.addEventListener('click', () => {
  if (!currentGame || currentGame.kind==='stream') return;
  const list=favorites;
  if(list.has(currentGame.id))list.delete(currentGame.id);else list.add(currentGame.id);
  saveList(keys.favorites,[...list]);updateFavorite();
});
document.querySelector('#game-sort').addEventListener('change',event=>{
 gameSort=event.target.value;if(gameSort==='popular')void window.WackyPopularity.refresh();try{localStorage.setItem('bens-wacky-world.game-sort',gameSort);}catch(_){}
 render();
});
document.querySelectorAll('[data-stream]').forEach(button=>button.addEventListener('click',()=>{
 openGame({id:'stream-hub',title:'Stream Hub',kind:'stream',url:'https://stream-hub-pydm.onrender.com/'});
}));

document.querySelector('#reload').addEventListener('click', () => {if(currentGame) loadGame();});
document.querySelector('#close').addEventListener('click',closeGame);
player.addEventListener('cancel',event => {event.preventDefault();closeGame();});
fullscreen.addEventListener('click',async () => {
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else {
      const frame = stage.querySelector('iframe');
      if (frame) await frame.requestFullscreen();
    }
  } catch (_) {
    status.textContent = 'Fullscreen is unavailable in this browser view. Open the site in your desktop browser and try again.';
    status.hidden = false;
  }
});
document.addEventListener('fullscreenchange', () => {const label = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; fullscreen.title = label; fullscreen.setAttribute('aria-label', label);});
window.addEventListener('hashchange',applyRoute);
window.addEventListener('storage', event => {
  if(event.key === null || Object.values(keys).includes(event.key)) {
    favorites = new Set(readList(keys.favorites)); recents = readList(keys.recents);
    render(); updateFavorite();
  }
});
window.addEventListener('popularitychange',()=>{if(gameSort==='popular')render();});
applyRoute();
// Monday midnight in Arizona (UTC-7 year-round). The launch week starts with Slope.
function featuredGameAt(now, catalog) {
  const week = Math.floor((now - Date.UTC(2026, 11, 28, 7)) / 604800000);
  const pool = catalog.filter(g => g.id && g.url && g.title);
  if (!pool.length) return null;
  // Stable shuffle, independent of the order in the Games tab.
  function order(id) {
    let hash = 2166136261;
    for (const c of id) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    return hash >>> 0;
  }
  pool.sort((a,b) => order(a.id) - order(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const start = Math.max(0, pool.findIndex(g => g.id === 'slope'));
  return pool[(start + Math.max(0, week)) % pool.length];
}


function weeklyPick() {
  const ranked = new Set();
  for (const tab of document.querySelectorAll('.leaderboard-tabs [data-ranking]')) {
    const mode = tab.dataset.ranking;
    if (mode !== 'playtime' && mode !== 'xp') ranked.add(mode === 'showdown' ? 'pokemonshowdown' : mode);
  }
  return featuredGameAt(Date.now(), games.filter(g => ranked.has(g.id)));
}
let lastWeeklyPick = weeklyPick();
function refreshWeeklyPick() {
  const next = weeklyPick();
  if (next !== lastWeeklyPick) {
    lastWeeklyPick = next;
    render();
  }
}
document.addEventListener('visibilitychange', refreshWeeklyPick);
setInterval(refreshWeeklyPick, 60000);

fetch('./game-images.json?v=20261116-phone-art').then(response => {
  if(!response.ok) throw new Error('Image map unavailable');
  return response.json();
}).then(map => {
  if(map && typeof map === 'object' && !Array.isArray(map)) {imageMap = map; render();}
}).catch(() => { /* Artwork is optional; blank cards remain usable. */ });

window.WackyBattleGame={open(){const game=games.find(g=>g.id==='pokemonshowdown');if(game)openGame(game);},close:closeGame};

window.WackyPolyGame={watch(id){if(!Number.isSafeInteger(id)||id<1)return;const game=games.find(g=>g.id==='polytrack');if(game){const url=new URL(game.url,document.baseURI);url.searchParams.set('bwwReplay',id);openGame({...game,url:url.href});}}};

document.querySelector('.nav-instagram').addEventListener('click',event=>{event.preventDefault();document.querySelector('#instagram-dialog').showModal();});

// Keep site navigation in the current tab while preserving text-editing menus.
document.addEventListener("contextmenu",event=>{if(!event.target.closest("input,textarea,[contenteditable=true]"))event.preventDefault();});

// Capture the selected game so a report cannot switch targets while open.
const reportDialog=document.querySelector('#game-report-dialog');let reportedGame=null,reportBusy=false;
document.querySelector('#report-game').addEventListener('click',()=>{if(!currentGame||currentGame.kind==='stream')return;if(!window.WackyAccount.user){window.WackyAccount.open();return;}reportedGame=currentGame;document.querySelector('#game-report-form').reset();document.querySelector('#game-report-status').textContent='';document.querySelector('#game-report-name').textContent=reportedGame.title;reportDialog.showModal();});
document.querySelector('#game-report-close').addEventListener('click',()=>{if(!reportBusy)reportDialog.close();});reportDialog.addEventListener('cancel',e=>{if(reportBusy)e.preventDefault();});
document.querySelector('#game-report-form').addEventListener('submit',async e=>{e.preventDefault();if(reportBusy||!reportedGame)return;reportBusy=true;const button=e.currentTarget.querySelector('[type=submit]');button.disabled=true;try{await window.WackyAccount.api('/game-reports',{method:'POST',data:{gameId:reportedGame.id,kind:document.querySelector('#game-report-kind').value,note:document.querySelector('#game-report-note').value.trim()}});document.querySelector('#game-report-status').textContent='Report saved. Thanks for helping us fix it.';document.querySelector('#game-report-close').textContent='Close';}catch(error){document.querySelector('#game-report-status').textContent=error.message;button.disabled=false;}finally{reportBusy=false;}});
reportDialog.addEventListener('close',()=>{document.querySelector('#game-report-form [type=submit]').disabled=false;document.querySelector('#game-report-close').textContent='Cancel';});
