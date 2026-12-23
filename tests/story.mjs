import assert from 'node:assert/strict';
import * as s from '../state.js';
import {pages,cutIn} from '../story.js';
import {waves} from '../waves.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {drawLeader,signal} from '../pilots.js';
import {support} from '../fleet.js';
import {updateEnemies} from '../enemies.js';
import {updateGoldStarAura} from '../aura.js';
import {select} from '../campaign.js';
import {handleShooting,updatePlayerMovement} from '../updates.js';
import {activateVoltron,fusionFrame} from '../voltron.js';

const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
const p=s.player;
assert.equal(pages.length,waves.length);
for(const key of ['name','power','title','item'])assert.equal(new Set(pages.map(page=>page[key])).size,waves.length);
for(const page of pages){
  s.resetGame();s.setWave(page.id);spawnWave(page.id);
  assert(!s.run.deployed);
  for(const group of [s.run.pending,s.enemies,s.tanks,s.walkers,s.mechs,s.tunnels])group.length=0;
  tryAdvanceWave();assert(s.cinematic.playing);
  assert.equal(s.run.chapter,page);
  const e=[...s.enemies,...s.diamonds].find(e=>e.page===page);
  assert(e?.stage===1&&e.pilot===page.name&&e.bond===page.item);
  const labels=[];
  cutIn(new Proxy(c,{get:(target,key)=>key==='fillText'?label=>labels.push(label):target[key]}),960,540,page,120);
  if(page.id===0)assert.deepEqual(labels,[page.name.toUpperCase(),"PAWN","“This is where your luck runs out!”"]);
  else if(page.id<3)assert.deepEqual(labels,[page.name.toUpperCase(),page.item.toUpperCase(),'“'+page.line+'”']);
  else assert.deepEqual(labels,[page.name.toUpperCase(),page.item.toUpperCase(),page.power.toUpperCase(),'“'+page.line+'”']);
  s.run.panel=352;renderCinematic(c,960,540);assert(!s.cinematic.playing);
  Object.assign(p,{x:480,y:409,health:99999});
  for(let frame=0;frame<220;frame++){
    s.incrementFrameCount();updateEnemies();
    if(e.leader){drawLeader(c,e);signal(c,e);}
    if(page.id===0&&frame===62)assert(s.run.pair.fury>0);
    assert(Number.isFinite(e.x+e.y));
    if(e.leader)assert(e.x>=0&&e.x<=960&&e.y>=0&&e.y<=540);
  }
  if(e.leader)assert(s.lightning.length,page.name);
  assert(s.lightning.every(l=>Number.isFinite(l.x+l.y+l.dx+l.dy)),page.name);
}
console.log('PASS 34 named pilot entrances, battle scripts, Fury buildup and finite trajectories');

s.resetGame();s.setWave(2);tryAdvanceWave();s.run.cash=1000;
// Test the fully upgraded controls and charge timings together.
Object.assign(p,{ramLevel:3,megaCannonLevel:3,empLevel:3,speedLevel:3,chargeLevel:3,maxBoostMeter:175,boostMeter:175});
assert.deepEqual([p.ramLevel,p.megaCannonLevel,p.empLevel,p.speedLevel,p.chargeLevel,p.maxBoostMeter],[3,3,3,3,3,175]);
select('l');s.setWaveTransition(false);
Object.assign(p,{x:400,y:270});Object.assign(s.goldStar,{x:425,y:270});
s.run.heal=1;s.run.slow=1;s.goldStarAura.level=1;
for(let i=0;i<1050;i++){updatePlayerMovement();updateGoldStarAura();assert(s.goldStarAura.active);}
assert.equal(p.boostMeter,0);updatePlayerMovement();updateGoldStarAura();assert(!s.goldStarAura.active);
for(let i=0;i<700&&!s.goldStarAura.active;i++){updatePlayerMovement();updateGoldStarAura();}
assert(s.goldStarAura.active&&p.boostMeter>174);
s.pushEnemy({type:'triangle',x:720,y:270,health:100});p.firePlayerEMP=true;handleShooting();
const emp=s.empProjectiles.at(-1);assert.equal(emp.aoe,130);assert.equal(emp.slowDuration,240);
s.run.fusion=3;p.boostMeter=175;assert(activateVoltron());
for(let i=0;i<132;i++)fusionFrame(c,960,540);
assert.equal(p.voltronTimer,1050);assert.equal(p.boostMeter,0);
s.resetGame();assert.equal(p.maxBoostMeter,100);
assert.deepEqual([p.dashLevel,p.ramLevel,p.megaCannonLevel,p.empLevel,p.speedLevel,p.chargeLevel,p.boostMeter],[0,0,0,0,0,0,100]);
for(const wave of [3,31]){
  s.setWave(wave);
  const escort={type:'reflector',x:510,y:270,serial:1};
  s.enemies.length=0;s.enemies.push(escort,{type:'triangle',health:20,x:550,y:270});
  s.pushBullet({x:550,y:270,dx:-1,dy:0,damage:100});
  support(escort);assert.equal(escort.shieldActive,wave===31);
}
console.log('PASS ship upgrades, shared 17.5s aura, burnout, recharge, EMP, fusion and pilot scaling');
