// Julius's chase. Only the directed fly-throughs take over the camera.
// During live combat the terrain banks independently of the collision plane.
import * as s from '../state.js';
import {portrait} from '../story.js';
import {drawPlayer8Bit} from './player.js';
import {drawLeader} from '../pilots.js';
import {heirloom} from './heirlooms.js';
import {shape} from './ronin.js';
import {ring} from './armada.js';
import {sfx} from '../sound.js';

const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const rand=i=>{const n=Math.sin(i*83.41+135)*4213;return n-Math.floor(n);};
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function sky(c,a,b,d){
  const g=c.createLinearGradient(0,-50,0,565);
  g.addColorStop(0,a);g.addColorStop(.63,b);g.addColorStop(1,d);
  box(c,g,-300,-300,1560,1140);
}
function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  box(c,g,x-r,y-r,r*2,r*2);
}
function spirit(c,t,alpha){
  c.save();c.translate(480,265);
  const z=.68+.09*Math.sin(t*.02);
  c.scale(z,z);c.globalAlpha=alpha;
  glow(c,0,0,330,'#59ffeccc');
  for(let j=0;j<3;j++){
    c.rotate(.012*t+j*2.1);
    c.beginPath();c.ellipse(0,0,260,162,0,0,tau);
    c.strokeStyle='#9fffee8a';c.lineWidth=2;c.stroke();
    ring(c,260,0,6,'#fff5b4',5);
  }
  c.restore();
  c.save();c.translate(480,265);c.scale(z,z);
  c.globalAlpha=alpha*.88;
  portrait(c,{id:-1,color:'#aaffee'},t,'grief');
  glow(c,0,20,190,'#79ffee50');
  for(let i=0;i<36;i++)box(c,'#64fffc77',-150,-160+(i*10+t)%340,300,2);
  c.restore();
}

// A rotating mesh of radial ridges. The summit passes above the camera
// during the close pass, then drops back into view as the fighters climb.
const sides=28;
const ridges=Array.from({length:sides},(_,i)=>.82+.27*rand(i));
const rock=['#1a2944','#294564','#33647a','#598899','#91adb0'];
const ice=['#465f87','#6386ad','#99b9d2','#cde6ec','#fff9e9'];
const forest=['#102a38','#144246','#205853','#367468','#649379'];
function mountain(c,t,u,x,base,r,height){
  const spin=u*tau*2.2+t*.0015;
  const rings=[[1,0],[.69,.19],[.39,.48],[.21,.69],[.12,.82],[0,1]];
  const mesh=rings.map(([radius,h],j)=>ridges.map((rough,i)=>{
    const a=spin+i*tau/sides,extent=radius*rough;
    const z=extent*Math.sin(a);
    const snow=j===3?.16*(rand(i+11)-.5):0;
    return [x+r*extent*Math.cos(a),base-height*(h+snow)+z*r*.17,z];
  }));
  for(let j=0;j<rings.length-1;j++){
    const palette=j===0?forest:j>=3?ice:rock;
    for(let i=0;i<sides;i++){
      const next=(i+1)%sides;
      const a=mesh[j][i],b=mesh[j][next],d=mesh[j+1][i],e=mesh[j+1][next];
      if(a[2]+b[2]<0)continue;
      const shade=Math.floor(clamp(.36+.31*Math.cos(spin+i*tau/sides)+.22*rand(i)+(j>=3?.29:0))*4.99);
      shape(c,palette[shade],a[0]-1,a[1],b[0]+1,b[1],e[0]+1,e[1]-1,d[0]-1,d[1]-1);
      shape(c,palette[Math.max(0,shade-1)],a[0],a[1],b[0],b[1],d[0],d[1]);
      if(j===2&&i%3===0)shape(c,ice[shade],d[0],d[1],e[0],e[1],(a[0]+d[0])/2,(a[1]+d[1])/2);
    }
  }
}
function island(c,t){
  const u=ease((t-100)/540),approach=ease(t/180),storm=ease((t-490)/160);
  const bank=Math.sin(u*13)*.17;
  c.save();c.translate(480,270);c.rotate(bank);c.translate(-480,-270);
  sky(c,'#154675','#83cce0','#ffdf96');
  const sun=740-260*u;
  glow(c,sun,154,285,'#ffdd91');ring(c,sun,154,26,'#fffadb',48);
  for(let i=0;i<19;i++){
    const x=1450-(rand(i)*1700+t*.6+u*2600)%1700;
    box(c,'#e9ffff55',x,85+rand(i+21)*246,60+rand(i+10)*180,3+i%6);
  }
  const horizon=323+u*510;
  box(c,'#146489',-200,horizon,1360,820);
  for(let i=0;i<95&&horizon<650;i++){
    const f=(rand(i)+t*.008)%1,x=rand(i+15)*1350-190;
    box(c,Math.abs(x-sun)<100?'#ffe9b9':'#79deed99',x,horizon+f*f*350,6+f*67,1+f*3);
  }
  const x=480+Math.sin(u*13)*245,base=horizon+35+approach*195+u*510;
  const r=117+approach*570+u*350;
  c.fillStyle='#8cf9ed';c.beginPath();c.ellipse(x,base,r*1.13,r*.17,0,0,tau);c.fill();
  c.fillStyle='#173f44';c.beginPath();c.ellipse(x,base,r*1.1,r*.16,0,0,tau);c.fill();
  mountain(c,t,u,x,base,r,110+approach*400+u*900+Math.sin(u*Math.PI)*405);
  box(c,'#06133743',-200,-200,1360,940);
  if(storm){
    c.globalAlpha=storm;
    box(c,'#23386175',-200,-200,1360,940);
    glow(c,335+110*Math.cos(t*.027),125,485,'#bcedff99');
    c.save();c.translate(480,270);c.rotate(-.31);c.translate(-480,-270);
    for(let i=0;i<205;i++){
      const speed=6+i%7,y=(rand(i)*820+t*speed*.38)%820-130;
      const x=1180-(rand(i+16)*1440+t*speed)%1440;
      box(c,i%4?'#c6eeff91':'#ffffff',x,y,3+speed*(i%3),i%3+1);
    }
    c.restore();
  }
  c.restore();
}

