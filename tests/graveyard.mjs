import {specialtyItems} from '../specialty.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {updateEnemies} from '../enemies.js';
import {updatePlayerMovement,handleShooting,updateBullets} from '../updates.js';
import {touch,aim} from '../touch.js';
import {checkBulletCollisions,checkRamModeCollisions} from '../collisions.js';
import {crewPass,crusher,yardTurn,servoField} from '../graveyard.js';
import {friendsTurn,fateTurn,finishFate,pinTurn} from '../lunar.js';
import {assemblyFrame,yardSignals,rig,wreckage} from '../drawing/graveyard.js';
import {watchCommand,beginDefeat} from '../drawing/defeat.js';
const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
globalThis.document={createElement:()=>({getContext:()=>c}),getElementById:()=>null};
s.setCanvas({width:960,height:540});s.setCtx(c);
const p=s.player;
function reset(id=3){
  s.resetGame();s.setWave(id);s.cinematic.playing=false;specialtyItems()[0].install();spawnWave(id);
  Object.assign(p,{health:100,x:480,y:440,invulnerable:false,ramMode:false,voltronMode:false});
  s.goldStar.alive=false;s.enemies.length=0;
}
function boss(id=3){
  reset(id);s.run.pending=[];s.enemies.length=0;tryAdvanceWave();
  s.run.panel=352;renderCinematic(c,960,540);return s.run.pair;
}
const hurt=n=>p.health-=n;
reset();
const target={type:'operator',operator:true,x:480,y:440,size:48,health:200};
s.pushEnemy(target);s.damageEnemy(target,50);assert.equal(target.health,194);
updateEnemies();assert.equal(p.health,62);assert.equal(target.health,194);
assert(Math.hypot(p.x-target.x,p.y-target.y)>60);
Object.assign(p,{x:480,y:440,ramLevel:1,ramMode:true});
checkRamModeCollisions();assert(target.health<=154);assert.equal(p.health,62);
reset();
const y=s.run.yard;
y.scrap.push({x:480,y:440,r:17,spin:0,dx:0,dy:0});
yardTurn(hurt);assert.equal(p.health,84);
s.run.pending=s.run.pending.filter(o=>o.group.flight>=8);
s.run.pending[0].at=0;tryAdvanceWave();
assert.equal(y.crew.length,3);
const [hook,saw,cell]=y.crew;
assert.deepEqual(y.crew.map(e=>e.pilot),['Rangi','Uso','Raj']);
for(let t=1;t<=100;t++){
  s.incrementFrameCount();updateEnemies();tryAdvanceWave();
  if(t===70){
    assert.equal(y.links.length,10);
    assert.equal(servoField({...y.links[0]}),0);
    assert.equal(servoField({...y.links[0]}),1);
    assert(s.lightning.some(b=>b.reflected));
  }
}
assert.equal(y.links.length,0);
assert(cell.collecting);
const cellHP=cell.health;s.damageEnemy(cell,1000);assert.equal(cell.health,cellHP);assert.equal(y.energy,100);
yardTurn(hurt);
assert(y.power>0&&y.mist&&!cell.collecting);
yardSignals(c);rig(c,hook);
const mistHP=p.health;
p.invulnerable=p.ramMode=p.dashing=false;
p.x=y.mist.x+80*Math.cos(y.mist.gap+Math.PI/2);
p.y=y.mist.y+80*Math.sin(y.mist.gap+Math.PI/2);
for(let i=0;i<85;i++)yardTurn(hurt);
assert(y.mist.hit&&y.mistSlow>0&&p.health<mistHP);
while(y.age<215)yardTurn(hurt);
const watched=watchCommand();
assert.equal(servoField({...y.links[0]}),0);
const labels=[];
const labelContext=new Proxy(c,{get:(obj,key)=>key==='fillText'?t=>labels.push(t):obj[key]});
yardSignals(labelContext);assert(labels.includes('REFLECT'));
hook.health=0;labels.length=0;yardSignals(labelContext);assert(!labels.includes('REFLECT'));
assert(crewPass());assert(!hook.flash&&!hook.spark&&!y.links.length&&!y.chain);
for(const e of y.crew)e.health=0;
beginDefeat(watched);assert.equal(s.run.breakups.length,3);
assert.deepEqual(s.run.breakups.map(shot=>shot.name),['Rangi','Uso','Raj']);
assert(!crewPass());assert.equal(y.power,0);
const team=boss(),{pilot:k,ai}=team;
assert.equal(ai.pilot,'Claw');assert.equal(k.pilot,'Kharn');
for(let i=3;i>0;i--){
  assert.equal(k.plates.length,i);const hp=k.health;
  s.damageEnemy(k,999);assert.equal(k.health,hp);assert(k.exposed);
  s.damageEnemy(k,999);assert(k.health<hp);k.shift=0;
}
assert.equal(k.health,k.maxHealth/4);
const fight=boss();
for(let i=0;i<182;i++){
  s.incrementFrameCount();updateEnemies();
  if(i===70)assert(s.run.yard.scrap.some(b=>b.thrown));
}
assert(s.run.yard.gate);yardSignals(c);wreckage(c,300,1,fight.clock);
const gate=s.run.yard.gate;
gate.y=p.y-6;p.x=gate.x;const before=p.health;yardTurn(hurt);assert.equal(p.health,before);
p.x=20;yardTurn(hurt);assert.equal(p.health,before-20);
for(const rescue of [false,true]){
  const pair=boss();pair.clock=60;
  p.y=290;
  for(let i=0;i<70&&!pair.grab?.held;i++){crusher(pair,hurt);pair.clock++;}
  assert(pair.grab?.held);
  s.keys.w=true;s.keys.arrowup=true;
  const pos=p.y;
  updatePlayerMovement();handleShooting();assert.equal(pos,p.y);assert(!s.bullets.length);
  if(rescue)pair.ai.health=0;
  for(let t=0;t<57;t++){pair.clock++;crusher(pair,hurt);}
  assert(!pair.grab);assert.equal(p.health,rescue?100:57);
}
reset(2);friendsTurn();const g=s.run.trio;
g.tick=104;friendsTurn();assert(g.repulse);
const wave=g.repulse;wave.age=32;
Object.assign(p,{x:wave.x-40,y:wave.y});
Object.assign(s.goldStar,{alive:true,x:wave.x,y:wave.y+40});
for(let i=0;i<6;i++)friendsTurn();
assert(wave.hit.has(p)&&wave.hit.has(s.goldStar));
assert(p.x<wave.x-100&&s.goldStar.y>wave.y+100);
const h=boss(2);h.pilot.health=h.pilot.maxHealth*.5;fateTurn();finishFate(h);
h.clock=1;pinTurn(h,hurt);assert(h.spiral.speak);
for(let i=0;i<108;i++){h.clock++;pinTurn(h,hurt);}
assert(h.spiral.webs.length&&h.spiral.fan);
for(let i=0;i<135;i++){h.clock++;pinTurn(h,hurt);}
assert(!h.spiral);h.clock=1000;pinTurn(h,hurt);assert(!h.spiral);
h.clock=1801;pinTurn(h,hurt);assert(h.spiral&&!h.spiral.speak);
console.log('PASS stock impacts, Ram, Graveyard crew, armour, Claw, bulkheads, repulsion and repeated spiral');

