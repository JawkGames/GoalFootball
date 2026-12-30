import assert from 'node:assert/strict';
import {Match} from '../www/js/match.js';
import {airReady} from '../www/js/classic.js';
import {makeFootballer} from '../www/js/rig.js';
import {Input} from '../www/js/input.js';
function setup(){
 const m=new Match({mode:'specialTraining',seed:48,weather:0});
 m.give(m.controlled,true);m.controlled.energy=0;m.controlled.activeSkill='fire';
 return m;
}
function advance(m,n,opts={}){for(let i=0;i<n;i++)m.step(1/60,opts);}
let m=setup(),p=m.controlled;
assert(m.action('AB'));assert.equal(m.owner,null);assert.equal(p.y,0);
advance(m,20);assert(!m.action('B'));assert(!m.action('A'));assert.equal(m.owner,null);
advance(m,14);assert(m.ball.y>2.5);assert(m.action('AB'));
advance(m,20);assert(airReady(m));assert(m.action('B'));assert.equal(m.ball.special.id,'fire');assert.equal(p.action,'volley');
m=setup();p=m.controlled;m.action('AB');
advance(m,63);assert(m.ball.vy<0&&m.ball.y<1.5);assert(m.action('A'));assert(m.ball.vy>0);assert.equal(m.owner,null);
advance(m,90);assert.equal(m.owner,p);
for(const x of [0,-1]){
 m=setup();p=m.controlled;advance(m,12,{x:1,sprint:true});
 const start=p.x;m.step(1/60,{x:1,sprint:true,actions:['AB']});
 assert.equal(m.owner,p);assert(!m.action('AB'));advance(m,20);
 assert(p.x>start+1);assert(airReady(m));m.step(1/60,{x,actions:['B']});
 assert.equal(m.ball.special.id,'fire');assert.equal(p.action,x?'bicycle':'volley');
 advance(m,45);assert.equal(p.y,0);assert.equal(p.leap,0);
}
m=setup();m.step(1/60,{z:1,actions:['AB']});assert(m.action('B'));assert(!m.ball.special);
m=setup();m.step(1/60,{x:1,sprint:true,actions:['AB']});advance(m,20);assert(m.action('A'));assert(m.ball.passTarget);
m=setup();p=m.controlled;m.freeBall(p);assert(m.action('AB'));assert(p.vy>0);
const player=makeFootballer(p,m.teams[0],{_lod:true}),rig=player.userData.rig;
const pose={action:'sprint',speed:8,vz:8,stride:1.2};
player.userData.pose(1,pose);const angles=rig.limbs.map(l=>l.hip.rotation.x);
player.userData.pose(599,pose);assert.deepEqual(angles,rig.limbs.map(l=>l.hip.rotation.x));
for(let i=0;i<120;i++){
 pose.stride=i*Math.PI/60;player.userData.pose(599,pose);
 player.updateMatrixWorld(true);
 for(const l of rig.limbs){
  const height=l.ankle.matrixWorld.elements[13]-player.userData.mesh.position.y;
  if(l.s*Math.cos(pose.stride)>=0)assert(Math.abs(height/rig.k.scale-.158)<.01);
 }
}
player.userData.dispose();
const pad=Object.create(Input.prototype);Object.assign(pad,{held:new Set(),actions:[],pending:null});
pad.press('A');pad.press('B');pad.release('A');pad.release('B');assert.deepEqual(pad.actions,['AB']);
console.log('Classic controls, juggling, air timing, running leap, pass, bicycle and planted feet passed.');
