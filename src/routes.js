// Both paths are measured in metres. Rank uses equivalent progress between
// junctions, while the car advances at its actual speed along its chosen path.
function layout(tr,path){
 const length=path.getLength(),n=Math.ceil(length/2);
 const samples=Array.from({length:n},(_,i)=>path.getPointAt(i/n));
 const axis=i=>samples[mod(i+1,n)].clone().sub(samples[mod(i-1,n)]).normalize();
 const lateral=i=>{const t=axis(i);return new V(-t.z,0,t.x).normalize()};
 const span=208,plans=[];
 for(const [lo,hi] of [[.09,.39],[.53,.82]]){
  let start=0,score=Infinity;
  for(let i=Math.floor(n*lo);i<n*hi-span;i+=6){
   let b=0;
   for(let j=0;j<span;j+=10)b+=axis(i+j).distanceToSquared(axis(i+j+10));
   if(b<score){start=i;score=b}
  }
  plans.push({start,side:((tr.id+plans.length)%2?1:-1),under:[],road:[]});
 }
 // Two chicane sectors away from the split zones.
 const offsets=[.435,.89].map(v=>Math.floor(n*v));
 const full=samples.map((p,i)=>{
  const q=p.clone(),side=lateral(i);
  for(const first of offsets){
   const t=(i-first)/132;
   if(t>0&&t<1)q.addScaledVector(side,(tr.id%2?-1:1)*12*Math.sin(TAU*t)*Math.sin(PI*t)**2);
  }
  for(const f of plans){
   const u=(i-f.start)/span;
   if(u<0||u>1)continue;
   const wave=Math.sin(PI*u);
   f.under.push(q.clone());
   q.addScaledVector(side,-f.side*64*wave*Math.sin(TAU*u));
   q.y+=12*wave**4;
   f.road.push(q.clone());
  }
  return q;
 });
 const distances=[0];
 for(let i=1;i<=n;i++)distances.push(distances[i-1]+full[i%n].distanceTo(full[i-1]));
 tr.len=distances[n];tr.n=Math.ceil(tr.len/2);tr.step=tr.len/tr.n;
 let a=0;
 tr.pts=Array.from({length:tr.n},(_,i)=>{
  const s=i*tr.step;
  while(distances[a+1]<s)a++;
  return full[a].clone().lerp(full[(a+1)%n],(s-distances[a])/(distances[a+1]-distances[a]));
 });
 tr.forks=plans.map((f,index)=>{
  const start=distances[f.start],end=distances[f.start+span];
  const len=f.under.reduce((l,p,j)=>j?l+p.distanceTo(f.under[j-1]):0,0);
  const tangents=f.under.map((p,j)=>f.under[Math.min(j+1,span)].clone().sub(f.under[Math.max(0,j-1)]).normalize());
  const sample=(s,d=0,h=0)=>{
   let t=clamp((s-start)/(end-start))*span,i=Math.min(Math.floor(t),span-1);
   const dir=tangents[i].clone().lerp(tangents[i+1],t-i).normalize(),right=new V(-dir.z,0,dir.x).normalize();
   const p=f.under[i].clone().lerp(f.under[i+1],t-i).addScaledVector(right,d);p.y+=h;
   return {p,dir,right,yaw:Math.atan2(-dir.x,-dir.z),pitch:Math.asin(dir.y)};
  };
  const turns=tangents.map((a,j)=>{const b=tangents[Math.min(j+2,span)];return (a.x*b.z-a.z*b.x)/4});
  return {index,start,end,side:f.side,len,sample,ratio:(end-start)/len,
   saving:Math.round(end-start-len),curve:s=>turns[clamp(Math.round((s-start)*span/(end-start)),0,span)]};
 });
}
const debrisTypes=[
 ['Конус',45,.32,.82],['Секция ограды',125,1.42,1.07],['Бочка',85,.48,1.15],['Коробки',75,.68,1.21],
 ['Стопка шин',100,.56,.91],['Дорожный блок',110,1.24,.84],['Ящик',90,.58,1.01],['Сигнальный столб',60,.26,1.18],
 ['Канистры',70,.47,.69],['Щит указателя',115,.88,1.45]
];
function placeObjects(tr){
 const random=rnd(6780+tr.id),obstacles=[];
 function add(s,d,kind,f=null){
  obstacles.push({s,d,kind,f,variant:Math.floor(random()*4),size:.83+random()*.33,twist:random()*.48-.24});
 }
 for(let s=61;s<tr.len-38;s+=44+random()*38){
  if(tr.fork(s,25)||tr.ramps.some(r=>Math.abs(s-r.s)<28)||tr.items.some(q=>Math.abs(s-q.s)<12))continue;
  const k=(Math.floor(s/91)+tr.id+Math.floor(random()*5))%debrisTypes.length;
  const x=(random()>.5?1:-1)*(2.2+random()*4);
  add(s,x,k);
  if(k===0||k===7){add(s+3,x*.8,k);add(s+6,x*.6,k)}
  else if(k===3||k===2)add(s+2,x*.62,k);
 }
 for(const f of tr.forks){
  for(let i=0;i<5;i++){
   const s=f.start+(f.end-f.start)*(.21+i*.14);
   add(s,(i%2?-1:1)*(1.55+random()*2),[1,2,5,3,6][i],f);
  }
 }
 tr.obstacles=obstacles;
}
function sameRoad(tr,a,b){
 if(a.f===b.f)return true;
 const f=a.f||b.f;
 if(!f)return true;
 const s=mod(a.s,tr.len);
 return s<f.start+16||s>f.end-16;
}
function roadAhead(tr,c,dist){
 const s=mod(c.s,tr.len),f=c.f;
 return f&&s+dist>=f.start&&s+dist<=f.end?f.curve(s+dist):tr.curve(c.s+dist);
}
function planLine(r,c,skill){
 const tr=r.track,dist=q=>tr.gap(q.s,c.s),s=mod(c.s,tr.len);
 let bend=roadAhead(tr,c,39),aim=clamp(bend*385,-3.3,3.3);
 const lanes=[-6,-4,-2,0,2,4,6],cost=lanes.map(x=>Math.abs(x-aim)*.54+Math.abs(x-c.d)*.33+Math.abs(x-c.aim)*.17);
 const bias=(x,w,range)=>lanes.forEach((v,i)=>cost[i]+=w*Math.max(0,1-Math.abs(x-v)/range));
 for(const o of r.cars){
  if(o===c||o.out||!sameRoad(tr,c,o))continue;
  const z=dist(o);
  if(z>-6&&z<18+Math.max(0,c.v-o.v)*1.3)bias(o.d+o.side*.21,14,3.6);
  if(c.bombs&&z<-6&&z>-40&&Math.abs(o.d-c.d)<2.6)r.drop(c);
 }
 for(const o of r.obstacles){
  const z=dist(o);
  if(o.until<=r.t&&o.f===c.f&&z>0&&z<39+skill*14)bias(o.d,skill*4+1,2.1+debrisTypes[o.kind][2]);
 }
 for(const m of r.mines)if(m.owner!==c&&sameRoad(tr,c,m)&&dist(m)>0&&dist(m)<36+skill*19)bias(m.d,7+skill*6,3.6);
 if(!c.f)for(const item of tr.items){
  const z=dist(item);
  if(!item.cd&&z>0&&z<64&&Math.abs(c.d-item.d)<z*.16+1.6)bias(item.d,item.kind===0?-8:-4,2.4);
 }
 if(!c.f)for(const f of tr.forks){
  if(f.start>s&&f.start-s<96){
   const take=(c.id*3+r.track.id+Math.floor(c.s/tr.len))%7<[1,3,6][skill];
   bias(f.side*(take?4.6:-3.8),-12,5.9);
  }
 }
 c.aim=lanes[cost.indexOf(Math.min(...cost))];
}
const stuntKeys={KeyZ:['Бочка влево','z',1,550],KeyX:['Бочка вправо','z',-1,550],
 KeyV:['Фронтфлип','x',-1,800],KeyB:['Бэкфлип','x',1,800],KeyG:['Вращение 360°','y',1,650],KeyH:['Кувырок','diagonal',1,950]};
