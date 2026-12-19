import { ronin, mask, hollow } from './drawing/ronin.js';
import { scene, sfx, soundLabel } from './sound.js';

// Original arcade prologue, in a 960 x 540 virtual frame.
const shots=[
  ['AOTEAROA   /   AFTER THE BLACKOUT','I’m Cheetah Man. My mask and I have shared a mind since birth.',285],
  ['GOLD STAR   /   MY MASK’S AI','The Hollow sent these ships. It devours worlds. Earth is next.',315],
  ['SOUTH ISLAND   /   DISTRESS SIGNAL','I caught a voice on resistance radio. It might be your family.',285],
  ['CHEETAH MAN   /   LAUNCH','Gold Star, gather supplies. I’ll cut through to the Hollow.',270],
  ['','',180]
];
export const openingCinematicState={active:false,sceneIndex:0,sceneFrame:0};
const seq=openingCinematicState;
export function startOpeningCinematic(){
  Object.assign(seq,{active:true,sceneIndex:0,sceneFrame:0});scene('intro');
}
export function skipOpeningCinematic(){seq.active=false;}
export function isOpeningCinematicComplete(){return !seq.active;}
const tau=2*Math.PI;
const fract=n=>n-Math.floor(n);
const rand=i=>fract(Math.sin(i*167.82+43.7)*9723);
function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function poly(c,color,...xy){
  c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
  c.closePath();c.fill();
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');disk(c,x,y,r,g);
}
function sky(c,t,speed){
  const grad=c.createLinearGradient(0,0,0,540);
  grad.addColorStop(0,'#030616');grad.addColorStop(1,'#172750');
  c.fillStyle=grad;c.fillRect(0,0,960,540);
  glow(c,740,230,420,'#512e79');
  for(let i=0;i<180;i++){
    const z=rand(i+500),x=1000*fract(rand(i)-t*speed*(.3+z)/1000);
    c.fillStyle=i%5?'#a6c9eb':'#ffffdc';
    c.fillRect(x,rand(i+300)*540,1+speed*z*1.6,1+z);
  }
}
function fighter(c,x,y,size,t){
  c.save();c.translate(x,y);c.scale(size,size);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    glow(c,-74,18,55,'#31caff');
    poly(c,'#ee342e',-59,9,-132-15*Math.sin(t*.5),18,-59,27);
    poly(c,'#fffec4',-59,13,-100,18,-59,23);
    poly(c,'#601934',-48,6,-80,60,-20,46,38,6);
    poly(c,'#fa5c3e',-35,10,-70,55,-21,40,38,6);
    poly(c,'#ffd662',-71,54,-63,43,-11,31,-24,42);
    poly(c,'#172240',-66,8,-63,27,14,19,52,4);
    poly(c,'#76b8d7',-55,11,-51,21,21,14,44,4);
    c.restore();
  }
  poly(c,'#e6fbff',-44,-12,31,-14,103,0,31,14,-44,12);
  poly(c,'#4d73a5',-44,1,103,0,31,14,-44,12);
  poly(c,'#072c54',2,0,15,-10,37,-7,56,0,27,7);
  poly(c,'#54ffef',10,-2,18,-8,36,-5,45,-2);
  c.restore();
}
function companion(c,x,y,t){
  glow(c,x,y,48,'#ffb634');mask(c,x,y,50);
}
function orbit(c,t,attack){
  sky(c,t,.22);
  const x=540-t*.25, y=760-t*.2;
  glow(c,x,y,710,attack?'#ff422d':'#30ceff');
  disk(c,x,y,548,attack?'#ff7846':'#80efff');
  const globe=c.createRadialGradient(x-135,y-518,5,x,y-30,536);
  globe.addColorStop(0,attack?'#bb473c':'#359fd7');globe.addColorStop(1,'#060f2a');
  disk(c,x,y,541,globe);
  c.save();c.beginPath();c.arc(x,y,541,0,tau);c.clip();
  for(let i=0;i<94;i++){
    const px=rand(i)*1050-t*.22,py=rand(i+320)*320+190;
    c.fillStyle=attack?'#f9855138':'#a6f7ff42';c.fillRect(px,py,rand(i+45)*170,1+rand(i+55)*5);
  }
  c.restore();
  if(!attack){
    glow(c,653,194,170,'#ff6052');disk(c,653,194,104,'#ff7546');
    for(let j=0;j<3;j++){
      for(let k=0;k<11;k++){
        const px=k*115-180-t*.06*(j+1),py=228+48*j+rand(k+j*20)*61;
        poly(c,['#804057','#342447','#13152b'][j],px-160,430,px,py,px+165,430);
        poly(c,j?'#786082':'#ffe5b2',px-51,py+73,px,py,px+58,py+69,px,py+26,px-13,py+46);
      }
    }
    ronin(c,341+t*.12,236,.96+t*.0006,t);
  }else{
    glow(c,480,176,226,'#fe2159');
    hollow(c,480,166,94+t*.052,t);
    for(let i=0;i<11;i++){
      const age=fract((t-i*17)/215);
      const px=480+(i%2?-1:1)*age*(360+rand(i)*225),py=176+age*(rand(i+41)*280-90);
      c.save();c.translate(px,py);const k=.1+age*1.2;c.scale(k,k);
      poly(c,'#060918',-68,0,-12,-20,43,-12,75,0,5,15);
      poly(c,'#533561',-68,0,-12,-20,0,-5,75,0);
      c.fillStyle='#ff6241';c.fillRect(-17,1,40,3);
      c.restore();
      const a=t-50-i*14;
      if(a>=0 && a<60){
        c.fillStyle='#ff7562';c.fillRect(px,py,3,Math.min(a*16,340-py));
        if(a>18)glow(c,px,340,2*(a-18),'#ff904e');
      }
    }
  }
}
function flight(c,t,launch){
  sky(c,t,launch?12:.4);
  if(!launch){
    for(let i=0;i<9;i++){
      let x=i*145-120-t*.45;
      poly(c,'#101c38',x,0,x+65,0,x-35,540,x-100,540);
      c.fillStyle='#31739a';c.fillRect(x,105,80,5);
      c.fillStyle='#ff9953';c.fillRect(x-60,387,92,6);
    }
    c.fillStyle='#060e21';c.fillRect(0,400,960,140);
  }
  const x=launch?210+1.7*t+Math.max(0,t-170)**2*.075:450+t*.15;
  const y=launch?310-t*.4:266+Math.sin(t*.04)*5;
  fighter(c,x,y,launch?1.45:2.3,t);
  if(launch)companion(c,x-145,y-131+15*Math.sin(t*.05),t);
}
export function renderOpeningCinematic(c,w,h){
  if(!seq.active)return false;
  const i=seq.sceneIndex,t=seq.sceneFrame,[place,text,length]=shots[i];
  if(i===1 && [72,126,185].includes(t))sfx('blast');
  if(i===2 && t===30)sfx('clear');
  if(i===3 && t===0)sfx('launch');
  if(i===4 && t===0)sfx('win');
  c.save();
  c.fillStyle='#020513';c.fillRect(0,0,w,h);
  const scale=Math.min(w/960,h/540);
  c.translate((w-960*scale)/2,(h-540*scale)/2);c.scale(scale,scale);
  c.beginPath();c.rect(0,0,960,540);c.clip();
  if(i<2) orbit(c,t,i===1);
  else if(i===2){
    flight(c,t,false);
    poly(c,'#100e21',0,0,358,0,203,540,0,540);
    poly(c,'#ffbe44',354,0,363,0,208,540,199,540);
    mask(c,154,202,234,true);
    for(let k=0;k<44;k++){
      const a=4+Math.abs(Math.sin(t*.1+k*.7)*Math.cos(t*.04+k*.14))*42;
      c.fillStyle='#56f9ef';c.fillRect(32+k*5,332-a/2,3,a);
    }
  }else if(i===3)flight(c,t,true);
  else{
    sky(c,t,6); glow(c,740,197,318,'#bf193d');
    disk(c,735,218,172,'#dc343c');
    ronin(c,729,262,1.31+t*.0007,t);
    poly(c,'#0c0e22',0,40,525,40,397,540,0,540);
    poly(c,'#ed4033',0,336,486,310,465,327,0,344);
    c.textAlign='left';c.font='italic 900 91px sans-serif';
    for(const [str,y] of [['CHEETAH',219],['MAN',305]]){
      c.fillStyle='#c82635';c.fillText(str,29,y+6,442);
      c.fillStyle='#fff2d3';c.fillText(str,33,y,442);
    }
    c.font='bold 20px monospace';c.fillStyle='#ffcc62';c.fillText('R O N I N   /   G O L D   S T A R',36,119);
    c.fillStyle='#c8ecff';c.font='bold 17px monospace';c.fillText('WASD  MOVE    ARROWS  FIRE    E  DASH',36,405);
    c.fillText('MASK  AUTO-COLLECT    DOCK  UPGRADES',36,435);
  }
  c.fillStyle='#02061444';for(let j=0;j<540;j+=4)c.fillRect(0,j,960,1);
  if(i<4){
    c.fillStyle='#040c1ef5';c.fillRect(0,410,960,130);
    c.textAlign='left';c.font='bold 17px monospace';c.fillStyle='#58f7d8';
    c.fillText(place,44,445);
    c.font='bold 22px monospace';c.fillStyle='#f4faff';
    c.fillText(text.slice(0,Math.floor(t*.9)),44,486,870);
  }
  c.fillStyle='#04091b';c.fillRect(0,0,960,40);
  c.fillStyle='#bfdaff';c.textAlign='left';c.font='bold 15px monospace';
  c.fillText(soundLabel(),30,26);c.textAlign='right';c.fillText('ENTER / ESC   SKIP',930,26);
  c.fillStyle='#ffbe52';c.fillRect(0,536,192*(i+t/length),4);
  c.globalAlpha=Math.max(0,1-Math.min(t,length-t)/16);
  c.fillStyle='#020513';c.fillRect(0,0,960,540);
  c.restore();
  if(++seq.sceneFrame>=length){seq.sceneFrame=0;seq.sceneIndex++;}
  if(seq.sceneIndex===shots.length)seq.active=false;
  return seq.active;
}
