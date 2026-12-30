import assert from 'node:assert/strict';
import {Match} from '../www/js/match.js';
import {CFG} from '../www/js/config.js';
import {TEAMS} from '../www/js/content.js';
const F=CFG.field;
function ready(options={}){let m=new Match({seed:48,halfSeconds:20,...options});m.phase='play';return m;}
let m=ready(),p=m.controlled;assert.equal(m.players.length,12);assert(m.reserves.every(t=>t.length===6));
m.give(p,true);let other=m.players.find(q=>q.team===0&&q!==p);assert(m.pass(p,other));assert.equal(m.ball.owner,null);assert.equal(m.controlledId,p.id);assert(m.ball.vx!==0||m.ball.vz!==0);
m.give(p,true);p.energy=10;const stamina=p.stamina;assert(!m.shoot(p,'shot',1,'fire'));assert.equal(m.ball.owner,p.id);assert.equal(p.stamina,stamina);p.energy=100;assert(m.shoot(p,'shot',1,'fire'));assert(m.ball.special&&p.energy<100);
m=ready();Object.assign(m.ball,{owner:null,x:F.halfX+.5,z:0,y:.5,vx:3,vz:0,vy:0,cool:1,lastTeam:0,lastPlayer:m.captainId});m.advanceBall(.016);assert.equal(m.score[0],1);assert.equal(m.phase,'goal');
m=ready();Object.assign(m.ball,{owner:null,x:F.halfX+.5,z:9,y:.5,vx:3,vz:0,vy:0,cool:1,lastTeam:1});m.advanceBall(.016);assert.equal(m.restart.kind,'corner');
m=ready();Object.assign(m.ball,{owner:null,x:0,z:F.halfZ+.5,y:.5,vx:0,vz:3,vy:0,cool:1,lastTeam:0});m.advanceBall(.016);assert.equal(m.restart.kind,'throw');assert.equal(m.restart.team,1);
m=ready();m.give(m.controlled);const old=m.captainId;m.controlled.x=-4;m.controlled.z=5;m.score=[2,1];const load=Match.restore(m.snapshot());assert.equal(load.captainId,old);assert.equal(load.controlled.x,-4);assert.equal(load.ball.owner,old);assert.deepEqual(load.score,[2,1]);assert.equal(load.rngState,m.rngState);
m=ready();m.startShootout();for(let i=0;i<12000&&!m.result;i++)m.step(1/60,{autoplay:true});assert(m.result&&!m.result.draw,JSON.stringify(m.shootout));assert(m.result.shootout[0]!==m.result.shootout[1]);
let totalGoals=0,shots=[0,0],wins=0;
for(let i=0;i<32;i++){
 const m=new Match({home:TEAMS[i].id,away:TEAMS[(i+7)%32].id,halfSeconds:20,seed:100+i,difficulty:i%5,stadium:i%16});
 for(let f=0;f<5000&&!m.result;f++)m.step(1/60,{autoplay:true});
 assert(m.result,'Unfinished '+m.teams[0].id);assert(m.players.every(p=>[p.x,p.z,p.y,p.stamina,p.energy].every(Number.isFinite)));
 assert(m.score.every(n=>Number.isInteger(n)&&n>=0));totalGoals+=m.score[0]+m.score[1];shots[0]+=m.stats[0].shots;shots[1]+=m.stats[1].shots;wins+=Number(m.result.win);
}
assert(totalGoals>5&&shots.every(n=>n>50));
console.log('32 real completed matches, goal/line-out/restart, penalty shootout, fixed captain, energy and saved state. Goals',totalGoals,'shots',shots,'home wins',wins);