class Skills{
 add(label,points){
  if(this.t<0||this.done)return;
  this.combo=this.t<this.chainEnd?Math.min(5,this.combo+.25):1;
  this.lastGain=Math.round(points*this.combo);
  this.points+=this.lastGain;this.chainEnd=this.t+4.5;
  this.action=label;this.topCombo=Math.max(this.topCombo,this.combo);
 }
 stunt(k,c=this.player){
  if(!stuntKeys[k]||c.stun||this.t<0||this.done)return;
  if(!c.air){c.buffer=k;c.bufferUntil=this.t+.68;return}
  if(c.trick)return;
  const [name,axis,sign,value]=stuntKeys[k];
  const left=(c.vy+Math.sqrt(c.vy*c.vy+39.6*c.h))/19.8;
  const duration=axis==='diagonal'?.99:axis==='x'?.78:.64;
  if(left<duration*.86){if(c===this.player)this.tell('Поздно для трюка','#ff995e',.6);return}
  c.trick={name,axis,sign,value,duration:Math.min(duration,left-.025),age:0};
 }
 flying(c,dt){
  if(c.buffer&&c.bufferUntil>this.t){this.stunt(c.buffer,c);c.buffer=null}
  if(c.trick){
   c.trick.age+=dt;
   if(c.trick.age>=c.trick.duration){
    c.landed.push(c.trick);c.trick=null;
   }
  }
 }
 land(c){
  if(c===this.player){
   if(c.trick||c.crash||Math.abs(c.d)>7.51){this.chainEnd=0;this.tell('Жёсткая посадка','#ff6945',1)}
   else{
    for(const a of c.landed){this.add(a.name,a.value);this.tricks++}
    if(c.landed.length)this.tell('Приземление × '+c.landed.length,'#8effc3',1);
    else if(c.airTime>.72)this.add('Полёт',100);
   }
   sound.effect(128,.17,.13,31);
  }
  c.hit=.16;c.landed.length=0;c.trick=null;c.airTime=0;
 }
}
