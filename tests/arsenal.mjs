import assert from 'node:assert/strict';
import * as s from '../state.js';
import {weapons,select,dockPointer} from '../campaign.js';
import {handleShooting} from '../updates.js';
import {applyPlayerDamage,updateLightning,updateLightningStrikes,checkBulletCollisions} from '../collisions.js';
import {updateVoltron,fusionFrame} from '../voltron.js';
import {updateGoldStarAura} from '../aura.js';
const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:1000,height:620,getBoundingClientRect:()=>({left:0,top:0,width:1000,height:620})});
s.setCtx(c);
const p=s.player;
function reset(){
  s.resetGame();s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:500,y:470,invulnerable:false});
  Object.assign(s.goldStar,{alive:true,x:540,y:470});
  Object.assign(s.run,{page:'dock',cleared:1,cash:5000,cursor:0});
}
const buy=i=>{s.run.cursor=i;select('enter');};
const tap=(clientX,clientY)=>dockPointer({clientX,clientY},true);
for(let lane=0;lane<3;lane++){
  reset();
  tap(200,565);assert(s.run.weapons);
  tap(70+lane*160,130);tap(600,565);
  assert.equal(weapons()[lane].rank,1);
  assert.equal(weapons().filter(a=>a.closed).length,2);
  buy(9);assert.equal(s.run.fusion,0);
  for(let i=3;i<=8;i++)buy(i);
  assert.equal(s.goldStarAura.level,1);
  tap(200,565);assert(!s.run.weapons);
  for(let i=0;i<5;i++){select(String(lane+1));select('enter');}
  assert.equal(s.run.fusion,0);
  select('g');assert.equal(weapons()[9].name,['Inferno Fusion','Bastion Fusion','Constellation Fusion'][lane]);
  buy(9);assert.equal(s.run.fusion,1);
  select('l');updateGoldStarAura();assert.equal(p.fireRateBoost,1.05);
  s.enemies.push({x:500,y:100,type:'triangle',health:500,size:30});
  handleShooting();assert.equal(s.bullets.filter(b=>!b.megaCannon&&!b.rear).length,lane+2);
  updateVoltron();assert.equal(s.run.transform,0);
  s.enemies[0].type='boss';s.goldStar.x=800;updateVoltron();assert.equal(s.run.transform,0);
  s.goldStar.x=540;updateVoltron();assert.equal(s.run.transform,132);
  for(let i=0;i<132;i++)fusionFrame(c,1000,620);
  assert(p.voltronMode);s.clearBullets();s.setShootCooldown(0);handleShooting();
  assert.equal(s.bullets.length,[7,3,5][lane]);
  if(lane===1){
    s.clearBullets();s.pushLightning({x:500,y:469,dx:0,dy:1,damage:12});
    updateLightning();assert.equal(s.bullets.length,1);assert(s.bullets[0].dy<0);
  }
  if(lane===2){
    p.health=75;p.voltronTimer=31;updateVoltron();assert(p.health>75);
  }
}
reset();select('g');for(const i of [0,3,4,5])buy(i);select('l');
const e={type:'triangle',x:500,y:180,size:28,health:500};
s.enemies.push(e,{...e,x:540});
s.run.weaponVolley=7;handleShooting();
const plasma=s.bullets.find(b=>b.plasma);assert(plasma);
plasma.x=e.x;plasma.y=e.y;checkBulletCollisions();assert(s.enemies[1].health<500);
s.run.weaponVolley=9;s.setShootCooldown(0);handleShooting();updateLightningStrikes();
assert.equal(s.lightningStrikes[0].targets.length,2);
s.run.weaponVolley=6;s.setShootCooldown(0);handleShooting();assert(s.bullets.some(b=>b.homing));
reset();select('l');Object.assign(p,{ramLevel:1,shieldActive:true,shieldHealth:15});s.run.shield=1;
applyPlayerDamage(16);s.enemies.push({...e,y:446});handleShooting();
assert.equal(s.megatonneBombs.length,1);assert(p.ramMode);assert.equal(p.boostMeter,100);
console.log('PASS auto fire, six weapon choices, splash, arcs, shield bomb, ram, workshop controls and three ultimates');
