import * as T from '../lib/three.module.js';
import {makeBall} from './ball.js';
import {SHOT_MAP} from './skills.js';
import {randomSeed} from './config.js';
export class Effects{
 constructor(scene){
  this.scene=scene;this.rng=randomSeed(9796);this.active=[];this.cursor=0;this.particles=Array.from({length:450},()=>({life:0}));this.dummy=new T.Object3D();this.color=new T.Color();
  this.mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}),450);this.mesh.frustumCulled=false;scene.add(this.mesh);
  this.rings=Array.from({length:12},()=>{const m=new T.Mesh(new T.TorusGeometry(1,.035,8,64),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return {m,life:0};});
  this.weather=new T.InstancedMesh(new T.BoxGeometry(.025,.6,.025),new T.MeshBasicMaterial({color:0xd6edff,transparent:true,opacity:.35,depthWrite:false}),400);this.weather.frustumCulled=false;scene.add(this.weather);this.weatherState=Array.from({length:400},()=>[this.rng()*80-40,this.rng()*21,this.rng()*52-26]);
  this.trailClock=0;this.decoys=Array.from({length:3},()=>{const b=makeBall();b.visible=false;b.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.42;o.material.depthWrite=false;o.castShadow=false;}});scene.add(b);return b;});this.ballGlow=new T.Mesh(new T.SphereGeometry(1,20,12),new T.MeshBasicMaterial({color:0xffdd66,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending}));this.ballGlow.visible=false;scene.add(this.ballGlow);
 }
 spark(x,y,z,color,amount=15,speed=5,scale=.11,life=.6){
  for(let k=0;k<amount;k++){let p=this.particles[this.cursor++%this.particles.length],a=this.rng()*Math.PI*2,d=this.rng()*speed;Object.assign(p,{x,y,z,vx:Math.cos(a)*d,vy:(this.rng()-.15)*speed,vz:Math.sin(a)*d,life:life*(.6+.6*this.rng()),max:life,scale:scale*(.6+this.rng()),color,spin:this.rng()*6});}
 }
 ring(x,z,color,r=3,life=.65){let a=this.rings.find(p=>p.life<=0)||this.rings[0];a.life=a.max=life;a.r=r;a.m.position.set(x,.06,z);a.m.material.color.setHex(color);a.m.visible=true;}
 event(e,ball){
  if(e.type==='special'||e.type==='teamPower'){this.spark(e.x,.7,e.z,e.color,42,7,.18,.85);this.ring(e.x,e.z,e.color,4,.8);}
  else if(e.type==='goal'){this.spark(ball.x,1,ball.z,0xffe067,95,11,.19,1.5);this.ring(ball.x,ball.z,0xffe067,9,1.4);}
  else if(e.type==='powerHit'||e.type==='portal'||e.type==='shock'||e.type==='keeperPower'){const color=e.color||[0x92c6e2,0xffcc7a,0x9b7aff,0x9fe8e5,0x74cfff,0x74e4a5,0xeef5ff,0xb4adff,0xffe069,0x9775ef,0xffb78c,0xff985a,0x84f7ef,0xfadf90,0x9fffce][e.power]||0x7de7ff;this.ring(e.x,e.z,color,e.r||3,.65);this.spark(e.x,.9,e.z,color,20,4,.13,.6);}
  else if(['tackle','save','post','deflect'].includes(e.type))this.spark(e.x||ball.x,.4,e.z||ball.z,0xffdf95,12,3,.09,.45);
  else if(e.type==='hazard'){this.ring(e.x,e.z,0xffad4f,e.r,e.t);this.spark(e.x,1,e.z,0xecc98b,20,3,.12,1);}
  else if(e.type==='shot')this.spark(e.x,.3,e.z,0xfff1c5,7,2,.06,.34);
 }
 update(match,dt,t,quality){
  const b=match.ball,s=b.special,def=s&&SHOT_MAP[s.id];this.trailClock-=dt;
  for(let i=0;i<this.decoys.length;i++){const o=this.decoys[i],count=def?.effect==='decoy'?(def.params.count||2)-1:0;o.visible=i<count;if(o.visible){const off=Math.sin(s.t*(def.params.freq||6)+i*2.1)*(def.params.amp||1.5)*(i%2?1:-1);o.position.set(b.x-s.vz*off,b.y+.12*Math.sin(s.t*9+i),b.z+s.vx*off);o.rotation.x=t*8;o.rotation.z=t*5;o.scale.setScalar(.32*b.scale);}}
  this.ballGlow.visible=!!s;this.ballGlow.position.set(b.x,b.y,b.z);this.ballGlow.scale.setScalar(.5*b.scale+(def?.kind==='giant'?.25:0));
  if(def){this.ballGlow.material.color.setHex(def.color);if(this.trailClock<0){this.trailClock=.035;this.spark(b.x,b.y,b.z,def.color,quality+3,1.4,.115,.35);if(['spiral','wave','illusion','orbit'].includes(def.kind))this.spark(b.x,b.y,b.z,0xffffff,2,2,.065,.25);}}
  for(let i=0;i<this.particles.length;i++){const p=this.particles[i];p.life-=dt;if(p.life<=0){this.dummy.position.set(0,-100,0);this.dummy.scale.setScalar(0);}else{p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=3*dt;this.dummy.position.set(p.x,p.y,p.z);this.dummy.scale.setScalar(p.scale*Math.max(.03,p.life/p.max));this.dummy.rotation.set(t*2+p.spin,t*3,p.spin);this.mesh.setColorAt(i,this.color.setHex(p.color));}this.dummy.updateMatrix();this.mesh.setMatrixAt(i,this.dummy.matrix);}
  this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
  for(const a of this.rings){a.life-=dt;a.m.visible=a.life>0;if(a.life>0){a.m.scale.setScalar(Math.max(.1,(1-a.life/a.max)*a.r));a.m.material.opacity=Math.min(.8,a.life/a.max);}}
  const w=match.weather.id,wet=['rain','downpour','storm','lightning','hail','snow','sand','tornado'].includes(w);this.weather.visible=wet;this.weather.count=wet?(quality===0?90:quality===1?180:quality===2?280:400):0;
  if(wet){let snow=['snow','hail','sand'].includes(w);this.weather.material.color.setHex(w==='sand'?0xe9c78b:0xd5eaff);this.weather.material.opacity=snow?.70:.35;
   for(let i=0;i<this.weather.count;i++){const a=this.weatherState[i];a[1]-=dt*(snow?3:15);a[0]+=(match.weather.wind||0)*dt*5;if(a[1]<0)a[1]+=21;if(a[0]>40)a[0]-=80;this.dummy.position.set(...a);this.dummy.scale.set(snow?3:1,snow?.13:1,snow?3:1);this.dummy.rotation.set(.1,0,.15);this.dummy.updateMatrix();this.weather.setMatrixAt(i,this.dummy.matrix);}this.weather.instanceMatrix.needsUpdate=true;
  }
 }
}
