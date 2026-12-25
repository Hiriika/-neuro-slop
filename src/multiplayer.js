let net=null;
const safeNick=x=>String(x).replace(/[^а-яА-ЯёЁa-zA-Z0-9 _-]/g,'').trim().slice(0,16);
function dropLink(){
 const link=net;net=null;
 if(!link)return;
 clearInterval(link.pulse);clearTimeout(link.timeout);link.socket.close();
}
function interrupted(message){
 dropLink();
 const display=()=>{
  menu();
  panel('<h2>Заезд по сети</h2><p id="issue" class="brief"></p><button id="retry" class="primary">К поиску</button><button class="secondary" id="close">В меню</button>');
  $('issue').textContent=message;
  $('retry').onclick=online;$('close').onclick=()=>panel();
 };
 if(state==='loading'){state='menu';$('loading').hidden=true}
 display();
}
function online(){
 if(state==='loading')return;
 if(state!=='menu'||tab!=='race')menu();
 dropLink();keys.clear();
 const local=location.hash==='#host';
 panel('<div class="eyebrow"><em></em>'+circuits[cfg.level].name+'　 /　 2–6 игроков</div><h2>По сети</h2><button class="close" id="close">'+icon('close')+'</button>'+
 '<label class="netlabel">Имя гонщика<input id="nickname" maxlength="16" spellcheck="false"></label>'+
 '<label class="netlabel">Адрес сервера<input id="host" maxlength="180" placeholder="192.168.1.5:6767" spellcheck="false"></label>'+
 '<div class="caption">Свободные места</div><div class="choice" id="fill"><button>Добавить ботов</button><button>Только игроки</button></div>'+
 '<div id="netAI"><div class="caption">Сложность ботов</div><div class="choice" id="serverDiff"><button>Лёгкая</button><button>Средняя</button><button>Сложная</button></div></div>'+
 '<p class="networkNote">На одном ПК запустите <b>APEX 67 Server.exe</b>. На остальных укажите адрес из его окна. Выберите одинаковую трассу и настройки ботов. Поиск идёт на выбранном сервере.</p>'+
 '<div id="netError"></div><button id="find" class="primary">'+icon('bots')+'Найти игроков</button>');
 $('nickname').value=cfg.nick||'Гонщик '+Math.floor(100+Math.random()*900);
 $('host').value=local?'127.0.0.1:6767':cfg.server||'127.0.0.1:6767';
 const fill=v=>{cfg.fill=v;chooseActive($('fill').children,v?0:1);$('netAI').hidden=!v};
 [...$('fill').children].forEach((el,i)=>el.onclick=()=>fill(!i));
 fill(cfg.fill!==false);
 const diff=i=>{cfg.diff=i;for(const k of ['difficulty','serverDiff'])chooseActive($(k).children,i)};
 [...$('serverDiff').children].forEach((el,i)=>el.onclick=()=>diff(i));
 diff(cfg.diff);
 $('close').onclick=()=>{panel();save()};
 $('find').onclick=()=>{
  const nick=safeNick($('nickname').value);
  if(!nick){$('netError').textContent='Введите имя буквами или цифрами.';return}
  let url;
  try{
   let raw=$('host').value.trim().replace(/^http/i,'ws');
   url=new URL(/^wss?:\/\//i.test(raw)?raw:'ws://'+raw);
   if(!['ws:','wss:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error();
   if(!url.port&&url.protocol==='ws:')url.port='6767';
   url.pathname='/race';
  }catch{$('netError').textContent='Пример адреса сервера 192.168.1.5:6767';return}
  cfg.nick=nick;cfg.server=$('host').value.trim();save();
  queueMatch(url.href);
 };
}
function queueMatch(url){
 sound.init();
 panel('<div class="eyebrow"><em></em>Сетевой заезд</div><h2>Поиск игроков</h2><div class="brief" id="queueLine">Подключение…</div><div id="gridList"></div><div class="networkNote" id="waitText"></div><button id="close" class="secondary">Отменить поиск</button>');
 $('close').onclick=()=>{dropLink();panel()};
 let socket;
 try{socket=new WebSocket(url)}catch{interrupted('Не удалось открыть сервер. Проверьте адрес.');return}
 const link=net={socket,packets:[],remaining:0,loaded:false,fill:cfg.fill,last:performance.now(),pulses:0};
 link.timeout=setTimeout(()=>{if(net===link)interrupted('Сервер не отвечает. Запустите APEX 67 Server.exe или проверьте адрес друга.')},9000);
 socket.onclose=()=>{if(net===link)interrupted('Связь потеряна. Проверьте адрес и убедитесь, что окно APEX 67 Server.exe открыто. Награда за прерванный заезд не начислена.')};
 socket.onopen=()=>{
  if(net!==link)return;
  socket.send('J3|'+cfg.level+(cfg.fill?cfg.diff:1)+Number(cfg.fill)+'|'+cfg.nick+'|'+[cfg.car,...kitFields.map(k=>installed()[k])].join(','));
  link.pulse=setInterval(()=>{
   if(socket.readyState!==1)return;
   if(performance.now()-link.last>15000){interrupted('Потеряно соединение с сервером.');return}
   socket.send('P');
  },3500);
 };
 socket.onmessage=({data})=>{
  if(net!==link)return;
  clearTimeout(link.timeout);link.last=performance.now();
  try{
   const [code,value,...rows]=data.split('|');
   if(code==='P')return;
   if(code==='E'){interrupted(value);return}
   if(code==='L'&&!link.list){
    writeLabel('queueLine',circuits[cfg.level].name+'　 •　 '+rows.length+' / 6　 •　 '+(link.fill?'С ботами':'Без ботов'));
    $('gridList').replaceChildren(...Array.from({length:6},(_,i)=>{
     const p=document.createElement('span');p.textContent=rows[i]?pad(i+1)+'　'+safeNick(rows[i]):'···';
     if(rows[i])p.className='found';return p;
    }));
    writeLabel('waitText',rows.length>1?'До подготовки трассы '+Number(value)+' с. '+(link.fill?'Остальные места займут боты.':'Стартуем без ботов.'):'Ждём ещё хотя бы одного игрока. Для старта нужны два человека.');
   }else if(code==='S'&&!link.list){
    if(!/^[0-5]$/.test(value)||rows.length<2||rows.length>6||Number(value)>=rows.length)throw Error();
    link.seat=Number(value);
    link.list=rows.map(row=>{
     const [name,car,...values]=row.split(',');
     if(!/^[0-5]$/.test(car)||values.length!==kitFields.length)throw Error();
     const kit=freshBuild();
     kitFields.forEach((k,i)=>{
      const v=Number(values[i]);if(!Number.isInteger(v)||v<0||v>=parts[k][2].length)throw Error();
      kit[k]=v;
     });
     return {name:safeNick(name),model:Number(car),kit};
    });
    launch(false,link);
   }else if(code==='T'&&link.loaded){
    const packet=value.split(',').map(Number);
    if(packet.length!==link.list.length||!packet.every(i=>Number.isInteger(i)&&i>=-1&&i<=16383)||link.packets.length>1850)throw Error();
    link.packets.push(packet);
   }
  }catch{interrupted('Ошибка обмена данными. Убедитесь, что у всех игроков одинаковая версия игры.')}
 };
}
function sendKeys(action=''){
 if(!net?.loaded||net.socket.readyState!==1||!$('overlay').hidden)return;
 let v=0;
 for(const k of keys)v|=driveBits[k]||0;
 const t=taps.indexOf(action);
 if(t>=0)v|=64<<t;
 if(v!==net.prev){net.socket.send('I'+v);net.prev=v&63}
}
function playOnline(r,dt){
 if(!net)return;
 const backlog=net.packets.length*4+net.remaining;
 // Keep at most one packet buffered between animation frames. Catch up
 // on every step after a long render, never discard an input packet.
 accumulator=Math.min(.09,accumulator+dt);
 let steps=Math.min(backlog,Math.max(Math.floor(accumulator*120),backlog-4));
 while(steps-->0&&!r.done){
  if(!net.remaining){applyControls(r,net.packets.shift());net.remaining=4}
  r.step(1/120);net.remaining--;
  accumulator=Math.max(0,accumulator-1/120);
 }
 if(!backlog)accumulator=0;
 const status=r.cars.filter(c=>c.human&&!c.out).sort((a,b)=>b.s-a.s).map(c=>(c===r.player?'● ':'')+c.name+'　'+(c.finish?'Финиш':c===r.player?'Вы':Math.round(c.s-r.player.s)+' м')).join('\n');
 writeLabel('rivals',status);
}
function networkPause(){
 keys.clear();sendKeys();
 if($('resume')){panel();sendKeys();return}
 panel('<h2>Сетевой заезд</h2><p class="brief">Гонка продолжается. Если вы выйдете, награда за этот заезд не начислится.</p><button class="primary" id="resume">Вернуться</button><button class="secondary" id="quit">Покинуть заезд</button>');
 $('resume').onclick=()=>{keys.clear();panel();sendKeys()};$('quit').onclick=()=>menu();
}
