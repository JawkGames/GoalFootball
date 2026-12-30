import {CFG,distance} from './config.js';
import {SHOT_MAP} from './skills.js';
const F=CFG.field,C=CFG.control;
function lift(m,p,x){
 const b=m.freeBall(p);
 Object.assign(b,{liftedBy:p.id,passTarget:null,special:null,spin:0,
  x:p.x+Math.sin(p.yaw)*.56,z:p.z+Math.cos(p.yaw)*.56,
  y:Math.max(F.ballRadius*b.scale+.1,Math.min(b.y,.95)),
  vx:x*2.55,vz:0,vy:Math.sqrt(2*m.gravity*2.55),cool:.12});
 m.previousPass=null;m.setAction(p,'lift',.32);return true;
}
function canTouch(m,p){
 const b=m.ball;
 return !b.owner&&b.cool<=0&&distance(p,b)<1.35&&b.y>=p.y-.08&&b.y<=p.y+2.25&&
  !(b.lastPlayer===p.id&&Math.hypot(b.vx,b.vz)>4);
}
export function airReady(m,p=m.controlled){
 return !!p.leap&&p.y>.4&&Math.abs(p.vy)<p.leap*.49&&(m.owner===p||canTouch(m,p));
}
export function classic(m,name,p,aim){
 const b=m.ball,{x=0,z=0,sprint=false}=m.intent||{},own=m.owner===p;
 const high=p.y>0||p.vy>0;
 if(name==='AB'){
  if(high)return false;
  if(own&&!(sprint&&p.stamina>6)&&Math.abs(z)<.55)return lift(m,p,x);
  p.vy=C.jumpVelocity*(.75+p.stats.jump*.42);
  p.leap=p.vy;m.setAction(p,'jump',2*p.vy/m.gravity);return true;
 }
 if(!high&&b.liftedBy===p.id&&!b.owner){
  // While under our own toss, a mistimed kick must never turn into a tackle.
  if(!canTouch(m,p)||b.vy>=0)return false;
  if(name==='A')return b.y<=1.65&&lift(m,p,x);
 }
 if(!own&&!canTouch(m,p)){
  if(high||(!m.owner&&distance(p,b)<1.35))return false;
  if(m.owner?.team===p.team)return m.command(name==='A'?'request':'shoot');
  return m.tackle(p,name==='A'?'tackle':'shoulder');
 }
 const timed=airReady(m,p);
 if(!own)m.give(p);
 if(name==='A')return m.pass(p);
 const target=aim??(Math.abs(z)>.18?z*(F.goalHalfZ-.7):null);
 if(!high)return m.shoot(p,'shot',1,null,target);
 const back=x*(p.team?-1:1)<-.45,header=!back&&b.y>p.y+1.52&&Math.hypot(x,z)>.45;
 const skill=timed&&SHOT_MAP[p.activeSkill];
 // A well-timed strike covers any energy deficit for this shot only.
 const before=p.energy;
 if(skill)p.energy=Math.max(before,skill.cost);
 const ok=m.shoot(p,back?'bicycle':'shot',back?1.23:timed?1.13:1.03,skill?.id||null,target);
 if(!ok){p.energy=before;return false;}
 if(!skill||b.y>1.8)b.vy=Math.min(b.vy,1.25);
 m.setAction(p,back?'bicycle':header?'heading':'volley',back?.46:header?.30:.36);
 return true;
}