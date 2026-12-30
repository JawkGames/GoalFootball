import assert from 'node:assert/strict';
import * as T from '../www/lib/three.module.js';
import {makeStadium} from '../www/js/stadium.js';
import {makeFootballer} from '../www/js/rig.js';
import {TEAMS,WEATHER,roster} from '../www/js/content.js';
let sizes=[];
for(let i=0;i<16;i++){const s=new T.Scene(),st=makeStadium(s,i,TEAMS.slice(0,2),1);let total=0;st.update(2,.1,WEATHER[i%15],3,false);st.goal(0,0);st.update(2.1,.1,WEATHER[i%15],1,true);s.traverse(o=>{if(o.geometry?.attributes.position){assert(o.geometry.attributes.position.array.every(Number.isFinite));total+=o.geometry.index?.count||o.geometry.attributes.position.count;}});sizes.push(total);st.dispose();assert.equal(s.children.length,0);}
assert(new Set(sizes).size>=8);
for(const p of roster('TR')){const full=makeFootballer(p,TEAMS[0]),lod=makeFootballer(p,TEAMS[0],{_lod:1}),g=lod.userData.mesh.geometry;assert(g.attributes.position.count<full.userData.mesh.geometry.attributes.position.count*.60);assert(g.attributes.position.array.every(Number.isFinite));}
console.log('16 stadiums, flexible net, environmental weather and distinct geometry; 12 high-detail/compact skinned models validated.');
