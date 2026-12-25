const glyphs={
 flag:'M4 22V3m0 1C9 0 15 8 21 3v12c-6 5-12-3-17 1M9 4v11m6-10v11M4 10c6-4 11 4 17-1',
 car:'M3 11l2-6q.4-1 2-1h10q1.6 0 2 1l2 6M2 12l1-2h18l1 2v6H2zM5 14h3m8 0h3M4 18v2m16-2v2M2 9h2m16 0h2',
 cup:'M7 3h10v6q0 7-5 7T7 9zM7 5H3q0 7 5 7m9-7h4q0 7-5 7m-4 4v5m-4 0h8',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 gear:'M10 2h4l.7 2.6 2 .9 2.5-1.1 2 3.5-1.8 2v4l1.8 2-2 3.5-2.5-1.1-2 .9L14 22h-4l-.7-2.8-2-.9-2.5 1.1-2-3.5 1.8-2v-4l-1.8-2 2-3.5 2.5 1.1 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 volume:'M3 9h4l5-5v16l-5-5H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6',
 lap:'M4 9a8 8 0 1 1 1 9M3 4v6h6M12 8v5l3 2',
 road:'M7 3 2 21M17 3l5 18M12 4v2m0 4v3m0 4v4',
 bots:'M15 21v-2a6 5 0 0 0-13 0v2m10-14a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0m4-3a4 4 0 0 1 0 7m1 4q5 0 5 6',
 fast:'M5 5l7 7-7 7m8-14 7 7-7 7',tick:'M5 12l5 5L20 6',
 pause:'M8 5v14m8-14v14',close:'M5 5l14 14m0-14L5 19',
 bolt:'M14 2 4 14h7l-2 8 11-13h-7z',move:'M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4'
};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(['fast','tick','pause'].includes(n)?2.9:1.9)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[n]+'"/></svg>';
const assets={};
const ready=Promise.all(Object.entries(ART).map(([name,url])=>{
 const img=assets[name]=new Image();img.src=url;return img.decode();
}));
const sound={
 init(){
  if(this.ctx){this.ctx.resume();return}
  if(!window.AudioContext)return;
  const ctx=this.ctx=new AudioContext(), main=this.main=ctx.createGain();main.connect(ctx.destination);
  main.gain.value=cfg.volume?.6:0;
  const filter=this.filter=ctx.createBiquadFilter();filter.frequency.value=350;filter.type='lowpass';filter.connect(main);
  this.engine=ctx.createGain();this.engine.gain.value=0;this.engine.connect(filter);
  this.tones=[1,1.505,2.01,3.98].map((k,i)=>{
   const o=ctx.createOscillator();o.type=i%2?'triangle':'sawtooth';o.frequency.value=40*k;o.connect(this.engine);o.start();return o;
  });
  const n=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=n.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  this.noise=n;
  const s=ctx.createBufferSource();s.buffer=n;s.loop=true;
  const f=this.hiss=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1.5;
  this.wind=ctx.createGain();this.wind.gain.value=0;s.connect(f);f.connect(this.wind);this.wind.connect(main);s.start();
  this.rivals=Array.from({length:5},(_,i)=>{
   const osc=ctx.createOscillator(),level=ctx.createGain(),pan=ctx.createStereoPanner(),tone=ctx.createBiquadFilter();
   tone.frequency.value=310+i*44;osc.type=i%2?'triangle':'sawtooth';
   level.gain.value=0;osc.connect(tone).connect(level).connect(pan).connect(main);osc.start();
   return {osc,level,pan};
  });
 },
 impact(){
  if(!this.ctx)return;
  const a=this.ctx.createBufferSource(),g=this.ctx.createGain();a.buffer=this.noise;
  const t=this.ctx.currentTime;g.gain.setValueAtTime(.38,t);g.gain.exponentialRampToValueAtTime(.001,t+.31);
  a.playbackRate.value=.25;a.connect(g);g.connect(this.main);a.start();a.stop(t+.32);
 },
 effect(hz,time,vol,end=hz){
  if(!this.ctx)return;
  const o=this.ctx.createOscillator(),g=this.ctx.createGain(),t=this.ctx.currentTime;
  o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+time);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+time);
  o.connect(g);g.connect(this.main);o.start();o.stop(t+time);
 },
 sync(){
  if(!this.ctx)return;
  const t=this.ctx.currentTime;
  this.main.gain.setTargetAtTime(cfg.volume?.6:0,t,.025);
  const car=state==='racing'?session.player:null;
  for(const [j,{osc,level,pan}] of this.rivals.entries()){
   const o=car&&session.field[j+1];
   if(!o||o.out||!sameRoad(session.track,o,car)){level.gain.setTargetAtTime(0,t,.045);continue}
   const z=session.track.gap(o.s,car.s),x=o.d-car.d,dist=Math.hypot(x,z);
   const doppler=clamp(340/(340+(o.v-car.v)*Math.sign(z)),.77,1.27);
   osc.frequency.setTargetAtTime((47+o.v*.86+mod(o.v,16)*2.6+j*2)*doppler,t,.062);
   level.gain.setTargetAtTime(.043*clamp(1-dist/48)**2*(cfg.cam===1?.7:1),t,.064);
   pan.pan.setTargetAtTime(clamp(x/(2+dist*.45),-.98,.98),t,.048);
  }
  if(!car){this.wind.gain.setTargetAtTime(0,t,.04);this.engine.gain.setTargetAtTime(0,t,.05);return}
  const v=Math.abs(car.v),rev=36+v*.78+Math.min(16,v%16)*3.3+(car.burn?19:0);
  this.tones.forEach((o,i)=>o.frequency.setTargetAtTime(rev*[1,1.505,2.01,3.98][i],t,.054));
  this.filter.frequency.setTargetAtTime((160+rev*3.1)*(cfg.cam===1?.76:1),t,.08);
  this.engine.gain.setTargetAtTime(.039+(held('KeyW','ArrowUp')?.034:0),t,.08);
  this.hiss.frequency.setTargetAtTime(car.drifting?1960:650,t,.055);
  this.wind.gain.setTargetAtTime(v*.001+(car.drifting?.39:car.burn?.24:car.air?.18:0),t,.06);
 }
};
const chooseActive=(list,i)=>[...list].forEach((a,j)=>a.classList.toggle('selected',i===j));
let previewTimer;
function preview(){
 clearTimeout(previewTimer);
 if(state!=='menu'||tab!=='race')return;
 $('currentCar').innerHTML=icon('car')+models[cfg.car].name+icon('fast');
 $('currentCar').style.setProperty('--paint',carPaint(cfg.car));
 if(render?.hero&&render.hero.track===cfg.level&&render.hero.car===cfg.car){$('view').hidden=false;return}
 $('view').hidden=true;$('poster').className='trackPreview';
 previewTimer=setTimeout(async()=>{
  await ready;await document.fonts.ready;
  if(state!=='menu'||tab!=='race')return;
  $('poster').style.backgroundImage=$('levels').children[cfg.level].firstChild.style.backgroundImage;
  try{
   render??=new Graphics();render.preview();
   $('view').hidden=false;
  }catch(e){console.error(e)}
 },32);
}
function selectTrack(i){
 cfg.level=mod(i,6);save();
 const tr=circuits[cfg.level];$('stage').textContent='Этап '+pad(cfg.level+1);
 $('track').innerHTML=tr.name.replace(' ','<br>');
 $('track').className=cfg.level===2?'long':cfg.level===3?'medium':'';
 $('length').textContent=(tr.len*2/1000).toFixed(2).replace('.',',')+' км';
 chooseActive($('levels').children,cfg.level);
 preview();
}
function selectCar(i,rebuild=true){
 cfg.car=mod(i,models.length);save();const m=spec(cfg.car);
 [...$('cars').children].forEach((b,j)=>b.style.setProperty('--paint',carPaint(j)));
 $('carName').textContent=m.name;
 $('carNo').textContent=pad(cfg.car+1)+' / '+pad(models.length);
 chooseActive($('cars').children,cfg.car);
 $('specs').innerHTML=[['Скорость',km(m.max)+' км/ч',m.max/100],['Разгон',(m.acc+m.turbo).toFixed(1)+' м/с²',(m.acc+m.turbo)/25],['Управляемость',Math.round(m.grip*84)+'%',m.grip*.79]].map(([k,v,x])=>'<div class="stat">'+k+'<b>'+v+'</b><div><i style="width:'+100*clamp(x)+'%"></i></div></div>').join('');
 if(rebuild&&state==='garage')render.build(null);
}
let rankingPoints=false;
function board(){
 $('rankMode').textContent=rankingPoints?'Показать время':'Показать очки';
 $('recordTitle').textContent=rankingPoints?'Лучшие очки заезда':'Лучшее время заезда';
 $('board').innerHTML='<div class="scoreRow"><div>Трасса</div><div>Лёгкая</div><div>Средняя</div><div>Сложная</div></div>'+routes.map(([name],i)=>'<div class="scoreRow"><div>'+pad(i+1)+'　'+name+'</div>'+[0,1,2].map(j=>{
  const b=cfg.best[i+'-'+j];return '<div>'+(b?(rankingPoints?(b.points||0).toLocaleString('ru-RU')+' <span>очк.</span>':(b.rank===1?'<i>★</i>':'')+fmt(b.t)+' <span>'+b.rank+' м.</span>'):'—')+'</div>';
 }).join('')+'</div>').join('');
}
function panel(html){
 $('overlay').hidden=!html;$('panel').innerHTML=html||'';
}
function menu(name='race'){
 if(state==='loading')return;
 dropLink();writeLabel("rivals","");setInside(false);workshop=false;trial=null;$('shop').hidden=true;wallet();
 keys.clear();state='menu';session=null;panel();tab=name;
 $('hud').hidden=true;$('menu').hidden=false;$('view').hidden=true;
 $('menu').className=name==='garage'?'showroom':name==='scores'?'records':'';
 for(const b of document.querySelectorAll('nav [data-tab]')){
  $(b.dataset.tab).hidden=b.dataset.tab!==name;b.classList.toggle('selected',b.dataset.tab===name);
 }
 sound.sync();
 if(name==='garage'){selectCar(cfg.car,false);launch(true)}
 else{if(render)render.clear();if(name==='scores')board();else selectTrack(cfg.level)}
}
let lastFrame=performance.now(),accumulator=0;
async function launch(garage=false,link=null){
 if(state==='loading')return;
 panel();state='loading';keys.clear();sound.init();sound.sync();
 $('loading').hidden=false;$('loading').querySelector('span').textContent=garage?'Гараж':'Этап '+pad(cfg.level+1)+' • '+routes[cfg.level][0];
 await ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 try{
  if(link&&net!==link)return;
  render??=new Graphics();
  session=garage?null:new Race();
  if(link)grid(session,link);
  render.build(session);
  $('view').hidden=false;$('menu').hidden=!garage;$('hud').hidden=garage;
  if(garage)render.showroom(0);
  else{render.race(session,0);hud(session)}
  state=garage?'garage':'racing';
  accumulator=0;lastFrame=performance.now();
  if(link){link.loaded=true;link.socket.send('R');sendKeys()}
 }catch(err){
  console.error(err);state='menu';menu();
  panel('<h2>Ошибка 3D</h2><p class="brief">Не удалось запустить графику. Откройте игру в Edge или Chrome с включённым аппаратным ускорением.</p><div id="errorText"></div><button id="ok" class="secondary">Закрыть</button>');
  $('errorText').textContent=err.message;$('ok').onclick=()=>panel();
 }finally{$('loading').hidden=true}
}
const settingsControls=['W S|Газ и тормоз','A D|Руль','Space|Дрифт','Shift|Нитро','C|Камера','Q|Обзор назад','E|Мина','R|На трассу','Esc|Пауза','F|Полный экран','Z X|Бочки','V B|Сальто вперёд / назад','G H|360° / кувырок','ЛКМ|Осмотр салона','F3|FPS, CPU и GPU'];
function prefs(){
 const select=(key,title,opts)=>'<div class="caption">'+title+'</div><div class="choice" id="'+key+'">'+opts.map((op,i)=>'<button class="'+(Number(cfg[key])===i?'selected':'')+'">'+op+'</button>').join('')+'</div>';
 panel('<h2>Настройки</h2><button class="close" id="close">'+icon('close')+'</button>'+select('quality','Разрешение 3D',['Низкое','Среднее','Высокое'])+select('ray','Трассировка отражений',['Выкл.','Вкл.'])+select('volume','Звук',['Выкл.','Вкл.'])+'<div class="caption">Управление</div><div class="controls">'+settingsControls.map(e=>'<div><kbd>'+e.replace('|','</kbd>')+'</div>').join('')+'</div><button class="primary" id="ok">Готово</button>');
 for(const key of ['quality','ray','volume'])[...$(key).children].forEach((b,i)=>b.onclick=()=>{
  cfg[key]=key==='quality'?i:!!i;chooseActive($(key).children,i);save();volumeIcon();render?.resize();preview();
 });
 $('ok').onclick=$('close').onclick=()=>{if(state==='paused')pause();else panel()};
}
function pause(){
 if(session?.online&&state==='racing'){networkPause();return}
 if(!session||!['racing','paused'].includes(state))return;
 state='paused';keys.clear();sound.sync();
 panel('<h2>Пауза</h2><div class="brief">'+session.track.name+'  •  '+models[cfg.car].name+'<br>Круг '+session.lap+' из 2　'+fmt(Math.max(0,session.t))+'</div><button class="primary" id="resume">Продолжить</button><button class="secondary" id="again">Заново</button><button class="secondary" id="config">Настройки</button><button class="secondary" id="quit">В меню</button>');
 $('resume').onclick=resume;$('again').onclick=()=>launch();$('quit').onclick=()=>menu();$('config').onclick=prefs;
}
function resume(){panel();state='racing';lastFrame=performance.now();sound.init()}
function finish(r){
 if(r.online){dropLink();panel()}
 state='result';keys.clear();sound.sync();sound.effect(695,.32,.11,1120);
 const prize=pay(r);
 const key=cfg.level+'-'+cfg.diff, record=!cfg.best[key]||cfg.best[key].t>r.t;
 const points=Math.max(cfg.best[key]?.points||0,r.points);
 if(record)cfg.best[key]={rank:r.rank,t:r.t};
 cfg.best[key].points=points;save();
 panel('<div class="eyebrow"><em></em>'+r.track.name+'</div><h2 style="margin-top:1rem">'+(r.rank===1?'Победа!':r.rank+' место')+'</h2><div class="brief">Время　'+fmt(r.t)+(record?'　★ Рекорд':'')+'<br>Дрифт　'+Math.round(r.driftTotal)+' м<br>Машина　'+models[cfg.car].name+'</div><button class="primary" id="next">'+(cfg.level===5?'К первой трассе':'Следующий этап')+'</button><button id="again" class="secondary">Ещё заезд</button><button class="secondary" id="quit">В меню</button>');
 $('panel').querySelector('.brief').insertAdjacentHTML('beforeend','<br>Очки　'+r.points+'　•　Серия ×'+r.topCombo.toFixed(2)+'<br>Трюки　'+r.tricks+'　•　Сбито　'+r.smashes+'　•　Срезки　'+r.shortcuts+'<div class="payday">+'+money(prize.total)+'</div>За место　'+money(prize.base)+'　 •　 За очки　'+money(prize.bonus)+'<br>Баланс　'+money(cfg.credits));
 $('quit').insertAdjacentHTML('beforebegin','<button class="secondary" id="toGarage">В гараж</button>');
 $('toGarage').onclick=()=>menu('garage');
 if(r.online){
  $('next').textContent='Найти новый заезд';$('next').onclick=online;$('again').hidden=true;$('quit').onclick=()=>menu();return;
 }
 $('next').onclick=()=>{selectTrack(cfg.level+1);launch()};$('again').onclick=()=>launch();$('quit').onclick=()=>menu();
}
function minimap(r){
 const t=r.track,c=$('map').getContext('2d');
 if(!t.map){
  const b=new T.Box3().setFromPoints(t.pts),center=b.getCenter(new V()),size=b.getSize(new V());
  const scale=Math.min(385/size.x,264/size.z);
  t.toXY=p=>[230+(p.x-center.x)*scale,165+(p.z-center.z)*scale];
  t.map=canvas2(460,330,g=>{
   g.beginPath();for(let i=0;i<t.n;i+=4)g.lineTo(...t.toXY(t.pts[i]));g.closePath();
   g.strokeStyle='#060914bb';g.lineWidth=19;g.stroke();g.strokeStyle='#eef1ffb0';g.lineWidth=9;g.stroke();
   for(const f of t.forks){g.beginPath();for(let i=0;i<=60;i++)g.lineTo(...t.toXY(f.sample(lerp(f.start,f.end,i/60)).p));g.strokeStyle='#4cf8d1';g.lineWidth=5;g.stroke()}
   const [x,y]=t.toXY(t.pts[0]);g.fillStyle='white';g.fillRect(x-14,y-3,28,6);
  });
 }
 c.clearRect(0,0,460,330);c.drawImage(t.map,0,0);
 for(let i=r.field.length-1;i>=0;i--){
  if(r.field[i].out)continue;
  const a=t.at(r.field[i].s,0,0,r.field[i].f);c.save();c.translate(...t.toXY(a.p));c.rotate(-a.yaw);c.beginPath();
  if(i)c.arc(0,0,8,0,TAU);else{c.moveTo(0,-24);c.lineTo(17,17);c.lineTo(0,10);c.lineTo(-17,17);c.closePath()}
  c.fillStyle=i?r.field[i].human?'#38fbe6':'#fff':'#ff421c';c.strokeStyle=i?'#181922':'white';c.lineWidth=3;c.stroke();c.fill();c.restore();
 }
}
function hud(r){
 const p=r.player;
 $('hud').classList.toggle('driver',cfg.cam===1&&!held('KeyQ'));
 writeLabel('xp',r.points.toLocaleString('ru-RU')+' ОЧК.');
 const active=r.chainEnd>r.t&&r.t>0;
 writeLabel('gain',active?r.action+'　+'+r.lastGain+'　×'+r.combo.toFixed(2):'');
 $('timerBar').style.transform='scaleX('+(active?(r.chainEnd-r.t)/4.5:0)+')';
 const x=mod(p.s,r.track.len),fork=r.track.forks.find(f=>f.start>x&&f.start-x<145);
 const jump=r.track.ramps.find(q=>q.s>x&&q.s-x<94);
 writeLabel('guide',p.trick?p.trick.name:jump||p.air||p.ramp?'Z / X　Бочка　 •　 V / B　Сальто　 •　 G　360°　 •　 H　Кувырок':fork?(fork.side<0?'←　A　Левее':'D　Правее　→')+'　 •　 Срезка через '+Math.ceil(fork.start-x)+' м':p.f?'Срезка　−'+p.f.saving+' м':'');
 writeLabel('field',' / '+r.cars.length);writeLabel('pos',r.rank);writeLabel('time',fmt(Math.max(0,r.t)));writeLabel('lap','Круг '+r.lap+' / 2');
 writeLabel('cameraName',held('KeyQ')?'Назад':'C　'+cameras[cfg.cam]);
 writeLabel('kmh',km(p.v));writeLabel('gear',p.v<0?'R':Math.min(7,1+Math.floor(p.v/16)));
 $('nitro').firstElementChild.style.transform='scaleX('+p.nitro/100+')';
 writeLabel('count',r.t<0?Math.min(3,Math.ceil(-r.t)):r.t<.78?'Старт!':'');
 $('streaks').style.opacity=p.burn?1:0;$('flash').style.opacity=r.flash;
 writeLabel('message',r.t<0?'':r.until>r.t?r.notice:r.drift?'Дрифт  '+Math.round(r.drift)+' м':p.nos?'Нитро':'');
 $('message').style.color=r.until>r.t?r.color:p.nos?colors[0]:'#fff';
 writeLabel('equip',[p.shield?'Щит '+Math.ceil(p.shield)+' с':'',p.bombs?'[E] Мины × '+p.bombs:'',p.boost?'Турбо':''].filter(Boolean).join('　•　'));
 writeLabel('tips',r.t<6&&!$('guide').textContent?'WASD  •  Руль и газ　　 Пробел  •  Дрифт　　 Shift  •  Нитро':'');
 minimap(r);
}
function frame(now){
 requestAnimationFrame(frame);
 const active=state==='racing'||state==='garage'||(state==='menu'&&tab==='race'&&render?.hero);
 if(!active)return;
 meter.begin(now);
 try{drawFrame(now)}finally{meter.end()}
}
function drawFrame(now){
 const dt=clamp((now-lastFrame)*.001,0,.12);lastFrame=now;
 if(state==='menu'&&tab==='race'&&render?.hero&&!$('view').hidden){render.spin(dt);return}
 if(state==='garage'){render.showroom(dt);return}
 if(state!=='racing')return;
 if(session.online)playOnline(session,dt);
 else{
  accumulator+=dt;
  while(accumulator>=1/120){session.step(1/120);accumulator-=1/120}
 }
 render.race(session,dt);hud(session);sound.sync();if(session.done)finish(session);
}
function volumeIcon(){
 $('sound').innerHTML=icon(cfg.volume?'volume':'mute');sound.sync()
}
function toggleSound(){cfg.volume=!cfg.volume;save();volumeIcon()}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
function escapeKey(){
 if($('close')){$('close').click();return}
 if(state==='garage'&&render.inside){setInside(false);return}
 if(workshop){toggleShop(false);return}
 if(state==='paused')resume();
 else if(state==='racing')pause();
 else if(state!=='loading')menu();
}
addEventListener('keydown',e=>{
 const k=e.code;
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.target.tagName==='INPUT'){
  if(k==='Escape')escapeKey();
  if(k==='Enter')$('find')?.click();return;
 }
 if(['Space','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','Enter'].includes(k))e.preventDefault();
 keys.add(k);if(e.repeat)return;
 if(k==='Escape'||k==='KeyP'){escapeKey();return}
 if(k==='F3'){e.preventDefault();meter.toggle();return}
 if(k==='KeyF')fullscreen();if(k==='KeyM')toggleSound();
 if(!$('overlay').hidden){
  if(k==='Enter')$('panel').querySelector('.primary, #ok')?.click();
  return;
 }
 if(state==='racing'){
  if(session.online){
   sendKeys(k);
   if(k==='KeyC'){cfg.cam=(cfg.cam+1)%cameras.length;save()}return;
  }
  if(stuntKeys[k])session.stunt(k);
  if(k==='KeyE')session.drop();
  if(k==='KeyC'){cfg.cam=(cfg.cam+1)%cameras.length;save()}
  if(k==='KeyR')session.recover();
 }else if(state==='menu'||state==='garage'){
  const shift=k==='ArrowLeft'?-1:k==='ArrowRight'?1:0;
  if(state==='garage'&&render.inside)return;
  if(workshop){
   if(shift)offer(mod(selection+shift,parts[part][2].length));
   if(k==='Enter')$('buy').click();return;
  }
  if(shift){if(tab==='race')selectTrack(cfg.level+shift);if(tab==='garage')selectCar(cfg.car+shift)}
  if(k==='Enter'){if(tab==='race')launch();else menu()}
 }
});
addEventListener('keyup',e=>{keys.delete(e.code);sendKeys()});
addEventListener('blur',()=>{keys.clear();sendKeys();if(state==='racing'&&!session.online)pause()});
addEventListener('resize',()=>{render?.resize();preview()});
$('garage').addEventListener('pointerdown',e=>{
 if(state==='garage'&&!render.inside&&!e.target.closest('button')){render.drag=e.clientX||.01;render.last=performance.now()}
});
addEventListener('pointermove',e=>{
 if(state==='garage'&&render.drag){render.angle+=(e.clientX-render.drag)*.012;render.drag=e.clientX||.01;render.last=performance.now()}
});
addEventListener('pointerup',()=>{if(render)render.drag=false});
$('poster').style.backgroundImage='url('+ART.hero+')';
document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>menu(b.dataset.tab));
const tick='<i class="tick">'+icon('tick')+'</i>';
routes.forEach(([name],i)=>{
 const b=document.createElement('button');b.className='card';b.innerHTML='<div class="land"></div><span>'+pad(i+1)+'</span><b>'+name+'</b>'+tick;
 b.onclick=()=>selectTrack(i);$('levels').append(b);
 ready.then(()=>{
  const img=assets.tracks,w=img.width/2,h=img.height/3;
  const land=slice(img,i%2*w+2,Math.floor(i/2)*h+2,w-4,h-4);
  b.firstChild.style.backgroundImage='url('+land.toDataURL('image/webp',.94)+')';
 });
});
models.forEach((m,i)=>{
 const b=document.createElement('button');b.className='carTile';b.style.setProperty('--paint',m.paint);
 b.innerHTML='<em></em><div><small>'+m.type+'</small>'+m.name+'</div>'+tick;
 b.onclick=()=>selectCar(i);$('cars').append(b);
});
[...$('difficulty').children].forEach((b,i)=>b.onclick=()=>{cfg.diff=i;chooseActive($('difficulty').children,i);save()});
chooseActive($('difficulty').children,cfg.diff);
$('sound').onclick=toggleSound;$('fullscreen').onclick=fullscreen;$('prefs').onclick=prefs;
$('currentCar').onclick=()=>menu('garage');
$('rankMode').onclick=()=>{rankingPoints=!rankingPoints;board()};
$('online').onclick=online;
$('play').onclick=()=>launch();$('pause').onclick=pause;$('choose').onclick=$('back').onclick=()=>menu();
mountShowcase();mountShop();volumeIcon();menu();requestAnimationFrame(frame);
