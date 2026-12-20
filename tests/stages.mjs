import assert from 'node:assert/strict';
import * as s from '../state.js';
import {waves} from '../waves.js';
import {planStage,flyIn,enterFlight} from '../stages.js';
import {scroll} from '../drawing/scroll.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';

const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
for(const [index,wave] of waves.entries()){
  const plan=planStage(index,wave);
  assert(plan.length>=3600&&plan.length<=5400);
  assert(plan.count>=16&&plan.schedule.length>=30);
  const types=plan.schedule.map(o=>o.group.type);
  assert(!types.some(type=>/boss|core|diamond/.test(type)));
  for(const group of wave.enemies){
    if(/boss|core|diamond/.test(group.type))assert(plan.commands.includes(group));
    else assert(types.filter(t=>t===group.type).length>=group.count);
  }
  for(const {group} of plan.schedule){
    const e={type:group.type};
    enterFlight(e,group,960,540,index);
    if(!e.entry)continue;
    assert(e.x<0||e.y<0||e.x>960||e.y>540);
    for(let i=0;i<54;i++)flyIn(e);
    assert(!e.entry&&e.x>0&&e.x<960&&e.y>0&&e.y<540);
  }
  for(const progress of [0,.26,.5,.77,1])scroll(c,960,540,index,progress*plan.length,progress);
}
s.resetGame();spawnWave(0);
while(s.enemies.length<6){s.incrementFrameCount();tryAdvanceWave();}
const left=s.run.pending.length;
for(let i=0;i<450;i++){s.incrementFrameCount();tryAdvanceWave();}
assert.equal(s.run.pending.length,left);
while(s.run.pending.length){
  assert(!s.run.deployed);
  s.enemies.length=0;s.incrementFrameCount();tryAdvanceWave();
}
assert.equal(s.run.progress,1);assert(!s.run.deployed);
s.enemies.length=0;tryAdvanceWave();
assert.equal(s.enemies[0].pilot,'Julius “The King” Alexander');
for(let i=0;i<352;i++){assert(s.cinematic.playing);renderCinematic(c,960,540);}
assert(!s.cinematic.playing);
console.log('PASS 34 scrolling routes, flight entrances, pressure cap, final patrol and warning');

// Exercise the route on the real stage clock with and without an armour break.
for(const early of [false,true]){
  s.resetGame();s.cinematic.playing=false;s.setWave(0);spawnWave(0);
  function step(){
    s.filterEnemies(e=>e.flyby||e.rook);
    s.incrementFrameCount();tryAdvanceWave();
  }
  const r=s.run;
  while(s.frameCount-r.stageStart<r.stageLength/2-1)step();
  assert(!r.flyby);step();
  const pass=r.flyby;
  assert(pass&&pass.ship.size===72&&!r.deployed);
  for(let i=0;i<60;i++)step();
  if(early)s.damageEnemy(pass.ship,999);
  step();
  assert.equal(!!pass.launched,early);
  for(let i=0;i<150;i++)step();
  assert(pass.done&&!s.enemies.includes(pass.ship));
  assert.equal(s.enemies.filter(e=>e.rook).length,1);
  assert.equal(s.enemies.find(e=>e.rook).size,64);
  for(let i=0;i<2100&&r.pending.length;i++)step();
  assert(!r.pending.length&&!r.deployed);
  s.enemies.length=0;step();
  assert(r.deployed&&r.pair.pilot.size===72&&r.pair.ai.pilot==='Pawn');
}
console.log('PASS coastal intercept, early departure, single elite deployment and full orbital rematch');

// The storm replaces the orbital sky only in the Goody encounter.
function skyColours(index,storm){
  const colours=[];
  const ctx=new Proxy(c,{set:(_,key,value)=>{
    if(key==='fillStyle'&&typeof value==='string')colours.push(value);
    return true;
  }});
  scroll(ctx,960,540,index,600,.5,storm);
  return colours;
}
const orbit=skyColours(1);
for(const age of [12,146,248,410,630])assert(skyColours(1,age).includes('#03061b33'));
assert.deepEqual(skyColours(1,0),orbit);
assert.deepEqual(skyColours(2,146),skyColours(2));
console.log('PASS Goody storm stays in stage two and clears to the orbital route');
