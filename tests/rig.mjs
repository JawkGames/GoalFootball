import assert from 'node:assert/strict';
import * as T from '../www/lib/three.module.js';
import {makeFootballer} from '../www/js/rig.js';
import {roster,TEAMS} from '../www/js/content.js';
import {createHash} from 'node:crypto';
let sigs=new Set(),verts=0;
for(const team of [TEAMS[0],TEAMS[1],TEAMS[10]]){
 for(const a of roster(team)){
  const r=makeFootballer(a,team),m=r.userData.mesh,g=m.geometry,p=g.attributes.position,w=g.attributes.skinWeight;
  assert(m.isSkinnedMesh);assert.equal(m.skeleton.bones.length,17);assert(p.count>10000);
  for(let i=0;i<w.count;i++)assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5);
  assert(p.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
  assert(g.boundingBox.getSize(new T.Vector3()).y>1.9);
  sigs.add(createHash('sha256').update(Buffer.from(p.array.buffer)).update(Buffer.from(g.attributes.color.array.buffer)).digest('hex'));verts+=p.count;
  for(let i=0;i<8;i++){
   const angle=i*Math.PI/4;r.userData.pose(.75+i*.14,{action:'run',vx:Math.sin(angle)*5,vz:Math.cos(angle)*5,yaw:0,speed:5,seed:a.look.seed});r.updateMatrixWorld(true);m.skeleton.update();assert(m.skeleton.boneMatrices.every(Number.isFinite));
  }
  for(const action of ['shoot','pass','special','bicycle','tackle','roll','jump','save','celebrate','stun']){r.userData.pose(1.0,{action,actionTime:.25,actionTotal:.5,speed:3,seed:a.look.seed});r.updateMatrixWorld(true);m.skeleton.update();assert(m.skeleton.boneMatrices.every(Number.isFinite));}
  r.userData.dispose();
 }
}
assert.equal(sigs.size,36);
const a=roster('TR')[5],r=makeFootballer(a,TEAMS[0]),gear=makeFootballer(a,TEAMS[0],{bootColor:0xffbc00,shirtColor:0x156e65,wristband:true,headband:true,kneepad:true,gloves:true});
assert.notEqual(gear.userData.mesh.geometry.attributes.position.count,r.userData.mesh.geometry.attributes.position.count);
console.log('36 distinct skinned players, 17 shared skeleton bones, eight directions, 10 action poses, feasible mesh, visible equipment geometry; mean vertices',Math.round(verts/36));
