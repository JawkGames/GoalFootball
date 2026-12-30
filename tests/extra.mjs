import assert from 'node:assert/strict';
import {Match} from '../www/js/match.js';
import {HIDDEN_TEAMS,roster,TEAM_MAP} from '../www/js/content.js';
import {Profile,SUPPLIES,MODES} from '../www/js/progression.js';
import {MOVES} from '../www/js/moves.js';
import {makeFootballer} from '../www/js/rig.js';
assert.equal(HIDDEN_TEAMS.length,15);
for(const t of HIDDEN_TEAMS){const r=roster(t);assert.equal(r.length,12);assert(r.every(p=>p.look.fantasy===t.fantasy));assert.equal(new Set(r.map(p=>p.name)).size,12);let m=new Match({away:t.id,seed:23,halfSeconds:20});for(let i=0;i<7200&&!m.result;i++)m.step(1/60,{autoplay:true});assert(m.result,t.id);const a=makeFootballer(r[5],t,{_lod:1});assert(a.userData.mesh.geometry.attributes.position.array.every(Number.isFinite));a.userData.dispose();}
let profile=new Profile({getItem:()=>null,setItem:()=>{}});assert(!profile.hiddenUnlocked('RBT'));profile.data.stats.wins=65;assert(HIDDEN_TEAMS.every(t=>profile.hiddenUnlocked(t.id)));profile.data.gold=10000;for(const t of SUPPLIES){assert(profile.buySupply(t.id));assert(profile.useSupply(t.id,'TR-6'));}
assert(profile.clubAction('meeting','TR-6'));assert(profile.jersey('TR-6',7));assert.equal(profile.active('TR-6').number,7);assert.equal(profile.active('TR-7').number,6);
let m=new Match(profile.matchOptions('BR','match'));assert.equal(m.controlled.number,7);
for(const def of MOVES){m=new Match({seed:13});m.phase='play';const p=m.controlled;p.stamina=100;p.energy=100;m.give(p,true);assert(m.advancedMove(def.id),def.id);assert(p.stamina<100,def.id);assert(!m.advancedMove(def.id),'cooldown '+def.id);for(let i=0;i<60;i++)m.step(1/60,{autoplay:true});assert(m.players.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.z)),def.id);}
m=new Match({mode:'target'});m.phase='play';for(let i=0;i<m.challenge.total;i++){let q=m.challenge.targets[i];Object.assign(m.ball,{owner:null,x:q.x,y:q.y,z:q.z,vx:0,vy:0,vz:0,cool:.5});m.step(1/60,{});}assert(m.result?.win);assert.equal(m.challenge.done,6);
m=new Match({mode:'parkour'});for(let i=0;i<m.challenge.total;i++){let q=m.challenge.targets[i];Object.assign(m.controlled,{x:q.x,z:q.z,vx:0,vz:0});m.give(m.controlled,true);m.step(1/60,{});}assert(m.result?.win);assert.equal(m.challenge.done,8);
m=new Match({mode:'multiball',halfSeconds:20});assert(m.extraBall!==m.ball);for(let i=0;i<4000&&!m.result;i++)m.step(1/60,{autoplay:true});assert(m.result);assert(m.extraBall&&m.extraBall!==m.ball);
console.log('15 fantasy teams/180 extra footballers, distinctive geometry and completed matches; '+MOVES.length+' advanced techniques, consumables, jersey, unlocks, actual target/parkour/multi-ball; '+MODES.length+' modes.');
