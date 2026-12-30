export const VERSION='0.2.0';
export const CFG=Object.freeze({
 field:{halfX:34,halfZ:21,goalHalfZ:5.7,goalHeight:2.8,goalDepth:2.3,postRadius:.16,ballRadius:.32,playerRadius:.53,penaltyX:25,penaltyHalfZ:13},
 physics:{step:1/60,gravity:14.7,maxBallSpeed:38,airDrag:.22,bounce:.66,rolling:1.6,maxFrame:.20,maxSteps:14},
 match:{halfSeconds:90,halfOptions:[45,60,90,120,180],kickoff:1.1,goalPause:2.1,breakSeconds:3,staminaMax:100,energyMax:100,ruleStrictness:.30},
 control:{speed:6.7,sprint:1.48,turn:13,sprintDrain:10.2,staminaRecover:4.2,tackleRange:1.8,passSpeed:17,shotSpeed:24,dribbleOffset:.78,jumpVelocity:5.8},
 graphics:[{name:'Düşük',pixel:1,shadow:0,detail:0,crowd:140},{name:'Orta',pixel:1.25,shadow:512,detail:1,crowd:240},{name:'Yüksek',pixel:1.6,shadow:1024,detail:2,crowd:420},{name:'Ultra',pixel:2,shadow:1536,detail:3,crowd:600}],
 economy:{startGold:400,win:140,draw:80,loss:45,training:120,goalBonus:18}
});
export const AD_CONFIG=Object.freeze({enabled:false,appId:null,rewarded:null,rewardedInterstitial:null,interstitial:null,placements:{}});
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const hypot=Math.hypot;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
export const norm=(x,z)=>{const d=Math.hypot(x,z)||1;return{x:x/d,z:z/d};};
export function randomSeed(seed=123456){let x=seed>>>0;return()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296);}