function fire(o,damage=10){
  s.pushBullet({x:o.x,y:o.y,owner:'player',damage,size:6,dx:0,dy:-10});
  checkBulletCollisions();
}
const flights=[];
for(const i of [2,3]){
  reset(i);s.run.progress=.8;s.keys.d=true;
  for(let j=0;j<12;j++)updatePlayerMovement();
  s.keys.d=false;const x=p.x;updatePlayerMovement();
  assert(p.x>x);flights.push([p.x,p.y,p.vx,p.vy]);
}
assert.deepEqual(flights[0],flights[1]);
assert.match(s.run.radio,/Watch out for floating debris/);
yardTurn(hurt);
const yard=s.run.yard,rock=yard.scrap[0];
Object.assign(rock,{x:p.x,y:p.y-92,dx:0,dy:3});
touch.enabled=true;assert(aim().y<0);touch.enabled=false;
fire(rock);assert.equal(rock.hp,10);
fire(rock);assert.equal(rock.hp,0);assert(yard.shards.length);
yardTurn(hurt);assert(!yard.scrap.includes(rock));
crewPass();
let covered=0,cutting=false;
for(let i=1;i<=250;i++){
  yardTurn(hurt);
  if(yard.crew[2].collecting)covered++;
  if(yard.saws?.some(d=>d.rushing))cutting=true;
  if(i===139){
    const link=yard.chain.paths[0][10];
    p.x=link.x;p.y=link.y;
    const hp=p.health;yardTurn(hurt);assert(yard.chain.caught&&p.health<hp);
    i++;covered++;
  }
}
assert.equal(covered,135);assert(cutting);assert.equal(yard.saws.length,2);
fire(yard.saws[0],1000);assert(yard.saws[0].health<=0);
const survivor=yard.saws[1];let flying=false;
for(let i=0;i<=240;i++){
  yardTurn(hurt);
  if(yard.blades?.some(b=>b.age>26))flying=true;
}
assert(flying&&yard.saws.includes(survivor));
assert.equal(s.enemies.filter(e=>e.sawDrone&&e.health>0).length,2);
yard.crew[1].health=0;yardTurn(hurt);assert(!yard.blades.length);assert(!s.enemies.some(e=>e.sawDrone));
// No self-healing on overdrive, even when a late shot charges the capacitor.
const raj=yard.crew[2];
yard.crew[0].health=0;
raj.health-=10;
yard.energy=100;yard.power=0;yardTurn(hurt);
assert.equal(raj.health,raj.maxHealth-10);
touch.enabled=true;Object.assign(p,{x:42,y:506,health:100,invulnerable:true});
for(let i=0;i<2400&&raj.health>0;i++){
  s.incrementFrameCount();yardTurn(hurt);handleShooting();updateBullets();checkBulletCollisions();
}
touch.enabled=false;
assert(raj.health<=0,'stock mobile auto-fire should finish solo Raj from across the arena');
const commander=boss();
commander.clock=120;yardTurn(hurt);
const wall=s.run.yard.gate,plate=wall.plates[0];
wall.y=plate.y=p.y-6;p.x=plate.x;
fire(plate,30);assert.equal(plate.hp,0);
const hp=p.health;commander.clock=182;yardTurn(hurt);assert.equal(p.health,hp);
console.log('PASS matched drift, debris targeting, damage, chain whip, saw drones, Raj cycle and hull breach');

