import { ronin, mask, hollow } from './drawing/ronin.js';
import { sfx, soundLabel, beginPrologue, endPrologue, dialogue, waitingForAudio } from './sound.js';

const shots=[
  [210,'EARTH   /   LOW ORBIT',''],
  [306,'ADMIRAL ELIAS KESTREL   /   THE HOLLOW','Earth left my daughter to die at Dock Nine. Now it’s my turn.',75],
  [207,'CHEETAH MAN','Not today, Elias.',93],
  [156,'CHEETAH MAN','To me, my Glitch.',20],
  [165,'STARBASE   /   LAUNCH BAY 01',''],
  [268,'CHEETAH MAN','We have to get to the ship before the Hollow finishes us all.',4],
  [240,'GLITCH','Second salvo inbound. Bay One is clear. I’ve marked the launch path.',3],
  [166,'FLIGHT COMPUTER',''],
  [119,'CHEETAH MAN','This is for you.',1],
  [112,'MISSION 01   /   DEFEND EARTH','']
];
export const openingCinematicState={active:false,sceneIndex:0,sceneFrame:0};
const seq=openingCinematicState;
export function startOpeningCinematic(){
  Object.assign(seq,{active:true,sceneIndex:0,sceneFrame:0});beginPrologue();
}
export function skipOpeningCinematic(){if(seq.active)endPrologue();seq.active=false;}
export function isOpeningCinematicComplete(){return !seq.active;}
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(x){const u=clamp(x);return u*u*(3-2*u);}
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function label(c,str,x,y,size,color='#fff',width=880){
  c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='left';c.fillText(str,x,y,width);
}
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
function fighter(c,x,y,size,t,hot=true){
  c.save();c.translate(x,y);c.scale(size,size);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    if(hot){
    glow(c,-74,18,55,'#31caff');
    poly(c,'#ee342e',-59,9,-132-15*Math.sin(t*.5),18,-59,27);
    poly(c,'#fffec4',-59,13,-100,18,-59,23);
    }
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
function fire(c,x,y,age,r){
  if(age<0||age>100)return;
  c.save();c.globalAlpha=1-ease((age-44)/56);
  const size=r*(.08+ease(age/24));
  glow(c,x,y,size*2,'#ff4016');
  for(let i=0;i<12;i++){
    const a=i*2.4,d=rand(i)*size*.8;
    disk(c,x+Math.cos(a)*d,y+Math.sin(a)*d-age*.36,size*(.3+rand(i+7)*.27),i%2?'#fd5325':'#ffb535');
    const b=age*(1+rand(i+14)*3);
    rect(c,'#ffd280',x+b*Math.cos(a),y+b*Math.sin(a)+age*age*.018,5,3);
  }
  disk(c,x,y-age*.42,size*.57,'#fff8c2');c.restore();
}
function smoke(c,t,opacity){
  c.save();c.globalAlpha=opacity;
  rect(c,'#241c2e',0,0,960,540);
  for(let j=0;j<42;j++){
    const x=1120*fract(rand(j)+t*.00043)-80,y=720*fract(rand(j+100)-t*.00078)-90;
    disk(c,x,y,75+rand(j+34)*103,['#463349','#372b3e','#5e4554','#2c273b'][j%4]);
  }
  c.restore();
}
function attack(c,t){
  sky(c,t,.23);
  glow(c,480,620,620,'#227fff');
  disk(c,480,724,487,'#9effff');
  const sea=c.createLinearGradient(0,232,0,440);
  sea.addColorStop(0,'#429cc6');sea.addColorStop(1,'#091438');
  disk(c,480,724,481,sea);
  c.save();c.beginPath();c.arc(480,724,481,0,tau);c.clip();
  poly(c,'#518478',80,295,264,309,315,286,385,308,348,347,377,375,339,397,338,459,214,389);
  poly(c,'#386164',538,246,693,273,732,343,661,325,621,365,569,356,583,390,537,443,493,379,432,363,470,320,537,309,499,281);
  for(let i=0;i<73;i++)rect(c,'#dafaff77',rand(i)*915-t*.17,248+rand(i+32)*195,20+rand(i+77)*130,1+i%4);
  c.restore();
  glow(c,480,132,200,'#de1146');hollow(c,480,133,76+t*.1,t);
  for(let i=0;i<12;i++){
    const a=t-18-i*11,side=i%2?1:-1,x=480+side*(42+rand(i)*272),y=264+Math.abs(x-480)*.38+rand(i+7)*40;
    if(a<0)continue;
    if(a===0)sfx('missile');
    if(a<47){
      const u=a/47,px=480+(x-480)*u,py=146+(y-146)*u-78*Math.sin(u*Math.PI);
      c.save();c.translate(px,py);c.rotate(Math.atan2(y-146-78*Math.PI*Math.cos(u*Math.PI),x-480));
      poly(c,'#ff5237',-88,0,-8,-5,9,0,-8,5);poly(c,'#fff5ae',-52,0,-7,-3,13,0,-7,3);c.restore();
    }
    if(a===47)sfx('blast');
    fire(c,x,y,a-47,42+rand(i+15)*32);
  }
}
function ruins(c,t){
  const g=c.createLinearGradient(0,0,0,420);
  g.addColorStop(0,'#252038');g.addColorStop(.47,'#95813f');g.addColorStop(1,'#fe562c');
  rect(c,g,0,0,960,440);disk(c,737,166,83,'#ffc453');
  for(let i=0;i<28;i++)rect(c,'#39253777',1150*fract(rand(i)-t*.0008)-210,57+rand(i+11)*208,80+rand(i+4)*250,4+i%9);
  for(let j=0;j<22;j++){
    const x=j*48-25,h=60+rand(j+12)*161;
    poly(c,'#21182a',x,410,x,386-h,x+27,374-h,x+43,395-h,x+58,410);
    for(let k=0;k<h/21;k++)rect(c,'#fa6b37',x+6,400-h+k*20,8,4);
    if(j%3===0)fire(c,x,370,(j*19+t)%100,52);
  }
  for(let i=0;i<74;i++){
    const x=rand(i)*1000,y=378+rand(i+101)*60,d=10+rand(i+89)*53;
    poly(c,'#100f20',x-d,449,x-d*.6,y-d*.4,x,y-d,x+d,y,x+d,449);
    poly(c,'#744049',x-d*.6,y-d*.4,x,y-d,x+d,y,x,y-d*.8);
  }
  for(let i=0;i<70;i++)rect(c,'#ffbd59',965*fract(rand(i)-t*.001),430*fract(rand(i+61)-t*.003),2+i%5,2);
}
// Human commander aboard the Hollow flagship.
function admiral(c,t){
  c.save();c.translate(480,215);const k=.92+.12*ease(t/195);c.scale(k,k);
  const ink='#100e20',gold='#ffc069';
  poly(c,ink,-251,238,-213,136,-91,86,-61,32,62,32,97,89,222,144,268,241);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    poly(c,'#26314b',11,225,84,91,210,143,253,239);
    poly(c,gold,89,98,198,138,170,148,90,117);
    poly(c,'#841c36',0,147,109,49,92,126,0,193);
    poly(c,gold,3,150,109,49,105,61,3,159);
    c.restore();
  }
  disk(c,0,185,13,gold);disk(c,0,185,8,'#98192e');
  poly(c,ink,-97,-86,-67,-143,74,-129,101,-61,70,63,25,119,-18,119,-74,64);
  poly(c,'#b36a59',-78,-73,75,-78,65,57,20,107,-15,106,-64,56);
  poly(c,'#f3ad85',-75,-69,-2,-77,-10,26,-31,47,-20,88,-58,52);
  poly(c,'#753946',0,-55,78,-74,64,18,31,56,48,15,3,-4);
  poly(c,'#713444',0,-8,16,35,-3,43,-15,36);
  poly(c,'#ffd19e',-1,-13,1,31,-12,35);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    poly(c,ink,7,-15,67,-41,49,-18,13,-7);
    poly(c,ink,10,-4,57,-17,43,7,21,5);
    poly(c,'#fff2cf',16,-3,53,-13,42,1,26,3);
    disk(c,32,-3,5,'#28425b');disk(c,32,-3,3,ink);
    poly(c,'#823745',26,12,53,6,38,14);
    poly(c,'#713044',24,38,42,58,46,79,36,58);
    c.restore();
  }
  const jaw=t<75?13+10*Math.sin(t*.51):t<266?6+5*Math.sin(t*.43):1;
  poly(c,ink,-33,57,6,62,34,53,13,62+jaw,-10,64+jaw);
  poly(c,'#fff2dd',-28,59,5,62,30,55,9,66,-9,66);
  poly(c,'#6e3440',-18,86,12,84,0,90);
  poly(c,ink,-86,9,-112,-71,-86,-136,15,-177,120,-153,89,-132,135,-113,92,-75,78,14,55,-70,6,-86,-54,-53,-24,-89,-77,-44);
  poly(c,'#b6b7c8',-84,-10,-100,-84,-76,-130,21,-164,104,-148,52,-122,117,-112,83,-88,75,-40,57,-81,2,-96,-35,-74,4,-120,-67,-66);
  poly(c,'#fff3db',-90,-98,-58,-133,23,-160,69,-152,-7,-135,-54,-97,-40,-122);
  poly(c,'#6c6382',-28,-111,30,-140,83,-145,36,-117,80,-99,1,-108);
  rect(c,'#191427',-88,-23,17,56);rect(c,'#fe344b',-86,-14,7,32);
  c.restore();
}
function throttle(c,t){
  const thrust=ease((t-36)/15);
  rect(c,'#11162c',0,0,960,540);
  poly(c,'#303752',40,435,200,75,897,75,792,435);
  poly(c,'#050819',99,402,259,138,796,138,670,402);
  for(let j=0;j<11;j++)rect(c,j<=thrust*10?'#6affee':'#354664',210+j*47,362,29,22);
  label(c,'THRUST   '+Math.round(thrust*100)+'%',361,119,28,'#afffff');
  rect(c,'#54657a',206,307,468,16);
  const x=227+384*thrust,y=242-58*thrust;
  poly(c,'#a1aed0',397,330,x-14,y,x+25,y,455,330);
  rect(c,'#030915',x-48,y-71,85,136);rect(c,'#fc492e',x+12,y-58,18,114);
  c.save();c.translate(x,y);
  poly(c,'#090f24',-622,210,-187,38,-90,-54,-8,-65,6,-45,0,50,-128,93,-612,345);
  poly(c,'#941c36',-565,225,-188,44,-134,94,-513,254);
  poly(c,'#ffc563',-222,48,-197,39,-147,106,-167,114);
  for(let j=0;j<4;j++){
    rect(c,'#62223b',-78-j*6,-55+j*26,90,23);
    rect(c,'#e25238',-68-j*6,-55+j*26,80,7);
  }
  poly(c,'#9c2840',-159,21,-98,-47,-31,-32,-60,-5,-111,40);
  c.restore();
  if(t===51){sfx('switch');sfx('boost');}
}
function revenge(c,t){
  ruins(c,t);
  const shake=t<94?Math.sin(t*.35)*6:0;
  glow(c,480,188,284,'#e01644');hollow(c,480,182+shake,112+t*.32,t);
  admiral(c,t);
  if(t===1)sfx('laugh');
  for(let i=0;i<6;i++){
    const a=t-i*29;
    if(a===15)sfx('blast');
    fire(c,i%2?840-i*35:75+i*36,368,a,108);
  }
  smoke(c,t,ease((t-224)/80));
}
function kneel(c,t){
  ruins(c,t+306);
  const lift=ease((t-42)/58);
  c.save();c.translate(465,219-lift*24);c.scale(1+t*.00084,1+t*.00084);
  // Folded back leg, planted right boot and sword braced in the rubble.
  poly(c,'#100f20',-61,80,25,98,-52,171,-204,173,-197,149,-106,123);
  poly(c,'#692237',-114,126,-68,106,-49,153,-139,156);
  poly(c,'#161328',1,108,89,46,119,48,139,158,173,177,87,177,78,109,30,147);
  poly(c,'#ae2c32',71,71,110,52,130,139,91,126);
  for(let j=0;j<3;j++)rect(c,'#f5ab42',86+j*4,80+j*18,30,4);
  poly(c,'#691732',-64,37,50,65,75,139,5,119,-53,144,-88,121);
  ronin(c,0,-18,.44,t,true,lift,t>93&&t<169);
  poly(c,'#242036',-93,55,-53,83,-111,135,-130,117);
  poly(c,'#ffb634',-106,96,-78,111,-87,119,-115,105);
  poly(c,'#ddeaff',-129,116,-117,120,-150,197);
  rect(c,'#e8a83e',-157,116,67,7);disk(c,-120,108,13,'#432739');
  c.restore();smoke(c,t+306,1-ease(t/65));
}
function call(c,t){
  ruins(c,t);ronin(c,484,229,2.27+t*.003,t,true,1,t>20&&t<103);
  if(t===105)sfx('boost');
  const u=ease((t-101)/55);
  if(u)mask(c,-350+830*u,232,122+545*u,true);
}
function base(c,t){
  ruins(c,t);
  const u=ease(t/137),k=4.3-3.3*u;
  c.save();c.translate(480,247);c.scale(k,k);c.translate(-480,-247);
  for(const side of [-1,1]){
    c.save();c.translate(480,0);c.scale(side,1);
    poly(c,'#0a1226',0,123,120,102,159,173,359,183,413,381,0,381);
    poly(c,'#44506a',0,131,118,108,148,182,346,190,384,327,0,320);
    poly(c,'#171e36',153,213,330,218,362,316,150,316);
    for(let i=0;i<7;i++)rect(c,'#75e8ff',166+i*23,236,13,6);
    rect(c,'#131a30',208,60,6,148);disk(c,211,60,4,'#ff4133');
    c.restore();
  }
  rect(c,'#061027',332,183,296,180);
  rect(c,'#84fcff',328,179,304,5);
  label(c,'STARBASE   01',377,163,26,'#ffdc76');
  for(let i=0;i<5;i++){
    rect(c,'#347698',338+i*20,195+i*12,4,150-i*12);
    rect(c,'#347698',618-i*20,195+i*12,4,150-i*12);
  }
  poly(c,'#191729',390,326,570,326,865,440,94,440);
  for(let i=0;i<8;i++)for(const side of [-1,1])rect(c,'#72eaf5',480+side*(110+i*28),335+i*14,17,4);
  fighter(c,500,284,.56,t,false);c.restore();
  glow(c,480-323*u,232+85*u,360-269*u,'#fda720');
  mask(c,480-323*u,232+85*u,667-580*u,true);
}
function limb(c,x,y,a,b,length){
  c.save();c.translate(x,y);c.rotate(a);
  for(let j=0;j<2;j++){
    poly(c,'#0e0b20',-15,-7,13,-8,16,length,-12,length+8);
    poly(c,j?'#ac2639':'#51435b',-9,1,10,0,11,length-7,-7,length-3);
    rect(c,'#ffbe52',-10,10,22,5);
    c.translate(0,length);if(!j)c.rotate(b);
  }
  poly(c,'#120f24',-13,-8,14,-8,32,9,-11,9);c.restore();
}
function sprint(c,t){
  sky(c,t,2);
  rect(c,'#18233b',0,46,960,391);
  for(let i=0;i<8;i++){
    const x=i*160-(t*5)%160;
    rect(c,'#081025',x,104,137,209);rect(c,'#3c96be',x,92,138,6);
    for(let j=0;j<4;j++)rect(c,'#315579',x+12,195+j*26,105,4);
    rect(c,'#ff9032',x+22,322,102,6);
  }
  rect(c,'#080b1a',0,349,960,98);
  for(let i=0;i<9;i++)rect(c,'#d0954e',i*140-(t*13)%140,394,86,6);
  fighter(c,1280-t*2.45,245,1.83,t,false);
  const a=t*Math.PI/12;
  if(t%12===0)sfx('step');
  c.save();c.translate(205+t*1.08,263+6*Math.cos(2*a));
  const stride=Math.sin(a);
  limb(c,-8,0,.93*stride-.33,.49+.68*(1+Math.cos(a)),60);
  limb(c,9,0,-.93*stride-.33,.49+.68*(1-Math.cos(a)),60);
  c.rotate(.32);
  limb(c,23,-56,.88*stride,-1.25,35);
  poly(c,'#9f2239',-44,-65,-11,-29,-26,19,-77,10,-185,42+15*stride,-108,6);
  ronin(c,0,-93,.34,t,true,1,t<242);
  rect(c,'#f2b03b',-36,-10,71,10);
  limb(c,-32,-53,-.9*stride+.3,-1.4,38);
  c.restore();
  const x=375+t*1.07,y=125+14*Math.sin(t*.058);
  glow(c,x,y,79,'#fcc736');mask(c,x,y,95,true);
  for(let i=0;i<6;i++)rect(c,'#030919',i*260-(t*23)%260,410,210,13);
}
function intel(c,t){
  sky(c,t,.5);
  const x=640,y=229;
  c.save();c.translate(x,y);c.scale(1,.6);
  for(let i=0;i<5;i++){
    c.beginPath();c.arc(0,0,49+i*52,0,tau);c.strokeStyle='#325e82';c.lineWidth=2;c.stroke();
  }
  c.restore();
  disk(c,x,y,52,'#2983ba');glow(c,x,y,88,'#89f5ff');
  hollow(c,789,118,48,t);
  for(let i=0;i<5;i++){
    const u=fract(t/115+i*.14);
    disk(c,789-149*u,118+111*u,5,'#ff3e42');
  }
  for(let i=0;i<17;i++)rect(c,'#6bffe0',398+i*13,343-i*4,7,3);
  fighter(c,430+t*.6,325-t*.18,.36,t);
  label(c,'BAY 01  /  CLEAR',395,390,18,'#69ffc7');
  label(c,'SALVO 02',724,208,16,'#ff8763');
  mask(c,194,211,290,true);
  for(let j=0;j<46;j++){
    const h=9+Math.abs(Math.sin(t*.17+j)*Math.cos(t*.08+j*.45))*43;
    rect(c,'#79ecff',48+j*6.5,382-h/2,4,h);
  }
}
function ignition(c,t){
  sky(c,t,.4);
  poly(c,'#151429',0,46,233,46,365,219,960,219,960,445,0,445);
  poly(c,'#343c53',38,174,873,174,960,435,0,435);
  rect(c,'#070d20',87,201,786,196);
  for(let j=0;j<18;j++)rect(c,j<(t/8)?'#63ffe0':'#27354e',116+j*40,222,33,13);
  const keys=['POWER','GLITCH','IGNITION'];
  for(let i=0;i<3;i++){
    const x=145+i*240,age=t-24-i*48;
    if(age===0)sfx('switch');
    const color=age<0?'#fc9746':'#55f4d6';
    rect(c,'#283449',x,266,178,95);rect(c,color,x+6,273,166,age>=0?63:76);
    label(c,keys[i],x+22,316,25,'#0a1424');
    if(age>=0)glow(c,x+89,305,101,'#59fff43b');
  }
  const x=227+240*(ease((t-31)/33)+ease((t-79)/33));
  const y=377-88*ease(t/24)+68*Math.sin(Math.PI*clamp((t-24)/48))**2+68*Math.sin(Math.PI*clamp((t-72)/48))**2+180*ease((t-122)/37);
  c.save();c.translate(x,y);
  poly(c,'#060719',-33,183,-56,108,-26,80,-15,9,-3,-6,17,1,21,61,77,88,95,190);
  poly(c,'#812738',-23,171,-36,109,-14,81,-8,14,10,7,13,74,65,102,75,163);
  rect(c,'#ffb938',-12,36,29,8);rect(c,'#ffb938',-30,119,105,12);c.restore();
  label(c,t>=120?'ALL SYSTEMS GO':'STARTUP   /   '+Math.min(99,Math.floor(t/1.2))+'%',353,133,28,'#8cfff3');
}
function launch(c,t){
  if(t<27){
    sky(c,t,3);
    const fit=ease(t/21);
    ronin(c,480,247,1.54,t,true,1,true);
    mask(c,480,230,820-514*fit,true);
    if(t===21)sfx('switch');
    poly(c,'#0a1329',0,38,200,38,45,441,0,441);poly(c,'#0a1329',960,38,760,38,915,441,960,441);
  }else if(t<59)throttle(c,t);
  else{
    sky(c,t,18);const d=t-59;
    fighter(c,160+d*d*.27,308-d*1.5,1.7,t);
    if(!d)sfx('launch');
  }
}
function mission(c,t){
  sky(c,t,8);glow(c,725,257,274,'#e72736');disk(c,725,238,151,'#ce343a');
  ronin(c,729,265,1.16+t*.001,t);
  poly(c,'#0c0e22',0,40,524,40,403,465,0,465);
  for(const [line,y] of [['CHEETAH',219],['MAN',305]]){
    c.font='italic 900 91px sans-serif';c.textAlign='left';
    c.fillStyle='#c82635';c.fillText(line,29,y+6,442);
    const metal=c.createLinearGradient(0,y-70,0,y);
    metal.addColorStop(0,'#a5faff');metal.addColorStop(.48,'#fff');
    metal.addColorStop(.5,'#8362bb');metal.addColorStop(1,'#ffc8ac');
    c.fillStyle=metal;c.fillText(line,33,y,442);
  }
  label(c,'R O N I N   /   G O L D   S T A R',36,119,19,'#ffcc62');
  label(c,'WASD  MOVE    ARROWS  FIRE    E  DASH',36,368,16);
  label(c,'Q  SCOUT / GUARD    V  FUSION',36,397,16,'#86ffff');
}
const scenes=[attack,revenge,kneel,call,base,sprint,intel,ignition,launch,mission];
export function renderOpeningCinematic(c,w,h){
  if(!seq.active)return false;
  const i=seq.sceneIndex,t=seq.sceneFrame,[length,name,line,cue=0]=shots[i],waiting=waitingForAudio();
  const k=Math.min(w/960,h/540);
  c.save();rect(c,'#020513',0,0,w,h);c.translate((w-960*k)/2,(h-540*k)/2);c.scale(k,k);
  c.beginPath();c.rect(0,0,960,540);c.clip();
  scenes[i](c,t);
  if(!waiting&&t===cue&&line)dialogue(name,line);
  rect(c,'#05071a',0,0,960,40);rect(c,'#05071a',0,438,960,102);
  label(c,soundLabel(),30,26,15,'#badaff');
  if(!waiting)label(c,'ENTER / ESC   SKIP',754,26,15,'#badaff');
  const sub=t>=cue?line:i===1?'[Maniacal laughter]':'';
  label(c,name,42,sub?469:496,sub?17:22,i===1?'#ff7069':i===6?'#67fff2':'#ffcb65');
  if(sub)label(c,sub,42,509,23);
  rect(c,'#ffbe52',0,536,960/shots.length*(i+t/length),4);
  if(waiting){
    rect(c,'#050719a8',0,0,960,540);
    label(c,'CLICK OR PRESS A KEY TO START',231,252,28,'#ffe7a8');
    label(c,'M   PLAY MUTED',405,298,17);
  }
  c.restore();
  if(waiting)return true;
  if(++seq.sceneFrame>=length){seq.sceneFrame=0;seq.sceneIndex++;}
  if(seq.sceneIndex===shots.length)skipOpeningCinematic();
  return seq.active;
}