function plunge(c,t){
  const f=t/98;
  sky(c,'#050c29','#184a82','#49c9eb');
  // From the curved limb of Earth into a vertical chase over the sea.
  const radius=860+f*f*3000,top=360-1100*f*f;
  c.fillStyle='#0a6899';c.beginPath();c.arc(480,top+radius,radius,0,tau);c.fill();
  c.strokeStyle='#c7faff';c.lineWidth=13;c.stroke();
  glow(c,480,top,360,'#84f9ff');
  for(let i=0;i<90;i++){
    const a=i*2.4+f*.52,d=30+((rand(i)+f*f*2)%1)**2*710;
    const x=Math.cos(a),y=Math.sin(a),length=d*(.11+f*.27);
    c.beginPath();c.moveTo(480+x*d,270+y*d);c.lineTo(480+x*(d+length),270+y*(d+length));
    c.strokeStyle=i%4?'#cefaff88':'#ffffff';c.lineWidth=1+i%3;c.stroke();
  }
}
function submerged(c,t){
  sky(c,'#50dfeb','#064667','#020e26');
  for(let j=0;j<10;j++){
    const x=j*125-95+38*Math.sin(t*.03+j);
    shape(c,'#a1fff521',x,0,x+40,0,x-140,575,x-340,575);
  }
  for(let j=0;j<80;j++){
    const x=1080-(j*213+t*(4+j%9))%1240;
    const y=530-(rand(j)*540+t*2)%540;
    ring(c,x,y,1+j%6,'#c0ffff88',1.5);
    box(c,'#befafc99',x,42+11*Math.sin(x*.015+t*.1),32+j%48,3);
  }
  glow(c,590,30,225,'#daffff');
}
function fighter(c,pair,hero,x,y,angle,z,t){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(z,z);
  const flame=hero?'#6bffff':'#ff814a';
  shape(c,flame+'77',-10,-6,-80-t%7*4,0,-10,6);
  shape(c,'#fffbd4',-12,-3,-55-t%5*3,0,-12,3);
  if(hero)drawPlayer8Bit(c,{...s.player,x:0,y:0,rotation:0},1.65);
  else if(pair.pilot.health>0)drawLeader(c,{...pair.pilot,x:0,y:0,heading:0,beat:t});
  else {c.scale(.25,.25);heirloom(c,pair.page,t);}
  c.restore();
}
// Tracer passes are staged only in the paused shots, never in the hit plane.
function crossfire(c,x,y,t){
  for(let i=0;i<4;i++){
    const f=(t+i*4)%43/43;
    for(const side of [-1,1]){
      const dx=-2*x*side,dy=-2*y*side+44;
      c.save();c.translate(480+x*side+dx*f,270+y*side+dy*f);
      c.rotate(Math.atan2(dy,dx));
      box(c,side===1?'#ffce54':'#ff5939',-26,-2,33,4);
      box(c,'#fffcec',-12,-1,20,2);
      c.restore();
    }
  }
}
function flyby(c,pair,t){
  if(t<146){
    sky(c,'#030621','#102846','#743c5e');
    for(let i=0;i<100;i++)box(c,'#acdbff',rand(i)*960,rand(i+8)*540,2,2);
    spirit(c,t,ease(t/30));
    const a=t*.052;
    crossfire(c,310*Math.cos(a),145*Math.sin(a),t);
    for(const side of [-1,1]){
      const b=a+(side<0?Math.PI:0);
      fighter(c,pair,side===1,480+310*Math.cos(b),266+145*Math.sin(b),
        Math.atan2(145*Math.cos(b),-310*Math.sin(b)),1.2+.65*Math.sin(b),t);
    }
    c.fillStyle='#cbfff6';c.textAlign='center';c.font='bold 19px monospace';
    c.fillText('G L I T C H    /    That’s Goody’s signal…',480,475);
    return;
  }
  t-=146;
  if(t===0)sfx('launch');
  if(t<98){
    plunge(c,t);
    for(const side of [-1,1]){
      const d=1-t/115,a=t*.029;
      fighter(c,pair,side===1,480+side*320*d*Math.cos(a),270+side*160*d*Math.sin(a),
        Math.atan2(-side*Math.sin(a),-side*Math.cos(a)),2.5*d,t);
    }
  }else if(t<186){
    if(t===98)sfx('airburst');
    const f=(t-98)/88;
    submerged(c,t);
    for(const side of [-1,1]){
      const x=110+f*720+side*90,y=40+Math.sin(f*Math.PI)*298+side*58;
      fighter(c,pair,side===1,x,y,Math.atan(1.3*Math.cos(f*Math.PI)),side===1?2.25:1.1,t);
    }
    box(c,'rgba(212,255,255,'+clamp(1-(t-98)/14)+')',0,0,960,540);
  }else{
    const f=(t-186)/80;
    island(c,t-186);
    glow(c,740,154,410,'#fff6ce');
    // The wake falls away beneath the lens as the two ships break through.
    for(let i=0;i<64;i++){
      const x=480+(i%2?1:-1)*(306-170*f)+(rand(i)-.5)*550*f;
      const y=505-(460+rand(i+3)*560)*f+990*f*f;
      if(y<530)ring(c,x,y,1+i%5,'#e0ffffba',2);
    }
    for(const side of [-1,1]){
      fighter(c,pair,side===1,480+side*(310-f*200),520-300*Math.sin(f*1.75)+side*40,
        -Math.PI/2-side*.5,2.8-2*f,t);
    }
    box(c,'rgba(255,252,219,'+clamp(1-f*1.65)+')',0,0,960,540);
  }
}

