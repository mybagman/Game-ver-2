import '../game.js';
import * as s from '../state.js';
import {specialtyItems} from '../specialty.js';
import {wingman} from '../glitch.js';
import {fleet,respawnRate,productionWindow} from '../commander.js';
import assert from 'node:assert/strict';
s.setCanvas({width:960,height:540});
s.resetGame();specialtyItems()[4].install();wingman();
const k=s.run.kit,p=s.player;
k.types=[0,1];k.docked=true;s.run.guard=true;
Object.assign(p,{boostMeter:100,x:400,y:300});
const tick=t=>fleet(k,p,t,()=>{},()=>null,()=>{});
tick(1);
for(const [alive,rate] of [[4,.8],[3,1],[2,1.25],[1,1.5],[0,1.5]]){
  k.fleet.forEach((d,i)=>d.health=+(i<alive));assert.equal(respawnRate(k),rate);
}
k.mods[14]=2;
tick(2);
assert.equal(k.fleet[0].ready,142);
assert(!productionWindow(k,81));assert(productionWindow(k,82));
tick(141);assert.equal(k.fleet[0].health,0);
tick(142);assert.equal(k.fleet[0].health,1);
assert.equal(p.boostMeter,68);
// 60 frames at normal speed, then 150 units of work at 125%.
k.fleet[0].health=0;tick(150);k.fleet[1].health=0;tick(210);
assert.equal(k.fleet[0].ready,330);
tick(330);assert.equal(k.fleet[0].health,1);
assert.equal(k.fleet[1].health,0);
tick(331);assert.equal(k.fleet[1].ready,389.75);
k.mods[12]=2;tick(390);
k.fleet[0].health=0;tick(391);
assert.equal(k.buildRate,.8);
assert.equal(k.fleet[0].ready,653.5);
console.log('All active fleet bands, Mass Production, bonus timing and mid-build changes OK');
