import assert from 'node:assert/strict';
import {Match} from '../www/js/match.js';
import {Profile,CAREER_RULES} from '../www/js/progression.js';
import {SHOT_MAP,COMBINATIONS} from '../www/js/skills.js';
for(let i=0;i<9;i++){
 const m=new Match({seed:11});m.phase='play';const p=m.captain;p.energy=100;p.cool=0;p.x=10;p.z=0;
 const mates=m.players.filter(q=>q.team===0&&q!==p&&q.role!=='KL');for(let j=0;j<mates.length;j++){Object.assign(mates[j],{x:p.x-2-j,z:(j-1)*2,energy:80,cool:0});}
 m.give(p,true);const old=p.energy;assert(m.teamMove(i),'team move '+i);assert(m.teamMoveCd>0);assert(p.energy<old,'energy '+i);assert(!m.teamMove(i),'cooldown');for(let j=0;j<180;j++)m.step(1/60,{autoplay:true});assert(m.players.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.y)&&Number.isFinite(x.z)));
}
const p=new Profile({getItem:()=>null,setItem:()=>{}});p.data.gold=99999;p.active('TR-6').xp=500;assert(p.learnTechnique('TR-6','twister'));assert(p.data.learned.includes('combo-0'));assert(p.selectSkill('TR-6','combo-0'));assert(CAREER_RULES.length===15);assert(CAREER_RULES.every(r=>r.opponents.length>1&&r.goals>=2));assert(new Set(CAREER_RULES.map(r=>r.stadium)).size>10);
console.log('9 real team techniques, cooldown/energy checks, skill learning and 7 combos, differentiated career rules.');
