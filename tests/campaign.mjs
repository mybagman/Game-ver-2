// Run with node tests/campaign.mjs
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {waves} from '../waves.js';
import {select,dock,launch,dockPointer} from '../campaign.js';
import {titleKey,startOpeningCinematic,renderOpeningCinematic,isOpeningCinematicComplete} from '../openingCinematic.js';
import {updateEnemies} from '../enemies.js';
import {checkBulletCollisions} from '../collisions.js';
const dummy=new Proxy(()=>dummy,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:dummy});
s.setCanvas({width:960,height:540});
s.setCtx(dummy);
const p=s.player;
startOpeningCinematic();titleKey('enter');
let ticks=0;
while(!isOpeningCinematicComplete() && ticks++<2700)renderOpeningCinematic(dummy,960,540);
assert.equal(ticks,2400);
s.resetGame();
spawnWave(0);
const visited=new Set();
let victory=false,shops=0,routes=0,cabins=0;
for(let i=0;i<250000&&!victory;i++){
  const r=s.run;
  visited.add(s.wave);
  if(r.page){
    dock(dummy,960,540);
    if(r.page==='travel'){
      if(r.travel.tick===1){
        cabins++;r.travel.tick=100;dock(dummy,960,540);
        if(r.cleared%3===0){select('u');continue;}
      }
      select('enter');continue;
    }
    if(r.page==='dock'){
      shops++;
      if(shops===1){select('3');select('enter');assert.equal(r.escorts,1);}
      select('l');
    }else{assert.equal(r.page,'route');routes++;select(routes%2?'2':'1');select('enter');}
    continue;
  }
  if(s.cinematic.playing){renderCinematic(dummy,960,540);continue;}
  if(s.wave===3)assert(s.miniDrones.length>=1);
  // Simulate immediate kills to verify pending spawns block premature clears.
  for(const group of [s.enemies,s.diamonds,s.tunnels,s.tanks,s.walkers,s.mechs])group.length=0;
  s.incrementFrameCount();
  victory=tryAdvanceWave()===true;
  if(r.pending.length)assert(!s.waveTransition);
}
assert(victory);assert.equal(visited.size,waves.length);
assert.equal(cabins,33);assert.equal(shops,11);assert.equal(routes,5);
s.resetGame();assert.equal(s.run.cash,0);assert.equal(p.maxHealth,100);
s.setWave(2);tryAdvanceWave();assert.equal(s.run.page,'dock');
s.run.cash=0;select('enter');assert.equal(s.goldStarAura.level,0);
s.canvas.getBoundingClientRect=()=>({left:0,top:0,width:1000,height:620});
dockPointer({clientX:420,clientY:110},false);assert.equal(s.run.cursor,2);
dockPointer({clientX:99,clientY:110},false);assert.equal(s.run.cursor,0);
s.run.cash=10000;
const ranks=()=>[s.goldStarAura.level,s.run.slow,s.run.heal,s.run.escorts,s.goldStar.blueCannonLevel,
  s.goldStar.redPunchLevel,s.goldStar.railGunLevel,p.reflectorLevel,s.run.fusion];
select('3');for(let i=0;i<3;i++)select('enter');
const cash=s.run.cash;select('enter');assert.equal(s.run.cash,cash);
s.goldStar.alive=false;s.goldStar.respawnTimer=299;
(await import('../goldstar.js')).updateGoldStar();
assert(s.goldStar.alive);assert.deepEqual(ranks(),[0,0,0,3,1,0,0,0,0]);
select('l');s.setWave(3);launch();assert.equal(s.miniDrones.length,3);
s.resetGame();s.setWave(15);spawnWave(15);
assert.equal(s.run.objective.hp,100);
s.enemies[0].x=480;s.enemies[0].y=270;tryAdvanceWave();
assert(s.run.objective.hp<100);
s.resetGame();s.setWave(waves.length-1);spawnWave(s.wave);
s.enemies.length=0;s.run.pending=[];tryAdvanceWave();
while(s.cinematic.playing)renderCinematic(dummy,960,540);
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
console.log('PASS intro, all waves, dock, routes, ranks, shop, reset, relay, final boss');

