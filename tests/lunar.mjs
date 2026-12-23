import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {select} from '../campaign.js';
import {updatePlayerMovement,updateBullets} from '../updates.js';
import {updateEnemies} from '../enemies.js';
import {beginLoss} from '../drawing/loss.js';
import {applyPlayerDamage,checkBulletCollisions} from '../collisions.js';
import {bankDrops} from '../goldstar.js';
import {muster,tactics,deflect,salvage,fleetLevel} from '../ranks.js';
import {wind,denial,pinTurn} from '../lunar.js';
import {friendsIntro,moonSignals} from '../drawing/lunar.js';
import {beginDefeat,defeatFrame,watchCommand} from '../drawing/defeat.js';
const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
s.resetGame();s.setWave(2);tryAdvanceWave();s.run.cash=1000;
select('enter');assert.equal(s.run.level,2);
select('enter');assert.equal(s.run.level,3);
select('arrowright');select('enter');assert.equal(s.run.level,3);
const levels=[1,2,4,8,13,20];
assert.deepEqual(levels.map(fleetLevel),[1,2,3,4,5,6]);
let hp=0;
for(const level of levels){
  s.resetGame();s.run.level=level;s.run.chapter={id:2};
  Object.assign(s.player,{x:400,y:320,vx:1,vy:0});
  const e={x:400,y:200,health:40,size:30,type:'triangle',serial:1};
  s.enemies.push(e);const units=s.run.ranked=muster();
  assert(e.health>hp);hp=e.health;
  muster();assert.equal(e.health,hp);
  for(let i=0;i<320;i++)tactics(units);
  assert.equal(deflect({x:400,y:222},60),level>1);
  assert.equal(s.lightning.length>0,level>1);
  s.pushBullet({x:e.x,y:e.y,owner:'player',damage:1000,dx:0,dy:-10});
  checkBulletCollisions();assert(!s.enemies.includes(e));
  salvage(units);salvage(units);assert.equal(s.powerUps.filter(p=>p.type==="salvage").length,1);
  const value=s.powerUps.find(p=>p.type==='salvage').value;
  s.run.guard=true;s.goldStar.alive=false;
  Object.assign(s.player,{x:e.x,y:e.y});bankDrops();assert.equal(s.run.cash,value);
  assert.equal(s.powerUps.length,0);
}
console.log('PASS permanent purchases, rank thresholds, defence, volleys and one pickup per kill');
s.resetGame();s.setWave(2);spawnWave(2);
Object.assign(s.player,{x:480,y:420,health:9999});
s.keys.d=true;updatePlayerMovement();s.keys.d=false;
const v=s.player.vx;updatePlayerMovement();
assert(v>0&&v<s.player.speed&&s.player.vx>0&&s.player.vx<v);
for(let i=1;i<1800;i++){
  assert(wind(i)>=0&&wind(i)<.005);
  assert(Math.abs(wind(i)-wind(i-1))<.00006);
}
const step=n=>{while(n--){s.incrementFrameCount();tryAdvanceWave();}};
for(let i=0;i<2400&&!s.run.trio;i++){s.enemies.length=0;step(1);}
const g=s.run.trio,frame=s.frameCount;
assert(g&&g.intro);while(g.intro)friendsIntro(c,960,540,g);
assert.equal(s.frameCount,frame);
const [l,a,m]=g.ships;
assert.deepEqual(g.ships.map(e=>e.pilot),['L','A','M']);
const pending=s.run.pending.length;
l.health-=35;step(95);moonSignals(c);
assert.equal(g.repair,l);assert(s.lightning.some(b=>b.water===20));
assert.equal(s.run.pending.length,pending);
globalThis.document={createElement:()=>({getContext:()=>c})};
const watched=watchCommand();
for(const e of g.ships)e.health=0;
assert(beginDefeat(watched));
for(const e of g.ships){
  const shot=s.run.defeat.queue[0];assert.equal(shot.line,e.last);
  for(const t of [0,43,shot.blast+61]){shot.tick=t;defeatFrame(c,960,540);}
}
s.enemies.length=0;step(1);assert(g.done&&s.run.pending.length<pending);
s.run.pending=[];s.enemies.length=0;tryAdvanceWave();
s.run.panel=352;renderCinematic(c,960,540);
const pair=s.run.pair;
assert.equal(pair.pilot.pilot,'H');assert.equal(pair.ai.pilot,'Pin');
for(let i=0;i<72;i++){s.incrementFrameCount();updateEnemies();}
assert.equal(pair.drones.length,4);
assert(pair.threads.active);
const tip=pair.threads.tips[1],ai=pair.ai,d=Math.hypot(tip.x-ai.x,tip.y-ai.y);
assert.equal(denial({x:ai.x+(tip.x-ai.x)*52/d,y:ai.y+(tip.y-ai.y)*52/d,damage:70}),0);
assert.equal(pair.threads.hp,0);
for(let i=0;i<60;i++){s.incrementFrameCount();updateEnemies();}
const p=pair.pilot;
assert(p.denial&&pair.cosmic);
const b={x:p.x,y:p.y+100,dx:0,dy:-10,owner:'player'};
s.pushBullet(b);updateBullets();assert(b.dx!==0&&b.y>p.y+91);
const r=pair.cosmic;let damage=0;
s.player.x=r.x+r.k*s.player.y;
for(let i=0;i<46;i++){pair.clock++;pinTurn(pair,n=>damage+=n);}
assert.equal(damage,16);
ai.health=0;updateEnemies();assert(!pair.threads&&pair.drones.every(d=>d.health>0&&d.ward===p));
console.log('PASS lunar drift, continuous vortex, friends, repairs, water shots, H and Pin, breakable threads and ray damage');

