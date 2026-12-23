import assert from 'node:assert/strict';
import * as s from '../state.js';
import {checkBulletCollisions} from '../collisions.js';
import {updateBullets} from '../updates.js';
import {unlock,sfx} from '../sound.js';

s.setCanvas({width:900,height:600});
Object.assign(s.player,{x:500,y:550});
const enemy={type:'triangle',health:100,x:300,y:100,size:20,damageTaken:0};
s.enemies.push(enemy);
function shoot(x,y,missile=true){
  s.bullets.length=0;
  s.bullets.push({x,y,dx:0,dy:-9,owner:'player',damage:10,missile,homing:true});
  updateBullets();
  checkBulletCollisions();
}
shoot(330,120);
assert.equal(enemy.health,100); // approaching
shoot(330,105);
assert.equal(enemy.health,93.5);
assert.equal(s.bullets.length,0);
assert(s.explosions.some(e=>e.color==='#ff8727'));
shoot(300,109);
assert.equal(enemy.health,83.5);
shoot(380,105);
shoot(330,105,false);
assert.equal(enemy.health,83.5);
assert.equal(s.bullets.length,1);
const played=[];
const node=()=>({gain:{setTargetAtTime(){}},connect(n){return n;},start(){played.push(this.buffer);}});
let ctx;
globalThis.document={hidden:false,addEventListener(){}};
globalThis.setInterval=()=>{};
globalThis.window={AudioContext:class{
  constructor(){ctx=this;this.sampleRate=48000;this.state='running';this.currentTime=1;}
  createBuffer(_,length){const data=new Float32Array(length);return {getChannelData:()=>data};}
  createBufferSource(){return node();}
  createGain(){return node();}
  createDynamicsCompressor(){return node();}
}};
unlock();
for(const id of ['shot','rookGun','twin','triple','quad','glitchGun','auraGun','seeker','rocket','airburst',
  'plasmaGun','arcGun','repulseGun','droneGun','rail','fusionGun','empGun','megaton','firestorm']){
  const n=played.length;
  sfx(id);sfx(id);
  assert.equal(played.length,n+1,id);
  const data=played[n].getChannelData(0);
  assert(data.every(Number.isFinite)&&data.some(x=>Math.abs(x)>.05),id);
  assert(!played.slice(0,n).includes(played[n]));
}
ctx.currentTime++;
sfx('shot');
assert.equal(played.at(-1),played[0]);
console.log('PASS proximity fuse, direct damage, clean misses and cached weapon sounds');
