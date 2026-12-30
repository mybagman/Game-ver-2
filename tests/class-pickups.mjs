import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,specialtyTick} from '../specialty.js';
import {switchOrder,wingman,maxRank} from '../glitch.js';
import {collectBoost,startFlight,pickupSlots} from '../progression.js';
import {salvage} from '../ranks.js';
import {updateGoldStar,bankDrops} from '../goldstar.js';
import {workshopChoices} from '../campaign.js';
import {drawWingman} from '../drawing/wingman.js';
import {handleShooting} from '../updates.js';
const p=s.player,g=s.goldStar;
s.setCanvas({width:1000,height:620});
function start(id){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:500,y:420,rotation:0,invulnerable:false,health:100});
  Object.assign(g,{x:500,y:420,alive:true,health:200,voltronMerged:false,cannonCooldown:0});
  specialtyItems()[id].install();s.run.chapter={id:0};startFlight();
  s.incrementFrameCount();specialtyTick();
  return s.run.kit;
}
for(const [id,slots] of [[2,[6,3,4]],[3,[2,3]]]){
  start(id);
  salvage(Array.from({length:42},()=>({x:225,y:110,health:0})));
  assert(s.run.haul>=84);
  assert.deepEqual(pickupSlots(id),slots);
  assert(s.powerUps.every(b=>b.type==='combat'));
  assert.deepEqual(new Set(s.powerUps.map(b=>b.boost)),new Set(slots));
}
const k=start(2);
assert.equal(k.rope,2);
for(let n=1;n>=0;n--){
  switchOrder();assert.equal(k.rope,n);assert(!s.run.guard);
  switchOrder();assert(s.run.guard);assert.equal(k.rope,n);
  switchOrder();assert.equal(k.rope,n);
  for(let j=0;j<270;j++)s.incrementFrameCount();
}
switchOrder();assert(s.run.guard&&!wingman().cable);
s.pushPowerUp({type:'combat',boost:6,x:p.x,y:p.y});
bankDrops();assert.equal(k.rope,1);switchOrder();assert(!s.run.guard);assert.equal(k.rope,0);
for(let i=0;i<9;i++)collectBoost(6);
assert.equal(k.rope,5);assert(!s.run.boosts[6]);
console.log('PASS Heavy and Evasion drops, salvage, launch cost, empty winch and rope pickup');
const gun=start(0);gun.shown={};gun.purchases=0;
specialtyItems().find(a=>a.name==='Bullet hose').install();
assert.equal(p.dashLevel,0);
for(let i=0;i<100;i++){
  gun.steps=i;
  const choices=workshopChoices();
  assert(!choices.some(o=>o.key==='ramLevel'||/dash and ram/i.test(o.name)));
  for(const item of choices)gun.shown[item.name]=i;
}
console.log('PASS Ballistics workshop excludes Dash and ram');
function rate(n,player){
  start(3);wingman().ranks=[1,n,n,0,0];
  s.pushEnemy({type:'triangle',x:700,y:420,health:500,size:20});
  switchOrder();
  if(player){switchOrder('switch');s.keys.arrowright=true;s.setShootCooldown(0);}
  for(let j=0;j<(player?110:400);j++){
    s.incrementFrameCount();
    if(player)handleShooting();else updateGoldStar();
  }
  s.keys.arrowright=false;
  return s.bullets.filter(b=>b.owner===(player?'player':'gold')).length;
}
for(const pilot of [false,true]){
  const counts=[0,1,2,3].map(n=>rate(n,pilot));
  assert(counts.every((v,i)=>!i||v>counts[i-1]),counts.join(','));
  console.log('PASS',pilot?'False Flag':'Retractable Weapons',counts);
}
const base=new Set();
for(let id=0;id<5;id++){
  const max=Array.from({length:5},(_,i)=>maxRank(id,i));
  function render(ranks){
    const ops=[];
    const c=new Proxy({},{get:(_,key)=>(...args)=>ops.push([key,...args])});
    drawWingman(c,id,ranks,0,0,1);
    assert(!ops.some(([key])=>key==='fillText'||key==='strokeText'));
    return JSON.stringify(ops);
  }
  base.add(render([]));
  for(let i=0;i<5;i++){
    const ranks=max.slice(),looks=new Set();
    for(let rank=0;rank<=max[i];rank++){ranks[i]=rank;looks.add(render(ranks));}
    assert.equal(looks.size,max[i]+1);
  }
}
assert.equal(base.size,5);
console.log('PASS five silhouettes and all hardware ranks without labels');
