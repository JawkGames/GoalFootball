import {randomSeed,clamp} from './config.js';
// Three-dimensional appearances are independent of abilities and nationalities.
// A player's individual body, complexion, face and hair are deliberately varied.
export const PERSONAS=['İşbirlikçi','Bencil','Gösterişli','Disiplinli','Öfkeli','Şakacı','Utangaç','Lider','İnatçı','Cesur','Çekingen','Soğukkanlı','Yaratıcı','Tembel','Rekabetçi','Öngörülemez','Fedakâr','İntikamcı'];
export const ROLES=['KL','DF','DF','OS','OS','FV','KN','OS','FV','OK','FV','KL'];
export const ROLE_NAMES={KL:'Kaleci',DF:'Defans',OS:'Orta saha',FV:'Forvet',KN:'Kanat',OK:'Oyun kurucu'};
export const KEEPER_STYLES=['Yakalama','Yumruklama','Akrobat','Dev','Çizgi','Libero','Hücumcu','Tahmin','Özel avcı','Karşı saldırı','Enerji emici','İllüzyon'];
const TR=[
// name, personality, body, height, skin, hair, head type, signature shot, keeper
['Demir',11,3,1.11,3,1,3,'steel',0],['Kaya',4,4,1.12,4,0,4,'quake',null],
['Baran',3,0,1.15,2,4,1,'storm',null],['Aras',12,2,.97,2,3,2,'time',null],
['Efe',2,1,1.00,3,2,0,'twister',null],['Alp',7,1,1.05,2,4,3,'crescent',null],
['Rüzgâr',9,0,.99,1,5,1,'sonic',null],['Mert',5,3,.94,3,6,5,'double',null],
['Yaman',4,4,1.05,4,7,4,'wolf',null],['Emir',2,0,1.08,2,8,2,'rainbow',null],
['Pars',9,2,.93,3,9,0,'eagle',null],['Bora',15,1,1.08,1,10,1,'lightning',2]
];
// id,name, kit main/second, style, power, field, names. These are fictional
// sporting archetypes, never real-player profiles or national character claims.
const rows=[
['TR','Türkiye',0xca263d,0xf3eee5,'uyum','crescent',0,'Demir Kaya Baran Aras Efe Alp Rüzgâr Mert Yaman Emir Pars Bora'],
['BR','Brezilya',0xf9ce39,0x147d57,'çalım','twister',6,'Caio Raul Nilo Luan Breno Téo Davi Iago Zeca Hugo Enzo Luca'],
['AR','Arjantin',0x87d6f3,0xf7f6f0,'yaratıcılık','sun',0,'Tomas Bruno Tadeo Mauro Nico Dante Ivo Facu Elian Gael Leo Mateo'],
['DE','Almanya',0xececef,0x20283b,'disiplin','steel',0,'Finn Lars Jona Mika Nils Emil Erik Tom Jan Ben Lio Paul'],
['IT','İtalya',0x1b59be,0xe9f4fb,'savunma','pressure',0,'Luca Elio Nino Rino Nico Dario Tino Remo Enzo Gino Tito Piero'],
['FR','Fransa',0x25499e,0xe9e9f7,'atletizm','meteor',10,'Noé Léo Sacha Jules Axel Milo Rémi Tao Maël Enzo Yanis Loris'],
['GB','İngiltere',0xf1f1f1,0xd3364d,'pres','thunder',10,'Aiden Ellis Theo Jude Kit Noah Riley Owen Sam Finn Rory Albie'],
['ES','İspanya',0xd84135,0xf9d151,'pas','bull',0,'Hugo Iván Leo Luis Gael Biel Mateo Teo Raúl Darío Abel Joel'],
['PT','Portekiz',0xc62d43,0x128b65,'hava','eagle',6,'Tiago Rui João Ivo Dinis Mário Gil Rúben André Tomás Nuno Afonso'],
['NL','Hollanda',0xf1872a,0x21334c,'değişim','spiral',0,'Daan Bram Joep Teun Mats Noud Gijs Jip Mees Sem Sten Timo'],
['JP','Japonya',0x284a92,0xeff3fc,'kombinasyon','crystal',0,'Ren Haru Sora Riku Yuto Akio Kaito Toma Shin Yuki Nao Hiro'],
['KR','Güney Kore',0xdd3855,0x292e66,'hız','lightning',0,'Jin Min Joon Hyun Seo Tae Hwan Jae Do Sun Woo Chan'],
['CN','Çin',0xd52a40,0xffd16a,'akrobasi','dragon',0,'Lin Ming Hao Jian Rui Bo Wei Lei Yun Nan Kai Jun'],
['TH','Tayland',0x244e9f,0xefefed,'mücadele','drill',6,'Niran Chai Lek Anan Kiet Nawin Ton Korn Pong Suri Tawan Wit'],
['MN','Moğolistan',0xb52d48,0x2554a0,'dayanıklılık','quake',8,'Batu Temur Naran Ganzorig Bilguun Tsolmon Altan Odon Sukh Munkh Erdene Bataa'],
['MX','Meksika',0x227d65,0xd8eadc,'mücadele','sun',2,'Luis Nico Gael Mateo Emil Joel Omar Bruno Sami Alan Dante Iker'],
['US','ABD',0xe9edf3,0x233b7a,'hız','eagle',12,'Cody Miles Jay Eli Kai Ben Jalen Zion Theo Devin Quinn Luca'],
['CA','Kanada',0xd8404b,0xf5f3ef,'soğuk','ice',3,'Jules Liam Owen Kai Noah Finn Alex Rémi Hugo Max Evan Sasha'],
['RU','Rusya',0xbc3846,0xe8e9ee,'savunma','avalanche',3,'Miron Lev Maks Ilya Kirill Timofei Danil Arsen Oleg Misha Anton Roman'],
['SE','İsveç',0xf2cd35,0x2867a9,'hava','aurora',4,'Arvid Nils Elia Axel Hugo Linus Tage Noel Emil Melker Olle Isak'],
['NO','Norveç',0xbf3650,0xf5f4ed,'güç','hammer',8,'Sverre Odin Eirik Lars Iver Emil Aksel Mikkel Sondre Tobias Mats Vetle'],
['NG','Nijerya',0x219566,0xe9f4e6,'hız','sonic',9,'Chidi Efe Tobi Ugo Obi Nnamdi Seyi Chima Femi Kalu Bayo Emeka'],
['CM','Kamerun',0x148c5c,0xf1b539,'çalım','wolf',7,'Nkoa Talla Muna Simo Diko Nguema Ekani Fai Nge Timo Meka Zambo'],
['SN','Senegal',0xeeeeed,0x1e8e65,'uyum','wave',7,'Moussa Lamine Ibra Demba Amadou Cheikh Saliou Ousman Malick Idy Pape Aziz'],
['GH','Gana',0xeee8d6,0xf5cb32,'çeviklik','void',7,'Kofi Kwame Yaw Kojo Kwaku Nii Fiifi Kweku Nana Ebo Ato Kobby'],
['MA','Fas',0xc43240,0x1f7e60,'kontra','sand',9,'Anis Yassine Rayan Adam Amir Sami Ilyas Nabil Harun Zayd Walid Amin'],
['EG','Mısır',0xd03742,0xf1e9db,'illüzyon','triple',9,'Adel Karim Yusef Omar Sami Tarek Ziad Basel Hadi Amr Marwan Nader'],
['SA','Suudi Arabistan',0x1b986a,0xf1f5ef,'sıcak','sand',9,'Faisal Zayd Rami Tariq Saad Ammar Faris Anas Joud Nawaf Basil Rayan'],
['AU','Avustralya',0xffd248,0x217c62,'akrobasi','jumper',6,'Lachlan Finn Jett Kai Beau Angus Tom Archie Ned Ollie Jasper Heath'],
['HR','Hırvatistan',0xc52f46,0xf5f4f0,'disiplin','pendulum',0,'Luka Ivo Niko Roko Lukaš Toni Jure Ivan Mirko Dino Ante Bruno'],
['UY','Uruguay',0x80c7e8,0x253d58,'pres','meteor',0,'Lautaro Santi Bruno Nilo Joel Nando Emil Tadeo Ciro Paco Dami Nico'],
['CO','Kolombiya',0xf7cf32,0x214b92,'ritim','wave',7,'Nico Dario Gael Leo Hugo Iker Eli Rafa Santi Timo Luán Mateo']
];
export const NATION_NAMES=['Kızıl Hilal','Samba Kasırgası','Güneş Fırtınası','Çelik Roket','Roma Kalkanı','Mavi Meteor','Aslan Kükremesi','Boğa Hücumu','Atlantik Dalgası','Turuncu Hortum','Sakura Fırtınası','Kaplan Şimşeği','Kızıl Ejderha','Sekiz Darbe','Bozkır Sarsıntısı','Güneş Maskesi','Kartal Dalışı','Buzul Çarpması','Sibirya Tipisi','Kuzey Işıkları','Fiyort Çekici','Yeşil Şimşek','Orman Kükremesi','Altın Dalga','Kara Yıldız','Atlas Fırtınası','Piramit İllüzyonu','Çöl Hortumu','Dev Sıçrayış','Satranç Tuzağı','Gökyüzü Darbesi','And Dağları'];
const styles={
 uyum:[.75,.68,.72,.82],çalım:[.92,.64,.62,.76],yaratıcılık:[.84,.77,.63,.75],
 disiplin:[.59,.85,.88,.81],savunma:[.53,.72,.96,.73],atletizm:[.83,.79,.73,.70],pres:[.82,.90,.72,.58],
 pas:[.68,.64,.68,.96],hava:[.65,.83,.74,.7],değişim:[.75,.76,.79,.83],kombinasyon:[.74,.71,.72,.96],
 hız:[.95,.74,.62,.67],akrobasi:[.86,.74,.67,.69],mücadele:[.70,.92,.79,.55],dayanıklılık:[.57,.91,.85,.65],
 soğuk:[.69,.76,.82,.72],güç:[.65,.96,.7,.57],çeviklik:[.89,.76,.68,.74],kontra:[.81,.78,.82,.68],
 illüzyon:[.81,.75,.65,.81],sıcak:[.75,.76,.74,.72],ritim:[.84,.69,.69,.88]
};
export const TEAMS=rows.map(([id,name,main,secondary,style,power,field,names],i)=>Object.freeze({id,name,main,secondary,style,power,field,index:i,names:names.split(' '),tactic:styles[style]||styles.uyum,countrySkill:'nation-'+id+'-0',strategic:[i%4,(i*7)%5,(i*13)%6]}));
const legendary=[
 ['RBT','Robotlar',0x526a85,0x78e3ff,'disiplin','chain',14,'robot',3,'Vida Rotor Atlas Pim Çark Manyet Servo Dişli Devre Akım Motor Rulman'],
 ['PRT','Korsanlar',0x7b3540,0xffc75a,'mücadele','wave',6,'pirate',5,'Kanca Pruva Boraçu Yelken Fıçı Pala Kaptan Hazine Mercan Duman Tayfa Güverte'],
 ['VIK','Vikingler',0x4e595d,0xcfaa64,'güç','hammer',3,'viking',7,'Sten Bjark Rune Einar Ulf Hakon Keld Drakk Torg Lodin Brand Njal'],
 ['NIN','Gölge Ninjaları',0x242c44,0xb38cfa,'çeviklik','ghost',10,'ninja',9,'Kage Ryu Kai Nori Mako Zeno Rai Kiri Jiro Seki Tora Yami'],
 ['GHO','Hayaletler',0x438d9d,0xd3fdff,'illüzyon','eclipse',10,'ghost',12,'Sis Soluk Gece Düş Yankı Fısıltı Akis İz Perde Bulut Gölge Kırağı'],
 ['ICE','Buz Savaşçıları',0x2c7bba,0xdefaff,'soğuk','avalanche',4,'ice',15,'Don Ayaz Tipi Kristal Sarp Kar Poyraz Kutup Buzul Fırtına Çığ İnci'],
 ['FIR','Ateş Savaşçıları',0x9e3924,0xffce51,'sıcak','lava',13,'fire',18,'Kor Köz Alev Kül Lav Volkan Çakıl Kıvılcım Ateş Duman Fırın Şafak'],
 ['ALN','Uzay Birliği',0x5550a0,0xadf475,'değişim','satellite',15,'alien',21,'Orion Vela Nova Ara Ceti Lyra Sion Zeta Vega Eris Aster Neptun'],
 ['SUP','Kahramanlar',0x215cc2,0xffda55,'atletizm','thunder',12,'hero',25,'Işık Atlas Kurt Asil Uçan Yiğit Çelik Yürek Sürat Rüzgar Mıknatıs Siper'],
 ['ANI','Maskotlar',0x6a8a39,0xffe4ab,'akrobasi','tiger',7,'animal',30,'Ayı Tilki Kartal Pars Boğa Kurt Aslan Panter Çita Geyik Kaplan Şahin'],
 ['MYT','Mitolojik Güçler',0x674d92,0xe9c65a,'güç','dragon',13,'myth',35,'Gök Doruk Titan Akın Alaz Kut Tufan Savaş Miran Kaya Torun Arkan'],
 ['FUT','Gelecek 2120',0x263c6c,0x49f4dd,'kombinasyon','time',14,'future',40,'Nex Kiro Tekno Vektor Pixel Astro Neo Sentez Quantum Biyonik Orbit Lazer'],
 ['WLD','Dünya Yıldızları',0xeef2ed,0x24416b,'yaratıcılık','rainbow',0,'star',48,'Noel Davi Kim Akio Emil Yassine Luka Jett Enzo Bayo Niko Milo'],
 ['DTR','Karanlık Türkiye',0x242131,0xef4555,'pres','verdict',10,'dark',56,'GölgeDemir GölgeKaya GölgeBaran GölgeAras GölgeEfe GölgeAlp GölgeRüzgar GölgeMert GölgeYaman GölgeEmir GölgePars GölgeBora'],
 ['LEG','Efsanevi Şampiyonlar',0x3a343d,0xffce56,'uyum','infinite',15,'legend',65,'Altın Kral Şampiyon Zafer Onur Atak Sonsuz Zümrüt Yıldız Doruk Aslan Taç']
];
export const HIDDEN_TEAMS=legendary.map(([id,name,main,secondary,style,power,field,fantasy,unlock,names],i)=>Object.freeze({id,name,main,secondary,style,power,field,fantasy,unlock,index:32+i,names:names.split(' '),tactic:styles[style]||styles.uyum}));
export const TEAM_MAP=Object.fromEntries([...TEAMS,...HIDDEN_TEAMS].map(t=>[t.id,t]));
const SKINS=[0xffd9bb,0xe9bd98,0xdca37c,0xbb815e,0x9c684a,0x78472f,0x553426,0x3f261f];
const HAIRS=[0x31251e,0x201c24,0x603b26,0x131624,0x4e3428,0x997443,0x402920,0x222229,0x2e2020,0x5c3821,0xc4a663,0x4e332d];
const FIRST_SKILLS=['fire','ice','lightning','dragon','meteor','twister','quake','ghost','double','triple','snake','boomerang','drill','rocket','heavy','balloon','bounce','burrow','magnet','void','sun','eclipse','sonic','spiral','zeppelin','wall','chain','lava','avalanche','sand','curve','satellite','time','portal','giant','tiny','thunder','eagle','wolf','tiger','wave','crystal','pendulum','reverse','pressure','rainbow','comet','field','infinite','verdict'];
export function roster(teamOrId){
 const t=typeof teamOrId==='string'?TEAM_MAP[teamOrId]:teamOrId;const rng=randomSeed(1721+t.index*11239);
 return Array.from({length:12},(_,i)=>{
  const tr=t.id==='TR'||t.id==='DTR'?TR[i]:null,role=ROLES[i],body=tr?tr[2]:Math.floor(rng()*5),skin=tr?tr[4]:Math.floor(rng()*SKINS.length),hair=tr?tr[5]:Math.floor(rng()*12),head=tr?tr[6]:Math.floor(rng()*6);
  const height=tr?tr[3]:.89+rng()*.25;const id=t.id+'-'+(i+1),base=.55+rng()*.23;
  const athlete={id,team:t.id,name:t.names[i],number:i+1,role,personality:PERSONAS[tr?tr[1]:Math.floor(rng()*PERSONAS.length)],
   look:{body,height,skin:SKINS[skin],hair:HAIRS[hair],hairstyle:hair%12,head,seed:(t.index+1)*100+i,beard:head===3||head===4?1:head===5?2:0},
   stats:{speed:clamp(base+(body===0?.14:body>=3?-.07:0)+(role==='KN'?.12:0),.45,.99),shot:clamp(base+(role==='FV'?.14:0),.45,.99),
    pass:clamp(base+(role==='OS'||role==='OK'?.14:0),.45,.96),defense:clamp(base+(role==='DF'?.18:0),.43,.96),
    strength:clamp(base+(body>=3?.18:0),.42,.96),stamina:clamp(base+.1,.55,.98),control:clamp(base+(body<=1?.12:0),.45,.98),
    reflex:clamp(base+(role==='KL'?.2:0),.5,.98),jump:clamp(base+(body===2?.14:0),.45,.97),special:clamp(base+.08,.52,.98)},
   keeper:role==='KL'?(tr?tr[8]:((t.index*2+(i===11?1:0))%12)):null,keeperPower:role==='KL'?(t.id==='TR'?(i===0?0:8):((t.index*7+(i===11?4:0))%15)):null,
   signature:t.id==='TR'?'turkey-'+i:(!t.fantasy&&i%4===1?'nation-'+t.id+'-'+(i/4|0):tr?tr[7]:FIRST_SKILLS[(t.index*7+i*3)%FIRST_SKILLS.length]),
   alternate:FIRST_SKILLS[(t.index*11+i*5+8)%FIRST_SKILLS.length],
   countryPower:t.countrySkill||t.power,preferredFood:['Su','Ayran','Muz','Meyve suyu','Çikolata'][(i+t.index)%5],
   story:tr?['Takımın sakin güven kaynağı.','Güçlü, inatçı bir savunma oyuncusu.','Disiplinli, dengeli saha lideri.','Oyunu herkesten önce okur.','Risk almayı sever.','Takımını sahada birleştiren kaptan.','Süratiyle boşlukları yakalar.','Beklenmedik çözümler üretir.','Güçlü bitirici.','Pas ustası.','Havada yaratıcı.','Refleksleriyle şaşırtır.'][i]:t.name+' takımında '+ROLE_NAMES[role].toLowerCase()+'; '+PERSONAS[(i+t.index)%PERSONAS.length].toLowerCase()+'.'};
  if(t.fantasy){athlete.signature=i%3===0?t.power:athlete.signature;athlete.countryPower=t.power;athlete.look.fantasy=t.fantasy;
   if(t.fantasy==='dark'){for(const key of Object.keys(athlete.stats))athlete.stats[key]=clamp(athlete.stats[key]+.12,.45,1.25);}
   else{const key={robot:'defense',pirate:'strength',viking:'strength',ninja:'speed',ghost:'control',ice:'control',fire:'shot',alien:'jump',hero:'special',animal:'speed',myth:'strength',future:'pass',star:'shot',legend:'special'}[t.fantasy];athlete.stats[key]=clamp(athlete.stats[key]+.17,.5,1.23);}
   if(t.fantasy==='ghost')athlete.look.skin=0x8dd6db;if(t.fantasy==='robot'||t.fantasy==='future')athlete.look.skin=0xa1aebd;if(t.fantasy==='alien')athlete.look.skin=0x9aca92;
  }return athlete;
 });
}
export const FORMATIONS={
 '2-2-1':[[.17,-.23],[.17,.23],[.46,-.26],[.46,.26],[.75,0]],
 '1-3-1':[[.19,0],[.47,-.33],[.47,0],[.47,.33],[.76,0]],
 '2-1-2':[[.19,-.25],[.19,.25],[.43,0],[.72,-.25],[.72,.25]],
 '1-2-2':[[.18,0],[.43,-.26],[.43,.26],[.72,-.24],[.72,.24]],
 '3-1-1':[[.18,-.32],[.18,0],[.18,.32],[.48,0],[.73,0]],
 'Saldırı':[[.29,-.29],[.29,.29],[.64,-.34],[.64,.34],[.83,0]],
 'Savunma':[[.10,-.33],[.10,0],[.10,.33],[.32,-.16],[.40,.20]]
};
export const WEATHER=[
 ['sun','Güneş',1,1,0,0],['heat','Aşırı sıcak',.96,1.05,0,.35],['rain','Yağmur',1.12,.77,.18,.1],['downpour','Şiddetli yağmur',1.18,.70,.24,.18],['mud','Çamur',.68,.74,.05,.12],
 ['snow','Kar',.74,.79,.10,.18],['ice','Buz',1.28,.46,.06,.18],['fog','Sis',.96,.98,.02,.02],['wind','Rüzgâr',1,1,.55,.05],['storm','Fırtına',1.02,.78,.85,.18],['lightning','Yıldırım',1,.82,.4,.20],['tornado','Hortum',1.08,.84,1.1,.15],['sand','Kum fırtınası',.76,.72,.72,.26],['hail','Dolu',1.15,.89,.28,.16],['cold','Aşırı soğuk',.87,.84,.18,.18]
].map(([id,name,friction,grip,wind,fatigue])=>({id,name,friction,grip,wind,fatigue}));
export const STADIUMS=[
 ['Boğaz Arena','grass',0x216c48,0x388956,0x90c7f0,0,1],['Mahalle Sahası','dirt',0xa17850,0xc29869,0xd5c4a2,0,.85],['Altın Kumsal','sand',0xca9e5e,0xefd299,0x8ee0f2,1,.66],['Kutup Stadyumu','snow',0xc5e1ed,0xf0f7ff,0x9fc0da,5,.75],['Buz Sarayı','ice',0x82bddf,0xb9dce9,0x6ba2ea,6,1.33],['Yağmur Vadisi','mud',0x73694b,0x8a7955,0x728c9d,3,.69],['Sahil Kupası','beach',0xd8ad67,0xf0d69c,0x65c6e5,8,.72],['Orman Stadı','forest',0x23674e,0x3d8e51,0x8bc9b3,0,.96],['Dağ Arena','mountain',0x58834a,0x75a567,0x94b9d9,8,.89],['Çöl Kupası','desert',0xc99a53,0xe0b96d,0xebc39a,12,.77],['Gece Stadyumu','night',0x1c5941,0x30754f,0x18263f,2,1.02],['Kapalı Salon','indoor',0x277497,0x428fb0,0x425679,0,1.1],['Çatı Kupası','roof',0x588861,0x7aab73,0x8cbacb,8,1.05],['Volkan Arenası','lava',0x5a4141,0x925a4a,0x8b3c41,1,.82],['Neon Arena','future',0x1b436c,0x297394,0x222353,0,1.13],['Gökyüzü Stadı','sky',0x82bf91,0xb1dfb8,0x9ed8f5,8,.97]
].map(([name,kind,base,accent,sky,weather,grip],id)=>({id,name,kind,base,accent,sky,weather,grip}));
export const COMPETITIONS=['Mahalle turnuvası','Türkiye seçmeleri','Milli takım kampı','Hazırlık maçları','Balkan kupası','Avrupa elemeleri','Avrupa şampiyonası','Asya turnuvası','Afrika turnuvası','Amerika turnuvası','Kıtalararası kupa','Dünya kupası','Şampiyonlar turnuvası','Efsaneler ligi','Sonsuz dünya ligi'];
