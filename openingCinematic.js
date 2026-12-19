import { ronin, mask, hollow } from './drawing/ronin.js';
import { scene, sfx, soundLabel } from './sound.js';

// Original arcade prologue, in a 960 x 540 virtual frame.
const shots=[
  ['AOTEAROA   /   THE LAST RONIN','They wired Gold Star into my skull the day I was born.',240],
  ['GOLD STAR   /   MASK AI','The Hollow eats planets. Those ships are its teeth.',225],
  ['GOLD STAR   /   INTERCEPTED TRANSMISSION','One voice on the South Island, still calling your name. Your family.',255],
  ['CHEETAH MAN   /   WEAPONS FREE','Tell them I’m coming home. Tell the Hollow to duck.',168],
  ['GOLD STAR   /   LAUNCH','A thousand ships, chief.    “Good. I hate a fair fight.”',240],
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
    const close=t>148;
    ronin(c,close?465:341+t*.17,close?274:236,close?2.65+t*.001:.96+t*.001,t);
    if(close) {
      c.fillStyle='#140c21';c.fillRect(0,40,960,65);c.fillRect(0,352,960,58);
      glow(c,352+Math.sin(t*.09)*13,224,38,'#81ffff');
    }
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
// Low-angle full-body silhouette. Sword, legs, scarf and shoulders are
// separate layers so the draw and the final stance have distinct poses.
function lastStand(c,t){
  sky(c,t,.42);
  const u=Math.min(1,Math.max(0,(t-32)/60)),swing=u*u*(3-2*u);
  glow(c,495,246,345,'#fc4234');disk(c,492,250,184,'#ff8544');
  for(let j=0;j<12;j++){
    c.fillStyle='#4d1833';c.fillRect(210,246+j*14,600,1+j*.64);
  }
  for(let i=0;i<37;i++){
    const x=i*29-45,y=215+rand(i)*171;
    c.fillStyle='#17132a';c.fillRect(x,y,34,440-y);
    c.fillStyle='#d45540';c.fillRect(x,y,27,3);
    for(let j=0;j<6;j++)c.fillRect(x+6,y+14+j*15,4,5);
  }
  poly(c,'#070b19',0,371,340,347,672,369,960,340,960,480,0,480);
  c.save();c.translate(470,172);c.scale(.88+t*.00075,.88+t*.00075);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(swing*11,0);
    poly(c,'#0a0919',-8,79,54,80,102,174,131,226,159,245,77,244,54,176,0,142);
    poly(c,'#443448',8,133,54,100,91,171,56,158);
    poly(c,'#a32c37',55,156,95,170,114,222,79,211);
    poly(c,'#ffaf33',63,162,97,177,99,183,66,170);
    poly(c,'#120e22',42,28,100,53,139,123,113,148,75,101);
    poly(c,'#a42238',73,51,100,58,122,99,98,114);
    poly(c,'#ffd68a',100,111,128,99,132,107,104,119);
    c.restore();
  }
  poly(c,'#701631',-56,80,57,80,87,167,36,148,0,175,-64,150,-97,182);
  ronin(c,0,-18,.49,t);
  poly(c,'#ffb138',-53,95,58,95,54,106,-58,108);
  c.save();c.translate(121,128);c.rotate(.36-swing*1.08);
  poly(c,'#171128',-62,-10,215,-17,265,-33,245,0,194,10,-64,10);
  poly(c,'#9dbacf',12,-6,215,-11,253,-26,228,1,11,6);
  poly(c,'#fffdda',10,4,220,-4,251,-24,230,2,12,9);
  c.fillStyle='#ffb232';c.fillRect(9,-24,7,48);
  if(t>=83 && t<120)glow(c,218,-8,60*Math.sin((t-83)/37*Math.PI),'#fff');
  c.restore();c.restore();
  for(let i=0;i<43;i++){
    c.fillStyle=i%2?'#ffbd50':'#ff6947';
    c.fillRect(960*fract(rand(i)-t*.0008),420*fract(rand(i+71)-t*.002),2+i%5,2);
  }
}
export function renderOpeningCinematic(c,w,h){
  if(!seq.active)return false;
  const i=seq.sceneIndex,t=seq.sceneFrame,[place,text,length]=shots[i];
  if(i===1 && [72,126,185].includes(t))sfx('blast');
  if(i===2 && t===30)sfx('clear');
  if(i===3 && t===44)sfx('boost');
  if(i===4 && t===0)sfx('launch');
  if(i===5 && t===0)sfx('win');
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
  }else if(i===3)lastStand(c,t);
  else if(i===4)flight(c,t,true);
  else{
    sky(c,t,6); glow(c,740,197,318,'#bf193d');
    disk(c,735,218,172,'#dc343c');
    ronin(c,729,262,1.31+t*.0007,t);
    poly(c,'#0c0e22',0,40,525,40,397,540,0,540);
    poly(c,'#ed4033',0,336,486,310,465,327,0,344);
    c.textAlign='left';c.font='italic 900 91px sans-serif';
    for(const [str,y] of [['CHEETAH',219],['MAN',305]]){
      c.fillStyle='#c82635';c.fillText(str,29,y+6,442);
      const metal=c.createLinearGradient(0,y-70,0,y);
      metal.addColorStop(0,'#a5faff');metal.addColorStop(.48,'#ffffff');
      metal.addColorStop(.5,'#8362bb');metal.addColorStop(1,'#ffc8ac');
      c.fillStyle=metal;c.fillText(str,33,y,442);
    }
    c.font='bold 20px monospace';c.fillStyle='#ffcc62';c.fillText('R O N I N   /   G O L D   S T A R',36,119);
    c.fillStyle='#c8ecff';c.font='bold 17px monospace';c.fillText('WASD  MOVE    ARROWS  FIRE    E  DASH',36,405);
    c.fillText('MASK  AUTO-COLLECT    DOCK  UPGRADES',36,435);
  }
  c.fillStyle='#02061444';for(let j=0;j<540;j+=4)c.fillRect(0,j,960,1);
  if(i<5){
    c.fillStyle='#040c1ef5';c.fillRect(0,410,960,130);
    c.textAlign='left';c.font='bold 17px monospace';c.fillStyle='#58f7d8';
    c.fillText(place,44,445);
    c.font='bold 22px monospace';c.fillStyle='#f4faff';
    const line=i===4 && t>=105?'“Good. I hate a fair fight.”':i===4?'A thousand ships, chief.':text;
    if(i===4 && t>=105){c.fillStyle='#ffce65';c.fillRect(40,423,435,28);c.fillStyle='#0d1525';c.fillText('CHEETAH MAN',48,445);c.fillStyle='#fff';}
    c.fillText(line.slice(0,Math.floor(t*.9)),44,486,870);
  }
  c.fillStyle='#04091b';c.fillRect(0,0,960,40);
  c.fillStyle='#bfdaff';c.textAlign='left';c.font='bold 15px monospace';
  c.fillText(soundLabel(),30,26);c.textAlign='right';c.fillText('ENTER / ESC   SKIP',930,26);
  c.fillStyle='#ffbe52';c.fillRect(0,536,960/shots.length*(i+t/length),4);
  c.globalAlpha=Math.max(0,1-Math.min(t,length-t)/16);
  c.fillStyle='#020513';c.fillRect(0,0,960,540);
  c.restore();
  if(++seq.sceneFrame>=length){seq.sceneFrame=0;seq.sceneIndex++;}
  if(seq.sceneIndex===shots.length)seq.active=false;
  return seq.active;
}
