import {dropOnLoss} from '../progression.js';
import * as s from '../state.js';
import {engine,scene,sfx,dialogue} from '../sound.js';
import {apex} from '../voltron.js';
import {drawPlayer8Bit} from './player.js';
import {mask,shape} from './ronin.js';
import {ring} from './armada.js';

const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
const tau=2*Math.PI;
export function beginLoss(live=false){
  if(s.run.loss)return;
  const p=s.player;
  dropOnLoss();
  p.health=0;p.lives=Math.max(0,p.lives-1);
  const r=s.run,g=r.trio;
  const calls=['Cheetah! Cheetahhhhhh!','It’s not over yet!','Stay with me, Cheetah!','Cheetah? Answer me.'];
  const count=r.lossCount=(r.lossCount||0)+1;
  let line=calls[(count-1)%calls.length],hint=false;
  // The revived formation survives Continue, but is discarded on a new wave.
  if(g?.returned && !g.assist && (!g.done || r.pair)){
    g.losses=(g.losses||0)+1;
    if(g.losses===3){
      g.assist=true;
      g.repair=null;
      if(r.pair)r.pair.spiral=null;
      r.notice='GLITCH   /   DAMAGE REDUCED   •   DRONES OFFLINE';
      r.until=s.frameCount+280;
    }
  }
  if(g&&!g.done&&!g.returned){
    g.losses=(g.losses||0)+1;
    if(g.losses>=2&&!g.hinted&&g.ships[2].health>0&&p.lives){
      hint=g.hinted=true;
      line='M seems to be the key to their survival. Take her down and we can defeat the rest.';
    }
  }
  if(live){
    r.radio='GLITCH   /   '+line;r.radioUntil=s.frameCount+(hint?260:112);
    sfx('rupture');dialogue('GLITCH',line);
    if(r.pair){r.pair.grab=r.pair.freeze=null;r.pair.stunUntil=0;}
    r.ingress=null;r.glideX=r.glideY=0;
    s.filterLightning(l=>Math.hypot(l.x-s.canvas.width/2,l.y-s.canvas.height/2)>105);
    return;
  }
  const still=document.createElement('canvas');
  still.width=s.canvas.width;still.height=s.canvas.height;
  still.getContext('2d').drawImage(s.canvas,0,0);
  r.loss={tick:0,still,final:!p.lives,line,hint};
  engine(false);scene('impact');sfx('rupture');
}

function fragments(c,t){
  const u=1-Math.exp(-Math.max(0,t)/31);
  c.save();
  for(let i=0;i<8;i++){
    const a=i*tau/8,drift=a+tau/16,d=(96+97*Math.sin(i*13)**2)*u;
    c.save();c.translate(Math.cos(drift)*d,Math.sin(drift)*d+u*u*56);
    c.rotate((i%2?1:-1)*u*(2+i*.42));
    c.beginPath();c.moveTo(0,0);c.arc(0,0,128,a,a+tau/8+.01);c.closePath();c.clip();
    c.rotate(s.player.rotation+Math.PI/2);
    if(s.player.voltronMode)apex(c,0,0,1.1,s.frameCount);
    else drawPlayer8Bit(c,{...s.player,x:0,y:0,rotation:-Math.PI/2},3);
    c.restore();
  }
  c.restore();
}
export function fireball(c,t){
  const u=ease(t/53),fade=1-ease((t-16)/40);
  c.save();c.globalAlpha=fade;
  ring(c,0,0,18+220*u,'#ffd781',7*(1-u)+1);
  ring(c,0,0,28+272*u,'#ffe7ca77',4);
  for(let i=0;i<56;i++){
    c.save();c.rotate(2.4*i);
    const x=18+(1-Math.exp(-t/22))*(94+i*19%355);
    shape(c,i%3?'#ffaf45':'#fffdd9',x,0,x-34,-2,x-86*(1-u),0,x-31,2);
    c.restore();
  }
  for(let j=0;j<3;j++)for(let i=0;i<15;i++){
    const a=i*2.4,d=(13+65*u)*(1-j*.27)*(1+.38*Math.cos(13*i));
    c.fillStyle=['#e33817','#ff9224','#ffef9f'][j];
    c.beginPath();c.arc(d*Math.cos(a),d*Math.sin(a),12+18*Math.sin(i*7+t*.07)**2,0,tau);c.fill();
  }
  const flash=c.createRadialGradient(0,0,5,0,0,210);
  flash.addColorStop(0,'#ffffff');flash.addColorStop(.4,'#ffd978aa');flash.addColorStop(1,'#ff592200');
  c.fillStyle=flash;c.fillRect(-210,-210,420,420);c.restore();
}

export function lossFrame(c,w,h){
  const {loss}=s.run,{final,still,line,hint}=loss,frame=loss.tick++,p=s.player;
  const t=hint&&frame>80?Math.max(80,frame-227):frame;
  const k=Math.min(w/960,h/540),focus=ease(t/18),blast=t-18;
  const returnToPlay=final?0:ease((t-86)/34);
  const zoom=1+focus*(1-returnToPlay)*.76;
  const shake=blast<0?0:Math.max(0,1-blast/22)*9*k;
  const x=p.x+(w/2-p.x)*focus,y=p.y+(h*.42-p.y)*focus;
  c.save();c.fillStyle='#040713';c.fillRect(0,0,w,h);
  c.save();
  c.translate(x+shake*Math.sin(t*13),y+shake*Math.cos(t*6));c.scale(zoom,zoom);
  c.drawImage(still,-p.x,-p.y);c.restore();
  c.fillStyle='rgba(4,5,20,'+(.74*focus)+')';c.fillRect(0,0,w,h);
  c.save();c.translate(x,y);c.scale(k*(.4+.6*focus),k*(.4+.6*focus));
  c.save();c.globalAlpha=1-ease((blast-27)/50);fragments(c,blast);c.restore();
  if(blast>=0&&blast<57)fireball(c,blast);
  if(t<18){
    ring(c,0,0,145-5*t,'#ff5442',4);
    shape(c,'#fff5bc',-410,10,-10,-6,409,-10,10,6);
  }
  c.restore();

  if(t===41)dialogue('GLITCH',line);
  if(t>=35&&(final||t<102)){
    c.save();if(!final)c.globalAlpha=1-ease((t-87)/15);c.translate(w/2,h*.73+32*k*(1-ease((t-35)/11)));c.scale(k,k);
    c.fillStyle='#070b1df5';c.fillRect(-322,-42,644,113);
    c.fillStyle='#ff6545';c.fillRect(-322,-42,644,4);
    mask(c,-257,12,96,true);
    c.textAlign='left';c.font='italic 900 34px sans-serif';
    c.fillStyle='#fff2d6';c.fillText(final?'SIGNAL LOST':'SHIP DESTROYED',-189,4);
    c.font='bold 21px monospace';c.fillStyle='#85ffff';
    if(hint){
      const [first,last]=line.split('. ');
      c.font='bold 20px sans-serif';c.fillText(first+'.',-189,31,492);c.fillText(last,-189,56,492);
    }else c.fillText(line,-189,40,492);
    c.fillStyle='#ffd680';c.fillText('× '+p.lives,227,2);c.restore();
  }
  if(!final&&t>=86){
    if(t===86)sfx('launch');
    const a=returnToPlay,cy=h*1.16-h*.66*a;
    ring(c,w/2,cy,55*k,'#68efff',3);
    drawPlayer8Bit(c,{...p,x:w/2,y:cy,rotation:-Math.PI/2},Math.max(1,2.2*k));
  }
  c.restore();
  return t>=(final?139:120);
}