// Reactor breaks provide an early trigger for powerful builds. A slow fight
// progresses on its own. Both routes reach the summit before the final kill.
export function chaseFrame(c,w,h,pair,steps=1){
  if(pair?.page.id!==0)return false;
  if(pair.landAt==null){
    if(pair.clock<480&&!(pair.pilot.stage>=2))return false;
    const t=pair.diveTick??0;
    c.save();c.scale(w/960,h/540);
    flyby(c,pair,t);
    box(c,'#030615',0,0,960,32);box(c,'#030615',0,508,960,32);
    c.restore();
    // Land exactly on the sound cues even when a display misses a refresh.
    pair.diveTick=Math.min(t+steps,t<146?146:t<244?244:412);
    if(pair.diveTick===412){
      pair.landAt=pair.clock-80;
      pair.climb=80;
    }
    return true;
  }
  const age=pair.clock-pair.landAt;
  pair.climb=Math.max(age,pair.climb);
  if(pair.pilot.stage<3||pair.climb>=650)return false;
  // High damage can breach the second reactor almost immediately. Compress
  // the remaining climb into a banked tracking shot while combat is frozen.
  pair.climb=Math.min(650,pair.climb+4*steps);
  c.save();c.scale(w/960,h/540);
  island(c,pair.climb);
  const a=pair.climb*.025;
  crossfire(c,295*Math.sin(a),120*Math.cos(a),pair.climb/4);
  for(const side of [-1,1]){
    fighter(c,pair,side===1,480+side*295*Math.sin(a),275+side*120*Math.cos(a),
      Math.atan2(-side*.5*Math.sin(a),side*Math.cos(a)),1.6+side*.7*Math.cos(a),pair.climb);
  }
  box(c,'#030615',0,0,960,32);box(c,'#030615',0,508,960,32);
  c.restore();
  if(pair.climb>=650)pair.landAt=pair.clock-650;
  return true;
}
export function chaseSky(c,w,h,pair){
  c.save();c.scale(w/960,h/540);island(c,pair.climb);c.restore();
}
export function apparition(c,w,h,t){
  c.save();c.scale(w/960,h/540);spirit(c,t,.56*ease((t-200)/60));c.restore();
}
