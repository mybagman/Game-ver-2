// Continuous background only. The combat renderer owns both ships and every shot.
import {portrait} from '../story.js';
import {shape} from './ronin.js';
import {ring} from './armada.js';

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
function island(c,t,view){
  const u=ease((t-100)/540),approach=ease(t/180),storm=ease((t-490)/160);
  const bank=Math.sin(u*13)*.17;
  c.save();c.translate(480,270);c.rotate(bank);c.translate(-480,-270);
  sky(c,'#154675','#83cce0','#ffdf96');
  const sun=740-260*u+view.x*5;
  glow(c,sun,154,285,'#ffdd91');ring(c,sun,154,26,'#fffadb',48);
  for(let i=0;i<19;i++){
    const x=1450-(rand(i)*1700+t*.6+u*2600)%1700;
    box(c,'#e9ffff55',x+view.x*13,85+rand(i+21)*246+view.y*7,60+rand(i+10)*180,3+i%6);
  }
  const horizon=323+u*510+view.y*8;
  box(c,'#146489',-200,horizon,1360,820);
  for(let i=0;i<95&&horizon<650;i++){
    const f=(rand(i)+t*.008)%1,x=rand(i+15)*1350-190;
    box(c,Math.abs(x-sun)<100?'#ffe9b9':'#79deed99',x+view.x*52*f,horizon+f*f*350+view.y*20*f,6+f*67,1+f*3);
  }
  const x=480+Math.sin(u*13)*245+view.x*(12+approach*22),base=horizon+35+view.y*12*approach+approach*195+u*510;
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
      box(c,i%4?'#c6eeff91':'#ffffff',x+view.x*speed*5,y+view.y*speed*3,3+speed*(i%3),i%3+1);
    }
    c.restore();
  }
  c.restore();
}

function plunge(c,t,view){
  const f=clamp(t/122);
  sky(c,'#050c29','#184a82','#49c9eb');
  // From the curved limb of Earth into a vertical chase over the sea.
  const radius=860+f*f*3000,top=360-1100*f*f;
  c.fillStyle='#0a6899';c.beginPath();c.arc(480,top+radius,radius,0,tau);c.fill();
  c.strokeStyle='#c7faff';c.lineWidth=13;c.stroke();
  glow(c,480,top,360,'#84f9ff');
  for(let i=0;i<90;i++){
    const a=i*2.4+f*.52,d=30+((rand(i)+f*f*2)%1)**2*710;
    const x=Math.cos(a),y=Math.sin(a),length=d*(.11+f*.27);
    const cx=480+view.x*d*.065,cy=270+view.y*d*.035;
    c.beginPath();c.moveTo(cx+x*d,cy+y*d);c.lineTo(cx+x*(d+length),cy+y*(d+length));
    c.strokeStyle=i%4?'#cefaff88':'#ffffff';c.lineWidth=1+i%3;c.stroke();
  }
}
function submerged(c,t,view){
  sky(c,'#50dfeb','#064667','#020e26');
  for(let j=0;j<10;j++){
    const x=j*125-95+38*Math.sin(t*.03+j)+view.x*9;
    shape(c,'#a1fff521',x,0,x+40,0,x-140,575,x-340,575);
  }
  for(let j=0;j<80;j++){
    const z=j%6,x=1080-(j*213+t*(4+z*1.6))%1240+view.x*(14+9*z);
    const y=590-(rand(j)*640+t*(1+z*.4))%640+view.y*(7+z*4);
    ring(c,x,y,1+j%6,'#c0ffff88',1.5);
    box(c,'#befafc99',x,42+11*Math.sin(x*.015+t*.1),32+j%48,3);
  }
  glow(c,590,30,225,'#daffff');
}

// A moving waterline reveals the next layer from the bottom on entry
// and from the top on exit. Foam and glare stay behind all live shots.
function waterline(c,t,enter){
  const y=enter?575-615*ease(t):615*ease(t)-40;
  c.beginPath();c.moveTo(0,enter?550:-10);
  for(let x=0;x<=960;x+=12)c.lineTo(x,y+9*Math.sin(x*.025+t*8)+3*Math.cos(x*.06));
  c.lineTo(960,enter?550:-10);c.closePath();
  c.strokeStyle='#bdffff';c.lineWidth=8;c.stroke();c.clip();
}
export function chaseSky(c,w,h,t,view={x:0,y:0}){
  if(t<60)return;
  c.save();c.scale(w/960,h/540);
  if(t<260){
    spirit(c,t,.63*ease((t-60)/50)*ease((260-t)/55));
  }
  if(t>=210&&t<350){
    c.save();c.globalAlpha=ease((t-210)/50);
    plunge(c,t-210,view);c.restore();
  }
  if(t>=320&&t<442){
    c.save();
    if(t<350)waterline(c,(t-320)/30,true);
    submerged(c,t,view);c.restore();
  }
  if(t>=410){
    c.save();
    if(t<442)waterline(c,(t-410)/32,false);
    island(c,t-410,view);
    if(t<515){
      c.globalAlpha=ease((t-410)/24)*ease((515-t)/80);
      glow(c,740,154,470,'#fff4be');
      box(c,'#fffce04d',0,0,960,540);
      const f=(t-410)/105;
      for(let i=0;i<52;i++){
        const x=rand(i)*960,y=510-(430+rand(i+3)*550)*f+960*f*f;
        if(y<530)ring(c,x,y,1+i%5,'#e0ffffba',2);
      }
    }
    c.restore();
  }
  c.restore();
}
