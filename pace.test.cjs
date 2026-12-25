const fs=require('fs');
const {Race,circuits,keys,cfg}=Function('THREE','sound',['routes','core','career'].map(n=>fs.readFileSync(__dirname+'/src/'+n+'.js','utf8')).join('\n')+'\nreturn {Race,circuits,keys,cfg}')(require('./lib/three.min.js'),{effect(){},impact(){}});
cfg.diff=2;
for(const car of [0,1,5]){
 cfg.car=car;
 for(const upgrade of [0,3]){
  for(const key of ['engine','gearbox','turbo','tyres','n2o'])cfg.cars[car][key]=upgrade;
  const rows=[];
  for(let i=0;i<6;i++){
   cfg.level=i;let r=new Race(),tr=circuits[i],c=r.player;
   keys.clear();keys.add('KeyW');
   while(!r.done&&r.t<235){
    const s=(c.s+tr.len)%tr.len;
    const k=c.f?c.f.curve(Math.min(s+7,c.f.end)):tr.curve(s+7);
    let aim=0;
    for(const f of tr.forks)if(s<f.start&&s>f.start-58)aim=3.35*f.side;
    if(!c.f&&aim===0){
     let q=tr.items.find(x=>!x.cd&&x.kind===0&&x.s>s&&x.s<s+60);
     if(q)aim=q.d;
    }
    const turn=k*c.v*c.v*.148/r.tune.grip+(aim-c.d)*1.9-c.side*.21;
    for(let [key,on] of [['KeyA',turn<-.9],['KeyD',turn>.9],['ShiftLeft',Math.abs(k)<.0065&&c.nitro>1.5]]){
     if(on)keys.add(key);else keys.delete(key);
    }
    if(c.bombs)r.drop();
    for(let n=0;n<4;n++)r.step(1/120);
   }
   const lead=Math.max(...r.cars.slice(1).map(x=>x.s));
   rows.push(r.rank+' / '+Math.round((c.s-lead)/70)+'s');
  }
  console.log(car,upgrade,rows.join('  '));
 }
}
