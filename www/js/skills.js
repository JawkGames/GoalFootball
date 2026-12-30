import {clamp,norm,distance} from './config.js';
import {TEAMS,NATION_NAMES} from './content.js';
// original football fantasy mechanics: temporal motion plus independent field
// interaction, tuned costs and counterplay. All effects operate on match state.
const row=(id,name,color,kind,speed,lift,cost,effect,params={},desc='')=>Object.freeze({id,name,color,kind,speed,lift,cost,effect,params,desc});
export const SHOTS=[
 row('fire','Ateş Topu',0xff6b29,'straight',1.26,3.1,36,'push',{radius:1.6,force:5},'Yakın rakipleri iter; yağmur ateşi zayıflatır.'),
 row('ice','Buz Fırtınası',0x89e7ff,'straight',1.06,2.4,34,'slow',{radius:1.45,seconds:2.2},'Temas eden savunmacıyı yavaşlatır.'),
 row('lightning','Şimşek',0xffd531,'accelerate',.78,2.8,40,'stun',{accel:14,radius:1.3,stun:.7},'Bir anda hızlanır; yağmurda kuvvetlenir.'),
 row('dragon','Ejderha',0xf04b38,'wave',1.12,4.2,41,'push',{amp:4.4,freq:7,radius:1.3,force:3.3},'Havada kıvrılarak yaklaşır.'),
 row('meteor','Meteor',0xff7e36,'lob',1.02,12.4,45,'shock',{radius:2.1,force:5},'Yükselir, yere düştüğünde sarsıntı yapar.'),
 row('twister','Hortum',0x75d9e7,'spiral',1.0,3.2,42,'pull',{amp:3.3,freq:8,radius:2.7,force:4.2},'Spiral çizer, yakındakilerin dengesini bozar.'),
 row('quake','Deprem',0xc79054,'bounce',1.08,2.3,39,'shock',{bounce:.89,radius:2.1,force:4.8},'Her güçlü sekmede alan sarsıntısı.'),
 row('ghost','Hayalet',0xb7e2ff,'ghost',1.07,3.1,40,'phase',{invisible:.45},'Kısa süre saydamlaşır, savunma zamanlamasını zorlar.'),
 row('double','İkiz Top',0xa6d9ff,'illusion',1.02,3.0,35,'decoy',{count:2,amp:2.2},'Bir gerçek, bir yanıltıcı top.'),
 row('triple','Üçlü İllüzyon',0xbe8cff,'illusion',.97,3.7,43,'decoy',{count:3,amp:3.6},'İki sahte yanal yol gösterir.'),
 row('snake','Yılan',0x96da42,'wave',1.11,1.8,32,'none',{amp:5.7,freq:11},'Zemin üzerinde hızlı S çizgisi.'),
 row('boomerang','Bumerang',0xffbf6c,'curve',.99,4.3,38,'none',{curve:7.5,reverseAt:.55},'Önce dışa, ardından hedefe kıvrılır.'),
 row('drill','Matkap',0x9fd3ff,'straight',1.17,2.6,40,'pierce',{pierce:2,force:4},'İki fiziksel müdahaleye direnebilir.'),
 row('rocket','Roket',0xfd7b48,'accelerate',.64,2.3,42,'push',{accel:18,radius:.9,force:4},'Mesafe katettikçe hızlanır.'),
 row('heavy','Gülle',0x846d56,'straight',.92,1.2,40,'heavy',{force:8,radius:1.4},'Yavaş ama kaleciyi zorlayan ağır top.'),
 row('balloon','Balon',0xf7b6f4,'float',.72,7.0,29,'none',{hang:.6},'Havada yavaş süzülür sonra düşer.'),
 row('bounce','Zıpzıp',0xffed6b,'bounce',.95,5.3,34,'none',{bounce:1.08},'Yüksek ve yön değiştiren sekmeler.'),
 row('burrow','Yeraltı',0xb08b65,'burrow',1.02,.6,44,'phase',{prefix:.43},'Zemin altında kısa görsel iz, kaleye yaklaşınca çıkar.'),
 row('magnet','Mıknatıs',0x67e9da,'bend',.96,3.1,44,'none',{bend:3.1},'Kaleci konumuna göre ters köşeyi arar.'),
 row('void','Kara Delik',0x8964dd,'spiral',.91,2.9,43,'pull',{amp:1.9,freq:4.5,radius:3.4,force:6.1},'Yakındaki rakipleri çekerek dengesini bozar.'),
 row('sun','Güneş',0xffd45c,'straight',1.11,4.3,41,'blind',{radius:3.2,seconds:1.7},'Kısa süre kalecinin tepki keskinliğini azaltır.'),
 row('eclipse','Ay Tutulması',0x7d86c6,'ghost',1.02,2.7,38,'decoy',{count:2,amp:1.1,invisible:.65},'Gölge yanıltması ve görünürlük değişimi.'),
 row('sonic','Ses Duvarı',0x98e9ff,'surge',1.48,1.4,39,'shock',{burst:.25,radius:1.7,force:3.6},'Kısa hız darbesi yaratır.'),
 row('spiral','Kasırga',0x79b5f9,'spiral',1.09,3.7,42,'pull',{amp:3.8,freq:13,radius:1.8,force:3.8},'Dar hızlı spiral.'),
 row('zeppelin','Zeplin',0xffece1,'float',1.04,9.2,36,'none',{hang:.82},'Yükselip tepede bekler.'),
 row('wall','Duvar Sekmesi',0xf4b87a,'ricochet',1.1,1.8,39,'ricochet',{pierce:1},'İlk müdahaleden yön değiştirerek seker.'),
 row('chain','Zincir Şimşek',0xffde4c,'accelerate',.91,2.8,43,'chain',{accel:8,radius:2.8,stun:.8},'Birden fazla yakın savunmacıya sıçrar.'),
 row('lava','Lav',0xe54731,'straight',1.13,1.0,38,'trail',{radius:1.3,seconds:1.8},'Yerde sıcak alan izi bırakır.'),
 row('avalanche','Çığ',0xd6f8ff,'grow',.92,2.2,44,'heavy',{grow:.78,radius:1.7,force:6},'İlerledikçe büyür.'),
 row('sand','Kum Fırtınası',0xe5c17d,'wave',1.02,2.6,34,'blind',{amp:2.8,freq:5,radius:2.1,seconds:1.3},'Toz, görüş ve tepkiyi etkiler.'),
 row('curve','Keskin Falso',0xffa9ce,'curve',1.05,2.1,34,'none',{curve:11,reverseAt:.70},'Son anda sert falsolanır.'),
 row('satellite','Uydu',0xe0b4ff,'illusion',1.05,3.8,39,'decoy',{count:3,amp:1.5,orbit:true},'Çevrede yörüngeli sahte toplar.'),
 row('time','Zaman Kırılması',0xc0caff,'pause',1.02,4.0,42,'stun',{pauseAt:.28,pauseTime:.38,radius:1.1,stun:.36},'Havada duraklayıp geri hızlanır.'),
 row('portal','Portal',0x9e68ef,'portal',1.10,2.4,48,'phase',{portalAt:.44,jump:4.0},'Bir boşluğu anlık geçer; kalecinin zamanlamasını zorlar.'),
 row('giant','Dev Top',0xffae5c,'grow',.92,3,45,'heavy',{grow:1.15,radius:2.0,force:7.2},'Temas alanı büyüyen ağır şut.'),
 row('tiny','Minik Top',0x9afaff,'shrink',1.15,1.6,33,'pierce',{shrink:.62,pierce:1},'Küçülerek dar bir boşluktan geçer.'),
 row('thunder','Gök Gürültüsü',0xf5dd97,'lob',1.09,6.2,40,'shock',{radius:2.1,stun:1.1,force:3.5},'İnişte kısa alan sersemletmesi.'),
 row('eagle','Kartal',0xade6fc,'dive',1.10,10.2,42,'push',{diveAt:.68,radius:1.4,force:5},'Yukarı yükselip keskin dalış yapar.'),
 row('wolf','Kurt Sürüsü',0xaca3ca,'illusion',1.24,2.4,41,'decoy',{count:3,amp:3.0,freq:10},'Art arda yanıltıcı koşu izleri.'),
 row('tiger','Kaplan Pençesi',0xff9e41,'zigzag',1.12,2.1,38,'push',{amp:6.2,freq:6,radius:1.2,force:3.4},'Üç keskin yanal değişim.'),
 row('wave','Deniz Dalgası',0x4dd9e6,'wave',1.07,3.9,36,'push',{amp:2.7,freq:4,radius:1.65,force:4.0,liftWave:2.4},'Yerden dalga şeklinde yükselir.'),
 row('crystal','Kristal',0x9ad7ff,'straight',1.10,3.1,35,'decoy',{count:3,amp:.85},'Yanıltıcı kristal izler bırakır.'),
 row('pendulum','Sarkaç',0xb2a4f5,'wave',.96,5.8,38,'none',{amp:6.8,freq:3.8},'Geniş yanal yaylar çizer.'),
 row('reverse','Ters Falso',0xffbb87,'curve',1.07,3.3,36,'none',{curve:-8.7,reverseAt:.45},'Zıt iki eğriyle kaleciyi şaşırtır.'),
 row('pressure','Basınç Topu',0x9cb8e9,'straight',1.17,1.7,40,'heavy',{radius:1.4,force:6.7,parry:.28},'Yakalamayı zorlaştırır.'),
 row('rainbow','Gökkuşağı',0xe7b2fa,'lob',.88,12.8,35,'none',{rainbow:true},'Çok yüksek açıyla kaleci üzerinden aşar.'),
 row('comet','Komet',0x77e4fa,'accelerate',.92,4.6,42,'trail',{accel:9,radius:1.2,seconds:1.3},'Hızlanan enerji izi.'),
 row('field','Manyetik Alan',0xb8b6f7,'bend',1.03,2.6,40,'pull',{bend:2.05,radius:2.5,force:2.9},'Yakın savunmacıların yönünü saptırır.'),
 row('infinite','Sonsuz Sekme',0xfdd779,'bounce',1.00,3.4,44,'ricochet',{bounce:1.12,pierce:2},'Her sekmede sınırlı hız kazanır.'),
 row('verdict','Son Hüküm',0xffdf7b,'surge',1.48,5.0,100,'heavy',{burst:.35,force:9,radius:2.1,pierce:2},'Tam enerjiye ihtiyaç duyan güçlü nihai şut.'),
 row('crescent','Kızıl Hilal',0xef3749,'curve',1.20,3.4,42,'push',{curve:8.9,reverseAt:.55,radius:1.5,force:4.1},'Hilal çizerek hedefe yaklaşır.'),
 row('steel','Çelik Duvar',0xb7d6ef,'straight',1.14,2.0,40,'heavy',{radius:1.5,force:6.5},'Sert, ağır bir enerji vuruşu.'),
 row('storm','Fırtına Kalkanı',0xc7e9ff,'spiral',1.07,3.7,39,'pull',{amp:2.7,freq:8,radius:2.1,force:3.0},'Rüzgârla dönen özel teknik.'),
 row('bull','Boğa Hücumu',0xea695a,'surge',1.30,2.1,43,'push',{burst:.3,radius:1.7,force:6},'Ağır hız atağı.'),
 row('aurora','Kuzey Işıkları',0x78e8d9,'illusion',1.04,5.5,42,'decoy',{count:2,amp:2.6},'Kutup ışığı renkli sahte iz.'),
 row('hammer','Fiyort Çekici',0xbdc7e2,'dive',1.16,9.6,44,'shock',{diveAt:.55,radius:2.2,force:6},'Güçlü dik iniş.'),
 row('jumper','Dev Sıçrayış',0xffcd6d,'bounce',1.08,6.5,38,'none',{bounce:.96},'Güçlü yer sekmeleri.')
];
// Nation variants are data-driven physical differences, not recolored aliases.
const foundation=[...SHOTS],baseById=Object.fromEntries(foundation.map(s=>[s.id,s]));
const turkey=[
 ['Demir Duvarı','steel'],['Bozkurt Hücumu','wolf'],['Karadeniz Fırtınası','twister'],['Kapadokya Yükselişi','jumper'],['Yıldız Patlaması','sun'],['Kızıl Hilal','crescent'],['İstanbul Boğazı','wave'],['Ege Dalgası','double'],['Erciyes Çığı','avalanche'],['Anadolu Ateşi','fire'],['Çelik Kartal','eagle'],['Ay Yıldız Birleşimi','thunder']
];
for(let i=0;i<turkey.length;i++){const [name,id]=turkey[i],b=baseById[id]||foundation[i];SHOTS.push(row('turkey-'+i,name,b.color,b.kind,b.speed*(1.03+i*.004),b.lift+.15*(i%3),b.cost+1,b.effect,{...b.params,radius:(b.params.radius||1.5)+.12*(i%4)},b.desc+' Türkiye milli takımına özel.'));}
for(const t of TEAMS){for(let i=0;i<4;i++){const base=i===0?baseById[t.power]:foundation[(t.index*11+i*17)%foundation.length],b=base||foundation[t.index%foundation.length],power=i===3;
 const name=i===0?NATION_NAMES[t.index]:i===1?t.name+' Akını':i===2?t.name+' Kalesi':t.name+' Nihai Gücü';
 const params={...b.params};if(params.amp)params.amp*=.88+(t.index%7)*.045+i*.025;if(params.accel)params.accel+=t.index%5+i;if(params.freq)params.freq+=i*.35;if(params.radius)params.radius+=.10*(t.index%4)+i*.10;if(params.force)params.force+=.15*(t.index%5);if(params.curve)params.curve*=1+i*.12;if(params.count)params.count=Math.min(4,params.count+(i===3?1:0));
 SHOTS.push(row('nation-'+t.id+'-'+i,name,i===0?b.color:t.main,b.kind,b.speed*(.94+.012*(t.index%9)+i*.055),b.lift+(t.index%5)*.14+i*.22,power?68:Math.min(58,b.cost+1+i*3),b.effect,params,b.desc+' '+t.name+' milli tekniği.'));}}
