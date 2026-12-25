let mechanic=false,part='paint',selection=0;
const installed=()=>cfg.cars[cfg.car];
function wallet(){
 $('wallet').textContent=admin?'∞ CR':money(cfg.credits);
 $('admin').textContent=admin?'Админ ∞　Вкл.':'Админ ∞';
 $('admin').classList.toggle('cheat',admin);
 $('wallet').classList.toggle('cheat',admin);
 $('admin').setAttribute('aria-pressed',String(admin));
}
function setInside(enable){
 if(!render)return;
 $('menu').classList.toggle('look',enable);render.inside=enable;
 $('inside').textContent=enable?'Выйти из салона':'Салон 3D';
 $('lookTip').hidden=!enable;render.look={x:0,y:0};
}
function toggleShop(on){
 setInside(false);workshop=on;trial=null;
 $('menu').classList.toggle('tuning',on);$('shop').hidden=!on;
 if(on){
  $('shopName').textContent=models[cfg.car].name;
  category(false);
 }else if(state==='garage')selectCar(cfg.car);
}
function category(tech){
 mechanic=tech;
 chooseActive($('categories').children,Number(tech));
 showPart(tech?'engine':'paint');
}
function showPart(key){
 part=key;const kit=installed(),list=$('partList');list.replaceChildren();
 for(const [id,[title,opts]] of Object.entries(parts)){
  if(mechanic===Array.isArray(opts))continue;
  const b=document.createElement('button');b.dataset.part=id;
  b.innerHTML=title+'<span>'+(mechanic?'Ур. '+kit[id]+' / 3':opts[kit[id]])+'</span>';
  b.classList.toggle('selected',part===id);b.onclick=()=>showPart(id);list.append(b);
 }
 offer(kit[key]);
}
function offer(n){
 selection=n;
 const [title,opts,prices]=parts[part],i=cfg.car,kit=installed();
 trial={...kit,[part]:n};
 const m=spec(i,trial),cost=price(kit,part,n),labels=mechanic?['Стандарт','Уровень 1','Уровень 2','Уровень 3']:opts;
 $('options').replaceChildren();
 prices.forEach((v,j)=>{
  const b=document.createElement('button');
  b.title=labels[j]+' • '+(owned(kit,part,j)?'В гараже':money(price(kit,part,j)));
  if(part==='paint'){
   b.className='swatch';b.style.setProperty('--swatch',paintCodes[j]||models[i].paint);
   b.setAttribute('aria-label',labels[j]);
  }else b.textContent=labels[j];
  b.classList.toggle('selected',j===n);b.onclick=()=>offer(j);$('options').append(b);
 });
 $('partInfo').innerHTML=title+'　/　'+labels[n]+'<span>'+(mechanic?opts:'Осмотр мышью　 •　 ← →　 Варианты')+'</span>';
 const extra=part==='n2o'?'Нитро　'+(100/m.drain).toFixed(1)+' с　 •　 Заряд　'+m.regen.toFixed(1)+' %/с':
  part==='tyres'?'Сцепление　'+Math.round(m.grip*84)+' %　 •　 Торможение　'+m.brakes.toFixed(1)+' м/с²':
  'Скорость　'+km(m.max)+' км/ч　 •　 Разгон　'+(m.acc+m.turbo).toFixed(1)+' м/с²';
 $('partDetails').textContent=mechanic?extra:(kit[part]===n?'Установлено на '+m.name:owned(kit,part,n)?'Деталь доступна в гараже':'Предпросмотр на '+m.name);
 const btn=$('buy'),short=!admin&&cost>cfg.credits;
 btn.disabled=kit[part]===n||short;
 btn.textContent=kit[part]===n?'Установлено':short?'Нужно ещё '+money(cost-cfg.credits):!cost?'Установить':admin?'Установить　∞':'Купить　'+money(cost);
 if(!mechanic||render.previewKit){
  const angle=render.angle;
  render.build(null);render.previewKit=!mechanic;
  render.angle=['wing','diffuser'].includes(part)?2.23:['skirt','rims','livery'].includes(part)?1.35:part==='bumper'?.66:angle;
 }
}
function mountShop(){
 $('upgrade').onclick=()=>toggleShop(true);
 $('leaveShop').onclick=()=>toggleShop(false);
 $('wallet').onclick=()=>menu('garage');
 $('inside').onclick=()=>setInside(!render.inside);
 $('admin').onclick=()=>{admin=!admin;wallet();if(workshop)offer(selection)};
 [...$('categories').children].forEach((b,j)=>b.onclick=()=>category(!!j));
 $('buy').onclick=()=>{
  if(install(cfg.car,part,selection)){wallet();showPart(part);sound.effect(395,.17,.13,880)}
 };
 let drag=null;
 addEventListener('pointerdown',e=>{
  if(!(state==='garage'&&render.inside||state==='racing'&&cfg.cam===1)||e.target.closest('button')||!$('overlay').hidden)return;
  drag={x:e.clientX,y:e.clientY,...{h:render.look.x,v:render.look.y}};
 });
 addEventListener('pointermove',e=>{
  if(!drag||!render)return;
  render.look.x=clamp(drag.h+(e.clientX-drag.x)*.004,-2.85,2.85);
  render.look.y=clamp(drag.v+(e.clientY-drag.y)*.003,-1.23,.84);
 });
 addEventListener('pointerup',()=>{drag=null;if(state==='racing')render.look={x:0,y:0}});
 addEventListener('dblclick',()=>{if(render)render.look={x:0,y:0}});
 wallet();
}
