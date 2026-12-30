import {classic} from './classic.js';
import {CFG,clamp,lerp,distance,angle,norm} from './config.js';
import {TEAMS,TEAM_MAP,roster,FORMATIONS,WEATHER,STADIUMS} from './content.js';
import {MOVE_MAP} from './moves.js';
import {SHOTS,SHOT_MAP,beginSpecial,specialStep,specialBounce} from './skills.js';
const F=CFG.field,P=CFG.physics,C=CFG.control,M=CFG.match;
const sign=t=>t===0?1:-1;
const along=(t,x)=>sign(t)*x;
const mag=v=>Math.hypot(v.vx,v.vz);
const cap=(v,max)=>{const d=mag(v);if(d>max){v.vx*=max/d;v.vz*=max/d;}};
const teleport=(p,x,z)=>{p.x=x;p.z=z;p.vx=p.vz=0;p.y=p.vy=0;p.leap=0;p.stride=0;};
const turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
const decay=(v,dt)=>Math.max(0,(v||0)-dt);
const actions=['idle','walk','run','sprint','pass','shoot','special','tackle','dash','jump','bicycle','roll','dodge','save','dive','celebrate','stun','control','feint','heading','trap','lift','land','volley'];
function fieldPosition(team,slot,formation){
 if(slot===0)return {x:-sign(team)*31.4,z:0};
 const [x,z]=(Array.isArray(formation)?formation:FORMATIONS[formation]||FORMATIONS['2-2-1'])[slot-1];
 return {x:sign(team)*(-31+62*x),z:z*F.halfZ*1.75};
}
function getTeam(id){return TEAM_MAP[id]||TEAMS[0];}
function copy(v){return JSON.parse(JSON.stringify(v));}
export class Match{
 constructor(options={}){
  this.config={home:options.home||'TR',away:options.away||'BR',halfSeconds:clamp(options.halfSeconds||M.halfSeconds,20,300),difficulty:clamp(options.difficulty??1,0,4),control:options.control||'captain',formation:options.formation||'2-2-1',awayFormation:options.awayFormation||'2-2-1',strictness:clamp(options.strictness??M.ruleStrictness,0,1),offside:!!options.offside,knockout:!!options.knockout,stadium:options.stadium??0,weather:options.weather??null,mode:options.mode||'match',captain:options.captain||'TR-6',seed:(options.seed??14527)>>>0};
  if(this.config.away===this.config.home)this.config.away=TEAMS.find(t=>t.id!==this.config.home).id;
  this.teams=[getTeam(this.config.home),getTeam(this.config.away)];this.development=options.development||{};this.relationships=options.relationships||{};
  this.rngState=this.config.seed;
  this.events=[];this.players=[];this.reserves=[[],[]];
  this.time=0;this.matchTime=0;this.half=1;this.elapsedHalf=0;this.score=[0,0];this.result=null;this.shootout=null;this.phase='kickoff';this.phaseTime=M.kickoff;this.restart=null;this.paused=false;
  this.stats=[0,1].map(()=>({shots:0,onTarget:0,passes:0,tackles:0,saves:0,fouls:0,possessions:0,goals:0}));
  this.formation=[this.config.formation,this.config.awayFormation];this.controlMode=this.config.control;
  this.teamCommand=null;this.replay=[];this.lastReplayAt=0;this.goalReplay=null;this.lastShotZones=[0,0,0];
  this.subs=[0,0];this.weatherIndex=this.config.weather??(STADIUMS[this.config.stadium]?.weather||0);this.weather=WEATHER[this.weatherIndex]||WEATHER[0];this.weatherClock=30+this.rng()*40;this.windAngle=this.rng()*Math.PI*2;this.windClock=8;this.gravity=P.gravity;this.hazardClock=14;this.zones=[];this.recentActions=[];
  for(let team=0;team<2;team++){
   const source=roster(this.teams[team]),enhance=team===0?options.development||{}:{};
   const lineup=team===0?options.lineup:null;
   const used=new Set();
   for(let slot=0;slot<6;slot++){
    let athlete=(lineup&&source.find(p=>p.id===lineup[slot]&&!used.has(p.id)))||source.find(p=>!used.has(p.id)&&(slot===0?p.role==='KL':p.role!=='KL'));
    used.add(athlete.id);this.players.push(this.makePlayer(athlete,team,slot,team===1&&this.teams[1].fantasy==='dark'?this.development['TR-'+(athlete.number)]:enhance[athlete.id]));
   }
   this.reserves[team]=source.filter(p=>!used.has(p.id));
  }
  const chosen=this.players.find(p=>p.team===0&&p.id===this.config.captain)||this.players.find(p=>p.team===0&&p.slot===5);
  this.captainId=chosen.id;this.controlledId=chosen.id;
  this.ball={x:0,z:0,y:F.ballRadius,vx:0,vz:0,vy:0,spin:0,owner:null,lastTeam:0,lastPlayer:null,cool:0,special:null,scale:1,visibility:1,radius:F.ballRadius,passTarget:null};
  this.kickoff(0,false);
  if(this.config.mode==='multiball')this.extraBall={...this.ball,x:0,z:6,y:F.ballRadius,vx:0,vz:0,vy:0,owner:null,lastTeam:1,lastPlayer:null,cool:.4,special:null};
  if(['target','parkour'].includes(this.config.mode)){this.challenge={kind:this.config.mode,done:0,total:this.config.mode==='target'?6:8,time:0,targets:[]};const p=this.controlled;teleport(p,this.config.mode==='target'?7:-20,0);this.phase='play';this.give(p,true);for(let k=0;k<this.challenge.total;k++)this.challenge.targets.push(this.config.mode==='target'?{x:23,z:(k-2.5)*5,y:.7,r:1.35}:{x:-17+k*6,z:(k%2?1:-1)*(4+(k%3)*1.4),y:.10,r:1.65});}
  this.randomPowerClock=10;

  const fantasy=this.teams[1].fantasy;if(fantasy==='alien'||fantasy==='myth')this.gravity=P.gravity*.68;if(fantasy==='ice'){this.weatherIndex=6;this.weather=WEATHER[6];}if(fantasy==='fire'){this.weatherIndex=1;this.weather=WEATHER[1];}
  this.countryAbility={used:false,time:0};this.nationAbilities=[{used:false,time:0,combo:0,defense:0},{used:false,time:0,combo:0,defense:0}];this.rareClock=25+this.rng()*35;

  if(this.config.mode==='penalties'){this.startShootout();}
  if(this.config.mode==='lowGravity')this.gravity=P.gravity*.47;
  if(this.config.mode==='freeKick'){this.phase='play';const p=this.controlled;teleport(p,22,0);this.give(p,true);}
  if(['training','specialTraining'].includes(this.config.mode)){this.phase='play';const p=this.controlled;teleport(p,-6,0);this.give(p);}
 }
 rng(){this.rngState=(Math.imul(this.rngState,1664525)+1013904223)>>>0;return this.rngState/4294967296;}
 makePlayer(athlete,team,slot,dev){
  const pos=fieldPosition(team,slot,this.formation[team]),stats={...athlete.stats};
  for(const [k,n] of Object.entries(dev?.stats||{}))if(k in stats)stats[k]=clamp(stats[k]+Math.min(.32,Number(n||0)*.014),.35,1.28);
  for(const [k,n] of Object.entries(dev?.equipmentStats||{}))if(k in stats)stats[k]=clamp(stats[k]+n,.35,1.4);
  return {...athlete,number:dev?.number||athlete.number,stats,team,slot,x:pos.x,z:pos.z,y:0,vx:0,vz:0,vy:0,yaw:team===0?Math.PI/2:-Math.PI/2,stamina:100,energy:Math.min(100,25+(dev?.boost?.energy||0)),morale:Math.min(100,70+(dev?.boost?.morale||0)),stun:0,slow:0,confused:0,injury:0,cool:0,action:'idle',actionTime:0,actionTotal:0,think:0,decision:null,goals:0,passes:0,assists:0,saves:0,tackles:0,equipment:dev?.equipment||{},signature:dev?.signature||athlete.signature,activeSkill:dev?.activeSkill||athlete.signature,learned:dev?.learned||[],flair:0,discipline:0,command:null,commandTime:0,staminaReserve:dev?.boost?.stamina||0};
 }
 get controlled(){return this.players.find(p=>p.id===this.controlledId)||this.players[5];}
 get captain(){return this.players.find(p=>p.id===this.captainId)||this.controlled;}
 get owner(){return this.players.find(p=>p.id===this.ball.owner)||null;}
 get remaining(){return Math.max(0,this.config.halfSeconds-this.elapsedHalf);}
 emit(type,data={}){this.events.push({type,...data,time:this.time});if(this.events.length>150)this.events.shift();}
 drainEvents(){const e=this.events;this.events=[];return e;}
 setAction(p,act,seconds=.35){p.action=act;p.actionTime=seconds;p.actionTotal=seconds;}
 resetPositions(team){
  for(const p of this.players){const b=fieldPosition(p.team,p.slot,this.formation[p.team]);teleport(p,sign(p.team)*Math.min(0,sign(p.team)*b.x),b.z);p.yaw=sign(p.team)*Math.PI/2;p.actionTime=0;p.stun=0;p.slow=0;p.cleared=false;}
  const p=this.players.find(o=>o.team===team&&o.slot===5)||this.players.find(o=>o.team===team&&o.role!=='KL');
  teleport(p,-sign(team)*.75,0);p.yaw=sign(team)*Math.PI/2;return p;
 }
 kickoff(team,announce=true){this.phase='kickoff';this.phaseTime=M.kickoff;this.restart=null;const p=this.resetPositions(team);this.give(p,true);if(this.extraBall)Object.assign(this.extraBall,{x:0,z:6,y:F.ballRadius,vx:0,vz:0,vy:0,owner:null,lastTeam:1,lastPlayer:null,special:null,cool:.5});if(announce)this.emit('kickoff',{team});}
 give(p,reset=false){
  if(!p)return;
  Object.assign(this.ball,{liftedBy:null,owner:p.id,lastTeam:p.team,lastPlayer:p.id,cool:0,special:null,scale:1,visibility:1,spin:0,passTarget:null,vx:0,vz:0,vy:0});
  if(reset){this.ball.x=p.x+Math.sin(p.yaw)*C.dribbleOffset;this.ball.z=p.z+Math.cos(p.yaw)*C.dribbleOffset;this.ball.y=F.ballRadius;}
  const prior=this.previousPass;if(prior&&prior.team===p.team&&prior.from!==p.id){this.stats[p.team].passes++;const from=this.players.find(x=>x.id===prior.from);if(from)from.passes++;this.previousPass=null;p.morale=clamp(p.morale+.5,0,100);}
 }
 freeBall(from=null){const b=this.ball;if(from){b.lastPlayer=from.id;b.lastTeam=from.team;}b.owner=null;b.cool=.12;return b;}
 ballTarget(p){
  // Passing lane, distance, forward threat and nearby defender pressure.
  const friends=this.players.filter(q=>q!==p&&q.team===p.team&&q.injury<1);
  let best=null,value=-Infinity;
  for(const q of friends){const d=distance(p,q);if(d<1.2)continue;
   const forward=(q.x-p.x)*sign(p.team);const opponents=this.players.filter(e=>e.team!==p.team);
   const pressure=Math.min(...opponents.map(e=>distance(e,q)));
   const lane=opponents.reduce((v,e)=>{const dx=q.x-p.x,dz=q.z-p.z,t=clamp(((e.x-p.x)*dx+(e.z-p.z)*dz)/(d*d),0,1);return v+Number(Math.hypot(e.x-p.x-t*dx,e.z-p.z-t*dz)<1.25&&t>.1&&t<.9);},0);
   const bond=this.relationships?.[[p.id,q.id].sort().join(':')]??50;const score=forward*.15+Math.min(pressure,6)*.9-d*.11-lane*2.8-(q.role==='KL'?1.8:0)+(bond-50)*.018+(p.team===0&&q.id===this.captainId?.30:0);
   if(score>value){value=score;best=q;}
  }return best;
 }
 kick(p,target,kind='pass',specialId=null,power=1){
  if(!p||this.ball.owner!==p.id||p.stun>.05||this.phase!=='play')return false;
  if(specialId&&p.energy<(SHOT_MAP[specialId]?.cost||36)){this.emit('notice',{text:'Özel enerji henüz dolmadı.'});return false;}
  const b=this.freeBall(p),dir=norm(target.x-b.x,target.z-b.z),shot=kind!=='pass'&&kind!=='lob'&&kind!=='through';
  const physical=clamp(.88+p.stamina*.0012+(p.morale-70)*.0015+Math.min(.06,Math.hypot(p.vx,p.vz)*.006),.72,1.13);const speed=shot?C.shotSpeed*(.72+.40*p.stats.shot)*power*physical:C.passSpeed*(.72+.35*p.stats.pass)*(kind==='through'?1.08:1);
  b.vx=dir.x*speed;b.vz=dir.z*speed;b.vy=kind==='lob'?7.6:kind==='bicycle'?6.5:shot?2.2+power*1.5:.48;
  b.spin=shot?clamp((target.z-b.z)*.10,-2,2):.05;
  b.passTarget=target.id||null;b.lastTeam=p.team;b.lastPlayer=p.id;b.special=null;b.scale=1;b.visibility=1;
  p.yaw=Math.atan2(dir.x,dir.z);p.animSkill=specialId||null;p.cool=.25;p.stamina=clamp(p.stamina-(shot?3.2:1.2),0,100);
  if(specialId){
   const d=SHOT_MAP[specialId]||SHOT_MAP.fire;
   
   p.energy-=d.cost;let wx=1;if(this.weather.id==='rain'||this.weather.id==='downpour'){if(d.id==='lightning'||d.id==='chain')wx=1.18;if(d.id==='fire'||d.id==='lava')wx=.83;}
   const f=d.speed*(.85+.24*p.stats.special)*wx;
   b.vx=dir.x*speed*f;b.vz=dir.z*speed*f;b.vy=d.lift;beginSpecial(d,b,p,this);this.emit('special',{id:d.id,name:d.name,color:d.color,x:p.x,z:p.z,player:p.id});
  }
  if(shot){this.stats[p.team].shots++;this.previousPass=null;if(Math.abs(target.z)<F.goalHalfZ)this.stats[p.team].onTarget++;if(p.team===0)this.lastShotZones[target.z<-1.4?0:target.z>1.4?2:1]++;this.setAction(p,specialId?'special':kind==='bicycle'?'bicycle':'shoot',specialId?.63:kind==='bicycle'?.7:.38);this.emit('shot',{id:p.id,x:p.x,z:p.z,power});}
  else{this.previousPass={team:p.team,from:p.id};this.setAction(p,'pass',.3);this.emit('pass',{id:p.id,x:p.x,z:p.z});}
  return true;
 }
 pass(p,q=null,kind='pass'){if(!q)q=this.ballTarget(p);if(!q)return false;
  if(this.config.offside&&this.ball.owner===p.id){const a=sign(p.team),opponents=this.players.filter(e=>e.team!==p.team).map(e=>e.x*a).sort((u,v)=>v-u);if(q.x*a>Math.max(0,p.x*a,opponents[1]??F.halfX)+.4){this.setRestart('offside',1-p.team,q.x,q.z);this.emit('offside',{id:q.id});return false;}}const time=clamp(distance(p,q)/C.passSpeed,.1,.95);const target={x:q.x+q.vx*time*.75,z:q.z+q.vz*time*.75,id:q.id};if(kind==='through')target.x+=sign(p.team)*2.8;return this.kick(p,target,kind);}
 shoot(p,kind='shot',power=1,specialId=null,aim=null){
  const q=this.challenge?.kind==='target'?this.challenge.targets[this.challenge.done]:null;const target=q?{x:q.x,z:q.z}:{x:sign(p.team)*(F.halfX+2),z:aim===null?clamp(p.z*.17+(this.rng()-.5)*5,-4.7,4.7):clamp(aim,-F.goalHalfZ+.48,F.goalHalfZ-.48)};
  return this.kick(p,target,kind,specialId,power);
 }
 tackle(p,kind='tackle'){
  if(!p||p.cool>0||p.stun>0)return false;
  const dir={x:Math.sin(p.yaw),z:Math.cos(p.yaw)},b=this.ball;this.setAction(p,kind,.52);p.cool=.75;p.vx+=dir.x*4.9;p.vz+=dir.z*4.9;p.stamina=clamp(p.stamina-5,0,100);
  const owner=this.owner,enemy=owner&&owner.team!==p.team?owner:this.players.filter(q=>q.team!==p.team&&q.role!=='KL').sort((a,c)=>distance(a,p)-distance(c,p))[0];
  const reach=kind==='tackle'?C.tackleRange:1.4;let hit=false;
  if(enemy&&distance(p,enemy)<reach&&enemy.y<1.3){
   const resistance=enemy.stats.strength*.54+enemy.stats.control*.26+(enemy.guard>0?.17:0),attack=p.stats.defense*.54+p.stats.strength*.39+.16;
   if(this.rng()<clamp(.52+attack-resistance,.22,.93)){
    enemy.stun=.45+Math.max(0,attack-resistance)*.6;enemy.stamina=Math.max(0,enemy.stamina-4.5);const push=norm(enemy.x-p.x,enemy.z-p.z);enemy.vx+=push.x*3.3;enemy.vz+=push.z*3.3;this.setAction(enemy,'stun',enemy.stun);hit=true;
    if(b.owner===enemy.id){this.freeBall(enemy);b.vx=dir.x*4;b.vz=dir.z*4;b.vy=.72;b.cool=.05;this.stats[p.team].tackles++;p.tackles++;}
    if(this.rng()<this.config.strictness*(kind==='tackle'?.44:.70)&&b.owner!==p.id){this.foul(enemy,p);}
    else this.emit('tackle',{x:enemy.x,z:enemy.z,id:p.id});
   }
  }
  if(!b.owner&&b.y<1.2&&distance(b,p)<reach){this.give(p);hit=true;}
  return hit;
 }
 foul(victim,offender){
  this.stats[offender.team].fouls++;const penalty=Math.abs(victim.x)>F.penaltyX&&Math.abs(victim.z)<F.penaltyHalfZ&&sign(victim.team)*victim.x>0;
  offender.discipline=(offender.discipline||0)+1;if(offender.discipline===2){this.emit('card',{id:offender.id,kind:'yellow'});offender.morale=Math.max(0,offender.morale-8);}if(offender.discipline>=4){offender.stamina=Math.max(0,offender.stamina-18);offender.stun=2;this.emit('card',{id:offender.id,kind:'warning'});}
  if(this.rng()<.018&&victim.stamina<35){victim.injury=14;this.emit('injury',{id:victim.id});}
  this.setRestart(penalty?'penalty':'free',victim.team,penalty?sign(victim.team)*26:victim.x,penalty?0:victim.z);
  this.emit('foul',{id:offender.id,penalty});
 }
 command(name,targetId=null){
  if(this.phase!=='play')return false;
  const captain=this.captain,owner=this.owner,team=0,ally=owner&&owner.team===team?owner:this.players.filter(p=>p.team===team&&p.id!==captain.id&&p.role!=='KL').sort((a,b)=>distance(a,this.ball)-distance(b,this.ball))[0];
  if(!ally)return false;const target=this.players.find(p=>p.id===targetId&&p.team===team);
  const loyalty=['İşbirlikçi','Lider','Fedakâr','Disiplinli'].includes(ally.personality)?.12:ally.personality==='Bencil'?-.12:0;
  const bond=this.relationships[[captain.id,ally.id].sort().join(':')]??50;const accept=ally===captain||this.rng()<clamp(.83+loyalty+(bond-50)*.003+(ally.morale-70)*.0015-(100-ally.stamina)*.0015,.5,.99);
  if(!accept){this.emit('speech',{id:ally.id,text:ally.stamina<25?'Çok yoruldum!':'Şimdi zamanı değil!'});return false;}
  this.emit('speech',{id:ally.id,text:ally===captain?'Hadi!':'Tamam kaptan!'});
  if(['pass','request','through','lob','cross','shoot','special','super'].includes(name)&&owner?.team===0){
   if(name==='shoot')return this.shoot(owner);
   if(name==='special'||name==='super')return this.shoot(owner,'shot',1,name==='super'?'verdict':owner.activeSkill);
   return this.pass(owner,target|| (owner!==captain?captain:null),name==='cross'||name==='lob'?'lob':name==='through'?'through':'pass');
  }
  const alias={attack:'forward',defend:'back',support:'support'};name=alias[name]||name;this.teamCommand={name,targetId:ally.id,time:4.5};ally.command=name;ally.commandTime=4.5;
  return true;
 }
 advancedMove(id){
  const p=this.controlled,b=this.ball,def=MOVE_MAP[id];if(!def||this.phase!=='play'||p.stun>0||p.advancedCd>0||p.stamina<def.cost)return false;
  const own=this.owner===p,dir={x:Math.sin(p.yaw),z:Math.cos(p.yaw)},near=this.players.filter(q=>q.team!==p.team&&distance(q,p)<3.0);let ok=true;
  if(def.kind==='shot'||def.kind==='air'){
   if(!own&&!(def.kind==='air'&&!b.owner&&distance(p,b)<1.65&&b.y<2.7))return false;
   if(!own)this.give(p,true);
   const spec={place:[.75,1.6,.10],power:[1.28,2.4,.03],curve:[.98,3.4,2.5],chip:[.78,9.2,.05],ground:[1.14,.32,0],outside:[1.02,2.8,-2.8],volley:[1.28,3.0,.4],halfVolley:[1.17,2.5,.5],bicycle:[1.23,5.8,.4],head:[1.05,2.8,.35],heelShot:[.90,1.8,-.7],knee:[.95,2.4,.40],scorpion:[1.32,5.3,.8],firstTouch:[1.03,1.3,.1],runShot:[1+Math.min(.33,mag(p)*.034),2.1,.4],spinShot:[1.08,3.2,2.6],slideShot:[1.11,.75,.2]}[id];
   const morale=.86+p.morale*.0018,stamina=.85+p.stamina*.0015,air=def.kind==='air'?(1+Math.min(.18,p.y*.11)):1;ok=this.shoot(p,id==='bicycle'||id==='scorpion'?'bicycle':'shot',spec[0]*morale*stamina*air);if(ok){b.vy=spec[1];b.spin=spec[2];if(id==='head')this.setAction(p,'heading',.5);if(id==='slideShot')this.setAction(p,'tackle',.45);if(id==='scorpion')this.setAction(p,'bicycle',.7);p.animSkill=id;}
  }else if(def.kind==='dribble'){
   if(!own)return false;
   if(id==='heelPass'){const q=this.players.filter(q=>q.team===p.team&&q!==p).sort((a,c)=>a.x*sign(p.team)-c.x*sign(p.team))[0];ok=this.pass(p,q);}
   else if(id==='wallPass'){const q=this.ballTarget(p);if(q){this.coop={kind:'passes',left:1,next:q.id,time:3.5};ok=this.pass(p,q);}else ok=false;}
   else if(id==='rainbow'){p.vy=3.9;this.setAction(p,'feint',.6);p.guard=.8;}
   else if(id==='juggle'||id==='shoulderCarry'){p.vy=id==='juggle'?2.9:4.1;p.guard=.85;this.setAction(p,'jump',.55);}
   else{p.vx+=dir.x*(id==='nutmeg'?5:1.3);p.vz+=dir.z*(id==='nutmeg'?5:1.3);this.setAction(p,'feint',.4);for(const q of near){q.confused=.85;q.slow=.55;}}
  }else{
   if(id==='guard'){p.guard=2.1;this.setAction(p,'control',.5);}
   else if(id==='dodge'||id==='roll'){const d=id==='dodge'?{x:-dir.z,z:dir.x}:dir;p.vx+=d.x*5;p.vz+=d.z*5;p.guard=.65;this.setAction(p,id==='roll'?'roll':'dodge',.5);}
   else if(id==='airTackle'||id==='groundShock'){p.vy=5.4;this.setAction(p,'jump',.6);if(id==='groundShock')p.landingShock=.85;else if(!b.owner&&distance(b,p)<1.7&&b.y<2.8)this.give(p);}
   else if(['spin','tornado','body','doubleFeet'].includes(id)){const power=id==='tornado'?4.4:id==='body'?5:3;for(const q of near){if(distance(q,p)>2.7||q.guard>0)continue;const v=norm(q.x-p.x,q.z-p.z),force=power*(.7+p.stats.strength*.35)/(1+q.stats.strength*.65);q.vx+=v.x*force;q.vz+=v.z*force;q.stun=.4;this.setAction(q,'stun',.4);if(b.owner===q.id)this.freeBall(q);}this.setAction(p,id==='spin'||id==='tornado'?'roll':'tackle',.5);this.emit('shock',{x:p.x,z:p.z,color:0x9fe6ff,r:2.7});}
   else{ok=this.tackle(p,id==='shoulder'?'shoulder':'tackle')||true;if(id==='drill')p.vx+=dir.x*4,p.vz+=dir.z*4;if(id==='counter')p.guard=1.0;}
  }
  if(ok){p.stamina=Math.max(0,p.stamina-def.cost);p.advancedCd=.65;this.emit('move',{name:def.name,id,x:p.x,z:p.z});}return ok;
 }
 teamMove(id){
  if(this.phase!=='play'||this.teamMoveCd>0)return false;const p=this.captain,own=this.owner,team=this.players.filter(q=>q.team===0&&q.id!==p.id&&q.role!=='KL').sort((a,b)=>distance(a,p)-distance(b,p)),mate=team[0];
  const cost=[42,48,25,32,40,28,34,28,55][id];if(!mate||p.energy<cost||mate.energy<12){this.emit('notice',{text:'Takım tekniği için enerji yetersiz.'});return false;}
  if([0,1,3,4,7,8].includes(id)&&own?.team!==0){this.emit('notice',{text:'Top takımında olmalı.'});return false;}
  if([0,1,4,8].includes(id)&&distance(own,mate)>12){this.emit('notice',{text:'Takım arkadaşına yaklaş.'});return false;}
  p.energy-=cost;mate.energy-=12;this.teamMoveCd=9;let ok=true;
  if(id===0){p.vy=4.5;mate.vy=4.5;this.setAction(p,'bicycle',.75);this.setAction(mate,'bicycle',.75);const prev=own.energy;own.energy=Math.max(prev,SHOT_MAP['combo-2'].cost);ok=this.shoot(own,'bicycle',1.12,'combo-2');own.energy=prev;}
  else if(id===1){this.setAction(mate,'shoot',.60);const prev=own.energy;own.energy=Math.max(prev,SHOT_MAP['combo-4'].cost);ok=this.shoot(own,'shot',1.30,'combo-4');own.energy=prev;}
  else if(id===2){p.vy=7.7;mate.vy=2.8;this.setAction(p,'jump',.75);this.setAction(mate,'control',.7);p.guard=1.2;}
  else if(id===3||id===4){let q=this.ballTarget(own);if(!q)ok=false;else{this.coop={kind:id===3?'passes':'volley',left:id===3?3:2,next:q.id,time:5};ok=this.pass(own,q,'lob');}}
  else if(id===5){for(const q of this.players.filter(q=>q.team===0&&q.role==='DF')){q.guard=3.2;q.command='back';q.commandTime=4;this.setAction(q,'control',.4);}}
  else if(id===6){const k=this.players.find(q=>q.team===0&&q.role==='KL');if(k){k.guard=4;k.energy=Math.min(100,k.energy+20);k.keeperPowerCd=0;mate.guard=3;mate.command='back';mate.commandTime=4;}}
  else if(id===7){this.setAction(own,'feint',.6);for(const q of this.players.filter(q=>q.team===1&&distance(q,own)<4)){q.confused=2;q.slow=.8;}own.guard=1.5;}
  else if(id===8){const prev=own.energy;own.energy=Math.max(prev,65);this.setAction(mate,'jump',.6);ok=this.shoot(own,'shot',1.24,'combo-6');own.energy=prev;}
  if(!ok){p.energy=Math.min(100,p.energy+cost);mate.energy=Math.min(100,mate.energy+12);this.teamMoveCd=0;return false;}
  this.emit('teamPower',{id,x:p.x,z:p.z,color:0xffd667});return true;
 }
 chooseControl(){
  if(this.controlMode==='auto'){const owner=this.owner;if(owner?.team===0)this.controlledId=owner.id;else this.controlledId=this.players.filter(p=>p.team===0&&p.role!=='KL').sort((a,b)=>distance(a,this.ball)-distance(b,this.ball))[0].id;}
  if(this.controlMode==='captain')this.controlledId=this.captainId;
 }
 switchControl(){if(this.controlMode==='captain')return false;const team=this.players.filter(p=>p.team===0);this.controlledId=team[(team.findIndex(p=>p.id===this.controlledId)+1)%team.length].id;return true;}
 action(name,aim=null){
  if(this.paused)return false;if(this.extraBall?.owner===this.controlledId&&this.ball.owner!==this.controlledId&&!this._extraAction){const primary=this.ball;this.ball=this.extraBall;this._extraAction=true;const out=this.action(name,aim);this.extraBall=this.ball;this.ball=primary;this._extraAction=false;return out;}if(this.phase==='penaltyReady'&&this.shootout?.team===0&&['A','B','Special','SB','Super'].includes(name))return this.shootoutKick(aim);if(this.phase!=='play')return false;const p=this.controlled,owner=this.owner,own=owner===p;
  if(name==='switch')return this.switchControl();
  if(p.stun>.05)return false;
  switch(name){
   case'A':case'B':case'AB':return classic(this,name,p,aim);
   case'C':if(p.y<.05){p.vy=C.jumpVelocity*(.75+p.stats.jump*.42);this.setAction(p,'jump',.65);return true;}return false;
   case'D':p.vx+=Math.sin(p.yaw)*4.1;p.vz+=Math.cos(p.yaw)*4.1;this.setAction(p,'dash',.22);p.stamina=Math.max(0,p.stamina-5);return true;
   case'AC':return own?this.pass(p,null,'lob'):this.command('lob');
   case'BC':return own?this.shoot(p,'bicycle',1.20,null,aim):this.action('C');
   case'CD':p.vy=3.6;p.vx+=Math.sin(p.yaw)*3.4;p.vz+=Math.cos(p.yaw)*3.4;this.setAction(p,'roll',.60);return true;
   case'DB':return own?this.shoot(p,'shot',1.25,null,aim):this.tackle(p,'shoulder');
   case'SA':return own?this.pass(p,null,'through'):this.command('through');
   case'SC':if(own&&p.energy>=12){p.energy-=12;p.vx+=Math.sin(p.yaw)*5;p.vz+=Math.cos(p.yaw)*5;p.vy=2.3;this.setAction(p,'feint',.5);return true;}return this.action('C');
   case'SD':if(p.energy>=20){p.energy-=20;p.guard=2;this.setAction(p,'control',.5);return true;}return false;
   case'SB':case'Special':if(own)return this.shoot(p,'shot',1.07,p.activeSkill,aim);if(owner?.team===0)return this.command('special');if(p.energy>=20){p.energy-=20;for(const q of this.players)if(q.team!==0&&distance(q,p)<2.7){q.stun=.6;q.slow=1.5;const v=norm(q.x-p.x,q.z-p.z);q.vx+=v.x*3;q.vz+=v.z*3;}this.emit('shock',{x:p.x,z:p.z,r:2.7,color:SHOT_MAP[p.activeSkill]?.color||0x95ecff});if(distance(this.ball,p)<1.3)this.give(p);return true;}return false;
   case'Super':return own?this.shoot(p,'shot',1.18,'verdict',aim):this.command('super');
   default:return false;
  }
 }
 substitute(outId,inId){
  const p=this.players.find(o=>o.id===outId&&o.team===0),idx=this.reserves[0].findIndex(o=>o.id===inId);if(!p||idx<0||this.subs[0]>=6)return false;
  const athlete=this.reserves[0].splice(idx,1)[0];if((p.slot===0)!==(athlete.role==='KL')){this.reserves[0].push(athlete);return false;}
  this.reserves[0].push({...p});const next=this.makePlayer(athlete,0,p.slot,this.development[athlete.id]);teleport(next,p.x,p.z);next.yaw=p.yaw;
  this.players[this.players.indexOf(p)]=next;if(this.captainId===p.id)this.captainId=next.id;if(this.controlledId===p.id)this.controlledId=next.id;if(this.ball.owner===p.id)this.give(next);
  this.subs[0]++;this.emit('sub',{out:p.name,in:next.name});return true;
 }
 setRestart(kind,team,x,z){
  if(this.challenge){this.phase='play';const p=this.controlled;teleport(p,this.challenge.kind==='target'?7:-20,0);this.give(p,true);return;}
  if(this._extraStep){Object.assign(this.ball,{x:0,z:6,y:F.ballRadius,vx:0,vz:0,vy:0,owner:null,cool:.5,special:null});return;}
  if(this.shootout&&this.phase==='penaltyFlight'){this.resolvePenalty(false);return;}
  this.phase='restart';this.phaseTime=1.05;this.restart={kind,team,x:clamp(x,-F.halfX+.7,F.halfX-.7),z:clamp(z,-F.halfZ+.45,F.halfZ-.45)};
  this.ball.owner=null;this.ball.special=null;this.ball.scale=1;this.ball.visibility=1;Object.assign(this.ball,{x:this.restart.x,z:this.restart.z,y:F.ballRadius,vx:0,vz:0,vy:0});this.emit('restart',{kind,team});
 }
 finishRestart(){
  const q=this.restart;if(!q){this.phase='play';return;}
  let p=this.players.filter(o=>o.team===q.team&&(q.kind==='goalKick'?o.role==='KL':o.role!=='KL')).sort((a,b)=>distance(a,q)-distance(b,q))[0];
  if(!p)return;teleport(p,q.x-sign(q.team)*.65,q.z);p.yaw=Math.PI/2*sign(q.team);this.phase='play';this.give(p,true);
  for(const e of this.players)if(e.team!==q.team&&distance(e,p)<2){const d=norm(e.x-p.x,e.z-p.z);e.x=clamp(p.x+d.x*2.4,-F.halfX,F.halfX);e.z=clamp(p.z+d.z*2.4,-F.halfZ,F.halfZ);}
  if(q.kind==='penalty'&&p.id!==this.controlledId)this.shoot(p,'shot',1.1);
  this.restart=null;
 }
 goal(team){
  if(this.challenge){this.phase='play';const p=this.controlled;teleport(p,this.challenge.kind==='target'?7:-20,0);this.give(p,true);return;}
  if(this.shootout&&this.phase==='penaltyFlight'){this.resolvePenalty(team===this.shootout.team);return;}
  this.score[team]++;this.stats[team].goals++;
  const scorer=this.players.find(p=>p.id===this.ball.lastPlayer);if(scorer&&scorer.team===team){scorer.goals++;scorer.energy=clamp(scorer.energy+20,0,100);this.setAction(scorer,'celebrate',2);}
  for(const p of this.players)if(p.team===team){p.morale=clamp(p.morale+7,0,100);if(p!==scorer)this.setAction(p,'celebrate',1.4);}else p.morale=clamp(p.morale-3,0,100);
  this.phase='goal';this.phaseTime=M.goalPause;this.goalTeam=team;this.goalReplay=[...this.replay.slice(-24),{p:this.players.map(p=>[p.x,p.y,p.z,p.yaw,p.action,p.actionTime,p.stride,p.actionTotal,p.vx,p.vz]),b:[this.ball.x,this.ball.y,this.ball.z,this.ball.scale],score:[...this.score]}];this.ball.owner=null;this.ball.special=null;this.ball.vx=this.ball.vz=this.ball.vy=0;this.emit('goal',{team,scorer:scorer?.name||'',score:[...this.score]});
  if(this.half===3&&this.config.knockout||this.config.mode==='golden')this.finish();
  if(this.config.mode==='freeKick'){this.phaseTime=2.1;}
 }
 finish(){
  this.result={score:[...this.score],win:this.shootout?this.shootout.score[0]>this.shootout.score[1]:this.score[0]>this.score[1],draw:!this.shootout&&this.score[0]===this.score[1],shootout:this.shootout?copy(this.shootout.score):null,half:this.half,stats:copy(this.stats),duration:this.matchTime,home:this.teams[0].id,away:this.teams[1].id};
  this.phase='finished';this.emit('finish',this.result);
 }
 nextHalf(){
  this.half++;this.elapsedHalf=0;for(const p of this.players){p.stamina=clamp(p.stamina+32,0,100);p.energy=clamp(p.energy+15,0,100);}
  this.kickoff(this.half===2?1:0);
 }
 advanceWeather(dt){
  this.weatherClock-=dt;this.windClock-=dt;if(this.windClock<=0){this.windClock=7+this.rng()*13;this.windAngle+=(this.rng()-.5)*.8;}
  if(this.weatherClock<=0){this.weatherClock=36+this.rng()*55;const n=this.rng();if(n<.65){const same=[0,2,3,7,8,9,11,14];this.weatherIndex=same[Math.floor(this.rng()*same.length)];this.weather=WEATHER[this.weatherIndex];this.emit('weather',{name:this.weather.name,id:this.weather.id});}}
  if(['lightning','tornado','hail'].includes(this.weather.id)){this.hazardClock-=dt;if(this.hazardClock<0){this.hazardClock=14+this.rng()*14;this.zones.push({x:(this.rng()-.5)*50,z:(this.rng()-.5)*32,r:2.3,t:2.1,kind:this.weather.id});this.emit('hazard',{...this.zones.at(-1)});}}
  for(const q of this.zones){q.t-=dt;if(q.t<.3&&!q.hit){q.hit=true;for(const p of this.players)if(distance(p,q)<q.r){p.stun=.35;if(q.kind==='tornado')p.vy=3.6;}}}this.zones=this.zones.filter(q=>q.t>0);
 }
 aiDirection(p,dt){
  const team=p.team,attack=sign(team),b=this.ball,owner=this.owner,ownTeam=owner?.team===team;
  const f=fieldPosition(team,p.slot,this.formation[team]),tactic=this.teams[team].tactic;
  const shape=this.teams[team].strategic||[1,2,3],base={x:clamp(f.x+b.x*(.18+shape[0]*.04),-F.halfX+1,F.halfX-1),z:clamp(f.z*(.88+shape[1]*.055)+b.z*(.14+shape[2]*.025),-F.halfZ+1,F.halfZ-1)};
  const close=distance(p,b),enemy=this.players.filter(e=>e.team!==team),friends=this.players.filter(q=>q.team===team&&q.role!=='KL');
  const nearest=[...friends].sort((a,c)=>distance(a,b)-distance(c,b));const rank=nearest.indexOf(p);
  if(p.role==='KL'){
   const goalX=-attack*31.4;let targetZ=clamp(b.z*.43,-F.goalHalfZ+.5,F.goalHalfZ-.5),targetX=goalX;
   if(!b.owner&&b.vx*attack<-.4){const t=(goalX-b.x)/b.vx;if(t>0&&t<2.6)targetZ=clamp(b.z+b.vz*t,-F.goalHalfZ+.15,F.goalHalfZ-.15);}
   if(team===1&&this.config.difficulty>=2){const z=this.lastShotZones,k=z.indexOf(Math.max(...z));if(z[k]>=3)targetZ=clamp(targetZ+(k-1)*.85,-F.goalHalfZ+.5,F.goalHalfZ-.5);}
   if(p.keeper===5||p.keeper===6){targetX=clamp(goalX+b.x*-.035*attack,-33,33);if(Math.abs(b.x-goalX)<9&&!owner)targetX=clamp(b.x,-F.halfX+1,F.halfX-1);}
   if(owner===p){if(p.cool<=0){const q=this.ballTarget(p);if(q)this.pass(p,q,distance(p,q)>16?'lob':'pass');p.cool=.65;}return {x:0,z:0,sprint:false};}
   const v=norm(targetX-p.x,targetZ-p.z);return {...v,sprint:Math.abs(targetZ-p.z)>2,stop:distance(p,{x:targetX,z:targetZ})<.18};
  }
  if(owner===p){
   const dx=F.halfX-attack*p.x,goal={x:attack*F.halfX,z:clamp(p.z*.08,-3,3)};
   p.think-=dt;if(p.think<=0&&p.cool<=0){p.think=.35+this.rng()*.38-(team===1?this.config.difficulty*.043:0);
    const mark=Math.min(...enemy.map(q=>distance(p,q)));
    if(dx<16.8&&Math.abs(p.z)<13.5&&this.rng()<.60+tactic[1]*.28){
      const nation=this.nationAbilities?.[team],ultimate='nation-'+this.teams[team].id+'-3',active=nation?.time>0&&SHOT_MAP[ultimate]&&p.energy>=SHOT_MAP[ultimate].cost?ultimate:p.activeSkill;const use=p.energy>=(SHOT_MAP[active]?.cost||40)&&this.rng()<.38+(nation?.time>0?.36:0);this.shoot(p,'shot',.9+this.rng()*.22,use?active:null);return{x:0,z:0,stop:true};}
    if(mark<2.5||this.rng()<.20+tactic[3]*.26){const q=this.ballTarget(p);if(q&&distance(q,p)>2.2&&this.rng()<(p.personality==='Bencil'?.38:.86)){this.pass(p,q,mark<1.7&&distance(q,p)>10?'lob':'pass');}}
   }
   const v=norm(goal.x-p.x,goal.z-p.z);const closeEnemy=enemy.find(e=>distance(p,e)<1.9);if(closeEnemy){v.z=(p.z<closeEnemy.z?-1:1)*.8;}
   return {...v,sprint:p.stamina>25};
  }
  if(!ownTeam){
   if(team===0&&this.teamCommand?.name==='back'){base.x=clamp(base.x-attack*7,-32,32);}
   const pressing=rank===0||(rank===1&&tactic[1]>.8)||(team===1&&this.config.mode==='survival'&&rank<4)||(this.teamCommand?.name==='press'&&team===0&&rank<3);
   if(pressing){const v=norm(b.x-p.x,b.z-p.z);if(owner&&owner.team!==team&&close<1.75&&p.cool<=0&&this.rng()<dt*(1.3+tactic[1]+this.config.difficulty*.26))this.tackle(p);return {...v,sprint:close>3&&p.stamina>26,stop:close<.45};}
   const mark=enemy.filter(e=>e.role!=='KL').sort((e,q)=>distance(e,base)-distance(q,base))[0];if(mark&&distance(mark,base)<7){base.x=lerp(base.x,mark.x-attack*1.8,.55);base.z=lerp(base.z,mark.z,.55);}
  }else{
   if(team===0&&this.teamCommand?.name==='forward')base.x=clamp(base.x+attack*7,-31,31);
   if(p.role==='FV'||p.role==='KN'){base.x=clamp(base.x+attack*(6.2+tactic[0]*4.5),-31,31);base.z+=Math.sin(p.slot*2.7+this.time*.43)*2.8;}
   if(p.commandTime>0){if(p.command==='support'){base.x=clamp(this.captain.x-sign(team)*2.8,-31,31);base.z=clamp(this.captain.z+(p.slot%2?4:-4),-18,18);}if(p.command==='run'||p.command==='forward')base.x=clamp(p.x+attack*6,-32,32);if(p.command==='back'||p.command==='wall')base.x=-attack*24;if(p.command==='hold')return{x:0,z:0,stop:true};}
  }
  const v=norm(base.x-p.x,base.z-p.z);return {...v,sprint:false,stop:distance(p,base)<1.1};
 }
 movement(p,dir,dt){
  if(p.injury>0&&p.stamina<12)dir={x:0,z:0,stop:true};
  const weather=this.weather,stadium=STADIUMS[this.config.stadium]||STADIUMS[0],grip=weather.grip*stadium.grip;
  const fantasy=this.teams[p.team].fantasy;const wasAir=p.y>0;const disabled=p.stun>0||p.action==='roll'&&p.actionTime>.25;
  let len=Math.min(1,Math.hypot(dir.x||0,dir.z||0)),sprint=!!dir.sprint&&p.stamina>6&&!disabled;
  if(dir.stop||disabled)len=0;if(p.confused>0&&p.team!==0)len*=.65;
  const d=norm(dir.x||0,dir.z||0),speed=C.speed*(.68+p.stats.speed*.46)*(sprint?C.sprint:1)*(p.slow>0?.58:1)*(p.injury>0?.70:1)*(p.stamina<12?.79:1)*(p.team===1?[.84,.96,1.02,1.07,1.13][this.config.difficulty]:1)*(fantasy==='ninja'&&p.action==='dash'?1.38:1)*(p.team===0&&this.countryAbility?.time>0?1.12:1)*(fantasy==='ghost'&&p.energy>70?1.12:1);
  const acc=clamp(dt*(disabled?2.6:p.leap?(len>0?3.6:.75):10.5)*grip,.005,1);
  p.vx=lerp(p.vx,d.x*len*speed,acc);p.vz=lerp(p.vz,d.z*len*speed,acc);
  p.x=clamp(p.x+p.vx*dt,-F.halfX-.6,F.halfX+.6);p.z=clamp(p.z+p.vz*dt,-F.halfZ-.5,F.halfZ+.5);
  p.stride=((p.stride||0)+dt*mag(p)*1.68/p.look.height)%(Math.PI*2);
  if(len>.03&&!['volley','heading','bicycle','shoot','pass'].includes(p.action))p.yaw=turn(p.yaw,Math.atan2(d.x,d.z),Math.min(1,dt*C.turn));
  if(p.y>0||p.vy>0){p.vy-=this.gravity*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0;if(p.leap){p.leap=0;if(p.action==='jump'||p.actionTime<.09)this.setAction(p,'land',.14);}if(wasAir&&p.landingShock){for(const q of this.players)if(q.team!==p.team&&distance(q,p)<2.5){q.stun=.48;this.setAction(q,'stun',.48);}this.emit('shock',{x:p.x,z:p.z,r:2.5,color:0xffbc68});p.landingShock=0;}}}
  if(sprint&&p.staminaReserve>0){const keep=Math.min(p.staminaReserve,dt*3);p.staminaReserve-=keep;p.stamina=Math.min(100,p.stamina+keep);}
  p.stamina=clamp(p.stamina+dt*(sprint?-C.sprintDrain*(1+weather.fatigue)/(.8+.4*p.stats.stamina):C.staminaRecover*(len>.05?.55:1)),0,100);
  p.energy=clamp(p.energy+dt*(.75+p.stats.special*.60+(fantasy==='robot'?.55:0)+(p.team===0&&this.countryAbility?.time>0?2.4:0)),0,100);
  if(p.actionTime<=0)p.action=p.stun>0?'stun':p.y>.08?'jump':len>.05?(sprint?'sprint':'run'):'idle';
  p.actionTotal=Math.max(p.actionTotal,.1);
 }
 goalkeeperSave(p){
  const b=this.ball;if(p.stun>0||p.cool>0||b.owner||b.lastTeam===p.team)return false;
  const dx=distance(p,b),d=b.special&&SHOT_MAP[b.special.id],speed=mag(b);
  let reach=1.26+p.stats.reflex*.68+(p.keeper===3?.32:0)+(p.guard>0?.28:0);
  if(p.stamina<20)reach*=.74;if(p.keeper===2&&b.y>1.4)reach+=.28;if(p.keeper===9&&b.special)reach+=.17;if(p.keeper===11&&b.special&&d?.effect==='decoy')reach+=.28;
  const activation=(b.special||mag(b)>22),power=p.keeperPower??p.keeper??0;
  if((p.energy>=35||power===10&&p.stamina<22)&&!p.keeperPowerCd&&dx<reach+1.35&&activation&&b.vx*sign(p.team)<0){
   p.energy=Math.max(0,p.energy-24);p.keeperPowerCd=8;
   switch(power){
    case 0:p.guard=2.0;reach+=.45;break; // steel wall
    case 1:reach+=.90;p.guard=.75;break; // giant hands
    case 2:p.z=clamp(b.z,-F.goalHalfZ+.25,F.goalHalfZ-.25);reach+=.22;break;
    case 3:b.vz+=(b.z>p.z?1:-1)*3.5;reach+=.30;p.parryBoost=1.0;break;
    case 4:b.vx*=.52;b.vz*=.66;b.vy*=.72;reach+=.16;break;
    case 5:if(b.special)p.energy=Math.min(100,p.energy+32);p.keeperAbsorb=1.2;reach+=.24;break;
    case 6:b.vx*=.78;b.vz*=-.7;reach+=.30;p.reflectSave=1.0;break;
    case 7:p.z=clamp(lerp(p.z,b.z,.44),-F.goalHalfZ+.25,F.goalHalfZ-.25);reach+=.43;break;
    case 8:p.vy=2.8;reach+=.70;break;
    case 9:{const d=norm(p.x-b.x,p.z-b.z);b.vx+=d.x*6;b.vz+=d.z*6;b.vy*=.65;reach+=.38;break;}
    case 10:reach+=.84;p.stamina=Math.min(100,p.stamina+8);p.guard=1;break;
    case 11:p.parryBoost=1.5;p.rocketSave=1.4;reach+=.32;break;
    case 12:b.vx*=.64;b.vz*=.64;reach+=.45;break;
    case 13:reach+=.66;p.guard=1.25;break;
    case 14:p.secondChance=1.8;reach+=.34;break;
   }
   this.emit('keeperPower',{id:p.id,x:p.x,z:p.z,power});p.guard=Math.max(p.guard||0,.55);
  }
  if(distance(p,b)>reach||b.y>2.63+(p.y||0)||b.vx*sign(p.team)>=.2)return false;
  const threat=clamp(speed/35+(d?.effect==='heavy'?.22:0)+(d?.effect==='blind'?.14:0),.18,1.6);
  const chance=clamp(.79+(p.team===1?(this.config.difficulty-1)*.035:0)+(p.stats.reflex-.62)*.5-threat*.28+p.stamina*.0023+(p.keeper===8&&d?.id?.length ? .08:0),.18,.95);
  p.cool=.55;
  if(this.rng()>(this.shootout?chance*.56:chance)){if(p.secondChance>0){p.cool=.08;p.secondChance=0;reach+=.35;}else{this.setAction(p,'dive',.55);return false;}}
  const parry=p.parryBoost>0||p.reflectSave>0||p.keeper===1||p.keeper===6||speed>23||p.stamina<30||d?.effect==='heavy'||this.weather.id==='downpour'&&this.rng()<.30;
  this.stats[p.team].saves++;p.saves++;p.stamina=clamp(p.stamina-(d?15:6)-speed*.14,0,100);p.energy=clamp(p.energy+(p.keeper===10?16:5),0,100);p.morale=clamp(p.morale+3,0,100);
  this.setAction(p,'save',.64);this.emit('save',{id:p.id,parry,x:p.x,z:p.z});
  if(this.shootout&&this.phase==='penaltyFlight'){this.resolvePenalty(false);return true;}
  if(parry){b.owner=null;b.special=null;b.scale=1;b.visibility=1;b.lastTeam=p.team;b.lastPlayer=p.id;b.vx=sign(p.team)*Math.max(7,speed*.48)*(p.rocketSave>0?2.6:p.reflectSave>0?1.5:1);b.vz=p.reflectSave>0?-b.vz:(this.rng()-.5)*9;b.vy=3.2;b.cool=.25;}
  else{this.give(p);p.cool=.68;}return true;
 }
 advanceBall(dt){
  const b=this.ball,owner=this.owner;
  if(owner){
   const step=owner.stride||0,pace=clamp(mag(owner)/9,0,1);
   const touch=owner.leap?0:pace*Math.abs(Math.sin(step));
   const off=owner.leap?.59:C.dribbleOffset+touch*.19,side=owner.leap?.12:Math.cos(step)*pace*.12;
   b.x=owner.x+Math.sin(owner.yaw)*off+Math.cos(owner.yaw)*side;
   b.z=owner.z+Math.cos(owner.yaw)*off-Math.sin(owner.yaw)*side;
   b.y=F.ballRadius*b.scale+owner.y+touch*.075+(owner.leap?.09:0)+(owner.role==='KL'?.85:0);b.vx=owner.vx;b.vz=owner.vz;b.vy=owner.vy;b.lastTeam=owner.team;this.stats[owner.team].possessions+=dt;
  }else{
   b.cool=decay(b.cool,dt);const old={x:b.x,z:b.z,y:b.y};
   specialStep(b,this,dt);
   const wind=this.weather.wind;b.vx+=Math.sin(this.windAngle)*wind*dt*.8;b.vz+=Math.cos(this.windAngle)*wind*dt*.8;
   if(b.spin){b.vz+=b.vx*b.spin*.028*dt;b.spin*=1-dt*.65;}
   b.vy-=this.gravity*dt;
   b.x+=b.vx*dt;b.z+=b.vz*dt;b.y+=b.vy*dt;
   if(b.y<F.ballRadius*b.scale){b.liftedBy=null;const hit=b.vy<-1.1;b.y=F.ballRadius*b.scale;b.vy=hit?-b.vy*P.bounce:0;if(hit)specialBounce(b,this);
    const grip=1/(this.weather.friction||1)/(STADIUMS[this.config.stadium]?.grip||1);
    const f=Math.max(0,1-dt*P.rolling*grip);b.vx*=f;b.vz*=f;
   }else{b.vx*=1-dt*P.airDrag;b.vz*=1-dt*P.airDrag;}
   cap(b,P.maxBallSpeed);
   if(b.cool<=0&&this.challenge?.kind!=='target'){
    for(const keeper of this.players.filter(p=>p.role==='KL'))if(this.goalkeeperSave(keeper))break;
    if(!b.owner)for(const p of this.players){
     if(b.liftedBy===p.id&&(b.vy>0||b.y>.59||p.leap))continue;
     if(b.y<p.y-.08||p.role==='KL'||p.stun>0||b.visibility<.4||b.lastPlayer===p.id&&mag(b)>4)continue;
     const r=F.playerRadius+F.ballRadius*b.scale;const d=distance(b,p);
     if(b.special&&SHOT_MAP[b.special.id]?.effect==='decoy'&&p.team!==b.lastTeam&&d<r+1.8&&this.rng()<dt*.9){p.confused=.75;}
     if(d<r&&b.y<p.y+1.25){
      if(b.special){const s=SHOT_MAP[b.special.id];if(s?.effect==='pierce'&&b.special.bounces<(s.params.pierce||1)){b.special.bounces++;p.stun=.4;continue;}
       if(s?.effect==='ricochet'&&b.special.bounces<2){b.special.bounces++;b.vz+=(p.z>b.z?-1:1)*3;continue;}
       if(Math.hypot(b.vx,b.vz)>18&&s?.effect==='heavy'){p.stun=.65;continue;}}
      if(mag(b)<13.5||p.stats.control>.75){this.give(p);break;}
      const n=norm(b.x-p.x,b.z-p.z);b.vx=n.x*mag(b)*.49;b.vz=n.z*mag(b)*.49;b.vy=1.4;b.cool=.16;b.lastTeam=p.team;b.lastPlayer=p.id;this.emit('deflect',{x:b.x,z:b.z});
     }
    }
   }
  }
  // Mouth of goal is tested before line-outs. Ball center must fully cross.
  const g=F.halfX+F.ballRadius;
  if(Math.abs(b.x)>=F.halfX-.2&&Math.abs(Math.abs(b.z)-F.goalHalfZ)<F.postRadius+F.ballRadius*b.scale&&b.y<F.goalHeight+.1&&!b.owner){
   b.vx*=-.72;b.vz+=(b.z>0?-1:1)*2.7;b.x=Math.sign(b.x)*(F.halfX-.35);b.special=null;this.emit('post',{x:b.x,z:b.z});return;
  }
  if(Math.abs(b.x)>=F.halfX-.2&&Math.abs(b.y-F.goalHeight)<F.postRadius+F.ballRadius*b.scale&&Math.abs(b.z)<F.goalHalfZ&&!b.owner){b.vx*=-.75;b.vy=-Math.abs(b.vy)*.7;b.x=Math.sign(b.x)*(F.halfX-.4);this.emit('post',{x:b.x,z:b.z});return;}
  if(Math.abs(b.x)>g){const scoring=b.x>0?0:1;
   if(Math.abs(b.z)<F.goalHalfZ-F.ballRadius*.38&&b.y<F.goalHeight-F.ballRadius*.35){this.goal(scoring);return;}
   const defending=1-scoring;if(b.lastTeam===defending)this.setRestart('corner',scoring,Math.sign(b.x)*(F.halfX-.65),Math.sign(b.z||1)*(F.halfZ-.5));
   else this.setRestart('goalKick',defending,Math.sign(b.x)*(F.halfX-3),0);return;
  }
  if(Math.abs(b.z)>F.halfZ+F.ballRadius){this.setRestart('throw',1-b.lastTeam,b.x,Math.sign(b.z)*(F.halfZ-.35));}
 }
 separate(dt){
  for(let i=0;i<this.players.length;i++)for(let j=i+1;j<this.players.length;j++){const a=this.players[i],b=this.players[j],d=distance(a,b),min=F.playerRadius*1.65;if(d>=min||d<.001||a.y>.5||b.y>.5)continue;
   const v=norm(a.x-b.x,a.z-b.z),k=(min-d)*.5*Math.min(1,dt*13);a.x+=v.x*k;b.x-=v.x*k;a.z+=v.z*k;b.z-=v.z*k;
  }
 }
 startShootout(){
  this.shootout={score:[0,0],taken:[0,0],team:0,flight:0,ready:0,shooter:null,keeper:null};this.preparePenalty();this.emit('shootout');
 }
 preparePenalty(){
  const s=this.shootout,team=s.team,A=sign(team);
  const shooters=this.players.filter(p=>p.team===team&&p.role!=='KL');const p=shooters[s.taken[team]%shooters.length];
  const keeper=this.players.find(q=>q.team!==team&&q.role==='KL');
  for(const q of this.players){teleport(q,q.team===0?-2:2,(q.slot-2.5)*2.9);q.stun=0;q.cool=0;}
  teleport(p,A*25.5,0);p.yaw=A*Math.PI/2;teleport(keeper,A*31.5,0);keeper.yaw=-A*Math.PI/2;keeper.stamina=Math.max(keeper.stamina,56);
  s.shooter=p.id;s.keeper=keeper.id;s.ready=0;s.flight=0;
  this.give(p,true);this.phase='penaltyReady';this.emit('penaltyReady',{team,score:[...s.score],taken:[...s.taken]});
 }
 shootoutKick(aim=null){
  if(this.phase!=='penaltyReady')return false;const s=this.shootout,p=this.players.find(q=>q.id===s.shooter);
  this.phase='play';const ok=this.shoot(p,'shot',1.035,null,aim??(this.rng()-.5)*8.3);this.phase='penaltyFlight';s.flight=0;return ok;
 }
 resolvePenalty(goal){
  const s=this.shootout;if(!s||!['penaltyFlight','penaltyReady'].includes(this.phase))return;
  if(goal)s.score[s.team]++;s.taken[s.team]++;this.ball.owner=null;this.ball.vx=this.ball.vz=this.ball.vy=0;this.ball.special=null;
  this.emit('penaltyResult',{goal,team:s.team,score:[...s.score]});
  const t=s.taken,sc=s.score;
  const unreachable=t[0]<5||t[1]<5 ? sc[0]>sc[1]+Math.max(0,5-t[1])||sc[1]>sc[0]+Math.max(0,5-t[0]):t[0]===t[1]&&sc[0]!==sc[1];
  if(unreachable){this.finish();return;}s.team=1-s.team;this.phase='penaltyReview';this.phaseTime=1.1;
 }
 stepShootout(dt,input){
  const s=this.shootout;if(this.phase==='penaltyReview'){this.phaseTime-=dt;if(this.phaseTime<=0)this.preparePenalty();return;}
  if(this.phase==='penaltyReady'){s.ready+=dt;if((s.team===1||input.autoplay)&&s.ready>1.0)this.shootoutKick();return;}
  if(this.phase==='penaltyFlight'){
   s.flight+=dt;const p=this.players.find(q=>q.id===s.keeper);
   p.cool=decay(p.cool,dt);p.stun=decay(p.stun,dt);this.movement(p,this.aiDirection(p,dt),dt);this.advanceBall(dt);
   if(this.phase==='penaltyFlight'&&s.flight>4.5)this.resolvePenalty(false);
  }
 }
 step(frame,input={}){
  if(this.paused||this.result||!Number.isFinite(frame)||frame<=0)return;
  const elapsed=Math.min(frame,P.maxFrame),loops=Math.ceil(elapsed/P.step),dt=elapsed/loops;
  this.intent={x:input.x||0,z:input.z||0,sprint:!!input.sprint};
  if(input.actions)for(const a of input.actions)this.action(typeof a==='string'?a:a.name,typeof a==='object'?a.aim:null);
  for(let k=0;k<loops;k++){
   this.time+=dt;
   if(this.shootout){this.stepShootout(dt,input);if(this.result)return;continue;}
   if(this.phase!=='play'){
    this.phaseTime-=dt;if(this.phaseTime>0){for(const p of this.players)p.actionTime=decay(p.actionTime,dt);continue;}
    if(this.phase==='kickoff')this.phase='play';
    else if(this.phase==='goal'){if(this.config.mode==='freeKick'){this.phase='play';const p=this.controlled;teleport(p,22,0);this.give(p,true);}else this.kickoff(1-this.goalTeam);}
    else if(this.phase==='restart')this.finishRestart();
    else if(this.phase==='half')this.nextHalf();
    else continue;
   }
   this.elapsedHalf+=dt;this.matchTime+=dt;
   if(this.countryAbility){this.countryAbility.time=Math.max(0,this.countryAbility.time-dt);const morale=this.players.filter(q=>q.team===0).reduce((s,p)=>s+p.morale,0)/6;if(!this.countryAbility.used&&this.config.home==='TR'&&this.score[0]<this.score[1]&&morale>57&&this.elapsedHalf>4){this.countryAbility.used=true;this.countryAbility.time=12;for(const q of this.players.filter(q=>q.team===0)){q.energy=Math.min(100,q.energy+15);q.morale=Math.min(100,q.morale+8);}this.emit('countryPower',{name:'Geri Dönüş',color:0xeb374f});}}
   if(this.nationAbilities)for(let team=0;team<2;team++){
    const a=this.nationAbilities[team],t=this.teams[team],players=this.players.filter(p=>p.team===team),morale=players.reduce((sum,p)=>sum+p.morale,0)/6;a.time=Math.max(0,a.time-dt);a.combo=Math.max(0,a.combo-dt);a.defense=Math.max(0,a.defense-dt);
    if(!(team===0&&this.config.home==='TR')&&!a.used&&this.half>=2&&this.score[team]<=this.score[1-team]&&morale>52){a.used=true;a.time=12;for(const p of players){p.energy=Math.min(100,p.energy+16+(t.index%5));p.morale=Math.min(100,p.morale+6);}this.emit('rare',{name:t.name+' takım gücünü açtı!'});}
    const b=this.ball,owner=this.owner;
    if(a.defense<=0&&b.special&&b.lastTeam!==team&&Math.abs(b.x)>16&&Math.sign(b.x)===-sign(team)){a.defense=14+t.index%5;for(const q of players.filter(p=>p.role==='DF'||p.role==='KL')){q.guard=1.6+(t.index%4)*.35;q.energy=Math.min(100,q.energy+3);if(t.strategic?.[0]===3)q.commandTime=2,q.command='back';}this.emit('rare',{name:t.name+' savunma düzeni!'});}
    if(team===1&&owner?.team===team&&owner.role!=='KL'&&a.combo<=0&&owner.energy>32&&this.rng()<dt*.025*(1+t.tactic[3])){const mate=this.ballTarget(owner);if(mate){a.combo=12;const lob=(t.index+this.half)%2===0;this.pass(owner,mate,lob?'lob':'through');this.emit('rare',{name:t.name+(lob?' hava bağlantısı!':' hızlı duvar pası!')});}}
   }
   this.rareClock=(this.rareClock||60)-dt;if(this.rareClock<0){this.rareClock=32+this.rng()*45;const a=this.players[Math.floor(this.rng()*this.players.length)],event=Math.floor(this.rng()*5);if(event===0){for(const q of this.players.filter(p=>p.team===a.team))q.morale=Math.min(100,q.morale+4);this.emit('rare',{name:'Tribünler coştu!',team:a.team});}else if(event===1){a.energy=Math.min(100,a.energy+12);this.emit('rare',{name:a.name+' ekstra motive oldu!'});}else if(event===2){const k=this.players.find(p=>p.team===a.team&&p.role==='KL');k.guard=3;k.energy=Math.min(100,k.energy+10);this.emit('rare',{name:'Kalecinin refleksi yükseldi!'});}else if(event===3){a.stamina=Math.max(0,a.stamina-8);this.emit('rare',{name:a.name+' kramponunu düzeltiyor!'});}else{a.morale=Math.min(100,a.morale+3);this.emit('rare',{name:'Tribünlerden özel tezahürat!'});}}
this.teamMoveCd=Math.max(0,(this.teamMoveCd||0)-dt);if(this.coop){this.coop.time-=dt;if(this.coop.time<0)this.coop=null;else if(this.owner?.id===this.coop.next&&this.coop.left>0&&this.owner.cool<=0){const owner=this.owner;this.coop.left--;if(this.coop.kind==='volley'&&this.coop.left===0){this.shoot(owner,'bicycle',1.25);this.coop=null;}else{const target=this.ballTarget(owner);if(target){this.coop.next=target.id;this.pass(owner,target,'lob');}else this.coop=null;}}}
   if(!['training','specialTraining','target','parkour'].includes(this.config.mode)&&this.elapsedHalf>=this.config.halfSeconds){
    if(this.half===1){this.phase='half';this.phaseTime=M.breakSeconds;this.emit('half',{score:[...this.score]});continue;}
    if(this.half===2&&this.score[0]===this.score[1]&&this.config.knockout){this.phase='half';this.phaseTime=2.5;this.emit('extra');continue;}
    if(this.half===3&&this.score[0]===this.score[1]&&this.config.knockout){this.startShootout();continue;}
    this.finish();return;
   }
   this.advanceWeather(dt);this.chooseControl();
   if(this.teamCommand){this.teamCommand.time-=dt;if(this.teamCommand.time<=0)this.teamCommand=null;}
   for(const p of this.players){for(const n of ['cool','stun','slow','confused','injury','actionTime','commandTime','guard','keeperPowerCd','advancedCd','landingShock','secondChance','parryBoost','rocketSave','reflectSave','keeperAbsorb'])p[n]=decay(p[n],dt);
    const dir=(this.challenge||this.config.mode==='specialTraining')&&p.id!==this.controlledId&&p.role!=='KL'?{x:0,z:0,stop:true}:p.id===this.controlledId&&!input.autoplay?{x:input.x||0,z:input.z||0,sprint:!!input.sprint}:this.aiDirection(p,dt);this.movement(p,dir,dt);
   }
   if(['specialOnly','specialTraining'].includes(this.config.mode))for(const p of this.players)p.energy=Math.min(100,p.energy+dt*18);if(this.config.mode==='giant'&&!this.ball.special)this.ball.scale=1.65;
   this.separate(dt);this.advanceBall(dt);
   if(this.extraBall&&this.phase==='play'){const primary=this.ball;this.ball=this.extraBall;this._extraStep=true;const q=this.owner;if(q&&q.id!==this.controlledId&&q.cool<=0){const target=this.ballTarget(q);if(Math.abs(q.x)>17)this.shoot(q);else if(target)this.pass(q,target);}this.advanceBall(dt);this.extraBall=this.ball;this.ball=primary;this._extraStep=false;if(this.extraBall.owner&&this.extraBall.owner===primary.owner)this.extraBall.owner=null;}
   if(this.config.mode==='randomPower'){this.randomPowerClock-=dt;if(this.randomPowerClock<=0){this.randomPowerClock=10;for(const p of this.players)p.activeSkill=SHOTS[Math.floor(this.rng()*SHOTS.length)].id;this.emit('rare',{name:'Yeni özel güçler dağıtıldı!'});}}
   if(this.challenge){const c=this.challenge,q=c.targets[c.done];c.time+=dt;if(q){const hit=c.kind==='target'?(!this.ball.owner&&distance(this.ball,q)<q.r&&Math.abs(this.ball.y-q.y)<1.8):(this.owner===this.controlled&&distance(this.controlled,q)<q.r);if(hit){c.done++;this.score[0]=c.done;this.emit('challengeHit',{done:c.done,total:c.total,x:q.x,z:q.z});if(c.kind==='target'){teleport(this.controlled,7,this.controlled.z);this.give(this.controlled,true);}}}if(c.done>=c.total||c.time>=150){this.score[1]=c.done===c.total?0:c.total;this.finish();return;}}

   if(this.time-this.lastReplayAt>.1){this.lastReplayAt=this.time;this.replay.push({p:this.players.map(p=>[p.x,p.y,p.z,p.yaw,p.action,p.actionTime,p.stride,p.actionTotal,p.vx,p.vz]),b:[this.ball.x,this.ball.y,this.ball.z,this.ball.scale],score:[...this.score]});if(this.replay.length>55)this.replay.shift();}
   if(this.result)return;
  }
 }
 snapshot(){
  const out={...this};delete out.teams;delete out.events;out.replay=[];out.goalReplay=null;return copy(out);
 }
 static restore(state){
  if(!state||!state.config||!Array.isArray(state.players)||state.players.length!==12||!state.ball||!Number.isFinite(state.time))return null;
  const m=new Match(state.config);Object.assign(m,copy(state));m.teams=[getTeam(m.config.home),getTeam(m.config.away)];m.weather=WEATHER[m.weatherIndex]||WEATHER[0];m.events=[];m.paused=false;return m;
 }
}
export {fieldPosition,actions};