// Simulate full formation cycles and hit both combo targets while stationary.
const {friendsTurn,drift}=await import('../lunar.js');
s.resetGame();s.setWave(2);spawnWave(2);s.enemies.length=0;
friendsTurn();
const squad=s.run.trio;
const [leader,alan,mechanic]=squad.ships;
assert.equal(squad.drones.length,2);assert(squad.boost);
const escort=squad.drones[0];
assert.equal(escort.ward,leader);
s.damageEnemy(leader,8);assert.equal(leader.health,leader.maxHealth);
assert.equal(escort.screen,12);
escort.health=0;s.damageEnemy(leader,7);assert.equal(leader.health,leader.maxHealth-7);
escort.health=24;
const fly=n=>{while(n--){s.incrementFrameCount();friendsTurn();}};
fly(93);
s.pushBullet({x:alan.x,y:alan.y+90,dx:0,dy:-9,damage:10});
fly(1);assert(alan.dodge>0);
fly(300);
assert(squad.link&&squad.drones.length===4);
fly(100);assert(squad.army.x>0&&!s.enemies.includes(squad.army));
moonSignals(c);fly(80);assert(squad.army.gone);
const barrage=s.lightning.filter(b=>b.airstrike);
assert.equal(barrage.length,9);
assert(barrage[8].destination.x-barrage[0].destination.x>750);
const {advanceShell}=await import('../goody.js');
for(const b of barrage)while(advanceShell(b,1)){}
assert.equal(s.lightning.filter(b=>b.scatter).length,54);
assert(s.lightning.some(b=>b.water===20&&b.damage===18));
moonSignals(c);
leader.health=0;fly(1);assert(!squad.link&&squad.rebuild);
mechanic.health-=24;fly(1);assert(!squad.rebuild);
fly(297);assert(!squad.ships[0].health);fly(3);const rebuilt=squad.ships[0];
assert(rebuilt!==leader&&rebuilt.rebuilt&&rebuilt.paid&&rebuilt.health>0);
for(let i=2;i<=3;i++){
  squad.ships[0].health=0;fly(239);assert(squad.rebuild);
  fly(1);assert.equal(squad.ships[0].rebuilds,i);
}
squad.ships[0].health=0;fly(150);assert(!squad.rebuild);
alan.health=mechanic.health=0;fly(1);assert(squad.done&&!s.enemies.some(e=>e.woven||e===squad.army));
s.enemies.length=0;s.run.pending=[];tryAdvanceWave();
s.run.panel=352;renderCinematic(c,960,540);
const boss=s.run.pair;
assert(boss.drones.length===4&&boss.drones.every(e=>e.role==='shield'));
Object.assign(s.player,{x:480,y:430,boostMeter:90,invulnerable:false,boosting:false,dashing:false,ramMode:false});
assert.equal(boss.drones.filter(d=>d.ward===boss.ai).length,2);
const hits=[];
function until(t){
  while(boss.clock<t){
    s.incrementFrameCount();boss.clock++;pinTurn(boss,n=>hits.push(n));
    assert(boss.drones.length<=4&&boss.drones.every(e=>e.role==='shield'));
  }
}
until(95);assert.equal(boss.pull,240);moonSignals(c);
const y=s.player.y;s.run.glideX=s.run.glideY=s.player.vx=s.player.vy=0;
drift(s.player,s.player.x,y);assert(s.player.y<y);assert.equal(boss.pull,239);
assert(Math.abs(s.player.y-y)<2);
s.player.dashing=true;drift(s.player,s.player.x,s.player.y);assert(!boss.pull);s.player.dashing=false;
until(188);assert(boss.net.lines.length===48&&boss.wall.points.length===17);assert(boss.wall&&boss.net&&boss.drones.every(d=>d.screen===38));moonSignals(c);
assert.equal(denial({...boss.wall.a,damage:90}),0);assert.equal(boss.wall.hp,0);
assert.equal(denial({...boss.ai,damage:40}),0);assert.equal(boss.reinforce,0);
until(242);assert(boss.net.radius>105&&boss.snare===96);moonSignals(c);assert.equal(hits.filter(n=>n===20).length,1);
boss.drones[0].health=0;until(244);assert.equal(boss.drones.length,3);
until(270);assert.equal(boss.drones.length,4);
until(355);assert.equal(s.player.boostMeter,40);assert.equal(s.run.empUntil,s.frameCount+180);
assert.equal(s.goldStarAura.active,false);moonSignals(c);
until(535);assert.equal(s.run.empUntil,s.frameCount);
until(575);assert(boss.combo);s.player.x=50;until(620);assert(!boss.pull);
until(840);assert(boss.combo.emp);boss.pilot.health=0;until(890);
assert(!boss.combo&&!boss.drones.length&&s.player.boostMeter===40);
console.log('PASS army support, evasion, amplification, interrupted rebuild, shield limit, wall, net, tether and EMP');

