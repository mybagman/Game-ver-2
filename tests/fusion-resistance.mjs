import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems,specialtyTick} from '../specialty.js';
import {wingman} from '../glitch.js';
import {activateVoltron,updateVoltron,deactivateVoltron} from '../voltron.js';
import {handleShooting,updateBullets} from '../updates.js';
import {checkBulletCollisions} from '../collisions.js';

s.setCanvas({width:960,height:540});
function launch(id=0,n=3){
  s.resetGame();s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(s.run,{page:null,guard:true,fusion:n});
  specialtyItems()[id].install();wingman();
  if(id===4)s.run.kit.types=[0,1];
  Object.assign(s.player,{x:480,y:395,rotation:-Math.PI/2,boostMeter:100});
  Object.assign(s.goldStar,{x:480,y:395,alive:true});
}
const foe=(type,fields={})=>({type,x:480,y:200,health:1000,maxHealth:1000,size:78,...fields});
const burst=e=>{for(let i=0;i<40;i++)s.damageEnemy(e,500,'ballistic');};
const tick=n=>{for(let i=0;i<n;i++)s.incrementFrameCount();};
launch();
const boss=foe('boss'),sax=foe('disciple',{boss:true});
const ordinary={x:480,y:260,owner:'player',damage:100};
s.pushBullet(ordinary);
assert(activateVoltron());
s.damageEnemy(boss,10);assert.equal(boss.health,994);
burst(boss);burst(sax);
assert.equal(boss.health,960);assert.equal(sax.health,960);
for(let i=0;i<60;i++){
  tick(1);burst(boss);burst(sax);
}
assert(Math.abs(boss.health-840)<.001);
assert(Math.abs(sax.health-760)<.001);
tick(600);burst(boss);assert.equal(boss.health,800); // No accumulated burst after hiding.
s.damageEnemy(boss,ordinary.damage,'ballistic',ordinary);assert.equal(boss.health,700);
for(const type of ['heirloom','operator','lunar-wing','command-ship','mini-boss','mother-core','molten-diamond']){
  const target=foe(type);burst(target);assert.equal(target.health,960,type);
}
const partner=foe('heirloom',{guard:0});
s.run.pair={pilot:boss,ai:partner,page:{id:0}};
burst(partner);assert.equal(partner.health,960);
const core=foe('mini-boss',{coreShip:true,coreShield:16});
burst(core);assert.equal(core.health,960);assert.equal(core.coreShield,0);
const lang=foe('lang',{lang:true,clock:75,shieldActive:true,shieldHealth:100});
const clone=foe('projection');
s.run.belt={copies:[clone],escape:0};s.enemies.push(clone);
burst(lang);assert.equal(lang.shieldHealth,100);assert.equal(lang.health,1000);
clone.health=0;burst(lang);assert.equal(lang.shieldHealth,0);assert.equal(lang.health,960);
s.enemies.length=0;s.run.belt=null;
const staged=foe('mini-boss',{stage:1,page:{id:0},health:680});
burst(staged);assert.equal(staged.stage,2);assert.equal(staged.health,1000*2/3);
for(const type of ['triangle','satellite-drone','projection','sentry','battery']){
  const e=foe(type);s.damageEnemy(e,100);assert.equal(e.health,900,type);
}
// An airborne fusion missile can detonate after the player has separated.
// The regular target takes the full hit. Its nearby boss only takes capped splash.
const splashBoss=foe('boss',{x:530,size:30}),target=foe('triangle',{size:24});
s.enemies.push(splashBoss,target);
s.pushBullet({owner:'player',x:480,y:200,dx:0,dy:-12,damage:400,size:6,plasma:true,aoeRadius:90});
deactivateVoltron();
s.bullets.shift();checkBulletCollisions();
assert.equal(splashBoss.health,960);assert(target.health<600);
s.damageEnemy(splashBoss,300);assert.equal(splashBoss.health,660);

// Exercise the real firing, movement, drone and collision paths for all tiers.
for(let id=0;id<5;id++)for(let n=1;n<=3;n++){
  launch(id,n);
  const e=foe('boss',{health:640,maxHealth:640});
  s.enemies.push(e);s.run.damage=1.6;s.run.crossfire=id===0?3:0;
  assert(activateVoltron());s.keys.arrowup=true;
  for(let i=0;i<180;i++){
    tick(1);specialtyTick();handleShooting();updateBullets();updateVoltron();checkBulletCollisions();
    assert(e.health>=640*(.96-i*.12/60)-.001,'burst cap '+id+'/'+n);
  }
  assert(e.health<640,'no fusion damage '+id+'/'+n);
  console.log(id,n,'boss HP after 3s',e.health.toFixed(1));
}
