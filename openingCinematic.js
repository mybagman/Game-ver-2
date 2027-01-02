import {cosmeticsOn,toggleCosmetics} from './mastery.js';
import {preflight} from './campaign.js';
import {player as fighter} from './state.js';
import {waves} from './waves.js';
import {touch,enterFullscreen} from './touch.js';
import {ascent} from './drawing/scroll.js';
import {carrier,ring} from './drawing/armada.js';
import {drawPlayer8Bit} from './drawing/player.js';
import { ronin, mask } from './drawing/ronin.js';
import { unlock, sfx, soundLabel, beginTitle, audioSettings, toggleChannel, toggleShuffle, beginPrologue, endPrologue, dialogue, waitingForAudio } from './sound.js';

const shots=[
  [212,'Aotearoa',''],
  [239,'Vesper, flagship of the Hollow',''],
  [306,'ADMIRAL ELIAS KESTREL','You left my daughter at Dock Nine. Now Earth pays.',75],
  [207,'CHEETAH MAN','Not today, Elias.',93],
  [156,'CHEETAH MAN','Glitch, to me.',20],
  [218,'Starbase',''],
  [268,'CHEETAH MAN','If that’s Elias up there, we can end this.',4],
  [308,'GLITCH','Stay inside my ring. We’re stronger together.',3],
  [192,'',''],
  [166,'CHEETAH MAN','This is for you.',1],
  [128,'','']
];
export const openingCinematicState={active:false,sceneIndex:0,sceneFrame:0,menu:null};
const seq=openingCinematicState;
let showStory=true;
export function startOpeningCinematic(){
  Object.assign(seq,{active:true,startStage:0,sceneIndex:0,sceneFrame:0,menu:'main',cursor:0,tick:0,idle:0,demo:-1});
  loadReel();beginTitle();
}
export function skipOpeningCinematic(){
  if(seq.active)endPrologue();
  seq.active=false;seq.menu=null;
}
export function isOpeningCinematicComplete(){return !seq.active;}
function choices(){
  if(seq.menu==='main')return ['START MISSION','OPTIONS','FLIGHT MANUAL','STAGE SELECT'];
  if(seq.menu==='stages')return ['START STAGE '+(seq.startStage+1),'BACK','‹ PREVIOUS','NEXT ›'];
  if(seq.menu==='manual')return ['BACK'];
  const opt=audioSettings();
  return ['MUSIC     '+(opt.music?'ON':'OFF'),'EFFECTS   '+(opt.effects?'ON':'OFF'),
    'VOICES    '+(opt.voices?'ON':'OFF'),'SHUFFLE   '+(opt.shuffle?'ON':'OFF'),
    'INTRO     '+(showStory?'ON':'OFF'),'COSMETICS '+(cosmeticsOn?'ON':'OFF'),'BACK'];
}
function openPage(page){if(page==='main')seq.startStage=0;seq.menu=page;seq.cursor=0;}
export function titleKey(key){
  if(!seq.menu)return false;
  if(dismiss())return true;
  const count=choices().length;
  if(key==='escape')openPage('main');
  if(seq.menu==='stages'){
    const action=['enter',' '].includes(key)?seq.cursor:-1;
    const step=key==='arrowright'||action===3?1:key==='arrowleft'||action===2?-1:0;
    if(step){
      seq.startStage=(seq.startStage+step+waves.length)%waves.length;
      sfx('switch');return true;
    }
    if(action===1){openPage('main');return true;}
    if(action===0){
      enterFullscreen();
      if(touch.enabled)document.getElementById('flightMenu').hidden=true;
      reel?.remove();reel=null;seq.menu=null;preflight(skipOpeningCinematic);return true;
    }
  }
  if(['arrowup','w','arrowdown','s'].includes(key)){
    seq.cursor=(seq.cursor+count+(['arrowup','w'].includes(key)?-1:1))%count;
    sfx('switch');
  }
  if(['enter',' '].includes(key)||(seq.menu==='options'&&['arrowleft','arrowright'].includes(key))){
    sfx('switch');
    if(seq.menu==='main'){
      if(seq.cursor)openPage(['main','options','manual','stages'][seq.cursor]);
      else{
        enterFullscreen();
        if(touch.enabled)document.getElementById('flightMenu').hidden=true;
        seq.menu=null;reel?.remove();reel=null;
        preflight(showStory?beginPrologue:skipOpeningCinematic);
      }
    }else if(seq.cursor===count-1)openPage('main');
    else if(seq.cursor===3)toggleShuffle();
    else if(seq.cursor===4)showStory=!showStory;
    else if(seq.cursor===5)toggleCosmetics();
    else toggleChannel(['music','effects','voices'][seq.cursor]);
  }
  return true;
}
function rowHeight(){return seq.menu==='main'||seq.menu==='options'?41:48;}
function rowTop(){return ({stages:229,main:313,options:194,manual:415})[seq.menu];}
export function titlePointer(event,click){
  if(!seq.menu)return false;
  if(seq.demo>=0){if(click)dismiss();return true;}
  seq.idle=0;
  if(touch.enabled&&document.getElementById('flightMenu')?.childElementCount)return true;
  const b=document.getElementById('gameCanvas').getBoundingClientRect();
  const k=Math.min(b.width/960,b.height/540);
  const x=(event.clientX-b.left-b.width/2)/k+480,y=(event.clientY-b.top-b.height/2)/k+270;
  const i=Math.floor((y-rowTop())/rowHeight());
  if(x>=34&&x<=411&&i>=0&&i<choices().length){
    seq.cursor=i;if(click)titleKey('enter');
  }
  return true;
}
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
function valley(c,t){
  const g=c.createLinearGradient(0,0,0,440);
  g.addColorStop(0,'#325599');g.addColorStop(.45,'#ffa687');g.addColorStop(.72,'#ffdb92');g.addColorStop(1,'#6ccac0');
  rect(c,g,0,0,960,540);
  glow(c,648,185,221,'#ffd27b');disk(c,648,185,62,'#fff6c5');
  for(let j=0;j<14;j++){
    const x=1200*fract(rand(j)+t*.00011)-220,y=65+rand(j+110)*135;
    poly(c,'#fff4d67a',x,y,x+89,y-4,x+112,y-9,x+218,y,x+70,y+3);
  }
  for(let j=0;j<13;j++){
    const x=90*j-43,y=165+rand(j+1)*86;
    poly(c,'#775c84',x-146,308,x,y,x+130,309);
    poly(c,'#ae8297',x-146,308,x,y,x-33,259);
    poly(c,'#ffeed4',x-48,y+47,x,y,x+39,y+40,x+6,y+21,x-4,y+35,x-14,y+28);
  }
  rect(c,'#52a0a0',0,282,960,180);
  for(let j=0;j<70;j++)rect(c,'#ffdd9b99',620+Math.sin(j*36+t*.014)*(j+6),284+j*2,rand(j)*57,1);
  for(const side of [-1,1]){
    c.save();c.translate(side<0?960:0,0);c.scale(side,1);
    for(let j=0;j<4;j++){
      const y=198+j*48,x=520-64*j+(side>0?58:0);
      poly(c,['#567e84','#376370','#2e5651','#143844'][j],0,y,x*.42,y+22,x*.6,y+49,x,y+87,0,450);
      poly(c,'#b7c972',0,y,x*.42,y+22,x*.6,y+49,0,y+7);
      for(let i=0;i<27;i++){
        const px=i*9,py=y+i*.8+5;
        poly(c,'#284754',px-7,py,px,py-15-rand(i)*20,px+6,py);
      }
    }
    c.restore();
  }
  for(let j=0;j<54;j++){
    const x=398+rand(j+20)*202,y=286+rand(j+7)*26,h=rand(j)*28;
    rect(c,'#414663',x,y-h,8,h);rect(c,'#ffd198',x,y-h,3,h);
  }
  for(let j=0;j<6;j++){
    const x=420+j*23+t*.35,y=120+Math.abs(3-j)*10;
    poly(c,'#292645',x-10,y-4,x,y,x+10,y-4+Math.sin(t*.12+j)*4,x,y+3);
  }
}
function peace(c,t){
  valley(c,t);
  const u=ease(t/211);
  c.save();c.translate(221-38*u,278+9*u);c.scale(.76+u*.13,.76+u*.13);
  backView(c,t);c.restore();
  rect(c,'rgba(10,8,34,'+(.55*ease((t-157)/54))+')',0,0,960,440);
}
function backView(c,t){
  // Back view with a windblown scarf and a sheathed sword.
  poly(c,'#111225',-92,169,-50,45,50,45,95,177);
  poly(c,'#060916',-109,184,-60,49,52,41,80,162);
  poly(c,'#17122b',-38,-25,-50,-81,-28,-70,-40,-106,39,-90,51,-58,35,4,0,26);
  poly(c,'#4a4059',-38,-80,-20,-69,-30,-98,39,-85,45,-68,29,-77,-18,-59);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(let j=0;j<6;j++)poly(c,'#d6bda6',33,-62+j*12,79,-53+j*13,53,-49+j*13,70,-29+j*14,26,-38+j*14);
    for(let j=0;j<5;j++){
      const y=27+j*19;
      poly(c,'#0e1326',0,y,76+j*5,y-10,111+j*6,y+25,0,y+39);
      poly(c,'#48405a',0,y+2,76+j*5,y-5,111+j*6,y+20,0,y+23);
      rect(c,'#f2ba58',61,y+1,23,5);
    }
    c.restore();
  }
  poly(c,'#b31f3a',-69,-4,43,10,74,2,59,28,-56,42);
  poly(c,'#f64232',-49,7,-164,-14+14*Math.sin(t*.06),-285,15,-246,28,-167,3+14*Math.sin(t*.06),-48,32);
  poly(c,'#0c0e21',-104,208,109,-79,121,-71,-82,219);
  poly(c,'#ffb542',63,-36,105,-7,99,0,56,-28);
  for(let j=0;j<6;j++)rect(c,'#f5a747',81+5*j,-32-7*j,7,4);
}
function attack(c,t){
  valley(c,212+t);
  rect(c,'#0a08228a',0,0,960,440);
  const u=ease(t/95);
  carrier(c,480,139-233*(1-u),708+t*.85,t);
  for(let j=0;j<12;j++){
    const age=t-71-j*9;
    if(age<0)continue;
    const x=135+rand(j+7)*735,y=299+rand(j+13)*93,from=480+(j%2?1:-1)*218;
    if(age===0)sfx('missile');
    if(age<32){
      const v=age/32,px=from+(x-from)*v,py=201+(y-201)*v;
      poly(c,'#ff482c',from,191,px-5,py,px+5,py);
      disk(c,px,py,4,'#fffeb5');
    }
    if(age===32)sfx('blast');
    fire(c,x,y,age-32,68+j%3*20);
  }
  if(t>152)rect(c,'rgba(255,51,12,'+((t-152)*.003)+')',0,0,960,438);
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
export function admiral(c,t){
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
  sky(c,t,.17);
  disk(c,578,772,625,'#fa804b');disk(c,578,776,623,'#28324e');
  for(let j=0;j<7;j++)fire(c,183+j*103,218+38*Math.cos(j), (t+j*27)%99,51);
  for(const side of [-1,1]){
    c.save();c.translate(side>0?0:960,0);c.scale(side,1);
    poly(c,'#060d1e',0,38,194,38,60,259,393,286,480,449,0,449);
    poly(c,'#475571',174,38,198,38,76,251,49,258);
    poly(c,'#342f4d',0,282,318,304,402,405,0,428);
    for(let j=0;j<6;j++)for(let k=0;k<9;k++)rect(c,(k+j)%4?'#4683a2':'#ff7544',23+k*28+j*7,315+j*11,19,5);
    rect(c,'#080d1f',125,289,93,56);
    ring(c,171,317,21,'#ff694c');ring(c,171,317,15,'#ff694c');
    poly(c,'#0b0b19',286,303,305,109,383,66,480,92,480,439,319,438);
    c.restore();
  }

  admiral(c,t);
  if(t===1)sfx('laugh');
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
export function prow(c,x,y,k,t,lit){
  c.save();c.translate(x,y);c.scale(k,k);
  const p=(...v)=>poly(c,...v);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    if(lit)glow(c,73,10,75,'#32eaff');
    else{
      rect(c,'#101421',69,14,9,36);rect(c,'#a3b6c3',72,17,3,21);
      disk(c,74,49,8,'#101423');
    }
    p('#0d0c21',0,-30,88,-17,179,-33,213,-60,205,2,121,12,50,41,0,52);
    p('#be2631',35,-7,174,-24,208,-47,195,-8,76,21);
    p('#ffc053',73,9,190,-26,201,-32,196,-16);
    p('#eee7df',52,-9,163,-22,96,0);
    p('#454060',48,-18,104,-11,96,19,58,36);
    p('#111631',57,-8,93,-6,87,12,63,22);
    rect(c,lit?'#c1ffff':'#528eab',64,0,19,4);
    p('#fdf4df',0,-44,29,-33,75,2,0,46);
    p('#a8a1be',0,2,75,2,0,46);
    p('#c83238',0,-7,40,-16,51,-8,0,19);
    p('#182342',0,-43,22,-36,35,-16,0,-10);
    p('#6de5fe',0,-40,18,-33,28,-23,0,-19);
    c.restore();
  }
  p('#ffb426',0,2,12,18,0,33,-12,18);c.restore();
}
function base(c,t){
  const u=ease(t/178),z=2.35-1.35*u;
  c.save();c.translate(480,259);c.scale(z,z);c.translate(-480,-259);
  ruins(c,t);rect(c,'#ed461345',0,80,960,265);
  rect(c,'#101424',0,281,960,225);
  for(let j=-8;j<=8;j++){
    poly(c,'#435263',480+j*24,281,480+j*127,478,483+j*127,478);
  }
  for(let j=0;j<13;j++)rect(c,'#41435b',0,282+j*j*1.32,960,2);
  for(const side of [-1,1]){
    c.save();c.translate(side===1?0:960,0);c.scale(side,1);
    poly(c,'#080e1e',0,33,480,33,480,120,363,120,291,219,285,281,0,379);
    for(let j=0;j<6;j++){
      const a=281-j*55,b=206-j*24;
      poly(c,'#344254',a,286+j*14,a,b,a+84,b-100,a+94,b-97,a+12,b+6,a+12,284+j*14);
      rect(c,'#82e6ff',a,b,10,23);
      rect(c,'#394662',0,b+42,a,5);
      for(let n=0;n<7;n++)rect(c,'#bd753d',a-24*n,b+29,2,13);
      rect(c,'#ffc96d',a-156,b+29,160,2);
      rect(c,'#72c9df',a,b+49,4,14);
    }
    for(let i=0;i<9;i++){
      const a=380-22*i,b=287+i*i*2;
      rect(c,'#ffcf5c',a,b,6+i*2,2+i*.55);
    }
    // Broken wings and exposed spars on neighbouring launch rails.
    c.save();c.translate(130,332);c.rotate(-.35);
    prow(c,0,0,.68,t,false);
    poly(c,'#100d19',-104,-48,-68,-57,-64,-22,-39,-26,-32,22,-92,31);
    poly(c,'#885666',-86,-35,-60,-83,-53,-8,-35,12,-68,8);
    poly(c,'#e94524',-74,-36,-50,-18,-54,-4,-63,-19);
    for(let j=0;j<6;j++)rect(c,'#f17839',-66+j*7,-15+j*4,11,3);
    c.restore();
    fire(c,59,307,(t+12)%90,38);fire(c,173,358,(t+48)%94,18);
    for(let i=0;i<14;i++){
      const age=fract(t*.008+i/14);disk(c,94+age*42,311-age*221,14+age*30,'#35293b88');
    }
    poly(c,'#080c19',0,352,128,402,239,463,0,465);
    rect(c,'#3a4551',337,95,146,27);rect(c,'#ffbe69',349,119,135,3);
    c.restore();
  }
  // Overhead gantry and the striped edge of the launch cradle.
  for(let j=0;j<2;j++){
    const x=j?664:282;
    rect(c,'#111423',x,40,8,139);rect(c,'#59637c',x,51,3,121);
    rect(c,'#1c1b2b',x-18,167,43,21);
    for(let n=0;n<4;n++)poly(c,'#f8ad49',x-17+10*n,184,x-11+10*n,169,x-7+10*n,169,x-13+10*n,184);
  }
  for(let i=0;i<22;i++)rect(c,'#ec964b',322+i*14,345,7,3);

  rect(c,'#111522',317,334,326,9);
  prow(c,480,276,1.17,t,false);
  for(const x of [336,359,667]){
    disk(c,x,318,3,'#121328');rect(c,'#1e1d28',x-3,321,6,17);rect(c,'#fc9a33',x-3,322,6,6);
  }
  for(let j=0;j<45;j++)rect(c,'#ffbf65',rand(j)*960,42+396*fract(rand(j+70)+t*.008),2,4);
  c.restore();
  if(t<108)mask(c,480-710*ease(t/108),227+102*ease(t/108),664-594*ease(t/92),true);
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
  sky(c,t,.45);
  const near=ease((t-44)/97),x=100+near*196;
  const color=near>.64?'#ffe18a':'#6f9daf';
  glow(c,480,230,236,near>.64?'#fc842b':'#2167b8');
  for(let j=0;j<4;j++)ring(c,480,230,107+(j*29+t*.73)%112,color+'73',1);
  c.save();c.globalAlpha=.14+near*.54;ronin(c,x-56,248,.74,t,true);c.restore();
  for(let j=0;j<7;j++){
    const v=fract(t*.021+j/7);
    rect(c,color,x+40+v*(421-x),245+Math.sin(j+t*.08)*16,14,3);
  }
  mask(c,480,229,236+12*Math.sin(t*.058),true);
  const active=near>.64;
  if(t===102)sfx('comms');

  label(c,active?'LINK ACTIVE':'CLOSING DISTANCE',662,118,21,color,265);
  for(const [j,name] of ['FIREPOWER','REPAIR','FUSION'].entries()){
    const y=177+j*61;
    label(c,name,680,y,17,'#ceefff');
    for(let n=0;n<12;n++)rect(c,n<near*12?color:'#293251',680+n*17,y+9,13,8);
  }

}
function ignition(c,t){
  ruins(c,t);
  for(let i=0;i<5;i++)fire(c,535+i*98,305,(t+17*i)%100,72);
  flightSeat(c,t);
  ignitionControls(c,t);
}
export function flightSeat(c,t){
  poly(c,'#11162c',0,39,960,39,960,78,458,84,167,245,0,269);
  poly(c,'#101529',634,64,701,64,940,349,891,349);
  poly(c,'#45405e',657,67,685,67,902,329);
  poly(c,'#080e1e',0,91,168,92,345,392,410,455,0,455);
  poly(c,'#464057',34,112,137,102,297,380,121,396);
  // Starboard profile, flight collar and articulated gauntlet.
  const bob=Math.sin(t*.07)*3;
  c.save();c.translate(325,198+bob);
  poly(c,'#0a1021',-96,22,-131,-96,-76,-68,-87,-122,50,-105,88,-65,67,-32,85,10,63,12,52,58,-18,69,-70,102);
  poly(c,'#49425c',-114,-82,-54,-53,-69,-103,43,-95,76,-67,14,-78,-14,-54);
  poly(c,'#d88659',-20,-42,56,-57,49,-26,73,5,52,9,53,39,32,54,-42,23);
  poly(c,'#111226',2,-34,54,-21,43,-17);
  poly(c,'#ffebc1',26,-20,49,-15,39,-8);
  rect(c,'#271934',40,-16,5,7);
  poly(c,'#892d35',25,-43,34,-36,40,9);
  poly(c,'#301a2b',-32,9,25,36,54,23,53,48,24,68,-25,49);
  for(let j=0;j<5;j++)poly(c,'#cdbfae',-42,-21+j*16,-121,-35+j*21,-92,-15+j*18,-134,-4+j*21,-38,11+j*14);
  poly(c,'#b71d35',-83,28,40,71,-2,101,-124,60);
  poly(c,'#17162a',-102,62,3,88,85,229,-103,260,-166,125);
  for(let j=0;j<4;j++){
    const y=85+j*27;
    poly(c,'#494461',-139,y,-72,y-12,-12,y+10,-18,y+28,-158,y+18);
    rect(c,'#ffbd55',-112,y,52,4);
  }
  c.restore();
  poly(c,'#0a1429',430,460,704,270,960,242,960,460);
  poly(c,'#3b4259',479,460,707,289,956,260,960,375);
}
function ignitionControls(c,t){
  const x=[555,638,713,790],y=[365,310,255,191];
  const a=Math.min(3,Math.floor(t/44)),v=ease((t%44)/18);
  for(let j=0;j<4;j++){
    const age=t-44*j-20;
    if(age===0)sfx('switch');
    rect(c,'#121625',x[j]-8,y[j]-25,132,49);
    rect(c,age>=0?'#79ffe0':'#f98a43',x[j]+26,y[j]-12,9,20);
    label(c,['BUS','LINK','FUEL','ARM'][j],x[j]+49,y[j]+4,16);
    if(j%2){
      c.save();c.translate(x[j]+7,y[j]);c.rotate(-.7+1.4*ease(age/8));
      rect(c,'#abc4dc',-4,-4,8,32);disk(c,0,26,8,'#fb4938');c.restore();
    }else disk(c,x[j]+6,y[j],age>=0?7:12,age>=0?'#55ffdf':'#fe4645');
  }
  const px=(a?x[a-1]:446)*(1-v)+x[a]*v+Math.sin(Math.PI*clamp((t%44-14)/16))*12;
  const py=(a?y[a-1]:386)*(1-v)+y[a]*v+(a%2?21-41*ease((t%44-20)/8):0);
  const elbowX=390+(px-460)*.45,elbowY=390+(py-364)*.34;
  poly(c,'#151429',239,288,305,279,elbowX+24,elbowY-24,elbowX,elbowY+43,260,390);
  poly(c,'#9e2236',elbowX-25,elbowY-21,px-65,py-20,px-30,py+29,elbowX+8,elbowY+39);
  poly(c,'#ffbd4d',px-87,py-12,px-70,py-17,px-41,py+32,px-58,py+41);
  poly(c,'#1f1830',px-66,py-17,px-25,py-28,px+6,py-7,px+9,py+4,px-17,py+9,px-12,py+25,px-48,py+36);
  rect(c,'#af5053',px-38,py-7,39,6);

}
function launch(c,t){
  if(t<27){
    sky(c,t,3);ronin(c,480,247,1.54,t,true,1,true);
    mask(c,480,230,820-514*ease(t/21),true);
    if(t===21)sfx('switch');
  }else if(t<59)throttle(c,t);
  else{
    const d=t-59,u=d/106;
    sky(c,d,1.5);
    const r=572-267*u;
    disk(c,480,260+r*.57,r,'#ffba65');disk(c,480,266+r*.57,r,'#752b39');
    for(let j=0;j<20;j++){
      const x=(rand(j)-.5)*r*1.5;
      fire(c,480+x,266+r*.57-Math.sqrt(r*r-x*x)+rand(j+4)*130,(d+j*23)%99,44);
    }
    prow(c,480,271-55*u,.08+.24*u+6.7*u**8,t,true);
    if(!d)sfx('launch');
    if(d===89)sfx('boost');
    rect(c,'rgba(215,252,255,'+ease((d-95)/11)+')',0,0,960,540);
  }
}
function handoff(c,w,h,t){
  ascent(c,w,h,t-127,0);
  const u=ease(t/110),size=fighter.size+Math.min(w,h)*.59*(1-u)**2;
  drawPlayer8Bit(c,{x:w/2,y:h*(-.18+.68*u),size,rotation:-Math.PI/2,vy:1});
  if(t>66)mask(c,w/2-(w/4)*ease((t-66)/60),h/2,36*ease((t-66)/36));
  rect(c,'rgba(215,252,255,'+(1-ease(t/24))+')',0,0,w,h);
}
let reel;
function loadReel(){
  if(reel||!globalThis.document?.createElement||!document.body)return;
  reel=document.createElement('iframe');
  reel.hidden=true;reel.title='Arcade demonstration';
  reel.srcdoc='<script type="module" src="./showcase.js"></script>';
  document.body.append(reel);
}
function dismiss(){
  const showing=seq.demo>=0;
  seq.idle=0;seq.demo=-1;
  return showing;
}
function showcase(c){
  const f=seq.demo,i=Math.min(2,Math.floor(f/270)),t=f-i*270;
  const frame=reel.contentWindow.drawShowcase(i,t);
  c.save();c.globalAlpha=ease(f/40)*ease((900-f)/40);
  c.drawImage(frame,0,0);
  if(i!==2||t>=132){
    rect(c,'#040920ef',0,0,960,57);
    label(c,['01   /   DRONE COMMANDER  +  ATTACK DRONES','02   /   EVASION  +  REAR GUNS  +  QUAD SHOT','03   /   BALLISTICS  +  AUTONOMOUS GHOST'][i],35,37,22,'#ffda73');
    rect(c,'#040920ef',0,479,960,61);
    label(c,['Only Drone Commander launches a fleet. Send Glitch to hunt.','Stun the lead ship. Fire both ways through the ambush.','Tap Fusion at 50 charge. Glitch flanks and drops turret pods.'][i],30,517,18,'#fff',635);
    label(c,'TAP / KEY   •   MENU',705,517,17,'#83faff');
  }
  if(t<14&&i>0)rect(c,'rgba(124,211,255,'+(.4*(1-t/14))+')',0,0,960,540);
  c.restore();
  if(++seq.demo>=900)dismiss();
}
function starwatch(c,t){
  sky(c,t,.08);
  glow(c,726,226,365,'#245ba4');
  glow(c,627,360,302,'#d53c63');
  for(let j=0;j<620;j++){
    const x=rand(j)*960,y=rand(j+822)*540;
    const v=.5+.5*Math.cos(j+t*.022);
    rect(c,j%4?'#adc5fb':'#ffe7b6',x,y,v*1.7,v*1.7);
    if(j%69===0){rect(c,'#fff',x-4*v,y,8*v,1);rect(c,'#fff',x,y-4*v,1,8*v);}
  }
  c.save();c.translate(724,161);c.rotate(-.36);
  for(let n=0;n<2;n++){
    for(let j=0;j<12;j++){
      c.strokeStyle=j%4?'#77d7ff80':'#fcddaca0';c.lineWidth=j%4?1:2;
      c.beginPath();c.ellipse(0,0,189+j*3,22+j*.6,0,(n+1)*Math.PI,(n+2)*Math.PI);c.stroke();
    }
    if(!n){
      const g=c.createRadialGradient(-61,-85,2,-20,-26,123);
      ['#e0ffff','#64c7fa','#364b99','#171536','#080d25'].forEach((v,i)=>g.addColorStop(i/4,v));
      disk(c,0,0,96,g);ring(c,0,0,96,'#a1edff',1);
    }
  }
  c.restore();
  const m=(t*4)%1500;
  poly(c,'#a1ffff',960-m,10+m*.28,1032-m,-12+m*.28,962-m,12+m*.28);
  poly(c,'#0d112b',0,466,408,346,473,376,529,358,628,413,934,300,960,316,960,540,0,540);
  poly(c,'#080d21',395,540,555,442,626,455,734,390,881,436,960,414,960,540);
  c.save();c.translate(732,398);c.scale(1.18,1.18);backView(c,t);c.restore();
  const y=291+6*Math.sin(t*.043);
  glow(c,563,y,71,'#ec9339');mask(c,563,y,62,true);
  const g=c.createLinearGradient(180,0,571,0);
  g.addColorStop(0,'#050921');g.addColorStop(1,'#05092100');rect(c,g,0,0,571,540);
}
// Native buttons keep their own hit boxes when browser bars or orientation change.
function phoneMenu(){
  if(!touch.enabled)return false;
  const nav=document.getElementById('flightMenu');
  if(!nav?.replaceChildren)return false;
  const page=seq.demo>=0?'demo':seq.menu;
  const labels=page==='demo'?['RETURN TO MENU']:choices();
  const key=[page,seq.cursor,...labels].join('|');
  nav.hidden=false;
  if(nav.dataset.key===key)return true;
  nav.dataset.key=key;nav.dataset.page=page;
  nav.replaceChildren(...labels.map((word,i)=>{
    const button=document.createElement('button');
    button.textContent=word;button.type='button';
    if(i===seq.cursor||page==='demo')button.className='selected';
    button.onpointerdown=()=>{seq.idle=0;};
    button.onclick=()=>{
      if(touch.paused||!seq.menu)return;
      unlock();
      if(page==='demo')dismiss();
      else{seq.cursor=i;titleKey('enter');}
      if(seq.menu)phoneMenu();
    };
    return button;
  }));
  return true;
}
function menu(c,t){
  const main=seq.menu==='main';
  if(main&&++seq.idle>540&&reel?.contentWindow?.drawShowcase&&seq.demo<0)seq.demo=0;
  const native=phoneMenu();
  if(seq.demo>=40&&seq.demo<860){showcase(c);return;}
  starwatch(c,t);
  if(main){
    label(c,'C H E E T A H   M A N    ×    G L I T C H',39,52,16,'#ffdf90');
    for(const [line,y,color,edge] of [['SOUL',157,'#ffac4e','#922139'],['CIRCUIT',244,'#4edbff','#334ba4']]){
      c.font='italic 900 107px sans-serif';c.textAlign='left';
      c.fillStyle=edge;c.fillText(line,32,y+7,y===157?318:445);
      const metal=c.createLinearGradient(0,y-83,0,y);
      metal.addColorStop(0,color);metal.addColorStop(.42,'#fff');metal.addColorStop(.52,'#fff');metal.addColorStop(1,color);
      c.fillStyle=metal;c.fillText(line,36,y,y===157?318:445);
    }
    for(const x of [365,398])poly(c,'#ff5250',x,157,x+38,80,x+58,80,x+20,157);
    if(!native||document.body.classList.contains?.('portrait'))label(c,'ONE HUMAN.  ONE AI.  ONE CHANCE.',40,293,18,'#abdeff');
  }else{
    label(c,seq.menu==='manual'?'FLIGHT MANUAL':seq.menu==='stages'?'STAGE SELECT':'OPTIONS',36,130,44);
    if(seq.menu==='manual'){
      const lines=touch.enabled?['CENTRE   Drag gently for fine dodges','Double-tap + drag to dash','AUTO     Tracks targets • 80% rate','WEAPONS   All guns fire automatically','GLITCH   Tap for Hold / class order','BOOST    Tap while moving • costs 12','Tap Fusion at 50 charge with Glitch.','Pause to adjust the movement stick.']:['WASD     Move    E   Dash','AUTO FIRE    Arrows override aim','G   Fusion • 50 charge + Glitch','Q        Hold / class order','U        Upgrades • G swaps trees','B   Boost    F   Firestorm','UPGRADES   Pick a skill','Stay close to Glitch for auras.'];
      lines.forEach((line,i)=>label(c,line,39,177+i*30,16,i<5?'#91f6ff':'#ffda83',407));
    }else if(seq.menu==='stages')label(c,'Stage '+(seq.startStage+1)+' of '+waves.length+'   /   Choose loadout',40,170,17,'#9feaff');
    else label(c,seq.cursor===3?'Play each track once in random order':'Cosmetics unlock as you clear missions',40,170,16,'#94c2cf');
  }
  if(!native)choices().forEach((word,i)=>{
    const y=rowTop()+rowHeight()*i,active=i===seq.cursor;
    rect(c,active?'#ffcb5d':'#152141',35,y,375,rowHeight()-4);
    if(active)poly(c,'#8a2132',51,y+10,64+3*Math.sin(t*.09),y+21,51,y+32);
    label(c,word,79,y+27,21,active?'#13142e':'#d3eeff',323);
  });
  rect(c,'#060b1df2',0,485,960,55);
  label(c,touch.enabled?'TAP TO SELECT':'↑ ↓   SELECT     ENTER   CONFIRM',36,519,16,'#c3dbed');
  label(c,waitingForAudio()?'TAP OR PRESS A KEY FOR SOUND':soundLabel(),592,519,16,'#ffc863',334);
  if(seq.demo>=0)showcase(c);
}
const scenes=[peace,attack,revenge,kneel,call,base,sprint,intel,ignition,launch,handoff];
export function renderOpeningCinematic(c,w,h){
  if(!seq.active)return false;
  const i=seq.sceneIndex,t=seq.sceneFrame,[length,name,line,cue=0]=shots[i],waiting=waitingForAudio();
  const k=Math.min(w/960,h/540);
  c.save();rect(c,'#020513',0,0,w,h);
  if(scenes[i]===handoff&&!seq.menu)handoff(c,w,h,t);
  else{
    c.translate((w-960*k)/2,(h-540*k)/2);c.scale(k,k);
    c.beginPath();c.rect(0,0,960,540);c.clip();
    if(seq.menu){menu(c,seq.tick++);c.restore();return true;}
    scenes[i](c,t);
    if(!waiting&&t===cue&&line)dialogue(name,line);
    rect(c,'#05071a',0,0,960,40);rect(c,'#05071a',0,438,960,102);
    if(waiting&&touch.enabled)label(c,'TAP FOR AUDIO',30,26,15,'#badaff');
    label(c,touch.enabled?'':'ENTER / ESC   SKIP',754,26,15,'#badaff');
    const sub=i===0?'At birth, each of us is given an object that holds an AI.':
      i===4&&t>=65?'Mine lives in my mask.':t>=cue?line:'';
    label(c,name,42,sub?469:496,sub?17:22,i===2?'#ff7069':i===7?'#67fff2':'#ffcb65');
    if(sub)label(c,sub,42,509,23);
    rect(c,'#ffbe52',0,536,960/shots.length*(i+t/length),4);
    if(waiting&&!touch.enabled)label(c,'CLICK TO ENABLE SOUND   /   M FOR SILENT PLAY',192,287,21);
  }
  c.restore();
  if(waiting&&!touch.enabled)return true;
  if(++seq.sceneFrame>=length){seq.sceneFrame=0;seq.sceneIndex++;}
  if(seq.sceneIndex===shots.length)skipOpeningCinematic();
  return seq.active;
}