export const SHOT_MAP=Object.fromEntries(SHOTS.map(s=>[s.id,s]));
export const LEARNABLE=SHOTS.filter(s=>s.cost<100);
export const COMBINATIONS=[
 ['fire','twister','Ateş Kasırgası','spiral',0xff672c,'trail',{amp:4,freq:9,radius:2.4,seconds:2}],
 ['ice','lightning','Elektrikli Buzul','accelerate',0x83dfff,'chain',{accel:12,radius:2.5,stun:.9}],
 ['meteor','quake','Kıyamet Darbesi','lob',0xffa34d,'shock',{radius:3,force:7}],
 ['ghost','double','Hayalet Ordusu','illusion',0xbc8bff,'decoy',{count:4,amp:3.6}],
 ['rocket','drill','Delici Enerji','accelerate',0xff934d,'pierce',{accel:15,pierce:3}],
 ['portal','curve','Boyut Şutu','portal',0x9d82f1,'phase',{portalAt:.55,jump:4.2}],
 ['crescent','meteor','Yıldız Yağmuru','dive',0xff5358,'shock',{radius:2.5,force:5.8}]
].map(([a,b,name,kind,color,effect,params],i)=>({...row('combo-'+i,name,color,kind,1.25,kind==='lob'||kind==='dive'?10:3.6,65,effect,params,'Öğrenilen iki tekniğin birleşimi.'),requires:[a,b]}));
for(const s of COMBINATIONS)SHOT_MAP[s.id]=s;
export const KEEPER_POWERS=['Çelik Duvar','Dev Eller','Işınlanma','Tornado Yumruğu','Buz Kalkanı','Enerji Emme','Ayna Savunması','Gölge Kaleci','Kartal Refleksi','Yerçekimi','Son Nefes','Roket Yumruk','Zaman Yavaşlatma','Kale Mührü','İkinci Şans'];
export const TEAM_MOVES=['İkiz röveşata','Çift ayak süper şutu','Omuzdan sıçrama','Havada üçlü pas','Zincirleme vole','Birleşik savunma duvarı','Kaleci ve defans ortak kurtarışı','Sahte şut kombinasyonu','Ay Yıldız'];
export function beginSpecial(def,ball,player,match){
 const d=norm(ball.vx,ball.vz);
 ball.special={id:def.id,t:0,vx:d.x,vz:d.z,direction:player.team===0?1:-1,side:match.rng()<.5?-1:1,base:Math.hypot(ball.vx,ball.vz),hits:[],bounces:0,paused:false,portal:false,offset:0};
}
export function specialStep(ball,match,dt){
 const s=ball.special;if(!s)return;
 const d=SHOT_MAP[s.id];if(!d){ball.special=null;return;}
 const p=d.params,speed=Math.hypot(ball.vx,ball.vz),side=s.side; s.t+=dt;
 const lateral={x:-s.vz,z:s.vx};
 switch(d.kind){
  case'wave':case'spiral':case'zigzag':{
   const f=d.kind==='zigzag'?(Math.sin(s.t*p.freq)>0?1:-1):Math.sin(s.t*p.freq);
   const v=f*p.amp*side;ball.vx+=lateral.x*v*dt*3;ball.vz+=lateral.z*v*dt*3;
   if(p.liftWave)ball.vy+=Math.sin(s.t*p.freq)*p.liftWave*dt;break;}
  case'curve':{const turn=(s.t<(p.reverseAt||.55)?1:-1)*side*p.curve;ball.vx+=lateral.x*turn*dt;ball.vz+=lateral.z*turn*dt;break;}
  case'accelerate':ball.vx+=s.vx*p.accel*dt;ball.vz+=s.vz*p.accel*dt;break;
  case'surge':if(s.t<p.burst){ball.vx+=s.vx*16*dt;ball.vz+=s.vz*16*dt;}break;
  case'float':if(s.t<p.hang&&ball.y>1){ball.vy+=match.gravity*dt*.76;ball.vx*=1-dt*.31;ball.vz*=1-dt*.31;}break;
  case'lob':if(s.t>.3)ball.vy-=dt*1.25;break;
  case'dive':if(s.t>p.diveAt)ball.vy-=dt*16;break;
  case'grow':ball.scale=1+Math.min(p.grow,s.t*p.grow*.58);break;
  case'shrink':ball.scale=Math.max(1-p.shrink,1-s.t*p.shrink);break;
  case'ghost':ball.visibility=s.t<p.invisible?.20:.90;break;
  case'burrow':if(s.t<p.prefix){ball.visibility=.20;ball.y=ball.radius*.4;ball.vy=0;}else{ball.visibility=1;ball.y=Math.max(ball.y,ball.radius);}break;
  case'bend':{const keeper=match.players.find(o=>o.team!==ball.lastTeam&&o.role==='KL');const away=keeper?clamp(-keeper.z*.16,-1,1):side;ball.vz+=away*p.bend*dt;break;}
  case'pause':if(s.t>=p.pauseAt&&s.t<p.pauseAt+p.pauseTime){if(!s.paused){s.oldV=[ball.vx,ball.vy,ball.vz];s.paused=true;}ball.vx=ball.vz=ball.vy=0;}else if(s.paused){[ball.vx,ball.vy,ball.vz]=s.oldV;s.paused=false;s.oldV=null;}break;
  case'portal':if(!s.portal&&s.t>=p.portalAt){s.portal=true;ball.x=clamp(ball.x+s.vx*p.jump,-31,31);ball.z=clamp(ball.z+s.vz*p.jump,-19,19);match.emit('portal',{x:ball.x,z:ball.z});}break;
 }
 // Fictional sports powers affect nearby opposing athletes; contact history
 // prevents a single shot draining a player every simulation frame.
 if(['push','pull','heavy','shock','slow','stun','chain','blind','trail'].includes(d.effect)){
  const r=p.radius||1.15;
  for(const athlete of match.players){
   if(athlete.team===ball.lastTeam||athlete.role==='KL'||s.hits.includes(athlete.id)||distance(ball,athlete)>r||ball.y>3.8)continue;
   s.hits.push(athlete.id);
   if(d.effect==='slow')athlete.slow=Math.max(athlete.slow,p.seconds||1.4);
   else if(d.effect==='blind'){athlete.slow=Math.max(athlete.slow,.5);athlete.confused=Math.max(athlete.confused,p.seconds||1);}
   else if(d.effect==='stun'||d.effect==='chain')athlete.stun=Math.max(athlete.stun,p.stun||.65);
   else if(d.effect==='trail')athlete.slow=Math.max(athlete.slow,p.seconds||1.1);
   else{
    const dir=norm(athlete.x-ball.x,athlete.z-ball.z),f=(p.force||3)/(1+athlete.stats.strength*.55)*(d.effect==='pull'?-1:1);
    athlete.vx+=dir.x*f;athlete.vz+=dir.z*f;athlete.stun=Math.max(athlete.stun,p.stun||.24);
   }
   match.emit('powerHit',{id:athlete.id,color:d.color,x:athlete.x,z:athlete.z});
  }
 }
 if(s.t>4.8){ball.special=null;ball.scale=1;ball.visibility=1;}
}
export function specialBounce(ball,match){
 const s=ball.special,d=s&&SHOT_MAP[s.id];if(!d)return;
 s.bounces++;
 if(d.params.bounce&&s.bounces<=4){ball.vy=Math.min(8,ball.vy*d.params.bounce);ball.vz+=(s.bounces%2?1:-1)*s.side*.7;}
 if(d.effect==='shock')match.emit('shock',{x:ball.x,z:ball.z,color:d.color,r:d.params.radius||2});
}
