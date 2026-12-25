// Local test for the fixed 120 Hz simulation. No browser, timer, or audio required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const sandbox={THREE:require('./lib/three.min.js'),sound:{effect(){},impact(){}}};
vm.runInNewContext(['routes','core','career'].map(n=>fs.readFileSync(__dirname+'/src/'+n+'.js','utf8')).join('\n')+
 '\nObject.assign(this,{Race,keys,cfg,circuits,prizes,pay,price,install,spec,stuntKeys})',sandbox);
const {Race,keys,cfg,circuits,prizes,pay,price,install,spec,stuntKeys}=sandbox;
const tick=(race,n)=>{for(let i=0;i<n;i++)race.step(1/120)};
const test=new Race(),p=test.player;
tick(test,360);assert.equal(p.v,0);
test.t=1;test.cars.splice(1);
keys.add('KeyW');keys.add('ShiftLeft');tick(test,120);
assert(p.nitro>75&&p.nitro<77&&p.burn&&p.v>20);
keys.delete('ShiftLeft');tick(test,120);assert(p.nitro>82&&!p.nos);
keys.add('Space');keys.add('KeyA');tick(test,45);
assert(p.drifting&&p.yaw<-.1&&test.drift>0);
keys.clear();
for(let kind=0;kind<4;kind++){
 const q=test.track.items.find(q=>q.kind===kind);
 Object.assign(p,{v:40,s:q.s-1,d:q.d,h:0,air:false,side:0,steer:0});q.cd=0;
 tick(test,1);assert(q.cd>0);
 if(!kind)assert(p.boost>0);
 if(kind===1){assert.equal(p.bombs,2);test.drop();assert.equal(test.mines.length,1)}
 if(kind===2){tick(test,60);assert(p.air&&p.h>2)}
 if(kind===3)assert(p.shield>0);
}
const r=test.track.ramps[0];
Object.assign(p,{s:r.s-12,d:r.d,v:60,air:false,h:0});tick(test,45);
assert(p.air&&p.h>2);
const blast=new Race();blast.t=1;blast.player.bombs=1;blast.drop();
const enemy=blast.cars[1];enemy.s=blast.mines[0].s;enemy.d=blast.mines[0].d;
tick(blast,1);assert(enemy.stun>0);
for(const [key,[name,axis,sign,value]] of Object.entries(stuntKeys)){
 const race=new Race();race.t=2;race.cars.splice(1);
 const car=race.player;
 Object.assign(car,{s:race.track.ramps[0].s-9,v:75});
 race.stunt(key);tick(race,36);
 assert(car.air&&car.trick?.axis===axis&&!race.points,name);
 tick(race,211);
 assert(race.points>=value&&race.tricks===1&&!car.air,name);
}
for(const row of prizes)for(let i=1;i<6;i++)assert(row[i-1]>1.16*row[i]);
for(let i=0;i<6;i++)assert(prizes[2][i]>prizes[1][i]&&prizes[1][i]>prizes[0][i]);
const before=cfg.credits,first=spec(0),win=new Race();
assert.equal(pay(win),undefined);
win.done=true;win.rank=1;win.difficulty=2;win.points=50000;
pay(win);pay(win);assert.equal(cfg.credits,before+7540);
assert(install(0,'engine',1));assert(spec(0).acc>first.acc);
assert.equal(price(cfg.cars[0],'engine',3),6950);
assert(install(0,'engine',3));assert(install(0,'engine',0));
assert(!install(0,'turbo',3));assert.equal(cfg.credits,1390);
for(const kind of new Set(circuits.flatMap(tr=>tr.obstacles.map(o=>o.kind)))){
 const r=new Race();r.cars.splice(1);r.t=1;
 const o=r.obstacles.find(o=>o.kind===kind);
 assert(o);Object.assign(r.player,{s:o.s-1,d:o.d,v:30,f:o.f});
 tick(r,2);assert(r.points>=45&&r.smashes===1);
}
console.log('OK: 6 aerial controls, obstacle contacts, awards, upgrade prices');
for(let k=0;k<6;k++){
 cfg.level=k;
 const tr=circuits[k];
 assert(tr.at(0).p.distanceTo(tr.at(tr.len).p)<.001);
 assert(tr.forks.length===2&&tr.len>3700);
 for(const f of tr.forks){
  const mid=(f.start+f.end)/2;
  assert(f.saving>20&&f.ratio>1&&tr.at(mid).p.y-tr.at(mid,0,0,f).p.y>9);
  for(const lap of [0,1]){
   const r=new Race();r.cars.splice(1);r.t=3;
   Object.assign(r.player,{s:f.start+lap*tr.len-.18,d:4*f.side,v:55});
   tick(r,1);assert.equal(r.player.f,f);
   Object.assign(r.player,{s:f.end+lap*tr.len-.19,v:55});
   tick(r,2);assert(!r.player.f&&r.shortcuts===1);
  }
 }
 let results=[];
 for(const difficulty of [0,1,2,2]){
  const skilled=results.length===3;
  cfg.diff=difficulty;
  keys.clear();keys.add('KeyW');
  const race=new Race(),car=race.player;
  while(!race.done&&race.t<240){
   if(skilled){
    const bend=tr.curve(car.s+14),correct=bend*car.v*car.v*.148-car.d*1.25-car.side*.28;
    for(const [key,down] of [['KeyA',correct<-.86],['KeyD',correct>.86],['ShiftLeft',Math.abs(bend)<.006&&car.nitro>1.5]]){
     if(down)keys.add(key);else keys.delete(key);
    }
    if(car.bombs)race.drop();
   }
   tick(race,4);
  }
  assert(race.done&&race.lap===2);
  assert(race.cars.every(c=>Number.isFinite(c.s)&&Math.abs(c.d)<9));
  results.push([race.rank,Math.round(race.t)]);
 }
 console.log(tr.name,results);
}
