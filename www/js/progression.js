import {CFG,VERSION,clamp,randomSeed} from './config.js';
import {TEAMS,HIDDEN_TEAMS,TEAM_MAP,roster,FORMATIONS,COMPETITIONS} from './content.js';
import {LEARNABLE,SHOT_MAP,COMBINATIONS} from './skills.js';
const KEY='goalfootball-profile-v1',BACKUP=KEY+'-backup';
export const RARITIES=['Standart','Ender','Nadir','Efsane','Şampiyon'];
const cols=[0xc3e8ee,0x75bafa,0xc194ff,0xffdb69,0xff8d46];
const item=(id,slot,name,desc,tier,price,stats,visual,icon)=>({id,slot,name,desc,tier,price,stats,visual,icon,color:cols[tier]});
export const GEAR=[
 item('boots-wind','boots','Rüzgâr Kramponu','Hızı ve ilk adımı güçlendirir.',1,520,{speed:.10},{bootColor:0x279ce0,bootTrim:0xebf5ff},'boots'),
 item('boots-power','boots','Çelik Krampon','Vuruş gücünü artırır.',2,890,{shot:.17,strength:.05},{bootColor:0x263645,bootTrim:0xe4b857},'boots'),
 item('boots-rain','boots','Yağmur Kramponu','Islak zeminde kontrol ve hız artışı.',1,610,{control:.09,speed:.06},{bootColor:0x146c8b,bootTrim:0xf0d56b},'boots'),
 item('boots-ice','boots','Kutup Kramponu','Dengeli, çevik oyuncu için.',2,940,{control:.14,speed:.07},{bootColor:0xd4efff,bootTrim:0x367bad},'boots'),
 item('boots-mud','boots','Toprak Pençesi','Müdahale ve dayanıklılık artışı.',1,560,{stamina:.07,defense:.10},{bootColor:0x784731,bootTrim:0xcaa45e},'boots'),
 item('boots-jump','boots','Kartal Kramponu','Yüksek sıçrama ve hava topları.',2,990,{jump:.19},{bootColor:0x9447c2,bootTrim:0xe9c678},'boots'),
 item('boots-electric','boots','Yalıtım Kramponu','Dayanıklılık ve özel şut gücü.',3,1800,{stamina:.13,special:.14},{bootColor:0xf9c52b,bootTrim:0x203963},'boots'),
 item('boots-curve','boots','Falso Ustası','İsabet ve top kontrolü.',2,1150,{shot:.10,control:.14},{bootColor:0xff6549,bootTrim:0xeddeb2},'boots'),
 item('boots-legend','boots','Kızıl Yıldız','Hem hız hem güçlü şut.',4,3600,{speed:.17,shot:.20},{bootColor:0xb32136,bootTrim:0xffc94d},'boots'),
 item('shirt-white','shirt','Deplasman Forması','Daha hafif forma.',0,310,{stamina:.035},{shirtColor:0xf2f0ef},'shirt'),
 item('shirt-teal','shirt','Turkuaz Forma','Koşu dayanıklılığı.',1,650,{stamina:.09,speed:.04},{shirtColor:0x137d82},'shirt'),
 item('shirt-midnight','shirt','Gece Forması','Pas ve özel enerji dengesi.',2,980,{pass:.11,special:.06},{shirtColor:0x233655},'shirt'),
 item('shirt-gold','shirt','Şampiyon Forması','Pas ve takım gücü.',3,2200,{pass:.12,special:.12},{shirtColor:0xd8a335},'shirt'),
 item('shirt-flame','shirt','Alev Forması','Güç ve özel şut.',4,4100,{shot:.13,special:.19},{shirtColor:0xbc3430},'shirt'),
 item('shorts-dark','shorts','Kömür Şort','Denge ve kontrol.',0,300,{control:.04},{shortsColor:0x26364a},'shorts'),
 item('shorts-athlete','shorts','Atlet Şortu','Hafif, hızlı hareket.',1,470,{speed:.07},{shortsColor:0x227ab6},'shorts'),
 item('shorts-flex','shorts','Esnek Şort','Sıçrama ve dayanıklılık.',2,760,{jump:.12,stamina:.08},{shortsColor:0x923bc9},'shorts'),
 item('shorts-gold','shorts','Altın Şort','Güçlü ve çevik.',3,1700,{strength:.13,control:.10},{shortsColor:0xd9b44d},'shorts'),
 item('wrist-white','wrist','Beyaz Bileklik','Küçük dayanıklılık artışı.',0,220,{stamina:.04},{wristband:true,wristColor:0xf0eee7},'wrist'),
 item('wrist-power','wrist','Güç Bilekliği','Fiziksel mücadele.',1,520,{strength:.10},{wristband:true,wristColor:0xcc4b38},'wrist'),
 item('wrist-light','wrist','Yıldırım Bandı','Özel enerji ve hız.',2,980,{special:.14,speed:.04},{wristband:true,wristColor:0xffd731},'wrist'),
 item('wrist-guard','wrist','Muhafız Bandı','Daha güçlü savunma.',3,1850,{defense:.19,stamina:.07},{wristband:true,wristColor:0x2e8ae8},'wrist'),
 item('head-blue','head','Denizci Bandı','Top kontrolünü destekler.',0,240,{control:.04},{headband:true,headColor:0x3684d1},'head'),
 item('head-focus','head','Odak Bandı','Pas ve isabet.',2,860,{shot:.11,pass:.09},{headband:true,headColor:0xc9e9ee},'head'),
 item('head-flame','head','Alev Bandı','Özel yetenek gücü.',3,1700,{special:.20},{headband:true,headColor:0xe34c37},'head'),
 item('head-leader','head','Lider Bandı','Dayanıklılık, kontrol ve pas.',4,3100,{pass:.15,stamina:.12,control:.09},{headband:true,headColor:0xffc52a},'head'),
 item('pad-sturdy','pad','Tekmelik','Temas direnci.',0,260,{defense:.05,strength:.04},{kneepad:true,padColor:0x26313b},'pad'),
 item('pad-armor','pad','Darbe Emici Dizlik','Savunma ve güç.',2,920,{defense:.13,strength:.10},{kneepad:true,padColor:0x6d8caa},'pad'),
 item('pad-star','pad','Yıldız Koruyucu','Ek dayanıklılık.',3,1650,{defense:.14,stamina:.13},{kneepad:true,padColor:0xffcf52},'pad'),
 item('glove-classic','gloves','Yakalama Eldiveni','Daha iyi refleks.',1,500,{reflex:.11},{gloves:true,gloveColor:0x315c99},'gloves'),
 item('glove-reflex','gloves','Refleks Eldiveni','Çabuk kurtarış.',2,970,{reflex:.19,control:.08},{gloves:true,gloveColor:0xeae5d4},'gloves'),
 item('glove-energy','gloves','Enerji Eldiveni','Özel şut direnci.',3,2100,{special:.15,reflex:.13},{gloves:true,gloveColor:0x16997d},'gloves'),
 item('glove-legend','gloves','Demir Eller','Kaleci için büyük kurtarış gücü.',4,3900,{reflex:.23,strength:.16},{gloves:true,gloveColor:0xbf8d3f},'gloves'),
 item('captain-gold','armband','Kaptan Pazubandı','Takım oyunu ve dayanıklılık.',1,450,{pass:.05,stamina:.08},{armband:true,armbandColor:0xffc32d},'wrist'),
 item('captain-crimson','armband','Kızıl Lider','Pas, özel enerji.',3,1800,{pass:.14,special:.10},{armband:true,armbandColor:0xe73d48},'wrist')
];
export const GEAR_MAP=Object.fromEntries(GEAR.map(g=>[g.id,g]));
export const SLOTS=[['boots','Krampon'],['shirt','Forma'],['shorts','Şort'],['wrist','Bileklik'],['head','Baş bandı'],['pad','Dizlik'],['gloves','Eldiven'],['armband','Pazubant']];
export const SUPPLIES=[
 {id:'water',name:'Su',cost:25,stamina:18,energy:0,morale:2},{id:'ayran',name:'Ayran',cost:40,stamina:21,energy:5,morale:4},{id:'banana',name:'Muz',cost:45,stamina:14,energy:10,morale:3},{id:'chocolate',name:'Çikolata',cost:55,stamina:8,energy:15,morale:7},{id:'juice',name:'Meyve suyu',cost:45,stamina:12,energy:9,morale:5},{id:'energy',name:'Enerji içeceği',cost:90,stamina:12,energy:25,morale:1},{id:'protein',name:'Protein içeceği',cost:100,stamina:30,energy:8,morale:3},{id:'cold',name:'Soğuk havlu',cost:60,stamina:22,energy:0,morale:4},{id:'warm',name:'Sıcak havlu',cost:60,stamina:18,energy:5,morale:5},{id:'gift',name:'Moral hediyesi',cost:120,stamina:0,energy:4,morale:18},{id:'aid',name:'İlk yardım çantası',cost:150,stamina:20,energy:0,morale:8,heal:true}
];
export const TRAINING=[['speed','Hız ve hızlanma'],['shot','Şut gücü ve isabet'],['pass','Pas ve oyun kurma'],['control','Top kontrolü ve çalım'],['strength','Fiziksel mücadele'],['stamina','Dayanıklılık'],['defense','Savunma'],['jump','Zıplama ve kafa'],['reflex','Kaleci refleksi'],['special','Özel enerji']];
export const DIFFICULTY=['Kolay','Normal','Zor','Uzman','Efsanevi'];
export const MODES=[
 {id:'match',name:'Hızlı Maç',desc:'6’ya 6 iki devre',icon:'stadium'},
 {id:'cup',name:'Dünya Kupası',desc:'Eleme, uzatma ve seri penaltı',icon:'trophy',knockout:true},
 {id:'career',name:'Kariyer',desc:'Türkiye’den dünyaya',icon:'trophy'},
 {id:'training',name:'Serbest Antrenman',desc:'Süre sınırı yok',icon:'training'},
 {id:'penalties',name:'Penaltı',desc:'Seri penaltıda yarış',icon:'ball'},
 {id:'freeKick',name:'Serbest Vuruş',desc:'Gol hedefli vuruş çalışması',icon:'training'},
 {id:'keeper',name:'Kalecilik Kariyeri',desc:'Kaleciyi kontrol et',icon:'gloves',keeper:true},
 {id:'specialOnly',name:'Özel Güç Maçı',desc:'Artmış özel enerji',icon:'ball',energy:true},
 {id:'noRules',name:'Kuralsız Futbol',desc:'Hakem daha hoşgörülü',icon:'medal',strictness:0},
 {id:'giant',name:'Dev Top Maçı',desc:'Büyük top ve güçlü sekmeler',icon:'ball',size:1.65},
 {id:'lowGravity',name:'Düşük Yerçekimi',desc:'Havada uzun süre kal',icon:'globe',gravity:.47},
 {id:'weather',name:'Hava Felaketleri',desc:'Fırtına, dolu, hortum',icon:'globe',weather:11},
 {id:'golden',name:'Altın Gol',desc:'İlk gol kazanır',icon:'medal',golden:true},
 {id:'infinite',name:'Sonsuz Lig',desc:'Yeni rakip ve yükselen zorluk',icon:'trophy',knockout:true},
 {id:'continent',name:'Kıta Kupası',desc:'Eleme kuralları ve kıtasal rakipler',icon:'globe',knockout:true},
 {id:'customCup',name:'Özel Turnuva',desc:'Rakip, saha, hava ve eleme kurallarını seç',icon:'trophy',knockout:true},
 {id:'solo',name:'Tek Futbolcu Kariyeri',desc:'Yalnız kaptanın şahsi başarısına odaklan',icon:'medal'},
 {id:'specialTraining',name:'Özel Şut Antrenmanı',desc:'Sınırsız süre ve hızlı özel enerji',icon:'training'},
 {id:'target',name:'Hedef Vurma',desc:'Sahadaki 6 hedefi vur',icon:'training'},
 {id:'parkour',name:'Çalım Parkuru',desc:'Topla 8 kontrol noktasından geç',icon:'training'},
 {id:'survival',name:'Hayatta Kalma',desc:'Yoğun rakip presine karşı mücadele',icon:'ball'},
 {id:'randomPower',name:'Rastgele Güçler',desc:'Teknikler maç boyunca değişir',icon:'ball'},
 {id:'multiball',name:'Çoklu Top',desc:'Sahada iki bağımsız futbol topu',icon:'ball'},
 {id:'daily',name:'Günlük Maç',desc:'Güne özel sabit rakip ve hava',icon:'medal'},
 {id:'weekly',name:'Haftalık Turnuva',desc:'Haftaya özel eleme rakibi',icon:'trophy',knockout:true}
];
export const CAREER_RULES=[
 {opponents:['BR','AR','DE'],stadium:1,mode:'career',difficulty:0,goals:2},
 {opponents:['GB','IT','NL'],stadium:0,mode:'career',difficulty:1,goals:3},
 {opponents:['JP','KR','CN'],stadium:0,mode:'specialOnly',difficulty:1,goals:3},
 {opponents:['FR','ES','PT'],stadium:10,mode:'career',difficulty:1,goals:3},
 {opponents:['HR','DE','IT'],stadium:8,mode:'career',difficulty:1,goals:3},
 {opponents:['NO','SE','NL'],stadium:3,mode:'career',difficulty:2,goals:3},
 {opponents:['GB','FR','ES'],stadium:10,mode:'cup',difficulty:2,goals:3},
 {opponents:['JP','TH','CN','KR','MN'],stadium:7,mode:'career',difficulty:2,goals:4},
 {opponents:['NG','CM','SN','GH','MA','EG'],stadium:9,mode:'career',difficulty:2,goals:4},
 {opponents:['US','CA','MX','UY','CO'],stadium:6,mode:'career',difficulty:2,goals:4},
 {opponents:['RU','AU','SA','BR'],stadium:12,mode:'weather',difficulty:3,goals:4},
 {opponents:['AR','DE','BR','JP','FR'],stadium:0,mode:'cup',difficulty:3,goals:5},
 {opponents:['ES','IT','GB','PT','NL'],stadium:14,mode:'specialOnly',difficulty:3,goals:5},
 {opponents:['NG','KR','RU','AU','UY'],stadium:13,mode:'golden',difficulty:4,goals:5},
 {opponents:TEAMS.filter(t=>t.id!=='TR').map(t=>t.id),stadium:15,mode:'infinite',difficulty:4,goals:5}
];
function day(){return new Date().toISOString().slice(0,10);}
function fresh(){
 return {schema:1,gold:CFG.economy.startGold,created:Date.now(),captain:'TR-6',lineup:['TR-1','TR-2','TR-3','TR-4','TR-5','TR-6'],formation:'2-2-1',customFormation:null,unlocked:['TR','BR'],career:{season:1,stage:0,match:0,completed:0,opponents:[],trophies:[],difficulty:1},tournament:null,league:{wins:0,difficulty:1},development:{},inventory:[],supplies:{water:3,banana:1},learned:['fire','ice','crescent'],pending:null,settings:{quality:1,sound:0,difficulty:1,halfSeconds:90,strictness:.3,offside:false,control:'captain',layout:{},opacity:.88},stats:{matches:0,wins:0,goals:0,passes:0,saves:0,tackles:0},daily:{date:day(),wins:0,goals:0,claimed:[]},achievements:[],match:null,history:[],relationships:{}};
}
function validProfile(v){return v&&v.schema===1&&Number.isFinite(v.gold)&&Array.isArray(v.lineup)&&v.career&&v.settings;}
export class Profile{
 constructor(storage=globalThis.localStorage){
  this.storage=storage;let p=null;
  try{p=JSON.parse(storage?.getItem(KEY)||'null');if(!validProfile(p))p=JSON.parse(storage?.getItem(BACKUP)||'null');}catch{}
  this.data=validProfile(p)?{...fresh(),...p}:fresh();
  if(this.data.daily.date!==day())this.data.daily={date:day(),wins:0,goals:0,claimed:[]};
  this.save();
 }
 save(){
  try{const s=JSON.stringify(this.data);if(this.storage){const old=this.storage.getItem(KEY);if(old){try{if(validProfile(JSON.parse(old)))this.storage.setItem(BACKUP,old);}catch{}}this.storage.setItem(KEY,s);}return true;}catch{return false;}
 }
 active(id){return this.data.development[id]??(this.data.development[id]={xp:0,stats:{},equipment:{},signature:null,learned:[],boost:{stamina:0,energy:0,morale:0},number:null});}
 lookup(id){return roster('TR').find(p=>p.id===id);}
 captain(id){
  if(!this.lookup(id))return false;
  const lineup=this.data.lineup,p=this.lookup(id);if(!lineup.includes(id)){const swap=p.role==='KL'?0:5;lineup[swap]=id;}
  this.data.captain=id;this.save();return true;
 }
 changeLineup(slot,id){
  if(!Number.isInteger(slot)||slot<0||slot>5)return false;const p=this.lookup(id);if(!p||((p.role==='KL')!==(slot===0)))return false;
  let i=this.data.lineup.indexOf(id),old=this.data.lineup[slot];if(i>=0)this.data.lineup[i]=old;this.data.lineup[slot]=id;
  if(!this.data.lineup.includes(this.data.captain))this.data.captain=id;this.save();return true;
 }
 formation(name){if(!FORMATIONS[name]&&name!=='Özel')return false;this.data.formation=name;this.save();return true;}
 equipmentStats(id){
  const dev=this.active(id),stats={},visual={};
  for(const itemId of Object.values(dev.equipment)){const g=GEAR_MAP[itemId];if(!g)continue;for(const [k,v] of Object.entries(g.stats))stats[k]=(stats[k]||0)+v;Object.assign(visual,g.visual);visual[g.slot+'Style']=g.tier+1;}
  return {...dev,equipmentStats:stats,equipment:visual};
 }
 hiddenUnlocked(id){const t=TEAM_MAP[id];return !!t&&(!t.fantasy||this.data.stats.wins>=t.unlock);}
  matchOptions(team,mode='match',extra={}){
  const d=this.data,m=MODES.find(x=>x.id===mode)||MODES[0];
  const options={home:'TR',away:team,halfSeconds:d.settings.halfSeconds,difficulty:d.settings.difficulty,control:d.settings.control,
   formation:d.formation==='Özel'?d.customFormation:d.formation,captain:m.keeper?d.lineup[0]:d.captain,lineup:[...d.lineup],strictness:d.settings.strictness,offside:d.settings.offside,stadium:TEAM_MAP[team]?.field||0,mode,knockout:!!m.knockout,seed:Math.floor(Date.now()%4294967295),
   development:Object.fromEntries(roster('TR').map(x=>[x.id,this.equipmentStats(x.id)])),relationships:d.relationships,...extra};
  if((mode==='daily'||mode==='weekly')&&extra.seed===undefined){let daySeed=Math.floor(Date.now()/86400000);if(mode==='weekly')daySeed=Math.floor(daySeed/7);options.seed=daySeed;options.away=TEAMS[1+daySeed%31].id;options.stadium=daySeed%16;options.weather=daySeed%15;}if(mode==='solo')options.control='captain';if(m.weather!==undefined)options.weather=m.weather;if(m.strictness!==undefined)options.strictness=m.strictness;
  return options;
 }
 train(id,key){
  if(!TRAINING.find(t=>t[0]===key)||!this.lookup(id))return false;
  const p=this.active(id),rank=p.stats[key]||0,cost=CFG.economy.training+rank*60;
  if(rank>=12||this.data.gold<cost)return false;this.data.gold-=cost;p.stats[key]=rank+1;p.xp+=8;this.save();return true;
 }
 own(id){return this.data.inventory.includes(id);}
 buy(id){const g=GEAR_MAP[id];if(!g||this.own(id)||this.data.gold<g.price)return false;this.data.gold-=g.price;this.data.inventory.push(id);this.save();return true;}
 equip(player,itemId){const g=GEAR_MAP[itemId],p=this.lookup(player);if(!g||!p||!this.own(itemId)||g.slot==='gloves'&&p.role!=='KL')return false;this.active(player).equipment[g.slot]=itemId;this.save();return true;}
 unequip(player,slot){const p=this.active(player);if(!p.equipment[slot])return false;delete p.equipment[slot];this.save();return true;}
 selectSkill(id,skill){const d=this.data,p=this.active(id);if(!d.learned.includes(skill)&&!p.learned.includes(skill)&&this.lookup(id)?.signature!==skill)return false;if(!SHOT_MAP[skill])return false;p.signature=skill;this.save();return true;}
 buySupply(id){const g=SUPPLIES.find(x=>x.id===id);if(!g||this.data.gold<g.cost)return false;this.data.gold-=g.cost;this.data.supplies[id]=(this.data.supplies[id]||0)+1;this.save();return true;}
 useSupply(id,player,match=null){const g=SUPPLIES.find(x=>x.id===id),p=this.lookup(player);if(!g||!p||!this.data.supplies[id])return false;const live=match?.players.find(a=>a.id===player&&a.team===0);if(match&&!live)return false;const bonus=p.preferredFood===g.name?5:0;if(live){live.stamina=clamp(live.stamina+g.stamina,0,100);live.energy=clamp(live.energy+g.energy,0,100);live.morale=clamp(live.morale+g.morale+bonus,0,100);if(g.heal)live.injury=0;}else{const dev=this.active(player),b=dev.boost||(dev.boost={stamina:0,energy:0,morale:0});b.stamina=clamp(b.stamina+g.stamina,0,25);b.energy=clamp(b.energy+g.energy,0,35);b.morale=clamp(b.morale+g.morale+bonus,0,28);if(g.heal)b.heal=true;}
  this.data.supplies[id]--;this.save();return true;
 }
 clubAction(kind,id){const a=this.active(id),d=this.data,team=roster('TR'),cost={meeting:80,talk:35,rest:45,duet:100,resolve:60}[kind];if(!cost||d.gold<cost)return false;d.gold-=cost;const all=kind==='meeting'||kind==='rest'?team:[this.lookup(id)];for(const p of all){if(!p)continue;const dev=this.active(p.id),b=dev.boost||(dev.boost={stamina:0,energy:0,morale:0});b.morale=clamp(b.morale+(kind==='meeting'?8:kind==='talk'?12:kind==='resolve'?10:3),0,28);if(kind==='rest')b.energy=clamp(b.energy+10,0,35);if(kind==='duet')dev.xp+=15;}
  for(const p of all){if(!p||p.id===d.captain)continue;const k=[p.id,d.captain].sort().join(':');d.relationships[k]=clamp((d.relationships[k]??50)+(kind==='duet'?7:kind==='resolve'?9:4),0,100);}this.save();return true;
 }
 jersey(id,n){if(!this.lookup(id)||!Number.isInteger(n)||n<1||n>99)return false;const target=this.active(id),old=target.number||this.lookup(id).number;const other=roster('TR').find(x=>x.id!==id&&(this.active(x.id).number||x.number)===n);if(other)this.active(other.id).number=old;target.number=n;this.save();return true;}
  techniquePrice(skill){const g=SHOT_MAP[skill];return g?Math.round((180+g.cost*12)/10)*10:0;}
 learnTechnique(id,skill){const p=this.active(id),g=SHOT_MAP[skill];if(!g||!this.lookup(id)||g.requires||skill.startsWith('nation-')||skill.startsWith('turkey-')||this.data.learned.includes(skill)||p.learned.includes(skill))return false;const price=this.techniquePrice(skill);if(p.xp<100||this.data.gold<price)return false;this.data.gold-=price;p.learned.push(skill);this.data.learned.push(skill);for(const c of COMBINATIONS)if(c.requires.every(k=>this.data.learned.includes(k))&&!this.data.learned.includes(c.id))this.data.learned.push(c.id);this.save();return true;}
 openChest(){
  const d=this.data;if(d.pending||d.gold<400)return false;const rng=randomSeed((Date.now()+d.stats.matches*883)>>>0),pool=GEAR.filter(g=>!d.inventory.includes(g.id));if(!pool.length)return false;
  d.gold-=400;const choices=[];const odds=[.50,.30,.12,.06,.02];
  while(choices.length<Math.min(3,pool.length)){const x=rng();let n=0,tier=odds.findIndex(v=>(n+=v)>x);let options=pool.filter(g=>g.tier===tier&&!choices.includes(g.id));if(!options.length)options=pool.filter(g=>!choices.includes(g.id));choices.push(options[Math.floor(rng()*options.length)].id);}
  d.pending={id:'chest-'+Date.now(),choices};this.save();return true;
 }
 pickChest(id){const d=this.data;if(!d.pending?.choices.includes(id))return false;if(!d.inventory.includes(id))d.inventory.push(id);d.pending=null;this.save();return true;}
 startTournament(kind,first,stadium=0,weather=null){
  const continental=kind==='continent',weekly=kind==='weekly',regions=[['GB','DE','FR','IT','ES','PT','NL','HR','SE','NO','RU'],['JP','KR','CN','TH','MN','SA','AU'],['BR','AR','MX','US','CA','UY','CO'],['NG','CM','SN','GH','MA','EG']];
  const pool=continental?(regions.find(a=>a.includes(first))||TEAMS.slice(1).map(t=>t.id)):TEAMS.slice(1).map(t=>t.id);
  const seed=weekly?Math.floor(Date.now()/604800000):Math.floor(Date.now()%4294967295),rng=randomSeed(seed),others=pool.filter(t=>t!==first);
  for(let i=others.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[others[i],others[j]]=[others[j],others[i]];}
  const opponents=[first,...others.slice(0,2)],bracket=['TR',...pool.filter(t=>t!==first).slice(0,6),first].slice(0,8);
  this.data.tournament={kind,seed,stage:0,opponents,bracket,stadium,weather,status:'active',results:[]};this.save();return this.data.tournament;
 }
 tournamentOptions(){const t=this.data.tournament;if(!t||t.status!=='active')return null;return this.matchOptions(t.opponents[t.stage],t.kind,{home:'TR',away:t.opponents[t.stage],stadium:t.stadium,weather:t.weather??undefined,seed:(t.seed+t.stage*137)>>>0,knockout:true,difficulty:Math.min(4,this.data.settings.difficulty+t.stage)});}
  careerOpponent(){
  const c=this.data.career,r=CAREER_RULES[c.stage]||CAREER_RULES[0],index=(c.match+(c.season-1)*3)%r.opponents.length;return TEAM_MAP[r.opponents[index]];
 }
 settle(match,mode){
  const d=this.data,result=match.result;if(!result)return null;const id=match.config.seed+':'+match.config.home+':'+match.config.away;
  if(d.history.some(v=>v.id===id)){d.match=null;this.save();return d.history.find(v=>v.id===id);}
  const gold=(result.win?CFG.economy.win:result.draw?CFG.economy.draw:CFG.economy.loss)+result.score[0]*CFG.economy.goalBonus+Math.round(result.stats[0].saves*3);
  d.gold+=gold;d.stats.matches++;d.stats.wins+=Number(result.win);d.stats.goals+=result.score[0];d.stats.passes+=result.stats[0].passes;d.stats.saves+=result.stats[0].saves;d.stats.tackles+=result.stats[0].tackles;
  d.daily.wins+=Number(result.win);d.daily.goals+=result.score[0];
  for(const p of match.players.filter(p=>p.team===0)){const dev=this.active(p.id);dev.xp+=18+p.goals*12+p.passes*3+p.saves*4;dev.boost={stamina:0,energy:0,morale:0};const mates=match.players.filter(q=>q.team===0&&q.id!==p.id);for(const q of mates){const key=[p.id,q.id].sort().join(':');d.relationships[key]=clamp((d.relationships[key]??50)+(result.win?1.1:-.2)+p.passes*.2,0,100);}}
  let learned=null;if(result.win){if(!d.unlocked.includes(result.away))d.unlocked.push(result.away);const t=TEAM_MAP[result.away],wins=d.history.filter(h=>h.result?.away===result.away&&h.result.win).length;const skill=t?.fantasy?t.power:'nation-'+t.id+'-'+Math.min(3,wins);if(t?.power&&!d.learned.includes(t.power))d.learned.push(t.power);if(skill&&!d.learned.includes(skill)){learned=skill;d.learned.push(skill);}}
  for(const c of COMBINATIONS)if(c.requires.every(id=>d.learned.includes(id))&&!d.learned.includes(c.id))d.learned.push(c.id);
  if(mode==='career'&&result.win){const c=d.career;c.match++;c.completed++;if(c.match>=(CAREER_RULES[c.stage]?.goals||3)){c.trophies.push({stage:c.stage,season:c.season,name:COMPETITIONS[c.stage]});c.match=0;c.stage++;if(c.stage>=COMPETITIONS.length){c.stage=COMPETITIONS.length-1;c.season++;c.difficulty=Math.min(4,c.difficulty+1);}}}
  let tournament=null;if(['cup','continent','customCup','weekly'].includes(mode)&&d.tournament?.kind===mode&&d.tournament.status==='active'){const t=d.tournament;t.results.push({opponent:result.away,score:result.score,win:result.win});if(result.win){t.stage++;if(t.stage>=3){t.status='champion';d.gold+=400;d.career.trophies.push({name:'Turnuva şampiyonluğu',season:d.career.season});}}else t.status='eliminated';tournament={stage:t.stage,status:t.status};}
  if(mode==='infinite'&&result.win){d.league.wins++;d.league.difficulty=Math.min(4,1+Math.floor(d.league.wins/3));}
  const entry={id,result,mode,gold:gold+(tournament?.status==='champion'?400:0),learned,tournament,date:Date.now()};d.history.push(entry);if(d.history.length>100)d.history.shift();d.match=null;this.save();return entry;
 }
 saveMatch(match,mode){this.data.match={state:match.snapshot(),mode};return this.save();}
 clearMatch(){this.data.match=null;this.save();}
 missions(){const d=this.data;return [
  {id:'dailyWin',name:'Bugünün zaferi',n:d.daily.wins,target:1,gold:90,claimed:d.daily.claimed.includes('dailyWin')},
  {id:'dailyGoals',name:'Günlük golcü',n:d.daily.goals,target:3,gold:120,claimed:d.daily.claimed.includes('dailyGoals')},
  {id:'firstWin',name:'İlk kupa yolu',n:d.stats.wins,target:1,gold:150,claimed:d.achievements.includes('firstWin')},
  {id:'tenGoals',name:'On gol ustası',n:d.stats.goals,target:10,gold:280,claimed:d.achievements.includes('tenGoals')},
  {id:'saves',name:'Kaleyi koru',n:d.stats.saves,target:10,gold:230,claimed:d.achievements.includes('saves')},
  {id:'traveler',name:'Dünya gezgini',n:d.unlocked.length,target:8,gold:520,claimed:d.achievements.includes('traveler')}
 ];}
 claim(id){const m=this.missions().find(x=>x.id===id);if(!m||m.claimed||m.n<m.target)return false;this.data.gold+=m.gold;(id.startsWith('daily')?this.data.daily.claimed:this.data.achievements).push(id);this.save();return true;}
}
