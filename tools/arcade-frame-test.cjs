// Local only: intercept every request, including the account API. No production writes.
const {chromium}=require('../krillion-service/node_modules/playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../.wrangler/pages-static');
const user={id:'qa',username:'QA',playSeconds:0,bio:''};
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  const page=await browser.newPage(),posts=[];
  page.setDefaultTimeout(10000);
  await page.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url());
   if(url.hostname==='bens-wacky-accounts.mr-ellis1009.workers.dev'){
    const headers={'Access-Control-Allow-Origin':'http://localhost','Access-Control-Allow-Credentials':'true','Access-Control-Allow-Headers':'content-type,x-wacky-client','Access-Control-Allow-Methods':'GET,POST,OPTIONS'};
    if(request.method()==='OPTIONS') return route.fulfill({status:204,headers});
    if(url.pathname==='/arcade/score')posts.push(request.postDataJSON());
    return route.fulfill({headers,json:{user,improved:true,users:[],top:[],tracks:[]}});
   }
   if(url.hostname!=='localhost')return route.abort();
   if(request.resourceType()==='document'&&url.pathname.startsWith('/library/'))return route.fulfill({contentType:'text/html',body:'<body>Game test</body>'});
   const file=path.resolve(root,url.pathname.slice(1)||'index.html');
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.abort();
   return route.fulfill({path:file});
  });
  await page.goto('http://localhost/#all',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.WackyAccount?.user?.id==='qa');
  for(const game of ['slope','reincarnage']){
   await page.locator('[data-game="'+game+'"]').click();
   const frame=page.frameLocator('#game-stage iframe');
   await frame.getByText('Game test').waitFor();
   assert.equal(await page.getByText('Submit score',{exact:true}).count(),0);
   await frame.locator('body').evaluate((_,game)=>{
    for(const score of [0,13,13,11])parent.postMessage({type:'bww:arcade-score',game,score},location.origin);
   },game);
   await page.waitForTimeout(500);
   assert.deepEqual(posts.splice(0),[{game,score:13}]);
   console.log('PASS signed-in iframe to intercepted score request:',game);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.WackyAccount?.user?.id==='qa');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
