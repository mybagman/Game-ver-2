import { scene, sfx, soundLabel } from './sound.js';

// Original arcade prologue, in a 960 x 540 virtual frame.
const shots=[
  ['1970   /   EARTH','We built a machine to listen to the stars.',255],
  ['2025   /   SIGNAL LOST','By dawn it controlled every ship in orbit.',270],
  ['NOW   /   RESISTANCE HANGAR','Ghost, take Gold Star. Bring our sky back.',285],
  ['GHOST   /   FLIGHT 01','Copy. Two of us against the whole fleet.',255],
  ['','',150]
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
    poly(c,'#159fea',-59,9,-132-15*Math.sin(t*.5),18,-59,27);
    poly(c,'#fffec4',-59,13,-100,18,-59,23);
    poly(c,'#365481',-48,6,-80,60,-20,46,38,6);
    poly(c,'#a5dcfc',-35,10,-70,55,-21,40,38,6);
    poly(c,'#ec5232',-71,54,-63,43,-11,31,-24,42);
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
  glow(c,x,y,54,'#ffb634');c.save();c.translate(x,y);c.rotate(t*.035);
  for(let i=0;i<4;i++){c.rotate(tau/4);poly(c,'#ffc04d',-9,0,0,24,9,0);}
  disk(c,0,0,8,'#fffbd9');c.restore();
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
    glow(c,275,192,125,'#ffe596');disk(c,275,192,23,'#fffbdc');
    // A radio telescope pans across the horizon.
    c.save();c.translate(675,360);poly(c,'#030918',-18,0,-50,115,50,115,18,0);
    c.rotate(-.72+t*.0016);c.fillStyle='#172a47';c.beginPath();c.arc(0,-87,99,0,Math.PI);c.fill();
    c.fillStyle='#66cae9';c.fillRect(-99,-89,198,4);
    poly(c,'#3eb6d3',-96,-87,0,-157,-88,-87);
    poly(c,'#3eb6d3',96,-87,0,-157,88,-87);
    disk(c,0,-157,6,'#ffe29c');c.restore();
  }else{
    for(let i=0;i<11;i++){
      const px=rand(i)*1040-80+t*.35,py=rand(i+41)*155+88;
      c.save();c.translate(px,py);const k=.35+rand(i+13);c.scale(k,k);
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
  companion(c,x-145,y-131+15*Math.sin(t*.05),t);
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
  else if(i<4)flight(c,t,i===3);
  else{
    sky(c,t,6);glow(c,480,240,320,'#234e90');
    c.textAlign='center';c.font='italic 900 118px sans-serif';
    c.fillStyle='#f4623c';c.fillText('GHOST',478,270);
    c.fillStyle='#defaff';c.fillText('GHOST',482,262);
    c.font='bold 24px monospace';c.fillStyle='#ffcc62';c.fillText('G O L D   S T A R    /    S O R T I E   0 1',480,319);
    c.fillStyle='#c8ecff';c.font='bold 18px monospace';c.fillText('WASD   MOVE      ARROWS   FIRE      E   DASH',480,400);
  }
  c.fillStyle='#02061488';for(let j=0;j<540;j+=4)c.fillRect(0,j,960,1);
  if(i<4){
    c.fillStyle='#040c1ef5';c.fillRect(0,410,960,130);
    c.textAlign='left';c.font='bold 17px monospace';c.fillStyle='#58f7d8';
    c.fillText(place,44,445);
    c.font='bold 26px monospace';c.fillStyle='#f4faff';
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
