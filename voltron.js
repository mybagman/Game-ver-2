import {tiers,launch,recoverPilot,hardware,seconds,core} from './ultimate.js';
import {beginFleetFusion,endFleetFusion} from './commander.js';
import {resetStation} from './glitch.js';
import {appearance} from './mastery.js';
// Gold Star ultimate. Player and mask become one original winged strike craft.
import * as s from './state.js';
import {sfx,engine} from './sound.js';
import {mask,shape,ronin} from './drawing/ronin.js';

export const forms=[
  {name:'Inferno Fusion',effect:'Seven searing homing shots.',color:'#ff692e'},
  {name:'Bastion Fusion',effect:'Reflect bullets and resist damage.',color:'#54ecff'},
  {name:'Constellation Fusion',effect:'Orbiting guns and hull repair.',color:'#d69aff'}
];
export const fusionLane=()=>s.run.path[0]?.lane??0;
const fusionName=()=>tiers[(s.run.kit?.ultimate?.n||s.run.fusion||1)-1];
const sequence=132;
function blocked(){
  const {run:r,player:p,goldStar:g}=s;
  if(r.loss||r.defeat||r.arrival||r.visitor||r.pair?.dockAt!=null||r.pair?.grab?.held||
    r.pair?.freeze?.held||r.pair?.stunUntil>s.frameCount||p.boosting||p.dashing||p.ramMode)return 'Wait for combat';
  if(r.empUntil>s.frameCount)return 'Mask offline';
  if(r.kit&&(!r.guard||r.kit.homeFleet||r.kit.wingman?.tow))return 'Recall Glitch for fusion';
  if(!r.fusion)return 'Unlock Fusion in Upgrades';
  if(r.kit?.id===1&&r.kit.empty)return 'Weapons offline • Recharge to full';
  if(r.cooldown)return 'Fusion recharge   '+Math.ceil(r.cooldown/60)+'s';
  if(!g.alive||g.health<=0||p.health<=0)return 'Waiting for mask reboot';
  if(p.boostMeter<50)return 'Need 50 charge';
  if(Math.hypot(p.x-g.x,p.y-g.y)>Math.max(90,s.goldStarAura.radius))return 'Move closer to Gold Star';
  if(s.waveTransition||s.cinematic.playing||s.gameOver||r.page||p.voltronMode||r.transform)return 'Wait for combat';
  return '';
}
export function canActivateVoltron(){return !blocked();}
export function activateVoltron(){
  const reason=blocked(),r=s.run;
  if(reason){
    r.notice=reason;r.until=s.frameCount+95;return false;
  }
  Object.assign(s.player,{boosting:false,ramMode:false,dashing:false,megaCannonCharging:false});
  r.fusionAt=s.frameCount;
  ignite();
  return true;
}
function ignite(){
  const p=s.player,r=s.run;
  r.transform=0;
  resetStation();
  p.voltronMode=true;p.voltronTimer=Math.round(seconds(r.fusion)*60*p.boostMeter/100);
  p.voltronPowerMultiplier=r.kit?.id===4?1+.1*r.fusion:1.45+.2*r.fusion;
  p.boostMeter=0;
  Object.assign(s.goldStar,{voltronMerged:true,x:p.x,y:p.y});
  if(r.kit)launch(r.kit,r.fusion);
  if(r.kit?.id===4)beginFleetFusion(r.kit,s.frameCount);
  s.clearLightning();sfx('cannon');
}
export function deactivateVoltron(){
  if(!s.player.voltronMode)return;
  Object.assign(s.player,{voltronMode:false,voltronTimer:0,voltronPowerMultiplier:1});
  Object.assign(s.goldStar,{voltronMerged:false,x:Math.min(s.canvas.width-20,s.player.x+45),y:s.player.y});
  if(s.run.kit?.fusionBay)endFleetFusion(s.run.kit);
  recoverPilot(s.run.kit);
  s.run.cooldown=45*60;
}
export function updateVoltron(){
  const p=s.player;
  if(s.run.cooldown>0&&!s.waveTransition)s.run.cooldown--;
  if(!p.voltronMode)return;
  if(s.waveTransition)return;
  if(!s.goldStar.alive||p.health<=0||--p.voltronTimer<=0){deactivateVoltron();return;}
  s.goldStar.x=p.x;s.goldStar.y=p.y;
  if(s.run.kit?.ultimate?.hull)s.goldStar.health=p.health;
  else if(fusionLane()===2&&p.voltronTimer%60===0){
    s.repairHull(1+s.run.fusion);
    s.goldStar.health=Math.min(s.goldStar.maxHealth,s.goldStar.health+2);
  }
}
export function drawVoltronUI(c){
  if(!s.run.fusion)return;
  c.save();c.textAlign='center';c.font='bold 14px monospace';
  const active=s.player.voltronMode;
  c.fillStyle=active?'#fff8a2':'#71f9ff';
  const resist=s.frameCount<s.run.fusionResistUntil?'   /   BOSS RESIST':'';
  c.fillText(active?fusionName()+'   /   '+(s.player.voltronTimer/60).toFixed(1)+'s'+resist:blocked()||'FUSION READY   '+(seconds(s.run.fusion)*s.player.boostMeter/100).toFixed(1)+'s',s.canvas.width/2,133,s.canvas.width*.56);
  c.restore();
}

