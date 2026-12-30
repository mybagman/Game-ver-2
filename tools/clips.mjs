// Record actual combat without the HUD. Run with Node, @napi-rs/canvas and ffmpeg.
import {createRequire} from 'node:module';
import {spawn,execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync} from 'node:fs';
import * as s from '../state.js';
import {simulate,renderFrame} from '../game.js';
import {drawPlayer} from '../drawing/player.js';
import {deploy,recall} from '../drawing/sortie.js';
import {touch} from '../touch.js';
import {switchOrder,orderStatus,wingman} from '../glitch.js';
import {specialtyItems} from '../specialty.js';
import {spawnAce} from '../command.js';
import {spawnTriangles,spawnRedSquares} from '../utils.js';
if(!process.argv[2]){
  for(let id=0;id<5;id++)execFileSync(process.execPath,[process.argv[1],String(id)],{stdio:'inherit'});
  process.exit(0);
}
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const canvas=createCanvas(640,360),c=canvas.getContext('2d');
globalThis.document={createElement:()=>createCanvas(1,1),getElementById:()=>null};
s.setCanvas(canvas);s.setCtx(c);
const p=s.player,g=s.goldStar;
const debug=process.env.FRAMES;
function squad(n,red=false){
  (red?spawnRedSquares:spawnTriangles)(n);
  for(const [j,e] of s.enemies.slice(-n).entries()){
    e.x=56+j*521/(n-1);e.y=42+40*(j%2);e.reload=25+j*10;
  }
}
function start(id){
  let seed=438+id;
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  s.resetGame();s.setWave([0,2,3,1,8][id]);s.setWaveTransition(false);s.cinematic.playing=false;
  Object.assign(s.run,{progress:.72,clearAt:500,damage:1.2});
  Object.assign(p,{x:230,y:263,rotation:-Math.PI/2,targetRotation:-Math.PI/2,health:100,boostMeter:100,invulnerable:false});
  Object.assign(g,{x:265,y:263,alive:true,health:200});
  s.setShootCooldown(0);specialtyItems()[id].install();
  const k=s.run.kit;
  if(id===0){s.run.triple=1;wingman().ranks=[2,3,0];}
  if(id===1){p.health=p.maxHealth=175;wingman().ranks=[2,1,3,1,1];}
  if(id===2){specialtyItems()[0].install();s.run.twin=1;wingman().ranks=[1,2,3,2,2];}
  if(id===3){s.run.triple=1;wingman().ranks=[2,3,2,2,2];}
  if(id===4){k.types=[1,2];k.mods[12]=1;wingman().ranks=[3,3,3,3,3];p.health=72;}
  if(id!==4)spawnAce([7,8,5,7][id]);
  squad(id===3?9:6);
  if(id===0)k.mods[3]=2;
}
function pilot(id,t){
  if(t===deploy[id]||t===recall[id]){
    console.log('Order',id,t,orderStatus(),p.boostMeter,s.run.kit.mounts[0]?.ammo,p.x,p.y,g.x,g.y);
    switchOrder(id===3&&t===recall[id]?'switch':'return');
    console.log(s.run.notice);
  }
  if(id===3&&(t===292||t===338)){
    switchOrder();console.log(t,s.run.notice);
  }
  if(id===3&&t===335){
    spawnTriangles(3);
    s.enemies.slice(-3).forEach((e,i)=>{e.x=g.x+76*(i-1);e.y=g.y-93;});
  }
  if(t===137||t===257)squad(5,t===257);
  if(id===2&&t===125)squad(4,true);
  // Put a patrol across the outbound drill and the return pulse.
  if(id===2&&(t===64||t===156)){
    spawnTriangles(3);
    s.enemies.slice(-3).forEach((e,i)=>{
      e.x=t===64?360:p.x+[-90,88,0][i];e.y=t===64?65+53*i:p.y-(i===2?100:26);
    });
  }
  if(id===2&&t>=45&&t<=64){touch.move={x:0,y:-1,speed:.65};return;}
  const x=id===4&&t>160?Math.max(96,450-(t-160)*5):id===1||id===3?230+210*Math.min(1,Math.max(0,(t-48)/64))-252*Math.max(0,(t-185)/175):
    id===2?345+22*Math.sin(t*.022):330-145*Math.cos(t*.023);
  const y=id===2?258:234+39*Math.sin(t*.042);
  touch.move={x:x-p.x,y:y-p.y,speed:Math.min(1,Math.hypot(x-p.x,y-p.y)/6)};
}
for(const id of process.argv.slice(2).map(Number)){
  start(id);
  const encoder=debug?null:spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','640x360','-r','30','-i','-','-an','-vcodec','libx264','-threads','2','-pix_fmt','yuv420p','-vf','scale=480:270','-crf','26','-movflags','+faststart','clips/'+id+'.mp4'],{stdio:['pipe','ignore','inherit']});
  for(let t=0;t<(id===3?420:360);t++){
    pilot(id,t);simulate();
    if(s.run.kit.wingman?.tow?.hit.size)console.log('hit',t,s.run.kit.wingman.tow.hit.size);
    if(id===4&&t>recall[id]&&t%15===0)console.log("Dock",t,orderStatus());
    if(t%2)continue;
    renderFrame(false);drawPlayer();
    if(debug&&t%60===30)writeFileSync('/tmp/game'+id+'_'+t+'.jpg',canvas.toBuffer('image/jpeg'));
    if(encoder&&!encoder.stdin.write(canvas.data()))await once(encoder.stdin,'drain');
  }
  console.log('end',id,p.health,g.health,s.score,s.run.kit.fleet.length);
  if(encoder){encoder.stdin.end();if((await once(encoder,'exit'))[0])throw Error('Encoding failed');}
}