// Every legacy pickup awards salvage only, including when collected in clusters.
const {updateGoldStar}=await import('../goldstar.js');
const {spawnPowerUp}=await import('../utils.js');
s.resetGame();
Object.assign(s.goldStar,{x:220,y:200,health:100});
Object.assign(p,{x:240,y:200,health:40,boostMeter:50});
for(const type of ['health','reflect','boost','salvage'])spawnPowerUp(220,200,type);
for(let i=0;i<=s.GOLD_STAR_PICKUP_FRAMES;i++)updateGoldStar();
assert.deepEqual([p.health,p.shieldHealth,p.boostMeter,s.run.cash],[40,0,50,12]);
assert.equal(s.powerUps.length,0);
assert.deepEqual([s.goldStar.redPunchLevel,s.goldStar.blueCannonLevel,s.goldStar.railGunLevel,p.reflectorLevel],[0,1,0,0]);
const sync=await import('../voltron.js');
const {updateGoldStarAura}=await import('../aura.js');
const {handleShooting}=await import('../updates.js');
const {updateLightning}=await import('../collisions.js');
p.boostMeter=100;assert(!sync.activateVoltron());
for(const type of ['overdrive','freeze','drone'])spawnPowerUp(s.goldStar.x,s.goldStar.y,type);
for(let i=0;i<=s.GOLD_STAR_PICKUP_FRAMES;i++)updateGoldStar();
assert.equal(s.miniDrones.length,0);assert.equal(s.run.cash,21);
assert.deepEqual(ranks(),[0,0,0,0,1,0,0,0,0]);
assert.deepEqual([p.shieldHealth,p.maxShieldHealth,p.maxHealth,p.dashLevel,p.megaCannonLevel],[0,0,100,0,0]);
Object.assign(s.goldStar,{x:220,y:200});
updateGoldStarAura();s.keys.arrowup=true;handleShooting();assert.equal(s.bullets.length,1);
s.pushLightning({x:220,y:110,dx:10,dy:0});updateLightning();assert.equal(s.lightning[0].x,230);
s.setWave(2);tryAdvanceWave();s.run.cash=1000;
for(const k of ['3','3','3','3','3']){select(k);select('enter');}
assert.equal(s.run.fusion,0);
select('g');select('arrowleft');select('enter');assert.equal(s.run.fusion,1);
p.maxBoostMeter=p.boostMeter=100; // Isolate base fusion duration from the meter upgrade.
select('l');s.setWaveTransition(false);
p.x=600;assert(!sync.activateVoltron());p.x=240;p.boostMeter=49;assert(!sync.activateVoltron());
p.boostMeter=100;assert(sync.activateVoltron());
for(let i=0;i<132;i++)sync.fusionFrame(dummy,960,540);
assert(p.voltronMode);assert.equal(s.lightning.length,0);
s.setShootCooldown(0);s.keys.arrowup=true;handleShooting();assert.equal(s.bullets.filter(b=>b.homing).length,5);
for(let i=0;i<360;i++)sync.updateVoltron();
assert(!p.voltronMode);assert.equal(s.run.cooldown,2700);
s.resetGame();assert.deepEqual(ranks(),[0,0,0,0,1,0,0,0,0]);
Object.assign(s.goldStar,{x:220,y:200});
Object.assign(p,{x:240,y:200,health:40});s.run.heal=3;
for(let i=0;i<61;i++)updateGoldStarAura();assert.equal(p.health,43);
s.keys.arrowup=true;
let previous=0;
for(let rank=0;rank<=5;rank++){
  s.goldStarAura.level=rank;updateGoldStarAura();s.bullets.length=0;s.setShootCooldown(0);
  // Measure long enough to resolve a 2% increase despite fractional cooldowns.
  for(let i=0;i<1200;i++)handleShooting();
  const total=s.bullets.reduce((sum,b)=>sum+b.damage,0);
  assert(total>previous,'Firepower '+rank);previous=total;
}
p.x=600;updateGoldStarAura();s.bullets.length=0;s.setShootCooldown(0);handleShooting();assert.equal(s.bullets.length,1);
console.log('PASS pickups, fusion, cooldown, repair, slowing, proximity and increasing firepower');

s.resetGame();s.setWave(2);tryAdvanceWave();s.run.cash=115;s.run.cleared=4;
for(const key of ['1','2','2','1']){select(key);dock(dummy,960,540);select('enter');}
assert.equal(s.run.cash,0);assert.equal(s.run.pulseGuard,1);
assert.deepEqual(ranks(),[0,1,0,0,1,0,0,0,0]);
select('l');s.setWaveTransition(false);s.goldStar.alive=false;
updateGoldStarAura();s.keys.arrowup=true;handleShooting();
assert.equal(s.bullets.length,2);assert(s.bullets.some(b=>b.rear&&b.dy>0));
assert.equal(s.bullets.find(b=>!b.rear).damage,12);
s.pushBullet({owner:'player',drone:true,damage:8});assert.equal(s.bullets.at(-1).damage,8);
s.resetGame();s.setWave(2);tryAdvanceWave();s.run.cash=70;
for(const key of ['2','2']){select(key);select('enter');}
assert.equal(s.run.cash,0);assert.equal(p.maxShieldHealth,15);assert.equal(p.health,125);
select('l');s.setWaveTransition(false);
p.invulnerable=false;(await import('../collisions.js')).applyPlayerDamage(20);
assert.equal(p.shieldHealth,0);assert.equal(p.health,120);
s.setWave(3);launch();assert.equal(p.shieldHealth,15);
s.resetGame();Object.assign(p,{x:500,y:200});Object.assign(s.goldStar,{x:200,y:200});
spawnPowerUp(200,200,'drone');s.run.guard=true;
for(let i=0;i<80;i++)updateGoldStar();
assert.equal(s.run.cash,0);assert(Math.abs(s.goldStar.x-p.x)<45);
s.run.guard=false;
for(let i=0;i<160;i++)updateGoldStar();
assert.equal(s.run.cash,3);
s.run.slow=2;updateGoldStarAura();
const x=s.goldStar.x;
s.pushLightning({x,y:s.goldStar.y-90,dx:10,dy:0});updateLightning();
assert.equal(s.lightning[0].x,x+7.6);
console.log('PASS salvage only, ship independence, shield overflow, rear guns, guard, scout and purchased slow');