// Kharn's new weapons are exercised without ambient impacts or older volleys.
const duel=boss();
assert.equal(duel.ai.maxHealth,421);
assert.equal(duel.ai.parryChance,.22);
duel.ai.parryChance=1;
s.damageEnemy(duel.ai,10);assert.equal(duel.ai.health,421);
s.damageEnemy(duel.ai,10);assert.equal(duel.ai.health,411);
duel.ai.health=0;
p.health=200;
function runAttack(pair,t){
  s.incrementFrameCount();pair.clock=t;crusher(pair,hurt);
}
let shells=0;
for(let t=1;t<=245;t++){
  runAttack(duel,t);
  shells+=duel.shells.filter(b=>b.age===1).length;
  if(t===136||t===161)yardSignals(c);
  if(t===161){
    assert.equal(duel.stunUntil,s.frameCount+21);
    assert.equal(s.run.empUntil,s.frameCount+120);
    const y=p.y,n=s.bullets.length;
    s.keys.w=true;s.keys.arrowup=true;
    updatePlayerMovement();handleShooting();
    assert.equal(p.y,y);assert.equal(n,s.bullets.length);
  }
}
assert.equal(shells,6);assert.equal(p.health,183);
assert(s.lightning.filter(l=>l.plasma).length===6);
assert(s.frameCount>duel.stunUntil);
updatePlayerMovement();assert(p.vy<0);
const close=boss();close.ai.health=0;Object.assign(p,{x:480,y:245});
for(let i=85;i<139;i++)runAttack(close,i);
assert(close.arm.close&&close.arm.hit);assert.equal(p.health,68);
const solo=boss();solo.pilot.health=0;
for(let i=22;i<87;i++)runAttack(solo,i);
assert.equal(solo.spikes.length,3);
assert(solo.spikes.every(b=>Number.isFinite(b.dx+b.dy)));
Object.assign(p,{x:solo.spikes[0].x,y:solo.spikes[0].y});
runAttack(solo,87);assert.equal(p.health,86);
solo.ai.awakened=true;runAttack(solo,246);assert.equal(solo.spikes.length,5);
solo.ai.health=0;runAttack(solo,247);assert.equal(solo.spikes.length,0);
const guard=boss();guard.clock=1;crusher(guard,hurt);
const unit=guard.servos[0],tip=unit.end;
const shot={...tip,dx:(guard.pilot.x-tip.x)/10,dy:(guard.pilot.y-tip.y)/10,damage:10};
for(let i=0;i<4;i++)assert.equal(servoField(shot),0);
assert(s.lightning.some(b=>b.reflected));assert.equal(servoField(shot),.58);
assert.equal(servoField({...shot,dx:-shot.dx,dy:-shot.dy}),1);
const voyage=boss();
for(let clock=1;clock<=3800;clock++){
  voyage.clock=clock;crusher(voyage,hurt);
  if(clock%100===0)wreckage(c,clock,1,clock);
  assert.equal(s.run.yard.route,Math.min(clock,3600));
  assert(!voyage.reactor);
}
for(const withoutClaw of [false,true]){
  const fast=boss();fast.pilot.stage=3;fast.pilot.plates=[];
  const firstClaw=fast.ai;
  firstClaw.health=withoutClaw?0:201;
  s.damageEnemy(fast.pilot,1e5);
  Object.assign(p,{x:480,y:490,invulnerable:false,dashing:false,boosting:false,ramMode:false});
  function tick(){fast.clock++;crusher(fast,hurt);}
  for(let i=1;i<=3600;i++){
    tick();assert.equal(s.run.yard.route,i);assert(!fast.reactor);
  }
  for(let i=0;i<80&&!fast.reactor;i++)tick();
  assert(fast.reactor&&s.run.yard.route===3600);
  yardSignals(c);
  while(fast.reactor.age<99)tick();
  assert(fast.assembly);
  for(let i=0;i<252;i++)assemblyFrame(c,960,540,fast);
  assert(!fast.assembly&&!fast.pilot.turret);
  while(fast.reactor.age<130)tick();
  assert(fast.pilot.turret&&fast.pilot.health===fast.pilot.maxHealth);
  assert.equal(fast.servos.length,2);assert.equal(fast.reactor.guns.length,6);
  assert.equal(fast.ai===firstClaw,!withoutClaw);
  if(!withoutClaw)assert.equal(fast.ai.health,201);
  const active=()=>s.enemies.filter(e=>e.pilot==='Claw'&&e.health>0);
  assert.equal(active().length,1);
  const angle=fast.reactor.ray.angle;
  assert.equal(angle,Math.PI/2);
  if(withoutClaw)p.x=750;
  for(let i=0;i<90;i++){tick();yardSignals(c);}
  assert.equal(fast.reactor.ray.angle,angle);
  assert.equal(p.health,withoutClaw?100:54);
  assert(s.run.yard.unlocked);
  assert.equal(fast.reactor.ray.forks.length,2);
  if(withoutClaw){
    const {root,end}=fast.reactor.ray.forks[0];
    p.x=root.x+(end.x-root.x)*.1;p.y=root.y+(end.y-root.y)*.1;
    tick();assert(fast.reactor.ray.forkHit);assert.equal(p.health,84);
    p.x=750;p.y=490;
  }
  assert.equal(s.run.yard.saws.length,2);assert.equal(s.run.yard.links.length,18);
  while(fast.reactor.age<259)tick();
  assert(fast.pilot.absorbing&&s.run.yard.chain);
  for(let i=0;i<7;i++)assert.equal(servoField({x:650,y:270,dx:-10,dy:0,damage:10}),0);
  tick();assert(s.run.yard.mist&&!fast.pilot.absorbing);
  while(fast.reactor.age<311)tick();
  assert.equal(fast.reactor.ray.age,0);
  assert.equal(s.lightning.filter(l=>l.battery).length,22);
  assert(s.lightning.some(l=>l.plasma));
  touch.enabled=true;
  Object.assign(fast.ai,{x:p.x-40,y:p.y});
  assert.notEqual(aim().y,270-p.y);
  const coreHP=fast.pilot.health;
  s.damageEnemy(fast.pilot,1e5);assert.equal(fast.pilot.health,coreHP);
  s.damageEnemy(fast.servos[0],1e5);
  s.damageEnemy(fast.pilot,1e5);assert.equal(fast.pilot.health,coreHP);
  s.damageEnemy(fast.servos[1],1e5);
  assert.equal(aim().y,270-p.y);
  s.damageEnemy(fast.pilot,5);assert.equal(fast.pilot.health,coreHP-5);
  touch.enabled=false;
  for(let n=0;n<2;n++){
    fast.ai.health=0;tick();
    for(let i=0;i<299;i++)tick();
    assert.equal(active().length,0);
    tick();assert.equal(active().length,1);
    assert.equal(fast.pilot.x,480);assert.equal(fast.pilot.y,270);
  }
  assert(fast.servos.every(u=>u.health<=0));
  fast.reactor.age=518;
  p.health=100;
  tick();assert(fast.freeze);
  p.x=360;tick();assert.equal(fast.freeze.x,p.x);
  for(let i=0;i<112&&!fast.freeze?.held;i++)tick();
  assert(fast.freeze?.held&&p.health<100);
  const oldX=p.x;s.keys.d=true;updatePlayerMovement();s.keys.d=false;assert.equal(p.x,oldX);
  yardSignals(c);
  s.damageEnemy(fast.pilot,1e5);assert.equal(fast.pilot.health,0);
  assert(!fast.freeze&&fast.ai.health===0&&!s.run.yard.saws.length&&!s.run.yard.links.length);
  for(let i=0;i<320;i++)tick();
  assert(!fast.reactor&&!active().length);
}
console.log('PASS Claw deflection and spikes, plasma, servo crush, paired blast radius and EMP stun limit');

