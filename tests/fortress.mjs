import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,specialtyTick} from '../specialty.js';
import {friendsTurn,fateTurn,finishFate} from '../lunar.js';
import {pages} from '../story.js';
import {deployPilot} from '../pilots.js';
import {armEncounter} from '../command.js';
import {deployPair} from '../bonds.js';
import {updateEnemies} from '../enemies.js';
import {updateGoldStar} from '../goldstar.js';
import {updatePlayerMovement,handleShooting,updateBullets,updateExplosions} from '../updates.js';
import {checkBulletCollisions,updateLightning} from '../collisions.js';
import {muster,tactics} from '../ranks.js';

s.setCanvas({width:960,height:540});
function fight(id,x,early){
  s.resetGame();s.setWave(2);s.setWaveTransition(false);s.cinematic.playing=false;
  const r=s.run,p=s.player,page=pages[2];
  specialtyItems()[id].install();
  if(id===4)r.kit.types=[1,2];
  Object.assign(r,{level:5,chapter:page,deployed:!early});
  if(early)friendsTurn();
  else{
    Object.assign(deployPilot(page),{page,pilot:page.name,bond:page.item});
    armEncounter();deployPair(s.enemies[0]);
  }
  Object.assign(p,{x,y:440,invulnerable:false,boostMeter:100});
  Object.assign(s.goldStar,{x:x+30,y:440,alive:true,health:200});
  s.setShootCooldown(0);
  let revived=false;
  for(let t=1;t<=7200;t++){
    // Isolate damage throughput from steering and survival.
    Object.assign(p,{x,y:440,health:p.maxHealth});
    s.incrementFrameCount();
    r.ranked=muster();tactics(r.ranked);
    updatePlayerMovement();specialtyTick();
    if(!s.enteringBattle())handleShooting();
    updateBullets();updateLightning();updateExplosions();
    if(!(r.empUntil>s.frameCount))updateGoldStar();
    updateEnemies();checkBulletCollisions();
    if(early)friendsTurn();
    else{
      fateTurn();
      if(r.pair?.fate){finishFate(r.pair);revived=true;}
    }
    if(r.trio?.done&&!r.pair){
      assert(early||revived);assert(r.guard);
      return t;
    }
  }
  return Infinity;
}
for(const early of [true,false])for(const id of [1,4])for(const x of [480,240,720]){
  const frames=fight(id,x,early);
  console.log(early?'LAM':'H + Pin + LAM',id,x,frames);
  assert(Number.isFinite(frames),'Auto-fire stalled for 120 seconds');
}
console.log('PASS lunar damage checks with Energy and Shield/Repair Commander in Hold');
