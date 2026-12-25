const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const {spawn}=require('node:child_process');
const wait=t=>new Promise(r=>setTimeout(r,t));
const monitor=spawn(path.resolve(__dirname,'APEX 67.exe'),['--test'],{windowsHide:true});
const host=spawn(path.resolve(__dirname,'APEX 67 Server.exe'),['--test'],{windowsHide:true});
host.stdout.on('data',d=>console.log(d.toString()));host.stderr.on('data',d=>console.log(d.toString()));
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
 const errors=[];
 const shot=(p,n)=>p.screenshot({path:path.join(process.env.TEMP,'apex67-'+n+'.jpg'),quality:95});
 const create=async n=>{
  const p=await b.newPage({viewport:{width:1024,height:576}});
  p.on('pageerror',e=>{errors.push(e);console.log(String(e.stack).slice(0,320))});
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,220))});
  await p.goto(require('url').pathToFileURL(path.resolve(__dirname,'APEX 67.html')).href+(n===1?'#host':'#monitor'));
  await p.evaluate(n=>{cfg.nick='Пилот '+n;cfg.quality=0;cfg.diff=2;cfg.car=n===1?4:5;cfg.cars[cfg.car].paint=n+2;cfg.cars[cfg.car].wing=3;cfg.cars[cfg.car].turbo=n;cfg.volume=false;menu()},n);
  await p.waitForFunction(()=>render?.hero&&meter.stats?.cpu!=null);
  return p;
 };
 const [a,d]=await Promise.all([create(1),create(2)]);
 const join=async(p,fill)=>{
  await p.click('#online');await p.click('#fill button:'+(fill?'first':'last')+'-child');
  await p.click('#find');await p.waitForFunction(()=>!!$('issue')||!!document.querySelector('.found'));
  if(await p.locator('#issue').count())throw Error(await p.locator('#issue').textContent());
 };
 for(const fill of [false,true]){
  await join(a,fill);
  console.log('Windows client',await d.evaluate(()=>meter.stats));
  console.log('Metrics',await a.evaluate(()=>[meter.stats,$('meter').textContent]));
  if(!fill){await wait(8500);assert(await a.evaluate(()=>state==='menu'&&!session&&document.querySelectorAll('.found').length===1))}
  await join(d,fill);await wait(800);
  await shot(a,'waiting');
  await Promise.all([a,d].map(p=>p.waitForFunction(()=>state==='racing'||!!$('issue')||!!$('errorText'),null,{timeout:75000})));
  for(const p of [a,d]){
   console.log(await p.evaluate(()=>[state,session?.field.map(x=>[x.name,x.model]),$('issue')?.textContent,$('errorText')?.textContent]));
   assert(await p.evaluate(fill=>session.cars.length===(fill?6:2)&&session.player===session.field[0]&&session.humans===2,fill));
  }
  await a.keyboard.down('w');await d.keyboard.down('w');await a.keyboard.down('Shift');
  await a.waitForFunction(()=>session?.t>2);
  await d.keyboard.down('d');await wait(230);await d.keyboard.up('d');
  await a.keyboard.up('Shift');await wait(430);
  for(const p of [a,d]){
   const info=await p.evaluate(()=>[session.t,session.cars.slice(0,2).map(c=>[c.v,c.s,c.d,c.nitro]),session.player.id]);
   console.log(info);assert(info[1][0][0]>10&&info[1][1][0]>10);assert(info[1][0][3]<95);
  }
  await shot(a,fill?'mixed':'duel');
  await d.keyboard.press('Escape');await d.click('#quit');
  await a.waitForFunction(()=>session.cars[1].out||!session.cars[1].human);
  await a.keyboard.up('w');await d.keyboard.up('w');
  await a.evaluate(()=>{session.player.s=session.track.len*2-.005;session.player.v=20});
  await a.waitForFunction(()=>state==='result');await a.click('#quit');console.log('Pass',fill);
 }
 assert(!errors.length);
 }finally{await b.close()}
})().finally(()=>{host.kill();monitor.kill()});
