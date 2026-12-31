import '../game.js';
import * as s from '../state.js';
import {friendsTurn} from '../lunar.js';
import {yardTurn} from '../graveyard.js';
import assert from 'node:assert/strict';

s.setCanvas({width:960,height:540});
s.resetGame();
s.setWaveTransition(false);
s.cinematic.playing=false;
const p=s.player,r=s.run;
Object.assign(p,{x:620,y:270,invulnerable:false,ramMode:false,voltronMode:false});
for(const d of [150,190]){
  const m={health:100,maxHealth:100,x:620-d,y:270};
  s.enemies.length=0;s.pushEnemy(m);
  r.trio={ships:[{health:0},{health:0},m],drones:[],tick:140,returned:true,
    repulse:{x:m.x,y:270,age:31,radius:0,hit:new Set()}};
  p.x=620;
  for(let i=0;i<20;i++)friendsTurn();
  assert.equal(r.trio.repulse,null);
  assert.equal(p.x!==620,d<180);
  p.x=620;
  r.yard={tick:0,scrap:[],orbit:true,mist:{raj:true,x:620-d,y:270,gap:Math.PI/2,halfGap:.62,delay:54,age:54}};
  let hits=0;
  for(let i=0;i<60;i++)yardTurn(()=>hits++);
  assert.equal(hits,d<180?1:0);
  assert.equal(r.yard.mist,null);
}
console.log('Short-range LAM and Raj waves passed');
