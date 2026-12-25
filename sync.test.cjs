const fs=require('fs'),assert=require('node:assert/strict'),THREE=require('./lib/three.min.js');
const make=Function('THREE','sound',['routes','core','career','match'].map(n=>fs.readFileSync(__dirname+'/src/'+n+'.js','utf8')).join('\n')+'\nreturn {Race,cfg,grid,applyControls,freshBuild}');
const clients=Array.from({length:6},()=>make(THREE,{effect(){},impact(){}}));
const players=clients.map((client,i)=>{
 const kit=client.freshBuild();kit.engine=i%4;kit.gearbox=i%3;kit.n2o=i%3;kit.turbo=(i+1)%4;
 return {name:'Car '+i,model:[4,5,0,1,2,3][i],kit};
});
for(const [size,fill,level] of [[2,false,0],[2,true,2],[6,false,5]]){
 const tests=clients.slice(0,size);
 tests.forEach(({cfg,grid,Race},seat)=>{
   cfg.car=players[seat].model;cfg.diff=2;cfg.level=level;
   const r=tests[seat].race=new Race();grid(r,{list:players.slice(0,size),seat,fill});
 });
 const race=tests[0].race,tr=race.track;
 let clock=0,common=0;
 for(;clock<7500;clock++){
  const packet=players.slice(0,size).map((_,i)=>{
   const c=race.cars[i],s=((c.s%tr.len)+tr.len)%tr.len;
   let a=1;
   if(clock%270<71)a|=32;
   let desired=0;
   for(const f of tr.forks)if(f.start>s&&f.start-s<65)desired=f.side*4;
   if(c.d<desired-.78)a|=8;
   if(c.d>desired+.78)a|=4;
   if(clock%731===0)a|=64;
   if(clock%983===0)a|=128;
   if((clock+37*i)%515<14)a|=16;
   if(clock%8===0)a|=256<<(i%6);
   return a;
  });
  const active=tests.filter(t=>!t.race.done);
  if(!active.length)break;
  for(const client of active){
   client.applyControls(client.race,packet);
   for(let j=0;j<4;j++)client.race.step(1/120);
  }
  if(active.length>=2&&active.every(t=>!t.race.done)&&clock%30===0){
   const canon=r=>r.cars.map(c=>[c.s,c.d,c.v,c.h,c.air,c.nitro,c.finish,c.f?.index,c.stun,c.trick?.age]);
   for(const client of active.slice(1))assert.deepEqual(canon(client.race),canon(active[0].race));
   common++;
  }
 }
 assert(tests.every(t=>t.race.done));
 assert.equal(new Set(tests.map(t=>t.race.rank)).size,tests.length);
 console.log('Synchronized',size,fill,tr.name,clock/30,common,tests.map(t=>t.race.rank));
}