s.resetGame();s.setWave(2);spawnWave(2);
s.run.progress=1;s.run.glideX=4;s.run.glideY=0;
Object.assign(s.player,{x:480,y:260,vx:0,vy:0});
for(let i=0;i<30;i++){
  s.player.vx=s.player.vy=0;
  drift(s.player,s.player.x,s.player.y);
}
assert(s.player.x>560&&s.player.vx>1.8);
s.run.trio={tick:153};s.run.glideX=0;
s.player.vx=s.player.vy=0;drift(s.player,480,60);assert(s.player.vx>1.4);
drift(s.player,480,480);assert(s.player.vx< -1.4);
drift(s.player,850,270);assert(s.player.vy>.8);
drift(s.player,110,270);assert(s.player.vy<-.8);
s.run.glideX=s.player.vx=s.player.vy=0;drift(s.player,930,60);assert(s.player.vx<.7);
console.log('PASS airstrike, projected shields, support fire, cislunar inertia and edge damping');

s.resetGame();s.setWave(2);spawnWave(2);s.enemies.length=0;
friendsTurn();
const team=s.run.trio;
fly(271);
assert.deepEqual(team.drones.map(d=>d.role),['shield','shield','gun','repair']);
assert(s.lightning.some(b=>b.destination&&!b.airstrike));
const gun=team.drones[2];
gun.health=2;fly(43);assert(gun.health>2);
gun.health=0;s.filterEnemies(e=>e!==gun);
fly(700);
assert(team.drones.length===4&&team.drones.some(e=>e.role==='gun'&&e!==gun));
assert.equal(s.lightning.filter(b=>b.airstrike).length,18);
team.ships[0].health=0;team.ships[2].health=0;fly(1);
assert.equal(team.drones.length,0);
fly(630);assert.equal(s.lightning.filter(b=>b.airstrike).length,18);
team.ships[1].health=0;fly(1);
assert.match(s.run.radio,/fortress of solitude/);
console.log('PASS repeat flyovers, drone roles, replacements and mid-stage cleanup');