// Paired catapults align with the two physical launch points at game scale.
// Each gold light represents a live escort. The shop cycles a launch preview.
function fleetCarrier(c,t,spread,wings,n){
  const bay=s.run.kit.fusionBay,roster=s.run.kit.fleet;
  const ink='#0c0b24',metal='#ede6ff',shadow=wings?.shade||'#422574';
  const paint=wings?.paint||'#9150cf',ion=wings?.trail||'#ff76de',gold='#ffc54c';
  const panel=(color,...v)=>shape(c,color,...v);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const plume=6+3*Math.sin(t*.32+side);
    panel(ion,3,18,15,18,9,34+plume);
    panel('#fff6d4',6,18,12,18,9,29+plume*.5);
    panel(ink,0,-42,15,-18,27,-9,47,15,37,26,15,20,0,28);
    panel(shadow,0,-34,14,-15,36,7,31,22,16,16,0,24);
    panel(paint,4,-24,23,-6,20,13,8,21);
    panel(metal,0,-37,11,-17,6,-10,0,-14);
    panel(ion,1,-31,5,-19,1,-14);
    panel(gold,5,14,24,2,21,9,9,19);
    c.save();c.translate(32*spread,0);
    panel(ink,-12,-17,-6,-32,5,-32,12,-17,11,22,4,31,-9,26);
    panel(metal,-10,-16,-5,-29,4,-29,10,-15,9,19,4,27,-7,24);
    panel(shadow,-7,-16,-4,-26,3,-26,7,-15,6,19,2,25,-5,20);
    c.fillStyle=ink;c.fillRect(-4,-20,8,39);
    c.fillStyle=ion;c.fillRect(-5,-20,1.5,35);c.fillRect(3.5,-20,1.5,35);
    const age=bay?(bay.side===-side&&bay.launched!=null?t-bay.launched:99):(t+side*6)%24;
    const u=Math.min(1,Math.max(0,age/12));
    panel('#fff9db',-3,-18+32*u,0,-23+32*u,3,-18+32*u,0,-20+32*u);
    if(u<1){
      c.globalAlpha=1-u;
      panel(ion,-7,-21,0,-48,7,-21);
      panel('#fff',-3,-22,0,-38,3,-22);
      c.globalAlpha=1;
    }
    for(let i=0;i<3;i++){
      const slot=i*2+(side>0?1:0);
      if(slot>=(bay?.cap??6))continue;
      const lit=bay?roster[slot]?.health>0:t%96>=slot*12;
      c.fillStyle=lit?gold:shadow;c.fillRect(7,-11+i*9,3,6);
    }
    panel(ion,-4,24,5,25,2,32+plume);
    panel('#fff',-2,24,4,25,2,33);
    if(wings){
      panel(wings.trim,10,-3,24,-18,15,12,10,16);
      panel(paint,11,0,20,-11,14,10,11,14);
    }
    c.restore();c.restore();
  }
  core(c,4,n,t);
}

