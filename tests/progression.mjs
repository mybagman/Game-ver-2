import assert from 'node:assert/strict';
import * as s from '../state.js';
import {active,collectBoost,rank,startFlight,firestorm,gates} from '../progression.js';
import {bankDrops} from '../goldstar.js';
import {select,cleared,skillTree} from '../campaign.js';
import {handleShooting,updateBullets} from '../updates.js';
import {updateLightning} from '../collisions.js';
import {beginLoss} from '../drawing/loss.js';
import {planStage} from '../stages.js';
import {waves} from '../waves.js';
import {salvage} from '../ranks.js';
s.setCanvas({width:1000,height:620,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:620})});
s.resetGame();startFlight();
const r=s.run,p=s.player;
r.chapter={id:0};Object.assign(p,{x:500,y:320,invulnerable:false});
const patrols=planStage(0,waves[0]).schedule;
for(const {group} of patrols){
  salvage([{x:500,y:320,type:group.type,health:0}]);bankDrops();
}
assert.equal(r.haul,patrols.length*2);
assert.deepEqual(r.boosts,[5,5,5,5,1]);
assert.equal(r.cash,r.haul+3*r.marks);
console.log('Stage 1 patrols',patrols.length,'salvage incl pulses',r.cash);
for(let i=0;i<1000;i++)s.incrementFrameCount();
for(let i=0;i<5;i++)collectBoost(i);
assert.deepEqual(r.boosts,[5,5,5,5,1]);assert.equal(r.level,1);
s.pushLightning({x:p.x-110,y:p.y,dx:10,dy:0});updateLightning();assert.equal(s.lightning[0].x,395);
const hit=()=>{s.pushLightning({x:p.x,y:p.y,dx:0,dy:1,damage:10});updateLightning();};
hit();assert.equal(p.health,100);assert.equal(s.bullets.at(-1).dy,-12);
hit();assert.equal(p.health,90);
for(let i=0;i<120;i++)s.incrementFrameCount();
hit();assert.equal(p.health,90);
s.pushLightning({x:55,y:44,dx:0,dy:3});
const ship={x:50,y:50,health:900,type:'reflector',shieldActive:true};
const boss={x:200,y:120,health:420,maxHealth:420,goody:true};
const off={x:-100,y:100,health:30};
s.enemies.push(ship,boss,off);r.pair={page:{id:3},ray:{},reactor:{ray:{}},net:{},shells:[{}],spikes:[{}]};
firestorm();assert.equal(s.lightning.length,0);assert.equal(ship.health,0);assert.equal(off.health,30);
assert.equal(boss.health,399);assert(!active(4));assert(!r.pair.reactor.ray);assert(!r.pair.net);
firestorm();assert.equal(boss.health,399);r.pair=null;
collectBoost(4);
const cash=r.cash;
globalThis.document={createElement:()=>({getContext:()=>({drawImage(){}})})};
beginLoss();assert.equal(p.lives,2);assert.deepEqual(r.boosts,[]);assert.equal(r.cash,cash);
r.loss=null;p.health=100;
s.keys.arrowup=true;
for(let n=1;n<=5;n++){
  s.clearBullets();s.setShootCooldown(0);collectBoost(1);collectBoost(0);handleShooting();
  assert.equal(s.bullets.filter(b=>b.missile).length,n);assert.equal(rank(0),n);
  assert.equal(rank(2),0);updateBullets();assert(s.bullets.some(b=>b.missile&&b.dx<0));
  for(let i=0;i<66;i++)s.incrementFrameCount();
}
cleared();assert.deepEqual(r.boosts,[]);
s.setWaveTransition(true);select('u');
assert.equal(skillTree().length,3);assert.deepEqual(r.path,[]);
const paths=new Set();
function visit(){
  const row=r.path.length;
  if(row===gates.length){paths.add(r.path.map(a=>a.lane).join(''));return;}
  const choices=skillTree().slice(row*3);
  assert.equal(choices.length,3);
  for(const {lane,id} of choices){
    assert(!r.path.some(step=>step.id===id));
    r.path.push({id,lane});visit();r.path.pop();
  }
}
visit();assert.equal(paths.size,2187);
r.cash=1000;select('enter');assert.equal(r.gun,1);
select('arrowright');select('enter');assert.equal(r.hull,0);assert.equal(r.cash,970);
select('arrowleft');select('enter');assert.equal(r.gun,2);
select('2');select('enter');assert.equal(r.slow,0);
r.cleared=2;select('enter');assert.equal(r.slow,1);
startFlight();assert.equal(r.path.length,2);assert.equal(r.gun,2);
collectBoost(2);beginLoss();assert.equal(r.path.length,2);assert.equal(r.slow,1);assert(!active(2));
s.resetGame();assert.deepEqual(s.run.path,[]);
console.log('PASS all paths, locks, ranks, separate pickups, life loss, shield, missiles and Firestorm');
