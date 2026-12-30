import assert from 'node:assert/strict';
import * as s from '../state.js';
import {supportChoices,wingman,switchOrder} from '../glitch.js';
import {specialtyItems,specialtyTick,primary,mobility} from '../specialty.js';
import {flight} from '../ballistics.js';
import {salvage} from '../ranks.js';
import {boosts,startFlight,collectBoost} from '../progression.js';
const p=s.player;
s.setCanvas({width:1000,height:620});
function start(id,rank=0){
  s.resetGame();s.setWave(0);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(p,{x:500,y:420,rotation:-Math.PI/2,health:100});
  Object.assign(s.goldStar,{x:500,y:442,alive:true,health:200,voltronMerged:false});
  specialtyItems()[id].install();
  wingman().ranks[3]=rank;
  s.incrementFrameCount();specialtyTick();
  assert(s.run.kit.docked);
}
function fire(){
  s.clearBullets();primary(0,1);return s.bullets[0];
}
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' vs '+y);
for(let i=0;i<=3;i++){
  start(0,i);
  assert.equal(supportChoices()[3].name,'Enhance Systems');
  const speed=1.1+.05*i;
  near(mobility(),.85*speed);
  const boosted=fire();
  switchOrder();
  near(mobility(),.85);
  const normal=fire();
  near(boosted.dx,normal.dx*speed);
  flight(boosted,1,0,900,100);flight(normal,1,0,900,100);
  near(boosted.dy,normal.dy*.9);
  start(1,i);
  assert.equal(supportChoices()[3].name,'Energy Harvester');
  const powered=fire();
  switchOrder();
  near(powered.damage,fire().damage*(1+.1*i));
}
start(1);startFlight();s.run.chapter={id:0};
const units=Array.from({length:15},()=>({x:220,y:120,health:0}));
salvage(units);salvage(units);
assert.equal(s.run.haul,30);
assert.deepEqual(new Set(s.powerUps.map(d=>d.boost)),new Set([2,3,4]));
assert(s.powerUps.every(d=>d.type==='combat'));
assert.equal(boosts[3].name,'PWR');
p.boostMeter=10;collectBoost(3);assert.equal(p.boostMeter,35);
assert.match(s.run.boostText,/PWR/);
start(0);assert.equal(boosts[3].name,'BOOST');
console.log('PASS systems, accuracy, energy damage, banked salvage and pickup rotation');

const {showGameOverUI}=await import('../game.js');
const board=new URL('https://example.org/');
const elements={'global-board':board,overlay:{style:{},classList:{remove(){}}},'result-title':{},'continue-btn':{}};
globalThis.document={getElementById:id=>elements[id]};
s.setGameOver(true);s.setScore(54321);s.setWave(4);
showGameOverUI();
const fields=new URLSearchParams(board.hash.slice(1));
assert.equal(fields.get('score'),'54321');
assert.equal(fields.get('ship'),'0');
assert.equal(fields.get('mission'),'5');
assert.equal(fields.get('id').length,36);
assert.equal(board.search,'');
assert.equal(elements['continue-btn'].hidden,false);
s.setScore(0);showGameOverUI(true);
assert.equal(board.hash,'');
assert.equal(elements['continue-btn'].hidden,true);
console.log('PASS optional global score link, mission and victory');
