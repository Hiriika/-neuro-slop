const T=THREE, V=T.Vector3, PI=Math.PI, TAU=2*PI, $=id=>document.getElementById(id),
 clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)), mod=(n,m)=>(n%m+m)%m,
 lerp=(a,b,k)=>a+(b-a)*k, damp=(a,b,k,t)=>lerp(a,b,1-Math.exp(-k*t)),
 pad=n=>String(n).padStart(2,'0'), km=n=>Math.round(Math.abs(n)*3.6),
 fmt=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s)%60)+'.'+pad(Math.floor(s*100)%100),
 rnd=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const models=[
 {name:'Vortex GT',type:'Гран-туризмо',paint:'#ecf0f7',max:80,acc:15,grip:1},
 {name:'Nova RS',type:'Гиперкар',paint:'#ff3820',max:86,acc:14.3,grip:.89},
 {name:'Raven V8',type:'Маслкар',paint:'#ffad14',max:82,acc:16.5,grip:.83},
 {name:'Ion X',type:'Электрокар',paint:'#10b9ef',max:76,acc:17,grip:1.13},
 {name:'Titan XR',type:'Пикап',paint:'#f36521',max:78,acc:16.2,grip:.96},
 {name:'Metro R',type:'Микроавтобус',paint:'#1ac4ad',max:74,acc:15.8,grip:1.07}
];
const routes=[
 ['Майами',[[0,0],[0,-290],[90,-500],[340,-620],[570,-555],[630,-310],[465,-160],[510,100],[320,270],[75,235]],0],
 ['Тайга',[[0,0],[0,-200],[-110,-430],[60,-660],[300,-560],[530,-680],[650,-460],[470,-320],[320,-80],[475,140],[195,300],[0,200]],11],
 ['Ледяные пещеры',[[0,0],[0,-175],[115,-340],[40,-580],[205,-700],[415,-575],[455,-350],[670,-220],[640,-10],[445,200],[230,90],[55,205]],7],
 ['Каньон',[[0,0],[0,-235],[170,-495],[55,-695],[310,-780],[670,-590],[580,-385],[360,-315],[405,-105],[610,130],[420,325],[260,180],[0,215]],18],
 ['Токио',[[0,0],[0,-375],[125,-500],[460,-500],[590,-640],[805,-520],[730,-340],[415,-275],[340,-90],[595,70],[495,320],[220,315],[0,210]],4],
 ['Альпы',[[0,0],[0,-245],[-200,-445],[-105,-620],[140,-510],[310,-765],[580,-720],[635,-510],[380,-300],[595,-180],[705,15],[565,340],[375,240],[310,25],[120,200],[0,170]],24]
];
const colors=['#20edff','#ff5060','#ffbe27','#9b7aff'];
const powerNames=['Турбо','Мины × 2','Прыжок','Щит'];
const cameras=['Сзади','Из салона','Капот','Дальняя','Бампер'];
const keys=new Set(), held=(...list)=>list.some(k=>keys.has(k));
const localKey=(a,b)=>keys.has(a)||(b!=null&&keys.has(b));
const defaults={level:0,diff:1,car:0,volume:true,quality:1,ray:true,cam:0,best:{}};
let cfg={...defaults};
try{Object.assign(cfg,JSON.parse(localStorage.apex67||'{}'))}catch{}
function save(){try{localStorage.apex67=JSON.stringify(cfg)}catch{}}
let state='menu', tab='race', session=null, render=null;

