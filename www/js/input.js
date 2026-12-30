const keys={KeyJ:'A',KeyK:'B',Space:'AB',KeyL:'AB',KeyF:'moves',KeyQ:'command',KeyE:'switch'};
export class Input{
 constructor(root,onCommand,onPause,onMoves){this.root=root;this.onCommand=onCommand;this.onPause=onPause;this.onMoves=onMoves;this.held=new Set();this.actions=[];this.pending=null;this.keyDown=new Set();this.stick={x:0,z:0};this.enabled=false;this.pointers=new Map();this.gamepad=[];
  window.addEventListener('keydown',e=>{if(e.code==='KeyO'&&!e.repeat&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});return;}if(!this.enabled||e.repeat||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();this.keyDown.add(e.code);if(e.code==='Escape'){onPause();return;}if(keys[e.code])this.press(keys[e.code]);});
  window.addEventListener('keyup',e=>{this.keyDown.delete(e.code);if(keys[e.code])this.release(keys[e.code]);});window.addEventListener('blur',()=>this.clear());
  const joy=root.querySelector('#joystick'),knob=joy.querySelector('.knob');let id=null;this.resetStick=()=>{id=null;};
  const move=e=>{if(e.pointerId!==id)return;const r=joy.getBoundingClientRect(),dx=e.clientX-r.x-r.width/2,dy=e.clientY-r.y-r.height/2,rad=r.width*.30,d=Math.hypot(dx,dy)||1,scale=Math.min(1,rad/d);this.stick.x=dx*scale/rad;this.stick.z=dy*scale/rad;knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';};
  joy.addEventListener('pointerdown',e=>{if(!this.enabled||id!==null)return;e.preventDefault();id=e.pointerId;joy.setPointerCapture(id);move(e);});joy.addEventListener('pointermove',move);let end=e=>{if(e.pointerId!==id)return;id=null;this.stick={x:0,z:0};knob.style.transform='';};joy.addEventListener('pointerup',end);joy.addEventListener('pointercancel',end);joy.addEventListener('lostpointercapture',end);
  for(const b of root.querySelectorAll('[data-action]')){b.addEventListener('pointerdown',e=>{if(!this.enabled)return;e.preventDefault();b.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,b.dataset.action);this.press(b.dataset.action);b.classList.add('pressed');});const up=e=>{const a=this.pointers.get(e.pointerId);if(a){this.pointers.delete(e.pointerId);this.release(a);}b.classList.remove('pressed');};b.addEventListener('pointerup',up);const cancel=e=>{const a=this.pointers.get(e.pointerId);if(!a)return;this.pointers.delete(e.pointerId);this.held.delete(a);if(this.pending?.a===a)this.pending=null;b.classList.remove('pressed');};b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);}
 }
 press(a){if(a==='command'){this.onCommand();return;}if(a==='moves'){this.onMoves?.();return;}const now=performance.now(),prev=this.pending;
  if(this.held.has(a))return;
  this.held.add(a);
  if(a==='AB'||(prev&&prev.a!==a&&now-prev.time<=85)){
   this.pending=null;this.actions.push('AB');return;
  }
  if(a!=='A'&&a!=='B'){this.actions.push(a);return;}
  if(prev)this.actions.push(prev.a);
  this.pending={a,time:now};
 }
 release(a){this.held.delete(a);if(this.pending?.a===a){this.actions.push(a);this.pending=null;}}
 clear(){this.resetStick();this.running=false;this.lastTap=null;this.engaged=false;this.root.querySelectorAll(".pressed").forEach(b=>b.classList.remove("pressed"));this.held.clear();this.actions=[];this.pending=null;this.keyDown.clear();this.stick={x:0,z:0};this.pointers.clear();const knob=this.root.querySelector('.knob');if(knob)knob.style.transform='';}
 sample(){let x=this.stick.x+Number(this.keyDown.has('KeyD')||this.keyDown.has('ArrowRight'))-Number(this.keyDown.has('KeyA')||this.keyDown.has('ArrowLeft')),z=this.stick.z+Number(this.keyDown.has('KeyS')||this.keyDown.has('ArrowDown'))-Number(this.keyDown.has('KeyW')||this.keyDown.has('ArrowUp'));
  const g=navigator.getGamepads?.()[0];if(g){x+=Number(!!g.buttons[15]?.pressed)-Number(!!g.buttons[14]?.pressed);z+=Number(!!g.buttons[13]?.pressed)-Number(!!g.buttons[12]?.pressed);if(Math.abs(g.axes[0])>.12)x+=g.axes[0];if(Math.abs(g.axes[1])>.12)z+=g.axes[1];['A','B','AB'].forEach((a,i)=>{let on=g.buttons[i]?.pressed;if(on&&!this.gamepad[i])this.press(a);if(!on&&this.gamepad[i])this.release(a);this.gamepad[i]=on;});}
  const now=performance.now();
  if(this.pending&&now-this.pending.time>=85){this.actions.push(this.pending.a);this.pending=null;}
  const length=Math.hypot(x,z),d=Math.max(1,length);
  if(length<.22){this.running=false;this.engaged=false;}
  if(length>.52&&!this.engaged){
   this.engaged=true;
   if(this.lastTap&&now-this.lastTap.time<290&&(x*this.lastTap.x+z*this.lastTap.z)/length>.7)this.running=true;
   this.lastTap={time:now,x:x/length,z:z/length};
  }
  const sprint=length>.22&&(this.running||this.keyDown.has('ShiftLeft')||this.keyDown.has('ShiftRight')||Math.hypot(this.stick.x,this.stick.z)>.94||Math.hypot(g?.axes[0]||0,g?.axes[1]||0)>.94);
  return{x:x/d,z:z/d,sprint,actions:this.actions.splice(0)};}
 layout(layout,opacity=.88){for(const el of this.root.querySelectorAll('[data-layout]')){const d=layout[el.dataset.layout];el.style.opacity=opacity;if(d){el.style.left=d.x+'%';el.style.top=d.y+'%';el.style.right='auto';el.style.bottom='auto';el.style.scale=d.scale||1;}else{el.style.left='';el.style.top='';el.style.right='';el.style.bottom='';el.style.scale='';}}}
}
