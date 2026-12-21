import {select} from '../campaign.js';
import {waves} from '../waves.js';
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
  for(const group of [s.enemies,s.tunnels,s.tanks,s.walkers,s.mechs,s.run.pending])group.length=0;
  tryAdvanceWave();assert(s.run.panel);
  while(s.cinematic.playing)renderCinematic(ctx,960,540);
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
  // Measure the original pilot pattern in isolation. Pair attacks are tested separately.
  s.run.pair=null;s.filterEnemies(e=>e===ace);
  if(wave===5){
    tick(75);assert(ace.telegraph);hit(ace);assert.equal(ace.health,ace.maxHealth-8);
    tick(80);assert(ace.braking);s.player.x=80;hit(ace);assert.equal(ace.health,ace.maxHealth-58);
  }else if(wave===7){
    tick(50);assert.equal(ace.echoes.length,2);
    hit(ace.echoes[0]);assert.equal(ace.health,ace.maxHealth);
    tick(88);assert.equal(ace.echoes.length,0);
  }else{
    tick(68);assert.equal(s.lightning.length,21);
    const gap=ace.gap;tick(86);assert.notEqual(ace.gap,gap);
  }
  for(const stage of [2,3]){
    const count=s.lightning.length;
    hit(ace,10000);assert.equal(ace.stage,stage);
    const hp=ace.health;hit(ace,10000);assert.equal(ace.health,hp);
    tick(47);assert.equal(s.lightning.length,count);
    tick(1);assert(!ace.shift&&s.lightning.length>count);
  }
  hit(ace,10000);assert.equal(s.enemies.length,0);
}
start(10);
const d=s.diamonds[0];s.run.pair=null;s.filterEnemies(e=>e.type==='battery');
tick(1);assert.equal(d.batteries.length,2);
hit(d,9999);assert.equal(d.health,d.maxHealth);
hit(d.batteries[0],300);tick(1);assert.equal(d.batteries.length,2);
hit(d.batteries[0],60);tick(1);assert.equal(d.batteries.length,1);assert(!d.vulnerable);
hit(d.batteries[0],360);tick(1);
assert.equal(d.wreck.length,2);assert.equal(d.phase,'gather');
tick(175);assert.equal(d.phase,'aim');
hit(d,9999);assert.equal(d.health,d.maxHealth);
tick(56);assert(d.vulnerable);
s.enemies.length=0;
for(const stage of [2,3]){
  hit(d,1000);assert.equal(d.stage,stage);assert(d.shift);
  tick(48);assert(!d.shift&&!d.vulnerable);
  tick(1);assert.equal(d.attachments.length,3+stage);
  const hp=d.health;hit(d,1000);assert.equal(d.health,hp);
  s.enemies.length=0;tick(1);assert(d.vulnerable);
}
hit(d,1000);assert.equal(s.diamonds.length,0);
tryAdvanceWave();assert(s.cinematic.playing);
for(let i=0;i<240;i++)renderCinematic(ctx,960,540);
assert.equal(s.run.page,'travel');select('enter');select('enter');assert.equal(s.wave,11);assert(!s.cinematic.playing);
console.log('PASS menu, three heirlooms, both Vesper batteries, shield, reactor and wave 12 handoff');

// Phase gates also apply to the later encounters and do not permanently
// lock a boss if several weapons hit the same frame.
for(const [w,wave] of waves.entries()){
  if(w<11||!wave.enemies.some(group=>/boss|core|diamond/.test(group.type)))continue;
  start(w);
  const bosses=[...s.enemies,...s.diamonds].filter(e=>e.stage);
  assert(bosses.length,'boss wave '+(w+1));
  for(const e of bosses){
    if(e.cores?.length){
      s.damageEnemy(e,100000);assert.equal(e.health,e.maxHealth);
      e.cores.length=0;
    }
    if(e.parts)for(const part of e.parts)part.health=0;
    for(const stage of [2,3]){
      if(e.type==='diamond')e.vulnerable=true;
      s.damageEnemy(e,100000);assert.equal(e.stage,stage);
      const hp=e.health;
      s.damageEnemy(e,100000);assert.equal(e.health,hp);
      tick(48);assert(!e.shift);assert(Number.isFinite(e.x+e.y));
    }
    if(e.type==='diamond')e.vulnerable=true;
    s.damageEnemy(e,100000);assert.equal(e.health,0);
  }
}
console.log('PASS late boss phase gates, protected cores and final defeat');
