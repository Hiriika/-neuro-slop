const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:810},offline:true}),errors=[];
  p.on('pageerror',e=>{errors.push(e);console.error(String(e.stack).slice(0,1700))});
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,1600))}});
  const shot=async n=>{await p.waitForTimeout(170);await p.screenshot({path:path.join(process.env.TEMP,'apex67-'+n+'.jpg'),quality:92});console.log('OK',n)};
  const click=async selector=>p.click(selector,{timeout:7500});
  await p.goto(require('node:url').pathToFileURL(path.resolve(__dirname,'APEX 67.html')).href);
  await click('[data-tab=garage]');await p.waitForFunction(()=>state==='garage');
  await click('#inside');await shot('inside');
  await p.mouse.move(900,345);await p.mouse.down();await p.mouse.move(490,515);await p.mouse.up();await shot('side');
  await click('#inside');await click('#upgrade');await shot('tune');
  await click('#options button:nth-child(9)');await click('#buy');
  assert.equal(await p.evaluate(()=>cfg.credits),1600);
  await click('[data-part=wing]');await click('#options button:last-child');
  assert(await p.isDisabled('#buy'));
  await click('#admin');await click('#buy');await shot('wing');
  for(const key of ['skirt','rims','bumper','livery','diffuser']){
   await click('[data-part='+key+']');await click('#options button:last-child');await click('#buy');
  }
  await click('#categories button:last-child');
  for(const key of ['gearbox','turbo','tyres','n2o','engine']){
   await click('[data-part='+key+']');await click('#options button:last-child');await click('#buy');
  }
  await shot('engine');await click('#leaveShop');await shot('build');
  await p.reload();assert(await p.evaluate(()=>!admin&&spec(0).max>90&&cfg.credits===1600&&installed().bumper===3));
  await shot('main-tuned');await click('#play');await p.waitForFunction(()=>state==='racing');
  await p.evaluate(()=>{state='test';session.t=12;session.player.v=58});
  async function pose(kind,cam=0){
   await p.evaluate(([kind,cam])=>{
    const r=session,tr=r.track,c=r.player,f=tr.forks[0],mid=(f.start+f.end)/2;
    cfg.cam=cam;Object.assign(c,{f:null,d:0,h:0,trick:null,air:false,s:f.start-68});
    if(kind==='split')c.s=f.start+27;
    if(kind==='under'||kind==='low'){c.s=mid-(kind==='under'?49:102);c.f=f}
    if(kind==='high')c.s=mid-62;
    if(kind==='jump'){
     c.s=tr.ramps[0].s-5;keys.add('KeyW');r.stunt('KeyZ');
     for(let i=0;i<38;i++)r.step(1/120);
    }
    if(kind==='inside'||kind==='obstacle')c.s=tr.obstacles[1].s-24;
    hud(r);render.race(r,.02);
   },[kind,cam]);await shot(kind);
  }
  for(let n of ['fork','split','low','under','high','obstacle','jump'])await pose(n);
  assert(await p.evaluate(()=>session.player.trick?.axis==='z'));
  await p.evaluate(()=>{for(let i=0;i<182;i++)session.step(1/120)});
  console.log('After landing',await p.evaluate(()=>[session.tricks,session.points]));
  await pose('inside',1);
  await p.evaluate(()=>{const r=session;r.player.s=r.track.len*2-.005;r.step(1/120);finish(r)});
  await shot('reward');
  assert(await p.evaluate(()=>cfg.credits>1600));
  assert.equal(errors.length,0);
 }finally{await browser.close()}
})();
