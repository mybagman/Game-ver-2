// Loaded only inside the title's isolated same-origin frame. No game loop,
// audio context, input hooks, wave rewards or high score persistence.
import * as s from './state.js';
import {approach} from './drawing/armada.js';
import {handleShooting,updateBullets,updateExplosions,updateEmpProjectiles} from './updates.js';
import {drawBullets,drawEmpProjectiles} from './drawing/bullets.js';
import {drawExplosions} from './drawing/Effects.js';
import {drawGoldStar,drawGoldStarAura} from './drawing/goldstar.js';
import {drawPlayer} from './drawing/player.js';
import {drawEnemies} from './drawing/Enemies.js';
import {checkBulletCollisions} from './collisions.js';
import {spawnMiniDrone,updateMiniDrones,drawMiniDrones} from './minidrones.js';
import {updateAuraStats} from './aura.js';
import {activateVoltron,fusionFrame} from './voltron.js';

const canvas=document.createElement('canvas');
canvas.width=960;canvas.height=540;
const c=canvas.getContext('2d');
s.setCanvas(canvas);s.setCtx(c);
function setup(index){
  s.resetGame();s.setWave([1,4,9][index]);
  Object.assign(s.player,{x:480,y:355,vy:-1,rotation:-Math.PI/2,boostMeter:100,voltronMode:false});
  Object.assign(s.goldStar,{alive:true,x:532,y:360});
  Object.assign(s.run,{rear:index===1?3:0,guard:true,fusion:index===2?1:0});
  s.goldStarAura.level=[6,4,0][index];
  s.keys.arrowup=true;
  if(index===0)for(let i=0;i<3;i++)spawnMiniDrone(532,360);
  if(index===2)activateVoltron();
}
window.drawShowcase=(index,t)=>{
  if(!t)setup(index);
  if(s.run.transform){fusionFrame(c,960,540);return canvas;}
  s.incrementFrameCount();
  const f=s.frameCount,p=s.player,g=s.goldStar;
  p.x=480+146*Math.sin(f*.029);p.y=320+46*Math.cos(f*.043);
  g.x=p.x+51*Math.cos(f*.04);g.y=p.y+44*Math.sin(f*.04);
  updateAuraStats();
  if(f%36===1){
    const lanes=index===2?7:5;
    for(let j=0;j<lanes;j++){
      const rear=index===1&&j%2;
      s.pushEnemy({x:480+88*(j-(lanes-1)/2),y:rear?493:70-Math.abs(j-2)*16,
        type:rear?'red-square':j%2?'triangle':'red-square',size:25,health:35,maxHealth:35,
        heading:rear?-Math.PI/2:Math.PI/2,dy:rear?-2:1.8});
    }
  }
  for(const e of s.enemies){e.y+=e.dy;e.x+=Math.sin(f*.06+e.serial)*1.6;}
  s.filterEnemies(e=>e.y>0&&e.y<525);
  if(index===1&&f===22)p.firePlayerEMP=true;
  handleShooting();updateMiniDrones();updateBullets();updateEmpProjectiles();
  checkBulletCollisions();updateExplosions();
  approach(c,960,540,s.wave,f);
  drawEnemies();drawBullets();drawEmpProjectiles();drawExplosions();
  if(!p.voltronMode){drawGoldStarAura();drawGoldStar();drawMiniDrones(c);}
  drawPlayer();
  return canvas;
};
