// Loaded only inside the title's isolated same-origin frame. No game loop,
// audio context, input hooks, wave rewards or high score persistence.
import * as s from './state.js';
import {approach} from './drawing/armada.js';
import {updatePlayerMovement,handleShooting,updateBullets,updateExplosions,updateEmpProjectiles} from './updates.js';
import {drawBullets,drawEmpProjectiles} from './drawing/bullets.js';
import {drawLightning,drawExplosions} from './drawing/Effects.js';
import {drawGoldStar,drawGoldStarAura} from './drawing/goldstar.js';
import {drawPlayer} from './drawing/player.js';
import {flightSignals,drawEnemies} from './drawing/Enemies.js';
import {updateLightning,checkBulletCollisions} from './collisions.js';
import {specialtyItems,specialtyTick,drawSpecialty} from './specialty.js';
import {wingman} from './glitch.js';
import {updateAuraStats} from './aura.js';
import {touch} from './touch.js';
import {updateEnemies} from './enemies.js';
import {updateGoldStar} from './goldstar.js';
import {spawnRedSquares,spawnTriangles,spawnReflectors} from './utils.js';
import {activateVoltron,updateVoltron,fusionFrame} from './voltron.js';

const canvas=document.createElement('canvas');
canvas.width=960;canvas.height=540;
const c=canvas.getContext('2d');
s.setCanvas(canvas);s.setCtx(c);
function setup(index){
  s.resetGame();s.setWave([1,4,9][index]);
  Object.assign(s.player,{x:480,y:355,vy:-1,rotation:-Math.PI/2,boostMeter:100,empLevel:1,voltronMode:false});
  Object.assign(s.goldStar,{alive:true,x:532,y:360});
  Object.assign(s.run,{rear:index===1?3:0,guard:true,fusion:index===2?3:0});
  s.goldStarAura.level=[3,2,0][index];
  Object.assign(s.run,{seeker:index===0?3:0,triple:index===0?1:0,quad:index===1?1:0});
  // Pilot the isolated demo using the same steering and targeting as touch play.
  Object.assign(touch,{enabled:true,auto:true,move:null,aim:null});
  waypoint=0;
  for(let n=0;n<7;n++)reinforce(n,index);
  s.setWaveTransition(false);s.cinematic.playing=false;
  specialtyItems()[[4,3,0][index]].install();wingman();
  if(index===0)specialtyItems().find(item=>item.type===0).install();
  if(index===2)activateVoltron();
}
const paths=[
  [[249,177],[561,117],[715,361],[383,415],[220,260]],
  [[698,288],[563,134],[219,245],[405,415],[694,323]],
  [[330,137],[655,214],[525,407],[245,261],[491,121]]
];
let waypoint=0;
function reinforce(n,index){
  const spawn=[spawnTriangles,spawnRedSquares,spawnTriangles,spawnReflectors,spawnRedSquares];
  spawn[(n+index)%spawn.length](1);
  const e=s.enemies.at(-1),angle=n*2.4+index*.83;
  e.x=480+(310+112*Math.sin(1.7*n))*Math.cos(angle);
  e.y=270+183*Math.sin(angle);
}
window.drawShowcase=(index,t)=>{
  if(!t)setup(index);
  if(s.run.transform){fusionFrame(c,960,540);return canvas;}
  s.incrementFrameCount();
  const f=s.frameCount,p=s.player,path=paths[index];
  const [x,y]=path[waypoint];
  touch.move={x:x-p.x,y:y-p.y};
  if(Math.hypot(x-p.x,y-p.y)<10)waypoint=(waypoint+1)%path.length;
  if(f%[27,23,9][index]===0&&s.enemies.length<10)reinforce(s.run.crew,index);

  updatePlayerMovement();updateGoldStar();updateAuraStats();
  specialtyTick();
  handleShooting();updateBullets();updateEmpProjectiles();
  updateEnemies();updateLightning();updateVoltron();
  checkBulletCollisions();updateExplosions();
  approach(c,960,540,s.wave,f);
  drawEnemies();drawBullets();drawEmpProjectiles();drawLightning();drawExplosions();
  if(!p.voltronMode){drawGoldStarAura();drawGoldStar();}
  drawSpecialty(c,false);
  drawPlayer();flightSignals(c);
  return canvas;
};