// Arc length is the longitudinal coordinate. The moving frame keeps steering
// and vehicle collisions consistent on steep gradients and across the seam.
class Circuit{
 constructor(id){
  this.id=id;
  const [name,points,height]=routes[id];
  this.name=name;
  const path=new T.CatmullRomCurve3(points.map(([x,z],i)=>{
   let a=i/points.length*TAU;
   return new V(1.43*x,height*(Math.sin(a*2)+.52*Math.sin(3*a)),1.43*z);
  }),true);
  path.arcLengthDivisions=3200;
  layout(this,path);
  this.tan=this.pts.map((_,i)=>this.point(i+1).clone().sub(this.point(i-1)).normalize());
  this.turn=this.tan.map((a,i)=>{
   const b=this.tan[(i+3)%this.n];
   return (a.x*b.z-a.z*b.x)/(3*this.step);
  });
  this.items=[];this.ramps=[];
  const rows=18+id;
  for(let i=0;i<rows;i++){
   const s=90+i*(this.len-110)/rows;
   if(!this.fork(s,22))for(let j=0;j<2;j++)this.items.push({s,d:[-5,0,5][(i+j+1)%3],kind:(i+j*3)%4,cd:0});
   if((i%2===0||i===1)&&!this.fork(s+84,55))this.ramps.push({s:s+84,d:[0,-4,4,0,4,-4][Math.ceil(i/2)%6]});
  }
  placeObjects(this);
 }
 point(i){return this.pts[mod(i,this.n)]}
 fork(s,margin=0){return this.forks.find(f=>s>=f.start-margin&&s<=f.end+margin)}
 at(s,d=0,h=0,fork=null){
  if(fork){const x=mod(s,this.len);if(x>=fork.start&&x<=fork.end)return fork.sample(x,d,h)}
  const t=mod(s,this.len)/this.step,i=Math.floor(t)%this.n,f=t%1,j=(i+1)%this.n;
  const p=this.pts[i].clone().lerp(this.pts[j],f),dir=this.tan[i].clone().lerp(this.tan[j],f).normalize();
  const right=new V(-dir.z,0,dir.x).normalize();
  p.addScaledVector(right,d); p.y+=h;
  return {p,dir,right,yaw:Math.atan2(-dir.x,-dir.z),pitch:Math.asin(dir.y)};
 }
 curve(s){return this.turn[Math.floor(mod(s,this.len)/this.step)%this.n]}
 gap(a,b){return mod(a-b+this.len*.5,this.len)-this.len*.5}
}
const circuits=routes.map((_,id)=>new Circuit(id));
class Race extends Skills{
 constructor(){
  super();
  this.track=circuits[cfg.level]; this.t=-3.1;this.mines=[];this.notice='';this.until=0;
  this.flash=0;this.drift=0;this.driftTotal=0;this.rank=6;this.done=false;this.lap=1;
  this.track.items.forEach(q=>q.cd=0);
  this.cars=Array.from({length:6},(_,i)=>({id:i,model:i?(cfg.car+i)%4:cfg.car,
   s:-26+i*4.5,d:[0,-4,4,-1,4,-4][i],v:0,side:0,steer:0,yaw:0,
   h:0,vy:0,roll:0,nitro:100,nos:false,burn:false,lock:false,boost:0,
   aim:0,drifting:false,bombs:0,shield:0,stun:0,crash:0,spin:0,
   cooldown:0,ramp:0,braking:false,hit:0,finish:0,air:false}));
  this.player=this.cars[0];this.player.human=true;
  this.field=this.cars;
  this.difficulty=cfg.diff;this.tune=spec(cfg.car);this.tuningLevel=buildLevel(cfg.cars[cfg.car]);
  this.obstacles=this.track.obstacles.map(o=>({...o,until:0}));
  Object.assign(this,{chainEnd:0,combo:1,topCombo:1,points:0,smashes:0,tricks:0,driftOK:true,shortcuts:0});
  this.cars.forEach(c=>Object.assign(c,{trick:null,landed:[],airTime:0,f:null,think:0,pace:1+(c.id%3-1)*.025}));
 }
 tell(text,color='#fff',dur=1.5){this.notice=text;this.color=color;this.until=this.t+dur}
 drop(c=this.player){
  if(c.bombs && !c.cooldown && this.t>=0){
   c.bombs--; c.cooldown=.75;
   this.mines.push({s:c.s-3.8,d:c.d,owner:c,life:18,f:c.f});
   if(c===this.player){this.tell('Мина сброшена',colors[1],.75);sound.effect(220,.15,.12,55)}
  }
 }
 recover(c=this.player){
  if(this.t<0)return;
  Object.assign(c,{yaw:0,side:0,d:0,h:0,vy:0,air:false,stun:0,spin:0,v:Math.min(25,Math.max(c.v,0)),shield:1.2,landed:[],trick:null,airTime:0});
  c.buffer=null;if(c===this.player){this.drift=0;this.chainEnd=0}
 }
 auto(c,t){
  const tr=this.track, skill=cfg.diff, gap=(this.online?this.leader:this.player.s)-c.s;
  let k=roadAhead(tr,c,34),bend=Math.max(Math.abs(k),Math.abs(roadAhead(tr,c,82)));
  const pro=skill===2,level=this.tuningLevel||0;
  let target=[50,65,80+level*9.15][skill]*c.pace+(c.id-3)*.65+Math.sin(this.t*.7+c.id)*2-clamp((bend-.002)*1010,0,27);
  target+=pro?clamp(gap*.021,-1,3.8):clamp(gap*.018,-3,3);
  if(pro)target+=Math.min(4.2,bend*420);
  if(c.boost>0)target+=25;
  c.nos=skill>0&&c.nitro>(c.nos?3:pro?26:44)&&bend<(pro?.007:.005)&&(gap>0||c.nitro>75||c.nos||tr.len*2-c.s<320);
  if(c.nos)target+=pro?16+level*3:13;
  c.nitro=clamp(c.nitro+(c.nos?pro?-20+2*level:-22:pro?9+level:8)*t,0,100);
  c.braking=c.v>target+3;
  c.v+=clamp(target-c.v,(pro?-29:-22)*t,([10,13,17+level*4][skill]+(c.nos?6:0))*t);
  c.think-=t;
  if(c.think<=0){planLine(this,c,skill);c.think=[.29,.17,.065][skill]+.009*c.id}
  const limit=clamp(c.v*.5,0,pro?10.3:5+skill*1.65);
  c.side=damp(c.side,clamp((c.aim-c.d)*2,-limit,limit),4+skill,t);
  c.steer=c.side/7;
  c.drifting=bend>.009&&c.v>51;
 }
 drive(c,t){
  const held=c.control||localKey;
  const m=c.tune||this.tune,gas=held('KeyW','ArrowUp'),brake=held('KeyS','ArrowDown');
  const turn=Number(held('KeyD','ArrowRight'))-Number(held('KeyA','ArrowLeft'));
  c.braking=brake||held('Space');
  const driftNow=held('Space')&&c.v>9&&!c.air;
  if(driftNow&&!c.drifting)c.kick=Math.sign(turn||this.track.curve(c.s+9)||1);
  c.drifting=driftNow;
  c.steer=damp(c.steer,turn,turn?8:11,t);
  if(c.lock&&c.nitro>18)c.lock=false;
  c.nos=held('ShiftLeft','ShiftRight')&&c.nitro>0&&!c.lock&&!brake&&c.v>=0;
  c.nitro=clamp(c.nitro+(c.nos?-m.drain:c.drifting?m.regen+6.5:m.regen)*t,0,100);
  if(c.nitro<=0)c.lock=true;
  const extra=(c.boost>0?25:0)+(c.nos?21:0);
  const limit=m.max+extra,base=m.acc*(1-.59*clamp(c.v/m.max))+m.turbo*clamp((c.v-14)/38);
  if(brake)c.v=Math.max(-13,c.v-(c.v>0?m.brakes:8)*t);
  else if(gas||extra)c.v+=((c.v<0?27:base)+extra*.8)*t;
  else c.v=Math.sign(c.v)*Math.max(0,Math.abs(c.v)-(4+Math.abs(c.v)*.05)*t);
  if(c.v>limit)c.v=Math.max(limit,c.v-32*t);
  if(c.drifting){
   c.v-=t*(10+Math.abs(c.steer)*3);
   if(turn)c.kick=turn;
   c.steer=damp(c.steer,turn||c.kick*.47,12,t);
  }
  const k=roadAhead(this.track,c,6),traction=m.grip*(cfg.level===2?.84:1);
  const outward=k*c.v*Math.abs(c.v)*.148/traction;
  const slip=c.drifting?1.32:1;
  const aim=c.steer*clamp(c.v*.44,-6,10.5)*traction*slip-outward*(c.drifting?.64:1);
  c.side=damp(c.side,aim,c.air?1.5:c.drifting?2.45:7,t);
  if(c.drifting){
   if(c!==this.player)return;
   if(!this.drift)this.driftOK=!c.crash;
   if(c.crash)this.driftOK=false;
   this.drift+=Math.abs(c.v)*t;this.driftTotal+=Math.abs(c.v)*t;
  }else if(c===this.player&&this.drift){
   if(this.drift>12&&this.driftOK&&!c.crash)this.add('Дрифт · '+Math.round(this.drift)+' м',Math.min(1800,Math.round(this.drift*5)));
   this.drift=0;
  }
 }
 power(c,q){
  q.cd=6;
  if(c===this.player){this.tell(powerNames[q.kind],colors[q.kind]);sound.effect(440,.23,.09,1220)}
  if(q.kind===0){c.boost=2.7;c.v+=9}
  if(q.kind===1)c.bombs=2;
  if(q.kind===2){c.vy=11.8;c.air=true;c.v=Math.max(c.v,31)}
  if(q.kind===3)c.shield=7;
 }
 collide(c){
  if(c===this.player&&c.crash<=0){this.flash=1;sound.impact();this.driftOK=false;this.chainEnd=0;c.landed.length=0}
  c.crash=.45;
 }
 advance(c,dt){
  const tr=this.track;
  for(const key of ['shield','stun','boost','cooldown','crash','hit'])c[key]=Math.max(0,c[key]-dt);
  if(c.finish){c.v=damp(c.v,38,1,dt);c.s+=c.v*dt;return}
  if(c.stun>0){c.spin=c.stun*TAU/.92;c.side*=.95;c.nos=false}
  else{c.spin=0;if(!c.human)this.auto(c,dt);else this.drive(c,dt)}
  c.burn=c.nos||c.boost>0;
  c.yaw=damp(c.yaw,clamp(c.side*.014+c.steer*(c.drifting?.48:.045)*clamp(c.v*.1),-.64,.64),6,dt);
  c.roll=damp(c.roll,c.steer*.04*clamp(c.v*.04),5,dt);
  const old=c.s;
  c.s=Math.max(-55,c.s+c.v*dt*(1-.1*Math.abs(c.yaw))*(c.f?.ratio||1));
  c.d+=c.side*dt;
  const s=mod(c.s,tr.len);
  if(c.f&&(s>=c.f.end||s<c.f.start)){
   if(c===this.player&&s>=c.f.end){this.tell('Срезка · −'+c.f.saving+' м','#53ffcf');this.shortcuts++}
   c.f=null;
  }
  if(!c.f)for(const f of tr.forks)if(s>=f.start&&s-(c.s-old)<f.start&&c.d*f.side>1.3){
   c.f=f;if(c===this.player)this.tell('Короткий путь','#53ffcf');
  }
  if(Math.abs(c.d)>7.64){
   c.d=Math.sign(c.d)*7.64;
   if(!c.crash&&Math.abs(c.side)>1.4){c.v*=.78;this.collide(c)}
   c.v*=1-.32*dt;c.side=-Math.sign(c.d)*Math.max(2,Math.abs(c.side)*.45);
  }
  c.ramp=0;
  if(c.air){
   c.airTime+=dt;this.flying(c,dt);
   c.vy-=19.8*dt;c.h+=c.vy*dt;
   if(c.h<=0){c.h=c.vy=0;c.air=false;this.land(c)}
  }else{
   c.h=0;
   for(const r of tr.ramps){
    const dist=tr.gap(r.s,c.s);
    if(Math.abs(c.d-r.d)>2.35||dist>13||dist< -2)continue;
    if(dist>=0){c.h=(13-dist)*.15;c.ramp=.145}
    if(dist<=0&&dist+(c.s-old)>0){
     c.h=1.95;c.vy=clamp(c.v*.205,8,15.2);c.air=true;
     if(!c.human&&c.v>54&&c.id%2===1)c.trick={name:'Бочка',axis:'z',sign:1,duration:.85,age:0};
    }
   }
  }
  if(c.h<1.6){
   for(const q of tr.items)if(!q.cd&&Math.abs(tr.gap(q.s,c.s))<1.9&&Math.abs(c.d-q.d)<1.76)this.power(c,q);
   for(const o of this.obstacles){
    if(o.f!==c.f||o.until>this.t||Math.abs(s-o.s)>2.38)continue;
    const [label,pts,width,height]=debrisTypes[o.kind];
    if(c.h>=height*o.size||Math.abs(c.d-o.d)>width*o.size+1.01||Math.abs(c.v)<2)continue;
    o.until=this.t+21;o.hit=this.t;o.dir=c.d>o.d?-1:1;o.speed=c.v;
    if(!c.shield)c.v*=1-pts*.00057;
    if(c===this.player){this.smashes++;this.add(label,pts);sound.impact()}
   }
   for(const m of this.mines)if(m.life>0&&c!==m.owner&&sameRoad(tr,c,m)&&Math.abs(tr.gap(m.s,c.s))<2.35&&Math.abs(c.d-m.d)<1.9){
    m.life=0;
    if(c.shield)continue;
    c.stun=.92;c.v*=.3;c.boost=0;this.collide(c);
    if(m.owner===this.player)this.tell('Попадание!',colors[1]);
   }
  }
  if(c.s>=tr.len*2)c.finish=this.t;
 }
 step(dt){
  if(this.done)return;
  const old=this.t;this.t+=dt;
  if(old<=0&&Math.ceil(-old)!==Math.ceil(-this.t))sound.effect(this.t>=0?950:470,.17,.1);
  if(this.t<0)return;
  this.flash=Math.max(0,this.flash-dt*3);
  for(const q of this.track.items)q.cd=Math.max(0,q.cd-dt);
  for(const m of this.mines)m.life-=dt;
  if(this.mines.length)this.mines=this.mines.filter(m=>m.life>0);
  if(this.online){
   this.leader=-55;
   for(const c of this.cars)if(c.human&&!c.out&&c.s>this.leader)this.leader=c.s;
  }
  for(const c of this.cars)if(!c.out)this.advance(c,dt);
  for(const c of this.cars)for(const b of this.cars){
   if(b.id<=c.id||c.out||b.out||c.finish||b.finish||!sameRoad(this.track,c,b)||Math.abs(c.h-b.h)>1.18||c.shield||b.shield)continue;
   const x=c.d-b.d,z=this.track.gap(c.s,b.s);
   const width=2.1+Math.min(1,Math.abs(c.yaw)+Math.abs(b.yaw))*1.28;
   if(Math.abs(x)>width||Math.abs(z)>4.4)continue;
   const a=z>0?c:b,o=z>0?b:c;
   if(Math.abs(x)<1.67&&Math.abs(z)>3.45){
    const dif=Math.max(0,o.v-a.v);
    if(dif>5){this.collide(c);this.collide(b)}
    a.v+=dif*.28;o.v-=dif*.86;
    o.s-=4.4-Math.abs(z);
   }else{
    const push=(width+.01-Math.abs(x))*(x>=0?1:-1)*.52;
    c.d+=push;b.d-=push;c.side+=push*4;b.side-=push*4;
   }
  }
  this.rank=1+this.cars.filter(b=>b!==this.player&&!b.out&&(this.player.finish?
   b.finish&&(b.finish<this.player.finish||b.finish===this.player.finish&&b.id<this.player.id):
   b.finish||b.s>this.player.s)).length;
  if(this.player.s>=this.track.len&&this.lap===1){this.lap=2;this.tell('Финальный круг','#ffdf87',2)}
  if(this.player.finish)this.done=true;
 }
}
