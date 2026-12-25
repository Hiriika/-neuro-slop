// A wallet is shared by the garage. Ownership and the installed build belong to a car.
const freshBuild=()=>({paint:0,wing:0,bumper:0,skirt:0,rims:0,livery:0,diffuser:0,engine:0,gearbox:0,turbo:0,tyres:0,n2o:0,owned:[]});
cfg.cars=models.map((_,i)=>({...freshBuild(),...cfg.cars?.[i]}));
cfg.credits??=2200;
// Previous records are preserved separately since the new circuits are longer.
if(cfg.layout!==2){cfg.oldBest=cfg.best;cfg.best={};cfg.layout=2}
let admin=false,workshop=false,trial=null;
const parts={
 paint:['Окраска',['Заводская','Ледник','Графит','Алый','Лава','Лимон','Лайм','Бирюза','Кобальт','Ирис','Фуксия','Бронза'],[0,300,300,400,400,500,500,500,600,600,650,750]],
 wing:['Спойлер',['Заводской','Без крыла','Утиный хвост','Карбон GT','Двойное крыло'],[0,0,850,1550,2250]],
 bumper:['Бампер',['Заводской','Сплиттер','Дорожный GT','Штурмовой'],[0,700,1400,2100]],
 skirt:['Пороги и опоры',['Заводские','Карбон','Аэролезвия','Трубчатые опоры'],[0,600,1100,1650]],
 diffuser:['Диффузор',['Заводской','Трек','Вертикальные рёбра','Гоночный'],[0,550,1100,1750]],
 rims:['Диски',['Заводские','Титан • 5','Золото • 12','Чёрный хром • 7'],[0,650,1200,1550]],
 livery:['Графика',['Оригинал','Двойная полоса','Отсечка','Спектр'],[0,350,600,750]],
 engine:['Двигатель','Скорость и тяга на разгоне',[0,1400,2650,4300]],
 gearbox:['Трансмиссия','Быстрее разгон и выше предельная скорость',[0,1050,1900,3050]],
 turbo:['Турбонаддув','Больше тяги на высокой скорости',[0,1300,2450,3850]],
 tyres:['Шины и тормоза','Лучшее сцепление и торможение',[0,950,1800,2750]],
 n2o:['Нитросистема','Дольше разгон и быстрее подзарядка',[0,900,1750,2800]]
};
const paintCodes=[null,'#f2f5ff','#272d3a','#ea1912','#ff5717','#ffd320','#9ef321','#08d7cb','#1c59fa','#7e30e4','#fb2581','#bc7840'];
const buildLevel=k=>(k.engine+k.turbo+k.gearbox+k.n2o+k.tyres)/15;
const carPaint=(i,build=cfg.cars[i])=>paintCodes[build.paint]||models[i].paint;
const money=v=>v.toLocaleString('ru-RU')+' CR';
function spec(i,kit=cfg.cars[i]){
 const base=models[i];
 return {...base,paint:carPaint(i,kit),max:base.max+kit.engine*1.65+kit.gearbox*.75+kit.turbo*1.05,
  acc:base.acc+kit.engine*.7+kit.gearbox*.57,grip:base.grip+kit.tyres*.049,
  brakes:32+kit.tyres*2.35,turbo:kit.turbo*1.06,regen:7.5+kit.n2o*1.35,drain:24-kit.n2o*1.9};
}
function owned(kit,key,n){return !n||kit.owned.includes(key+':'+n)}
function price(kit,key,n){
 if(owned(kit,key,n))return 0;
 const p=parts[key][2];
 if(Array.isArray(parts[key][1]))return p[n];
 let sum=0;for(let j=1;j<=n;j++)if(!owned(kit,key,j))sum+=p[j];
 return sum;
}
function install(i,key,n){
 const kit=cfg.cars[i],cost=price(kit,key,n);
 if(!admin&&cfg.credits<cost)return false;
 if(!admin)cfg.credits-=cost;
 for(let j=Array.isArray(parts[key][1])?n:1;j<=n;j++)if(!owned(kit,key,j))kit.owned.push(key+':'+j);
 kit[key]=n;save();return true;
}
const prizes=[[2600,2050,1600,1200,900,650],[4100,3250,2550,1900,1350,900],[6500,5050,3850,2850,2100,1400]];
function pay(r){
 if(!r.done||r.reward)return r.reward;
 const base=prizes[r.difficulty][r.rank-1];
 const bonus=Math.min(Math.floor(r.points/12),Math.floor(base*.16));
 cfg.credits+=base+bonus;r.reward={base,bonus,total:base+bonus};
 save();return r.reward;
}
