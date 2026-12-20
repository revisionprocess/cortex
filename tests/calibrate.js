/* CORTEX score calibration: simulates player profiles through the adaptive
 * difficulty + scoring pipeline. Run: node tests/calibrate.js
 * Edit the timing/accuracy model below to match real playtest data. */
global.window=global;const fs=require('fs');
['js/core/util.js','js/core/engine.js'].forEach(f=>(0,eval)(fs.readFileSync(require('path').join(__dirname,'..',f),'utf8')));
const C=CORTEX;
// Simulated player: secs per item at level L, accuracy p(L)
function sim(cat, secs, skill){ let tot=0;const N=300;for(let r=0;r<N;r++){const d=new C.Difficulty(1);let t=0;const ans=[];
 while(true){const L=d.level;const dt=secs(L);if(t+dt>60)break;t+=dt;const p=Math.max(0.3,Math.min(0.98,skill-0.06*(L-1)+0.25));const ok=Math.random()<p;
 ans.push({correct:ok,level:L,rt:dt*1000,ref:cat==='speed'?{fast:900,slow:3500}:null,k:4});d.record(ok);}
 tot+=C.Scoring.category(cat,ans).score;}return Math.round(tot/N);}
const prof={verbal:L=>3+0.3*L,spatial:L=>4+0.4*L,fluid:L=>5+0.6*L,memory:L=>4+0.5*L,speed:L=>1.1+0.08*L};
for(const [name,skill,slow] of [['novice',0.55,1.4],['average',0.7,1.15],['strong',0.85,1],['expert',0.97,0.85]]){
 const r={};let s=0;for(const c in prof){r[c]=sim(c,L=>prof[c](L)*slow,skill);s+=r[c];}console.log(name.padEnd(8),s,JSON.stringify(r));}
