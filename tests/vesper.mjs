import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {updateEnemies} from '../enemies.js';
import {checkBulletCollisions} from '../collisions.js';
import {titleKey,titlePointer,openingCinematicState as menu,startOpeningCinematic} from '../openingCinematic.js';
import {audioSettings} from '../sound.js';

const ctx=new Proxy(()=>ctx,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:ctx});
const canvas={width:960,height:540,getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
s.setCanvas(canvas);s.setCtx(ctx);
globalThis.document={getElementById:()=>canvas};
startOpeningCinematic();
titlePointer({clientX:181,clientY:380},true);
assert.equal(menu.menu,'options');
for(const name of ['music','effects','voices']){
  titleKey('enter');assert(!audioSettings()[name]);
  titleKey('enter');assert(audioSettings()[name]);titleKey('arrowdown');
}
titleKey('enter');titleKey('escape');titleKey('enter');assert(!menu.active);
function start(w){
  s.resetGame();s.setWave(w);s.goldStar.alive=false;
  Object.assign(s.player,{x:465,y:452});
  spawnWave(w);
}
function tick(n){for(let j=0;j<n;j++){s.incrementFrameCount();updateEnemies();}}
function hit(e,damage=50){
  s.pushBullet({owner:'player',damage,x:e.x,y:e.y,size:6,dx:0,dy:-10});
  checkBulletCollisions();
}
for(const [wave,item] of [[5,'gauntlet'],[7,'prism'],[8,'compass']]){
  start(wave);
  const ace=s.enemies.find(e=>e.ace);
  assert.equal(ace.ace.item,item);
  s.filterEnemies(e=>e===ace);
  if(wave===5){
    tick(75);assert(ace.telegraph);hit(ace);assert.equal(ace.health,ace.maxHealth-8);
    tick(80);assert(ace.braking);hit(ace);assert.equal(ace.health,ace.maxHealth-58);
  }else if(wave===7){
    tick(50);assert.equal(ace.echoes.length,2);
    hit(ace.echoes[0]);assert.equal(ace.health,ace.maxHealth);
    tick(88);assert.equal(ace.echoes.length,0);
  }else{
    tick(68);assert.equal(s.lightning.length,21);
    const gap=ace.gap;tick(86);assert.notEqual(ace.gap,gap);
  }
  hit(ace,10000);assert.equal(s.enemies.length,0);
}
start(10);
const d=s.diamonds[0];s.filterEnemies(e=>e.type==='battery');
tick(1);assert.equal(d.batteries.length,2);
hit(d,9999);assert.equal(d.health,d.maxHealth);
hit(d.batteries[0],300);tick(1);assert.equal(d.batteries.length,1);assert(!d.vulnerable);
hit(d.batteries[0],300);tick(1);
assert.equal(d.wreck.length,2);assert.equal(d.phase,'gather');
tick(175);assert.equal(d.phase,'aim');
hit(d,9999);assert.equal(d.health,d.maxHealth);
tick(56);assert(d.vulnerable);
s.enemies.length=0;hit(d,1000);assert.equal(s.diamonds.length,0);
tryAdvanceWave();assert(s.cinematic.playing);
for(let i=0;i<240;i++)renderCinematic(ctx,960,540);
assert.equal(s.wave,11);assert(!s.cinematic.playing);
console.log('PASS menu, three heirlooms, both Vesper batteries, shield, reactor and wave 12 handoff');