const {fateFrame}=await import('../drawing/lunar.js');
for(const echo of [false,true]){
  s.resetGame();s.setWave(2);spawnWave(2);s.run.pending=[];s.enemies.length=0;
  tryAdvanceWave();s.run.panel=352;renderCinematic(c,960,540);
  const pair=s.run.pair,{pilot,ai}=pair;
  if(echo){ai.health=0;updateEnemies();assert.match(s.run.radio,/not over yet/);}
  s.damageEnemy(pilot,pilot.maxHealth);
  assert.equal(pilot.stage,2);
  while(pilot.shift)updateEnemies();
  pilot.health=pilot.maxHealth*.5+1;tryAdvanceWave();assert(!pair.fate);
  s.damageEnemy(pilot,1);tryAdvanceWave();
  assert(pair.fate&&pair.fate.echo===echo);
  const time=s.frameCount;
  for(let t=0;t<=467;t++)fateFrame(c,960,540,pair);
  assert.equal(time,s.frameCount);assert(!pair.fate&&pair.rewound);
  assert.equal(ai.health===0,echo);
  const restored=s.run.trio;
  assert.deepEqual(restored.ships.map(e=>e.pilot),['L','A','M']);
  assert(restored.ships.every(e=>e.health>0&&s.enemies.includes(e)&&e.rebuilt));
  const wards=new Set();
  for(let t=0;t<330;t++){
    s.incrementFrameCount();updateEnemies();tryAdvanceWave();
    for(const d of pair.drones)wards.add(d.ward);
    if(t===45){
      assert.equal(pair.spiral.pilots.length,4);moonSignals(c);
      const hp=pilot.health;s.damageEnemy(pilot,30);
      assert.equal(pair.spiral.shield,130);assert.equal(hp,pilot.health);
    }
    if(t===195){
      const pulses=s.lightning.filter(b=>b.spiral);
      assert.equal(pulses.length,36);assert.equal(new Set(pulses.map(b=>b.hits)).size,3);
    }
  }
  for(const e of [pilot,...restored.ships,...(echo?[]:[ai])])assert(wards.has(e));
  assert(!pair.spiral);
  assert(!pair.fate&&restored===s.run.trio&&restored.tick===330);
  assert.equal(restored.drones.length,4);
  assert.equal(pair.drones.length,4);
  if(!echo){
    globalThis.document={createElement:()=>({getContext:()=>c})};
    Object.assign(s.player,{lives:3,health:100,invulnerable:false,boosting:false,shieldActive:false});
    for(let i=1;i<=3;i++){
      beginLoss();beginLoss();
      assert.equal(restored.losses,i);assert.equal(!!restored.assist,i===3);
      s.run.loss=null;s.player.health=100;
    }
    assert.equal(s.player.lives,0);
    applyPlayerDamage(20);assert.equal(s.player.health,87);
    pair.clock=1800;updateEnemies();tryAdvanceWave();
    assert(!pair.spiral&&!restored.drones.length&&!pair.drones.length);
    assert(!s.enemies.some(e=>e.woven));
  }
  pilot.health=ai.health=0;updateEnemies();tryAdvanceWave();
  assert(!s.run.pair&&restored.drones.every(d=>s.enemies.includes(d)));
  for(const e of restored.ships)e.health=0;
  updateEnemies();tryAdvanceWave();
  assert(restored.done&&!s.enemies.some(d=>d.woven));
}
spawnWave(3);assert(!s.run.trio);
console.log('PASS halfway scene, Pin echo, restored pilots, independent drone fleets and final cleanup');
