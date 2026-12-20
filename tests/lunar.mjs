import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {select} from '../campaign.js';
import {updatePlayerMovement,updateBullets} from '../updates.js';
import {updateEnemies} from '../enemies.js';
import {checkBulletCollisions} from '../collisions.js';
import {bankDrops} from '../goldstar.js';
import {muster,tactics,deflect,salvage,fleetLevel} from '../ranks.js';
import {wind,denial,pinTurn} from '../lunar.js';
import {friendsIntro,moonSignals} from '../drawing/lunar.js';
import {beginDefeat,defeatFrame,watchCommand} from '../drawing/defeat.js';
const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
s.resetGame();s.setWave(2);tryAdvanceWave();s.run.cash=1000;
select('enter');assert.equal(s.run.level,2);
select('arrowright');select('enter');assert.equal(s.run.level,3);
select('arrowright');select('3');select('enter');assert.equal(s.run.level,3);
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
  salvage(units);salvage(units);assert.equal(s.powerUps.length,1);
  const value=s.powerUps[0].value;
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
assert(wind(153)>1.5&&wind(393)<-1.5);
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
assert.equal(pair.drones.length,3);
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
ai.health=0;updateEnemies();assert(!pair.threads&&pair.drones.every(d=>d.health<=0));
console.log('PASS lunar drift, CME reversal, friends, repairs, water shots, H and Pin, breakable threads and ray damage');