// Measure the actual hitbox travel, including the last chance to sidestep.
for(const dodge of [false,true]){
  const pair=boss();pair.clock=65;
  Object.assign(pair.ai,{x:480,y:170});
  pair.grab={age:0,x:p.x,y:p.y};
  const tick=()=>{crusher(pair,hurt);pair.clock++;yardSignals(c);};
  tick();assert(pair.ai.y<170&&pair.ai.y>169);
  for(let i=1;i<30;i++)tick();
  assert.equal(pair.ai.y,106);
  tick();const first=pair.ai.y-106;
  for(let i=0;i<9;i++)tick();
  const y=pair.ai.y;tick();
  assert(pair.ai.y-y>first*7);
  for(let i=0;i<30&&!pair.grab?.lock;i++)tick();
  assert(pair.grab?.lock&&!pair.grab.held);
  if(dodge){
    p.x+=100;
    for(let i=0;i<12;i++)tick();
    assert(!pair.grab);assert.equal(p.health,100);
  }else{
    for(let i=0;i<12&&!pair.grab?.held;i++)tick();
    assert(pair.grab?.held);
    const contact=pair.ai.y;
    for(let i=0;i<4;i++)tick();
    assert.equal(pair.ai.y,contact-29);
    for(let i=0;i<8;i++)tick();
    assert.equal(pair.ai.y,contact);
  }
}
console.log('PASS wind-up, acceleration, committed dodge and recoil');