export function apex(c,x,y,size,t,spread=1,preview=0){
  c.save();c.translate(x,y);c.scale(size,size);
  const k=s.run.kit,n=preview||k?.ultimate?.n;
  if(k&&n){
    hardware(c,k.id,n,t,preview?null:k.ultimate);
    if(k.id!==4||n===3){c.restore();return;}
  }
  const lane=fusionLane(),scheme=appearance(s.run.kit?.id);
  const wings=scheme?.count>=10?scheme:null;
  if(s.run.kit?.id===4){
    fleetCarrier(c,t,spread,wings,n);
    c.restore();return;
  }
  const color=wings?.trail||forms[lane].color;
  const p=(color,...args)=>shape(c,color,...args);
  if(lane===1){
    c.lineWidth=3;c.strokeStyle=color;
    for(let i=0;i<6;i++){
      const a=t*.025+i*Math.PI/3;
      c.beginPath();c.arc(0,0,47,a,a+.88);c.stroke();
    }
  }
  if(lane===2)for(let i=0;i<4;i++){
    const a=t*.045+i*Math.PI/2;
    c.save();c.translate(Math.cos(a)*47,Math.sin(a)*47);
    p(color,0,-9,6,1,0,9,-6,1);p('#fff',0,-5,3,0,0,4,-3,0);c.restore();
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.save();c.translate(6,1);c.rotate((1-spread)*1.34);
    for(let j=2;j>=0;j--){
      const d=[44,33,37][lane]-j*7,h=[-32,-20,-24][lane]+j*23;
      if(wings){
        // Feather tips sweep in sequence, inside the existing wing silhouette.
        const glow=(1+Math.sin(t*.11-j*1.4))/2;
        p('#ffcf5a',d-18,h+6,d+6,h-7,d-4,h+10);
        p(wings.trim,d-12,h+5,d+4,h-5,d-5,h+5+4*glow);
      }
      p('#170d23',0,-10,d+4,h-5,d-6,h+14,1,18);
      p(color,0,-7,d,h,d-7,h+10,0,16);
      p('#fff3a0',2,-6,d,h,d-9,h+5);
      p(wings?.shade||['#d62945','#186ab2','#783aa9'][lane],5,1,d-8,h+8,3,14);
      if(wings){
        const z=.24+.68*((t/48+j/3)%1);
        const x=3+(d-3)*z,y=-6+(h+6)*z;
        p('#ffffff',x,y-5,x+1,y-1,x+5,y,x+1,y+1,x,y+5,x-1,y+1,x-5,y,x-1,y-1);
      }
    }
    c.restore();
    p(wings?.trail||'#28dffc',5,12,16,9,9,39+Math.sin(t*.4)*5);
    p('#fff',8,12,13,11,9,31);
    p('#170d23',0,-34,15,-7,12,20,0,14);
    p('#fff6d3',0,-31,11,-7,8,15,0,10);
    p(wings?.paint||'#f44c21',1,-18,5,-5,4,11,0,13);
    c.restore();
  }
  core(c,k?.id??0,n,t);c.restore();
}
export function fusionFrame(c,w,h){
  const t=sequence-s.run.transform,k=Math.min(w/960,h/540);
  c.save();c.fillStyle='#080719';c.fillRect(0,0,w,h);
  c.translate((w-960*k)/2,(h-540*k)/2);c.scale(k,k);
  c.beginPath();c.rect(0,0,960,540);c.clip();
  for(let i=0;i<64;i++){
    const a=i*2.4,d=(i*147+t*11)%600;
    c.save();c.translate(480,258);c.rotate(a);
    c.fillStyle=i%3?'#392646':'#9d3a34';c.fillRect(d,0,110,i%5+1);c.restore();
  }
  if(t<50){
    ronin(c,230+t*3,264,1.35,t);
    mask(c,790-t*4,252,280+t,true);
  }else{
    if(t===50)sfx('win');
    c.fillStyle='#e13a26';c.beginPath();c.arc(480,250,159,0,Math.PI*2);c.fill();
    apex(c,480,257,4+Math.min(1,(t-50)/27),t,Math.min(1,(t-50)/30));
    if(t<65){c.fillStyle='rgba(255,236,150,'+((65-t)/15)+')';c.fillRect(0,0,960,540);}
  }
  c.fillStyle='#060617';c.fillRect(0,0,960,48);c.fillRect(0,450,960,90);
  c.textAlign='center';c.font='italic 900 39px sans-serif';c.fillStyle='#ffe895';
  c.fillText(t<50?'TWO MINDS. ONE TARGET.':'GOLD STAR   //   '+fusionName().toUpperCase(),480,501);
  c.restore();
  if(--s.run.transform===0)ignite();
}
