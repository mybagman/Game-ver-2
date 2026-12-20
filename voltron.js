// Gold Star ultimate. Player and mask become one original winged strike craft.
import * as s from './state.js';
import {sfx,engine} from './sound.js';
import {mask,shape,ronin} from './drawing/ronin.js';

const sequence=132;
function blocked(){
  const {run:r,player:p,goldStar:g}=s;
  if(r.empUntil>s.frameCount)return 'Mask offline';
  if(!r.fusion)return 'Unlock Ultimate fusion in the workshop';
  if(r.cooldown)return 'Recharging   '+Math.ceil(r.cooldown/60)+'s';
  if(!g.alive)return 'Waiting for mask reboot';
  if(p.boostMeter<50)return 'Need 50 charge';
  if(Math.hypot(p.x-g.x,p.y-g.y)>90)return 'Move closer to Gold Star';
  if(s.waveTransition||s.cinematic.playing||s.gameOver||r.page||p.voltronMode||r.transform)return 'Wait for combat';
  return '';
}
export function canActivateVoltron(){return !blocked();}
export function activateVoltron(){
  const reason=blocked(),r=s.run;
  if(reason){
    r.notice=reason;r.until=s.frameCount+95;return false;
  }
  r.transform=sequence;
  Object.assign(s.player,{boosting:false,ramMode:false,dashing:false,megaCannonCharging:false});
  engine(false);sfx('launch');
  return true;
}
function ignite(){
  const p=s.player,r=s.run;
  r.transform=0;
  p.voltronMode=true;p.voltronTimer=Math.round((4+2*r.fusion)*60*p.boostMeter/100);
  p.voltronPowerMultiplier=1.45+.2*r.fusion;
  p.boostMeter=0;
  Object.assign(s.goldStar,{voltronMerged:true,x:p.x,y:p.y});
  s.clearLightning();sfx('cannon');
}
export function deactivateVoltron(){
  if(!s.player.voltronMode)return;
  Object.assign(s.player,{voltronMode:false,voltronTimer:0,voltronPowerMultiplier:1});
  Object.assign(s.goldStar,{voltronMerged:false,x:Math.min(s.canvas.width-20,s.player.x+45),y:s.player.y});
  s.run.cooldown=45*60;
}
export function updateVoltron(){
  const p=s.player;
  if(s.run.cooldown>0&&!s.waveTransition)s.run.cooldown--;
  if(!p.voltronMode || s.waveTransition)return;
  if(!s.goldStar.alive||p.health<=0||--p.voltronTimer<=0){deactivateVoltron();return;}
  s.goldStar.x=p.x;s.goldStar.y=p.y;
}
export function drawVoltronUI(c){
  if(!s.run.fusion)return;
  c.save();c.textAlign='center';c.font='bold 14px monospace';
  const active=s.player.voltronMode;
  c.fillStyle=active?'#fff8a2':'#71f9ff';
  c.fillText(active?'GOLD STAR   /   '+(s.player.voltronTimer/60).toFixed(1)+'s':blocked()||'FUSION READY   '+((4+2*s.run.fusion)*s.player.boostMeter/100).toFixed(1)+'s',s.canvas.width/2,133,s.canvas.width*.56);
  c.restore();
}

export function apex(c,x,y,size,t,spread=1){
  c.save();c.translate(x,y);c.scale(size,size);
  const p=(color,...args)=>shape(c,color,...args);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    c.save();c.translate(6,1);c.rotate((1-spread)*1.34);
    for(let j=2;j>=0;j--){
      const d=39-j*7,h=-25+j*23;
      p('#170d23',0,-10,d+4,h-5,d-6,h+14,1,18);
      p('#ff8226',0,-7,d,h,d-7,h+10,0,16);
      p('#fff3a0',2,-6,d,h,d-9,h+5);
      p('#d62945',5,1,d-8,h+8,3,14);
    }
    c.restore();
    p('#28dffc',5,12,16,9,9,39+Math.sin(t*.4)*5);
    p('#fff',8,12,13,11,9,31);
    p('#170d23',0,-34,15,-7,12,20,0,14);
    p('#fff6d3',0,-31,11,-7,8,15,0,10);
    p('#f44c21',1,-18,5,-5,4,11,0,13);
    c.restore();
  }
  mask(c,0,0,27);c.restore();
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
  c.fillText(t<50?'TWO MINDS. ONE TARGET.':'GOLD STAR   //   APEX FUSION',480,501);
  c.restore();
  if(--s.run.transform===0)ignite();
}
