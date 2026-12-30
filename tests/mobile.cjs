const browser=require('./preview.cjs'),assert=require('node:assert/strict');
async function run(w,h){await browser(async(p,url,errors)=>{
  await p.goto(url+'/?qa=1',{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction(()=>window.__goal,null,{timeout:120000});
  await p.evaluate(()=>__goal.world.applyQuality(0,true));let data=await p.evaluate(()=>{const s=document.querySelector('#screen');return {width:s.clientWidth,scroll:s.scrollWidth,home:!!s.querySelector('.home'),button:document.querySelector('[data-do="career"]').getBoundingClientRect().width}});assert(data.home&&data.scroll<=data.width+2&&data.button>40);await p.locator('#settings').click({timeout:120000});await p.locator('[data-do="editor"]').click({timeout:120000});await p.waitForFunction(()=>document.querySelector('.editbar'));
  let box=await p.locator('[data-layout="A"]').boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(Math.max(70,box.x-25),Math.max(80,box.y-25),{steps:3});await p.mouse.up();
  await p.locator('[data-do="sizeUp"]').click();await p.locator('[data-do="layoutDone"]').click();
  const layout=await p.evaluate(()=>__goal.profile.data.settings.layout.A);assert(layout&&layout.scale>1,JSON.stringify(layout));assert(errors.length===0,errors.join('\n'));console.log(w,h,'home fits and actual drag/size/save',layout);
 },w,h)}
(async()=>{for(const v of [[844,390],[390,844],[1280,720]])await run(...v)})().catch(e=>{console.error(e);process.exitCode=1;});
