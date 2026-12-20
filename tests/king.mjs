import assert from 'node:assert/strict';
import * as s from '../state.js';
import {pages} from '../story.js';
import {discipleTurn} from '../bonds.js';
import {spawnWave} from '../waveManager.js';
import {sidestep,kingTurn} from '../king.js';
import {applyPlayerDamage} from '../collisions.js';
import {updateBullets} from '../updates.js';

s.setCanvas({width:960,height:540});
for(const page of pages){
  s.resetGame();s.setWave(page.id);spawnWave(page.id);
  for(const e of s.enemies)assert.equal(e.mentor,page);
  if(!page.id)continue;
  const student={x:100,y:120,mentor:page,lesson:1};
  discipleTurn(student);
  assert(s.lightning.length&&s.lightning.every(l=>l.damage===6&&l.wait>=18&&Number.isFinite(l.x+l.y+l.dx+l.dy)),page.name);
}
s.resetGame();
const pilot={x:480,y:200,health:300},ai={x:250,y:320,health:240};
const pair=s.run.pair={page:pages[0],pilot,ai,clock:0};
Object.assign(s.player,{x:480,y:320,health:100,invulnerable:false,boosting:false,shieldActive:false});
const bullet={owner:'player',x:480,y:290,dx:0,dy:-10};
s.pushBullet(bullet);updateBullets();assert.equal(bullet.y,285.2);
for(const e of [pilot,ai]){
  Object.assign(bullet,{x:e.x,y:e.y+80});
  const x=e.x;assert(sidestep(e));assert.notEqual(e.x,x);
  for(let j=0;j<7;j++)sidestep(e);
  assert(!sidestep(e));
}
s.clearBullets();
let rams=0;
function advance(n){
  for(let i=0;i<n;i++){
    pair.clock++;
    kingTurn(pair,(d,guaranteed)=>{
      if(guaranteed)applyPlayerDamage(d,true);
      else if(d===28){assert(ai.ramming);rams++;}
    });
  }
}
advance(251);assert(rams>0);assert(!pair.zen);
s.clearLightning();advance(72);
assert(pair.zen&&pilot.x===ai.x&&pilot.y===ai.y);
assert.equal(s.lightning.filter(l=>l.linked).length,56);
advance(157);assert.equal(pair.check,60);
Object.assign(s.player,{x:50,y:200,boosting:true,shieldActive:true,shieldHealth:5});
advance(60);assert.equal(s.player.health,93);assert.equal(pair.fury,0);
assert.equal(s.player.shieldHealth,0);
console.log('PASS 33 disciple volleys, chess dodges, shot slowdown, ram, Zen and shielded Checkmate');
