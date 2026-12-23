import assert from 'node:assert/strict';
import {setupInputHandlers} from '../input.js';
import {touch,touchFrame,viewport,aim,playerVisibility} from '../touch.js';
import {updatePlayerMovement,handleShooting} from '../updates.js';
import {dockPointer,select} from '../campaign.js';
import * as s from '../state.js';

const {applyPlayerDamage}=await import('../collisions.js');
const nodes={},listeners={};
const node=id=>nodes[id]??={
  style:{setProperty(){}},classList:{add(){},toggle(){}},dataset:{},
  querySelector:()=>node('nub'),querySelectorAll:()=>[],
  getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
  addEventListener:(name,fn)=>listeners[name]=fn
};
globalThis.window=globalThis;
globalThis.document={body:node('body'),getElementById:node,addEventListener:node('body').addEventListener};
Object.assign(window,{innerWidth:844,innerHeight:390,addEventListener(name,fn){listeners['window'+name]=fn;}});
Object.defineProperty(navigator,'maxTouchPoints',{value:5});
s.resetGame();
s.setCanvas({width:1000,height:620,getBoundingClientRect:()=>({width:1000,height:620,left:0,top:0})});
Object.assign(s.player,{x:480,y:230});
setupInputHandlers();touchFrame();
assert.deepEqual(viewport(),[1000,462]);
function event(type,id,key,x=50,y=50){
  const button={...node(key),dataset:{action:key},setPointerCapture(){}};
  listeners[type]({type,pointerId:id,target:{closest:()=>button},clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
}
event('pointerdown',5,'move');event('pointermove',5,'move',62);updatePlayerMovement();
assert(s.player.vx>0&&s.player.vx<s.player.speed);
event('pointermove',5,'move',210);updatePlayerMovement();assert.equal(s.player.vx,s.player.speed);
event('pointermove',5,'move',140);updatePlayerMovement();assert(s.player.vx<0);
event('pointercancel',5,'move');updatePlayerMovement();assert.equal(s.player.vx,0);
s.player.x=480;
event('pointerdown',1,'move',85);
s.enemies.push({health:40,x:480,y:80});
updatePlayerMovement();handleShooting();
assert(s.player.x>480&&s.bullets[0].dy<0);s.enemies.pop();
const p=s.player;
assert.deepEqual([p.dashLevel,p.ramLevel,p.speedLevel,p.chargeLevel,p.empLevel,p.megaCannonLevel],[0,0,0,0,0,0]);
for(const id of ['cannon','ram','boost','emp','bomb'])assert(node(id).hidden);
event('pointermove',1,'move',152);
for(const key of ['b','e','Shift','x','emp']){
  event('pointerdown',21,key);event('pointerup',21,key);
}
for(const key of ['d','d','ArrowUp','ArrowUp','Shift','e','x','b']){
  listeners.windowkeydown({key});listeners.windowkeyup({key});
}
assert(!p.dashing&&!p.ramMode&&!p.megaCannonCharging&&!p.boosting&&!p.firePlayerEMP);
assert.equal(p.boostMeter,100);
event('pointerup',1,'move');
s.run.boosts=[0,0,0,0,1];touchFrame();assert(node('firestorm').disabled);
event('pointerdown',20,'f');event('pointerup',20,'f');handleShooting();assert.equal(s.run.boosts[4],1);
Object.assign(s.goldStar,{x:p.x+20,y:p.y});
(await import('../aura.js')).updateAuraStats();
touchFrame();assert(!node('firestorm').hidden&&!node('firestorm').disabled);
event('pointerdown',20,'f');event('pointerup',20,'f');handleShooting();touchFrame();
assert.equal(s.run.boosts[4],0);assert(node('firestorm').hidden);
s.run.cleared=1;s.setWaveTransition(true);select('u');s.run.cash=30;
select('enter');assert.equal(s.run.gun,1);assert.equal(s.run.cash,0);
// Exercise each control together, independently of mutually exclusive skills.
Object.assign(p,{ramLevel:1,dashLevel:1,megaCannonLevel:1,empLevel:1,speedLevel:1});
select('l');s.setWaveTransition(false);touchFrame();
for(const id of ['cannon','ram','boost','emp'])assert(!node(id).hidden);
event('pointerdown',1,'move',50);
event('pointermove',1,'move',152);
for(let i=0;i<35;i++)updatePlayerMovement();
assert(!p.boosting);assert.equal(p.boostMeter,100);
event('pointerdown',22,'b');event('pointerup',22,'b');
assert(p.boosting);assert.equal(p.boostMeter,88);
const hp=p.health;applyPlayerDamage(10);assert.equal(p.health,hp);
for(let i=0;i<24;i++)updatePlayerMovement();
assert.equal(p.boostMeter,88);assert.equal(p.vx,2*p.speed);
updatePlayerMovement();assert(!p.boosting);assert(p.boostMeter>88);
event('pointerup',1,'move');assert(!touch.move);
applyPlayerDamage(10);assert.equal(p.health,hp-10);
p.x=480;
event('pointerdown',3,'move',84);assert(s.player.dashing);
event('pointercancel',3,'move');
assert(!touch.move);
s.enemies.push({health:1,x:610,y:230},{health:1,x:420,y:230});
assert(aim().x<0);
const reflector={x:700,y:230,type:'reflector',shieldActive:true,health:120,ward:s.enemies[1]};
s.enemies.push(reflector);
assert(aim().x>0,'auto-fire skips shielded pilots');
s.enemies.pop();
function sample(){
  s.setShootCooldown(0);s.bullets.length=0;s.run.shotFraction=0;
  for(let i=0;i<600;i++)handleShooting();
  return s.bullets.filter(b=>b.color!=="#ff8656").length;
}
const autoCount=sample();
assert.equal(autoCount,48);assert.equal(s.bullets.length-autoCount,12);
event('pointerdown',5,'x');assert(s.player.megaCannonCharging);
event('pointercancel',5,'x');assert(!s.player.megaCannonCharging&&!s.bullets.some(b=>b.megaCannon));
event('pointerdown',6,'x');event('pointerup',6,'x');assert(s.bullets.some(b=>b.megaCannon));
event('pointerdown',7,'q');assert(s.run.guard);
event('pointerdown',8,'emp');assert(s.player.firePlayerEMP);
document.hidden=true;listeners.visibilitychange();assert(touchFrame()&&!touch.move);
document.hidden=false;node('resume').onclick();assert(!touchFrame());
s.setWaveTransition(true);event('pointerdown',9,'u');assert.equal(s.run.page,'dock');
s.run.cash=120;
const tap=(clientX,clientY)=>dockPointer({clientX,clientY},true);
tap(80,170);assert.equal(s.run.cursor,3);
assert.equal(s.run.cleared,1);
const buy={target:s.canvas,clientX:632,clientY:571,pointerType:'touch',isPrimary:true};
listeners.windowpointerup({...buy,type:'pointerup'});
listeners.windowclick({...buy,type:'click'});assert.equal(p.megaCannonLevel,2);assert.equal(s.run.cash,75);
tap(245,170);assert.equal(s.run.cursor,4);select('enter');assert.equal(s.run.slow,0);
console.log('PASS one stick, dash, boost, automatic aim, cannon, guard, EMP, pause and touch workshop');

// Demo inputs must dismiss the preview without starting a run or buying anything.
const intro=await import('../openingCinematic.js');
const seq=intro.openingCinematicState;
const ctx=new Proxy(()=>ctx,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:ctx});
const parts=new Set();
document.createElement=()=>({remove(){},contentWindow:{drawShowcase:(part,t)=>{parts.add(part);return {};}}});
document.body.append=()=>{};
intro.startOpeningCinematic();
const frame=()=>intro.renderOpeningCinematic(ctx,960,540);
for(let i=0;i<540;i++)frame();
assert.equal(seq.demo,-1);
for(let i=0;i<900;i++)frame();
assert.deepEqual([...parts],[0,1,2]);assert.equal(seq.demo,-1);
seq.idle=540;frame();intro.titleKey('enter');
assert.equal(seq.menu,'main');assert.equal(seq.demo,-1);
assert.equal(s.run.cash,75);
console.log('PASS idle timing, three showcases, return to menu and first key dismissal');

// Fullscreen must be requested in the mission tap, with a usable visual
// viewport when the browser denies the request or covers part of the page.
let requests=0;
document.documentElement={requestFullscreen:async options=>{
  assert.equal(options.navigationUI,'hide');
  requests++;
  throw new Error('Fullscreen unavailable');
}};
document.getElementById('gameCanvas').getBoundingClientRect=()=>({width:960,height:540,left:0,top:0});
window.visualViewport={width:844,height:290,offsetTop:4,offsetLeft:0};
const props={};
node('screen').style.setProperty=(key,value)=>{props[key]=value;};
document.createElement=()=>({remove(){}});
intro.titlePointer({clientX:210,clientY:340},true);
assert.equal(requests,1);
await Promise.resolve();
assert.equal(props.height,'290px');assert.equal(props.top,'4px');
assert.equal(node('fitHelp').hidden,false);
assert.deepEqual(viewport(),[1281,440]);
console.log('PASS mission fullscreen request and blocked fullscreen toolbar fallback');

// Portrait must not freeze the menu behind an orientation overlay.
window.visualViewport={width:390,height:844};
assert.equal(touchFrame(),false);
assert.deepEqual(viewport(),[1000,746]);
console.log('PASS portrait input and touch purchase without a second compatibility click');

const hitSize=s.player.size;
assert.equal(hitSize,22);
s.setCanvas({width:1000,height:746,getBoundingClientRect:()=>({width:390,height:291,left:0,top:84})});
assert.equal(playerVisibility(),2.1);
s.setCanvas({width:1000,height:462,getBoundingClientRect:()=>({width:812,height:375,left:0,top:0})});
assert(playerVisibility()*34*.812>=35.9);
assert.equal(s.player.size,hitSize);
console.log('PASS adaptive mobile ship artwork preserves the collision size');
