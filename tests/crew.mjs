import assert from 'node:assert/strict';
import * as s from '../state.js';
import {crewPass,servoField,yardTurn} from '../graveyard.js';

s.setCanvas({width:960,height:540});
function duel(index){
  s.resetGame();s.setWave(3);s.cinematic.playing=false;s.setWaveTransition(false);
  const y=s.run.yard={tick:0,scrap:[],energy:0,orbit:true};
  crewPass();s.run.ingress=null;
  y.crew.forEach((e,i)=>{if(i!==index)e.health=0;});
  Object.assign(s.player,{x:480,y:420,health:100,invulnerable:false,boosting:false,dashing:false,ramMode:false});
  return y;
}
function turn(n=1){
  while(n--){s.incrementFrameCount();yardTurn(damage=>s.player.health-=damage);}
}
const y=duel(0);
turn();
const shoot=()=>servoField({...y.links[0]});
for(let i=0;i<3;i++){
  if(i)turn(15);
  assert.equal(shoot(),0);
  if(i<2)assert.equal(shoot(),1);
}
assert.equal(y.links.length,0);
turn(210-y.age);
assert.equal(y.links.length,0);
for(let i=0;i<90;i++){turn();assert.equal(y.links.length,10);}
for(let i=0;i<120;i++){turn();assert.equal(y.links.length,0);}
turn();assert.equal(shoot(),0);

for(const [offset,d,damage] of [[0,90,0],[Math.PI,90,0],[Math.PI/2,30,0],[Math.PI/2,90,8]]){
  const yard=duel(2),raj=yard.crew[2];
  Object.assign(raj,{x:480,y:160});
  yard.energy=100;turn();
  const m=yard.mist;
  assert(!raj.collecting);
  const hp=raj.health;s.damageEnemy(raj,10);assert(raj.health<hp);
  s.player.x=m.x+d*Math.cos(m.gap+offset);
  s.player.y=m.y+d*Math.sin(m.gap+offset);
  turn(53);assert.equal(m.radius,0);assert.equal(s.player.health,100);
  turn(35);assert.equal(s.player.health,100-damage);
  if(damage)assert(yard.mistSlow>0&&yard.mistSlow<=24);
  turn(25);assert(!yard.mistSlow);assert.equal(s.player.health,100-damage);
}
console.log('Rangi reflect timing and Raj escape lanes passed');
