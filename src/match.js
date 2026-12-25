// The server sends a single ordered stream of controls to the whole grid.
// Each client advances all vehicles in the same order, independent of which
// driver the camera follows. Render cadence does not affect race time.
const driveBits={KeyW:1,ArrowUp:1,KeyS:2,ArrowDown:2,KeyA:4,ArrowLeft:4,KeyD:8,ArrowRight:8,Space:16,ShiftLeft:32,ShiftRight:32};
const taps=['KeyE','KeyR',...Object.keys(stuntKeys)],kitFields=Object.keys(parts);
function grid(r,meta){
 const {list,seat,fill}=meta;
 if(!fill)r.cars.length=list.length;
 const slots=[[-15,-3],[-15,3],[-21,-3],[-21,3],[-27,-3],[-27,3]];
 let n=0;
 r.cars.forEach((c,i)=>{
  const driver=list[i];
  [c.s,c.d]=slots[i];
  if(driver){
   c.name=driver.name;c.human=true;c.model=driver.model;
   c.input=0;c.control=k=>!!(c.input&driveBits[k]);c.kit=driver.kit;c.tune=spec(c.model,c.kit);n+=buildLevel(c.kit);
  }else c.model=(i+list[0].model)%models.length;
 });
 r.tuningLevel=n/list.length;
 r.humans=list.length;r.online=true;r.fill=fill;
 r.player=r.cars[seat];r.field=[r.player,...r.cars.filter(c=>c!==r.player)];
 r.rank=seat+1;r.tune=r.player.tune;
 if(!fill)r.difficulty=1;
}
function applyControls(r,packet){
 for(let i=0;i<r.humans;i++){
  const c=r.cars[i],mask=packet[i];
  if(c.out||c.finish||!c.human)continue;
  if(mask===-1){
   if(r.fill){c.human=false;c.input=null;c.aim=c.d;c.think=0}
   else{c.out=true;c.v=0}
   r.tell(c.name+(r.fill?' • Управление у бота':' • Выход'),'#ffcb71');
   continue;
  }
  c.input=mask&63;
  if(c.input===mask)continue;
  if(mask&64)r.drop(c);
  if(mask&128)r.recover(c);
  for(let j=2;j<taps.length;j++)if(mask&(64<<j))r.stunt(taps[j],c);
 }
}
