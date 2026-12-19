// Run with node tests/campaign.mjs
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {waves} from '../waves.js';
import {select,dock,launch} from '../campaign.js';
import {startOpeningCinematic,renderOpeningCinematic,isOpeningCinematicComplete} from '../openingCinematic.js';
import {updateEnemies} from '../enemies.js';
import {checkBulletCollisions} from '../collisions.js';
const dummy=new Proxy(()=>dummy,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:dummy});
s.setCanvas({width:960,height:540});
s.setCtx(dummy);
const p=s.player;
startOpeningCinematic();
let ticks=0;
while(!isOpeningCinematicComplete() && ticks++<2000)renderOpeningCinematic(dummy,960,540);
assert.equal(ticks,1335);
s.resetGame();
spawnWave(0);
const visited=new Set();
let victory=false,shops=0,routes=0;
for(let i=0;i<50000&&!victory;i++){
  const r=s.run;
  visited.add(s.wave);
  if(r.page){
    dock(dummy,960,540);
    if(r.page==='shop'){shops++;select('enter');}
    else if(r.page==='route'){routes++;select(routes%2?'2':'1');}
    else if(r.page==='role')select('4');
    else{
      assert.equal(new Set(r.options).size,3);
      if(!shops){
        const before=r.cash;
        select('r');assert.equal(r.cash,before-20);
      }
      select('1');
    }
    continue;
  }
  if(s.cinematic.playing){renderCinematic(dummy,960,540);continue;}
  if(s.wave===3)assert(s.miniDrones.length>=2);
  // Simulate immediate kills to verify pending spawns block premature clears.
  for(const group of [s.enemies,s.diamonds,s.tunnels,s.tanks,s.walkers,s.mechs])group.length=0;
  s.incrementFrameCount();
  victory=tryAdvanceWave()===true;
  if(r.pending.length)assert(!s.waveTransition);
}
assert(victory);assert.equal(visited.size,waves.length);
assert.equal(shops,11);assert.equal(routes,5);assert.equal(s.run.build.length,11);
assert.equal(s.run.role,'Drone escort');
s.resetGame();assert.equal(s.run.cash,0);assert.equal(s.run.role,null);
assert.equal(s.run.build.length,0);assert.equal(p.maxHealth,100);
for(let i=1;i<=5;i++){
  s.resetGame();s.setWave(2);tryAdvanceWave();assert.equal(s.run.page,'role');
  select(String(i));assert(s.run.role);select('1');assert.equal(s.run.page,'shop');
  s.run.cash=0;select('3');assert.equal(p.lives,3);
  s.run.cash=90;select('3');assert.equal(p.lives,4);assert.equal(s.run.cash,0);
  select('enter');s.setWave(3);launch();
  if(i===1)assert(s.goldStar.redPunchLevel);
  if(i===2)assert(s.goldStar.blueCannonLevel);
  if(i===3)assert(p.shieldHealth>0);
  if(i===4)assert(s.miniDrones.length>=2);
  if(i===5)assert(p.voltronBoostDrainRate<.3);
}
s.resetGame();s.setWave(15);spawnWave(15);
assert.equal(s.run.objective.hp,100);
s.enemies[0].x=480;s.enemies[0].y=270;tryAdvanceWave();
assert(s.run.objective.hp<100);
s.resetGame();s.setWave(waves.length-1);spawnWave(s.wave);
s.enemies.length=0;
const core=s.diamonds.at(-1);
for(let i=0;i<120;i++)updateEnemies();
assert(s.diamonds.every(d=>Number.isFinite(d.x)&&Number.isFinite(d.y)));
function hit(target){
  s.pushBullet({x:target.x,y:target.y,owner:'player',damage:10,size:6});
  checkBulletCollisions();
}
hit(core);
const first=core.maxHealth-core.health;
for(const part of core.parts) {
  part.health=1;hit(part);assert(part.health<=0);
}
const before=core.health;hit(core);assert(before-core.health>first*3);
console.log('PASS intro, all waves, dock, routes, roles, shop, reset, relay, final boss');

// Pickup clusters restore consumables, never selecting a loadout for the player.
const {updateGoldStar}=await import('../goldstar.js');
const {spawnPowerUp}=await import('../utils.js');
s.resetGame();
Object.assign(s.goldStar,{x:220,y:200,health:100});
Object.assign(p,{x:240,y:200,health:40,boostMeter:50});
for(const type of ['health','reflect','boost','salvage'])spawnPowerUp(220,200,type);
for(let i=0;i<=s.GOLD_STAR_PICKUP_FRAMES;i++)updateGoldStar();
assert.deepEqual([p.health,p.shieldHealth,p.boostMeter,s.run.cash],[65,25,85,5]);
assert.equal(s.powerUps.length,0);
assert.deepEqual([s.goldStar.redPunchLevel,s.goldStar.blueCannonLevel,s.goldStar.railGunLevel,p.reflectorLevel],[0,1,0,0]);
s.setWave(2);tryAdvanceWave();select('3');
assert(s.run.options[2][0].startsWith('Mask'));
select('3');select('enter');
assert.equal(s.goldStar.redPunchLevel+s.goldStar.blueCannonLevel+s.goldStar.railGunLevel+p.reflectorLevel,2);
const sync=await import('../voltron.js');
p.boostMeter=100;assert(sync.activateVoltron());
for(let i=0;i<400;i++)sync.updateVoltron();
assert(!p.voltronMode);assert.equal(s.goldStarAura.level,1);
console.log('PASS supplies, chosen mask upgrade, sync and retained link');
