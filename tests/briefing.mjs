import assert from 'node:assert/strict';
import * as s from '../state.js';
import {preflight,select,dock,dockPointer} from '../campaign.js';
import {powerOffline} from '../arsenal.js';
import {drawSpecialty,primary,specialtyItems} from '../specialty.js';
import {switchOrder,wingman,capture,drawOrder,orders} from '../glitch.js';
const p=s.player;
s.setCanvas({width:1000,height:620,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:620})});
const labels=[],marks=[];
const c=new Proxy({measureText:t=>({width:t.length*11}),fillText:t=>labels.push(t),
  createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},
  {get:(o,k)=>o[k]??((...args)=>marks.push([k,...args]))});
function draw(){labels.length=0;marks.length=0;dock(c,1000,620);}
const click=(clientX,clientY)=>dockPointer({clientX,clientY},true);
for(let id=0;id<5;id++){
  s.resetGame();s.cinematic.playing=false;preflight(()=>{});select(String(id+1));
  draw();assert(labels.includes('GLITCH   /   '+orders[id].name.toUpperCase()));
  assert(labels.includes(id===3?'DECOY':'SEND OUT')&&labels.includes(id===3?'RETURN OR SWITCH':'CALL BACK'));
  click(275,540);draw();
  for(const [name] of orders[id].nodes)assert(labels.some(t=>t.startsWith(name.toUpperCase())));
  select('g');draw();assert(labels.includes('Starting ratings out of 5'));
  assert(!s.run.kit);assert.equal(s.run.cash,0);
  click(705,555);assert.equal(s.run.kit.id,id);
  s.run.page=null;s.setWaveTransition(false);
  Object.assign(p,{x:500,y:410});Object.assign(s.goldStar,{x:350,y:410,alive:true,health:200});
  switchOrder();const w=wingman();
  Object.assign(w,{stored:[7,4,0,6,0][id],kill:id===4});
  marks.length=0;drawOrder(c);
  assert(!marks.some(([op])=>op==='fillRect'));
  assert.equal(marks.filter(([op])=>op==='arc').length,id===3?1:0);
  switchOrder();marks.length=0;drawOrder(c);
  if(id===2)assert(marks.some(([op,x,y])=>op==='lineTo'&&x===350&&y===410));
  else assert.equal(marks.length,0);
}
console.log('PASS class films, guide tabs, selection and clean Glitch display');
s.resetGame();s.cinematic.playing=false;s.setWaveTransition(false);
specialtyItems()[1].install();
const k=s.run.kit;
p.boostMeter=p.maxBoostMeter=150;
for(let i=0;i<44;i++){
  primary(-Math.PI/2,1);
  assert(!powerOffline());assert.equal(k.temp,undefined);
}
assert(Math.abs(p.boostMeter-100/30)<1e-6);
primary(0,1);assert.equal(p.boostMeter,0);assert(powerOffline());
p.boostMeter=149;assert(powerOffline());
p.boostMeter=150;assert(!powerOffline());
p.boostMeter=.2;const before=s.bullets.length;
primary(0,1);assert(s.bullets.length>before);assert.equal(p.boostMeter,0);assert(powerOffline());
p.boostMeter=150;assert(!powerOffline());
Object.assign(p,{x:500,y:400});Object.assign(s.goldStar,{x:350,y:400,alive:true,health:200});
switchOrder();
assert(!capture({x:420,y:415}));
assert(capture(s.goldStar));p.boostMeter=60;switchOrder();assert.equal(p.boostMeter,60);
labels.length=0;drawSpecialty(c);
assert.deepEqual(labels,['ENERGY / TESLA','V OVERCHARGE']);
console.log('PASS 45 shots, fractional boost, full recharge and solar panels');

// Portrait uses HTML controls below the video instead of canvas buttons.
const {touch}=await import('../touch.js');
const nodes={},buttons=orders.slice(0,3).map(()=>({classList:{toggle(){}}}));
const node=id=>nodes[id]??={dataset:{},parentElement:{},querySelector:node,querySelectorAll:()=>buttons};
const videos=[];
globalThis.document={body:{classList:{contains:()=>true}},getElementById:node,
  createElement(){const v={canPlayType:()=>true,play:async()=>{},pause(){this.paused=true;},currentTime:2,readyState:4};videos.push(v);return v;}};
s.resetGame();touch.enabled=true;preflight(()=>{});draw();
assert(marks.some(([op])=>op==='drawImage'));
node('#nextItem').onclick();draw();assert(videos[0].paused);
assert.match(node('#itemInfo').textContent,/Laser uses boost/);
buttons[1].onclick();draw();assert.match(node('#itemInfo').textContent,/Shield strength/);
buttons[2].onclick();draw();assert.match(node('#itemInfo').textContent,/Speed/);
node('#buyItem').onclick();assert.equal(s.run.kit.id,1);assert(videos.at(-1).paused);
console.log('PASS portrait tabs, video lifecycle, class switching and confirmation');

const skills=orders[0].nodes.map(()=>({classList:{toggle(){}}}));
node('#skillChoices').querySelectorAll=()=>skills;
for(const id of [0,1,2,3,4]){
  s.resetGame();preflight(()=>{});select(String(id+1));draw();node('#buyItem').onclick();draw();
  assert.equal(s.run.kit.id,id);
  Object.assign(s.run,{cash:50,cleared:1,preflight:false,page:'dock',supplies:false});
  select('g');draw();
  for(const i of [3,4]){
    assert.equal(skills[i].hidden,false);
    skills[i].onclick();draw();
    assert.match(node('#itemTitle').textContent,/Hold/);
    node('#buyItem').onclick();draw();
  }
  assert.deepEqual(wingman().ranks,[0,0,0,1,1]);
}
console.log('PASS portrait Ballistics, Energy, Heavy, Evasion and Commander support buttons');
