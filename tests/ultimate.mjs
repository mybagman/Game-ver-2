// Run with Node 22+ using node tests/ultimate.mjs
import '../game.js';
import * as s from '../state.js';
import * as v from '../voltron.js';
import * as a from '../specialty.js';
import * as g from '../glitch.js';
import * as d from '../commander.js';
import * as u from '../updates.js';
import {updateRailGunSystem} from '../railgun.js';
import {updateReflectorSystem} from '../homingMissiles.js';
import {workshopChoices} from '../campaign.js';
import assert from 'node:assert/strict';
s.setCanvas({width:960,height:540});
for(let id=0;id<5;id++)for(let n=1;n<=3;n++){
 s.resetGame();s.setWaveTransition(false);s.cinematic.playing=false;
 let r=s.run,p=s.player;
 Object.assign(r,{page:null,preflight:false,guard:true});
 a.specialtyItems()[id].install();let k=r.kit;g.wingman();
 Object.assign(k,{steps:6,purchases:5,shown:{}});
 if(id===4)k.types=[0,1];
 if(id===2)k.tank='Barrier';
 r.fusion=n-1;
 let item=workshopChoices().find(o=>o.ultimate);
 assert.ok(item,id+' '+n+' shop');
 item.install();
 Object.assign(p,{boostMeter:100,x:430,y:300,health:100,rotation:-Math.PI/2});
 Object.assign(s.goldStar,{x:430,y:300,alive:true,health:100});
 s.enemies.push({stage:true,x:430,y:90,size:40,health:10000,type:'enemy'});
 v.updateVoltron();assert(!p.voltronMode);delete s.enemies[0].stage;
 if(id===4){
   a.specialtyTick();
   assert(k.fleet.length>0);
   Object.assign(r,{rear:3,seeker:3,arc:3,triple:3,plasma:3});
   p.megaCannonLevel=3;
 }
 const roster=k.fleet;
 const hp=p.health; if(id===4&&n===3)s.goldStar.health=79;
 p.boostMeter=49;assert(!v.activateVoltron());p.boostMeter=100;
 assert(v.activateVoltron(),r.notice);assert(!v.activateVoltron());
 assert.equal(p.voltronTimer,60*(8+4*n));
 if(id===4){
   assert.equal(k.fleet.length,0);assert.equal(k.drones.length,0);
   Object.assign(s.goldStar,{railGunLevel:3,homingMissileLevel:3,railGunCooldown:0,homingMissileCooldown:0});
   updateRailGunSystem();updateReflectorSystem();
   assert(!s.railGunShots.length&&!s.homingMissiles.length);
 }
 s.keys.arrowup=true;
 const orbit=[];
 for(let i=0;i<(id===4?340:120);i++){
   s.incrementFrameCount();a.specialtyTick();u.handleShooting();v.updateVoltron();
   if(id===4){
     if(i<11)assert.equal(k.fleet.length,0);
     if(i===11)assert.equal(k.fleet.length,1);
     if(i===59)assert(k.fleet.length>1&&k.fleet.length<k.fusionBay.cap);
     if(n===3&&i>60)orbit.push({x:k.ultimate.x,y:k.ultimate.y});
   }
 }
 assert(s.bullets.length>0);
 console.log(id,n,item.name,s.bullets.length,k.fleet.length);
 if(id===4){
   const pilot=s.bullets.filter(b=>!b.drone&&!b.carrierShot);
   assert(pilot.length>0&&pilot.every(b=>!b.missile&&!b.homing&&!b.plasma&&!b.rear&&!b.megaCannon&&b.size===6&&b.dy===-10));
   const missiles=s.bullets.filter(b=>b.carrierShot);
   if(n===3){
     assert(missiles.length>4&&missiles.every(b=>b.missile&&b.homing&&b.lock===s.enemies[0]));
     assert(Math.max(...orbit.map(o=>o.x))-Math.min(...orbit.map(o=>o.x))>500);
     assert(Math.max(...orbit.map(o=>o.y))-Math.min(...orbit.map(o=>o.y))>150);
     assert(missiles.every(b=>b.x!==p.x));
   }else assert.equal(missiles.length,0);
   assert(k.fleet.every(q=>Number.isFinite(q.x)));
   assert.equal(k.fleet.length,k.fusionBay.cap);
   assert.equal(k.fleet.filter(d=>d.escort).length,6);
   if(n===2){
     const hunters=k.fleet.filter(q=>q.hunter);
     assert.equal(hunters.length,24);
     const tick=()=>{s.incrementFrameCount();a.specialtyTick();};
     const first=s.enemies[0];
     assert.equal(k.formation,'Hunt');
     assert(hunters.every(q=>q.flockLeader===first));
     first.health=0;tick();
     assert.equal(k.formation,'Seeking');
     assert(hunters.every(q=>q.flockLeader===p));
     const next={...first,health:10000,x:805,y:290};
     s.enemies.push(next);
     for(let f=0;f<100;f++)tick();
     assert(hunters.every(q=>q.flockLeader===next&&Math.hypot(q.x-next.x,q.y-next.y)<170));
     assert(k.fleet.filter(q=>q.escort).every(q=>q.flockLeader===p));
     s.enemies.pop();first.health=10000;
   }
   if(n===3){assert(k.ultimate.bombers.length);p.health=40;}
   const drone=k.fleet[6];drone.health=1;drone.x=100;drone.y=90;
   d.blockShot(k,{x:100,y:90,kinetic:true},s.frameCount,()=>{});
   assert.equal(k.terminal.length,1);
   for(let f=0;f<35;f++){s.incrementFrameCount();a.specialtyTick()}
   assert.equal(k.terminal.length,0);assert(s.enemies[0].health<10000);
 }
 p.voltronTimer=1;v.updateVoltron();assert(!k.ultimate&&!p.voltronMode);assert.equal(k.fleet,roster);
 if(id===4&&n===3){assert.equal(p.health,hp);assert(s.goldStar.health<100);}
 assert.equal(r.cooldown,2700);
}
