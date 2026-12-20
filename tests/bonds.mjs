import assert from 'node:assert/strict';
import * as s from '../state.js';
import {pages} from '../story.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {updateEnemies} from '../enemies.js';
import {updateLightning,checkBulletCollisions} from '../collisions.js';
import {drawPair} from '../drawing/pair.js';

const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
function start(id){
  s.resetGame();s.setWave(id);spawnWave(id);
  for(const group of [s.run.pending,s.enemies,s.tanks,s.walkers,s.mechs,s.tunnels])group.length=0;
  tryAdvanceWave();s.run.panel=352;renderCinematic(c,960,540);
  Object.assign(s.player,{x:480,y:375,health:100000});
  return s.run.pair;
}
function tick(n){
  for(let i=0;i<n;i++){s.incrementFrameCount();updateLightning();updateEnemies();drawPair(c);}
}
function shoot(ai){
  s.pushBullet({owner:'player',damage:99999,x:ai.x,y:ai.y,size:6,dx:0,dy:-10});
  checkBulletCollisions();
}
const patterns=new Set();
for(const page of pages){
  for(const first of ['ai','pilot']){
    const pair=start(page.id),{ai,pilot}=pair;
    assert.equal(ai.bond,page.item);
    assert.equal(pilot.page,page);
    const startX=ai.x;
    tick(53);
    assert.notEqual(startX,ai.x);
    if(page.id===3){
      const shot=s.lightning.find(l=>l.wait>0);
      const x=shot.x;tick(7);assert.equal(shot.x,x);
    }
    const shots=[];
    for(let i=0;i<43;i++){
      tick(1);
      for(const l of s.lightning)if(l.bondColor&&!l.linked&&!shots.includes(l))shots.push(l);
    }
    assert(shots.length,page.name);
    if(first==='ai')patterns.add(JSON.stringify(shots.map(l=>[l.dx,l.dy])));
    assert(s.lightning.some(l=>l.linked),page.name);
    if(first==='ai'){
      shoot(ai);assert(ai.awakened&&ai.guard);assert.equal(ai.health,ai.maxHealth/2);
      shoot(ai);assert.equal(ai.health,ai.maxHealth/2);
      tick(30);shoot(ai);assert.equal(ai.health,0);
    }else{
      // Isolate partner behaviour from the phase gates tested in vesper.mjs.
      pilot.health=0;
    }
    tick(1);assert.equal(pair.solo,first==='ai'?pilot:ai);
    tryAdvanceWave();assert(!s.waveTransition&&!s.cinematic.playing&&!s.run.page);
    assert(!s.lightning.some(l=>l.bondColor&&l.wait>0));
    s.clearLightning();let fired=false;
    for(let j=0;j<146;j++){tick(1);fired ||= s.lightning.some(l=>l.bondColor&&!l.linked);}
    assert(fired,page.name);
    assert(!s.lightning.some(l=>l.linked));
    assert(s.lightning.every(l=>Number.isFinite(l.x+l.y+l.dx+l.dy)));
    if(first==='pilot'){
      assert(ai.x>=44&&ai.x<=916&&ai.y>=44&&ai.y<=496);
      shoot(ai);tick(31);shoot(ai);
    }else pilot.health=0;
    tick(1);assert(!s.run.pair);
    if(page.id===0){tryAdvanceWave();assert(s.waveTransition);}
  }
}
assert.equal(patterns.size,34);
console.log('PASS all 34 team attacks, AI hitboxes, awakening, delayed traps and both survivor paths');
