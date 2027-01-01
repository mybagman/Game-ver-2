import {lunarPanorama} from './moon.js';
import {wreckage} from './graveyard.js';
import {moonSky} from './lunar.js';
import {shape} from './ronin.js';
import {approach,ring} from './armada.js';

const noise=i=>{const n=Math.sin(i*143.27+26)*43256;return n-Math.floor(n);};
const fade=t=>Math.min(1,Math.max(0,t));
const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
// Camera coordinates are fractions of the half-screen, independent of aspect
// ratio. Ease on simulation ticks so pausing and extra paints cannot move it.
const still={x:0,y:0};
export function trackScenery(run,pilot,canvas){
  if(!canvas?.width||!canvas.height)return;
  const view=run.scenery??={x:0,y:0};
  const x=1-2*fade(pilot.x/canvas.width),y=1-2*fade(pilot.y/canvas.height);
  view.x+=(x-view.x)*.074;
  view.y+=(y-view.y)*.074;
}

// Thin, broken cloud banks sit between the terrain and the flight plane.
// Reuse a single small sprite for the lit surface and its displaced shadow.
let vapour;
function lowClouds(c,t,p,view){
  const alpha=fade((.77-p)*10);
  if(!alpha)return;
  if(!vapour){
    vapour=document.createElement('canvas');
    vapour.width=224;vapour.height=144;
    const brush=vapour.getContext('2d');
    for(let row=0;row<2;row++){
      for(let j=0;j<23;j++){
        const x=27+j*7.6,y=36+row*72+(noise(j+22)-.5)*19;
        const r=8+noise(j+54)*15;
        const g=brush.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,row?'#061331cc':'#e3f6ffda');
        g.addColorStop(.63,row?'#06133190':'#aecbe691');
        g.addColorStop(1,row?'#06133100':'#aecbe600');
        brush.fillStyle=g;brush.fillRect(x-r,y-r,r*2,r*2);
      }
    }
  }
  c.save();
  for(let i=0;i<10;i++){
    const near=i>=6,z=near?1:.52;
    const size=(.78+noise(i+17)*.54)*z;
    const y=((noise(i+71)*1080+t*(.88+z*1.7))%1080+1080)%1080-270;
    if(y< -215||y>740)continue;
    const x=25+noise(i+83)*910+30*Math.sin(t*.003+i);
    c.save();c.translate(x,y);c.rotate((noise(i+134)-.5)*1.1);
    c.globalAlpha=alpha*.19;
    c.drawImage(vapour,0,72,224,72,-190*size+25,-58*size+35,380*size,116*size);
    c.restore();
    c.save();c.translate(x+view.x*54*z,y+view.y*31*z);c.rotate((noise(i+134)-.5)*1.1);
    c.globalAlpha=alpha*(near?.29:.18);
    c.drawImage(vapour,0,0,224,72,-190*size,-58*size,380*size,116*size);
    c.restore();
  }
  c.restore();
}
function sky(c,top,mid,base){
  const g=c.createLinearGradient(0,0,0,540);
  g.addColorStop(0,top);g.addColorStop(.65,mid);g.addColorStop(1,base);
  box(c,g,0,0,960,540);
}
function cloud(c,x,y,size,lit){
  c.save();c.translate(x,y);c.scale(size,size);
  for(let j=0;j<2;j++){
    c.fillStyle=j?(lit?'#e9c7ba':'#7689b5'):'#394c79';
    c.beginPath();
    for(let i=-3;i<=3;i++){
      const r=58-10*Math.abs(i)+10*Math.cos(i*4);
      c.moveTo(i*38+r,9*Math.sin(i*4)-j*13);c.ellipse(i*38,9*Math.sin(i*4)-j*13,r,r*.59,0,0,7);
    }
    c.fill();
  }
  c.restore();
}
function burnt(c,x,y,t,n){
  c.save();c.translate(x,y);c.scale(1,.76);
  for(let i=0;i<3;i++){
    c.fillStyle=['#20192377','#191829','#573530'][i];
    c.beginPath();c.ellipse(0,0,51-i*11,41-i*10,.3,0,7);c.fill();
  }
  for(let k=0;k<7;k++){
    const a=noise(n+k)*48-24,b=12*noise(k+9);
    shape(c,'#e4542d',a-8,b,a+6,b-19-11*Math.sin(k+t*.14),a+7,b);
    shape(c,'#ffb741',a-4,b,a+4,b-14,a+4,b);
  }
  for(let k=0;k<8;k++){
    const u=(t*.011+k/8+2)%1;
    c.fillStyle='rgba(24,21,35,'+(.75*(1-u))+')';
    c.beginPath();c.arc(8+53*u+6*Math.sin(n+u*12),-20-100*u,12+23*u,0,7);c.fill();
  }
  c.restore();
}

// Canterbury shelter belts, centre-pivot fields and blasted farmsteads.
// Keep only the rows currently passing under the camera. Smoke, surf and
// fires still animate at combat speed independently of the ground texture.
const rows=new Map();
function terrainRow(c,paint,i,y,height){
  if(y>548||y+height< -20)return;
  const key=height+':'+i;
  let tile=rows.get(key);
  if(!tile){
    tile=document.createElement('canvas');
    tile.width=960;tile.height=height+28;
    const brush=tile.getContext('2d');
    brush.translate(0,8);paint(brush,i);
    if(rows.size>=10)rows.delete(rows.keys().next().value);
    rows.set(key,tile);
  }
  c.drawImage(tile,0,Math.round(y)-8);
}
function plainsRow(c,i){
    const y=0;
    for(let j=0;j<5;j++){
      const x=j*192,n=i*37+j*13;
      box(c,'#263736',x,y,193,181);
      box(c,['#788045','#536540','#a88c50','#687448','#52664f'][Math.floor(noise(n+27)*5)],x+3,y+4,186,172);
      for(let k=0;k<15;k++)box(c,'#28372c39',x+6,y+9+k*11,180,4);
      if(noise(n+1)>.68){
        for(let k=0;k<5;k++)ring(c,x+96,y+90,72-k*15,k%2?'#596f41':'#4b6339',15);
        box(c,'#c6b983',x+96,y+90,73,2);
      }
      for(let k=0;k<13;k++){
        const a=x+8+k*14;
        shape(c,'#192e2d',a-7,y+9,a,y-5,a+10,y+3,a+7,y+12);
      }
      if(noise(n+2)>.54){
        const a=x+44,b=y+65;
        box(c,'#b5a178',a,b,8,115);
        for(let k=0;k<2;k++){
          const u=a+k*44-19,v=b-k*19;
          box(c,'#352d2a',u+6,v+8,39,23);
          box(c,k?'#adb4a5':'#a54537',u,v,38,23);
          box(c,k?'#626871':'#6e3030',u,v+12,38,11);
          box(c,'#e3d5a9',u,v+10,38,2);
        }
      }
    }
}
function plains(c,offset,t){
  const fires=[];
  for(let i=Math.floor(offset/180)-3;i<=Math.floor(offset/180)+1;i++){
    const y=offset-i*180;
    terrainRow(c,plainsRow,i,y,180);
    for(let j=0;j<5;j++){
      const x=j*192,n=i*37+j*13;
      if(noise(n+5)>.75||i===0&&j===3)fires.push([x+67,y+62,n]);
    }
  }
  // Braided glacial water travelling across the patchwork.
  for(let j=0;j<3;j++){
    const u=offset-510-j*730;
    if(u>640||u< -400)continue;
    for(let k=0;k<3;k++){
      c.beginPath();
      for(let x=-10;x<=990;x+=16){
        const y=u+.28*x+Math.sin(x*.012+j)*43+Math.cos(x*.016+k)*29;
        c.lineTo(x,y);
      }
      c.strokeStyle='#aaa486';c.lineWidth=33;c.stroke();
      c.strokeStyle=k===1?'#628b8e':'#497883';c.lineWidth=19;c.stroke();
    }
  }
  box(c,'#343941',373,0,28,540);
  box(c,'#ada183',375,0,2,540);box(c,'#ada183',397,0,2,540);
  for(let i=-1;i<24;i++)box(c,'#d5c190',386,i*26+offset%26,2,12);
  for(const [x,y,n] of fires)burnt(c,x,y,t,n);
}
function cityRow(c,i){
    const y=0;
    for(let j=0;j<10;j++){
      const n=i*91+j+37,x=j*96;
      box(c,'#202334',x,y,97,109);
      box(c,'#56505a',x+7,y+6,81,94);
      for(let k=0;k<4;k++){
        box(c,'#b9a783',x+94,y+14+k*23,1,9);
        box(c,'#b9a783',x+10+k*23,y,10,1);
      }
      const b=46+noise(n)*21,d=44+noise(n+8)*31;
      const z=6+noise(n+1)*22,a=x+13,v=y+12;
      shape(c,'#101829a0',a,v,a+b,v,a+b+z,v+z,a+b+z,v+d+z,a+z,v+d+z,a,v+d);
      box(c,'#383145',a,v+z,b,d);
      for(let k=1;k<z;k+=5)box(c,'#caa07877',a+3,v+d+k,b-6,1);
      box(c,'#858092',a,v,b,d);
      box(c,['#494c66','#525e70','#6b5254'][Math.floor(3*noise(n+13))],a+4,v+4,b-8,d-8);
      box(c,'#a3adb8',a+8,v+8,b*.42,d*.26);
      for(let k=0;k<4;k++)box(c,'#283449',a+9,v+d-11-k*4,b*.7,2);
    }
}
function city(c,offset,t){
  for(let i=Math.floor(offset/108)-5;i<=Math.floor(offset/108)+1;i++){
    const y=offset-i*108;
    if(i<20)continue;
    terrainRow(c,cityRow,i,y,108);
    for(let j=0;j<10;j++){
      const n=i*91+j+37,x=j*96;
      if(noise(n+4)>.82)burnt(c,x+45,y+48,t,n);
    }
  }
  // Hagley Park and its oval break up the regular street grid.
  const parkY=offset-2730;
  box(c,'#294638',97,parkY-145,284,215);
  for(let k=0;k<43;k++){
    const x=110+noise(k)*258,y=parkY-136+noise(k+91)*185;
    ring(c,x,y,6,'#213638',10);ring(c,x-2,y-3,5,'#476548',8);
  }
  c.save();c.translate(250,parkY-33);c.scale(1.33,1);
  ring(c,0,0,61,'#b5aa8b',10);
  ring(c,0,0,30,'#56754b',59);ring(c,0,0,52,'#bac18a',1);
  box(c,'#c5a976',-4,-16,8,32);
  c.restore();
  // The Avon winds through the city grid under a set of short bridges.
  c.beginPath();
  for(let x=0;x<=960;x+=8)c.lineTo(x,offset-2970+65*Math.sin(x*.015));
  for(const [ink,width] of [['#34483c',68],['#597961',49],['#245676',28]]){
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  for(let x=96;x<960;x+=192)box(c,'#77747a',x-8,offset-3020+65*Math.sin(x*.015),16,100);
}

function pacific(c,offset,t){
  const coast=offset-4050;
  c.save();
  c.beginPath();c.moveTo(-80,-80);c.lineTo(1040,-80);
  for(let x=1040;x>=-80;x-=8)c.lineTo(x,coast+36*Math.sin(x*.008)+.11*x);
  c.closePath();
  for(const [ink,width] of [['#b9976a',96],['#f2d59b',61],['#9cdddb',29]]){
    c.strokeStyle=ink;c.lineWidth=width;c.stroke();
  }
  c.clip();sky(c,'#123459','#105476','#298591');
  for(let i=0;i<125;i++){
    const x=noise(i+71)*1060-60,y=(noise(i+3)*640+offset+t*.17)%640-45;
    shape(c,i%4?'#72d9d83f':'#afe1dc70',x,y,x+26,y-5,x+35,y-2,x+56,y-5,x+27,y-1);
  }
  for(let i=0;i<4;i++){
    c.beginPath();
    for(let x=0;x<=960;x+=10)c.lineTo(x,coast-12-i*20+36*Math.sin(x*.008)+.11*x+5*Math.cos(x*.06+t*.045));
    c.strokeStyle='#c5f6e499';c.lineWidth=3;c.stroke();
  }
  c.restore();
  if(coast<680){
    box(c,'#3f3436',684,coast-112,15,174);box(c,'#bf9873',686,coast-112,9,174);
    box(c,'#665350',674,coast-118,36,22);
  }
}
export function ascent(c,w,h,t,p,view=still){
  c.save();c.scale(w/960,h/540);
  // Anchor the shore to the halfway encounter even when the patrol clock holds.
  const offset=540+p*7560+Math.min(0,t)*2.1;
  if(offset>=4720&&rows.size)rows.clear();
  if(p<.78){
    // Overscan is just larger than the maximum pan on each axis.
    c.save();c.translate(-15+view.x*14,-9+view.y*8);c.scale(990/960,558/540);
    if(offset<2592)plains(c,offset,t);
    if(offset>=2052&&offset<4720)city(c,offset,t);
    if(offset>3820)pacific(c,offset,t);
    c.restore();
    box(c,'#0b122c50',0,0,960,540);
  }
  lowClouds(c,t,p,view);
  if(p>.68){
    c.globalAlpha=fade((p-.68)/.10);
    sky(c,'#162754','#48669d','#ffa275');
    c.globalAlpha=1;
  }
  if(p>.76){
    c.save();c.globalAlpha=fade((p-.76)/.19);
    approach(c,960,540,0,t,0,view);c.restore();
  }
  for(let layer=0;layer<3;layer++){
    c.globalAlpha=fade((p-.61-layer*.035)*9)*fade((.97-p)*8)*(.46-layer*.08);
    if(!c.globalAlpha)continue;
    for(let i=0;i<10;i++){
      const n=i+layer*23;
      const y=(noise(n+87)*820+t*(.68+.67*layer))%820-130;
      cloud(c,noise(n+19)*1100-70+view.x*(12+19*layer),y+view.y*(8+10*layer),.42+layer*.28+noise(n)*.47,layer===2);
    }
  }
  c.globalAlpha=1;
  // Hot exhaust and tracer streaks emphasise the changing vertical speed.
  for(let i=0;i<38;i++){
    const y=(noise(i+12)*640+t*(2+noise(i)*3)+640)%640-60;
    box(c,p<.3?'#ffac7259':'#a0d6ff52',noise(i+93)*1040-40+view.x*55,y+view.y*28,1.3,9+noise(i+69)*29);
  }
  c.restore();
}

// The terminator passes beneath the squad before the flight crosses a
// polar storm and reaches the shattered relay ring in high orbit.
function polarNight(c,t,p,view){
  const horizon=235+415*p+view.y*6,sun=697-340*p+view.x*8;
  const bloom=c.createRadialGradient(sun,horizon,3,sun,horizon,320);
  bloom.addColorStop(0,'#fffbd9');bloom.addColorStop(.11,'#ffb767ad');
  bloom.addColorStop(.46,'#ba4c8052');bloom.addColorStop(1,'#6a286000');
  c.fillStyle=bloom;c.fillRect(0,0,960,540);
  const north=fade(1-Math.abs(p-.42)*2);
  for(let i=0;i<120;i++){
    const x=i*8,y=horizon-165+54*Math.sin(i*.053+t*.005)+26*Math.sin(i*.14-t*.013);
    const height=61+42*Math.cos(i*.06+t*.003)+27*noise(i);
    c.globalAlpha=(.23+.59*north)*(.5+.3*Math.sin(i*.18));
    shape(c,i%3?'#2ddbbd':'#609ade',x,y,x+8,y+2,x+38,y-height,x+29,y-height);
    box(c,'#97ffdf',x,y,9,3);
  }
  c.globalAlpha=1;
  c.save();c.beginPath();c.arc(480,horizon+950,950,0,Math.PI*2);c.clip();
  const sea=c.createLinearGradient(0,horizon,0,horizon+330);
  sea.addColorStop(0,'#56c7ef');sea.addColorStop(.17,'#355693');sea.addColorStop(.62,'#122e56');sea.addColorStop(1,'#100f29');
  c.fillStyle=sea;c.fillRect(0,0,960,540);
  for(let i=0;i<37;i++){
    const x=1150+view.x*15-(noise(i+18)*1450+t*(.2+.13*noise(i)))%1450;
    const y=horizon+noise(77+i)*350+view.y*7;
    if(y>600||x < -130||x>1090)continue;
    c.globalAlpha=.14+noise(i)*.15;
    cloud(c,x,y,.12+.44*noise(i*5),false);
    if(i%3===0)for(let j=0;j<9;j++)box(c,'#ffd060',x+55*noise(j+i),y+17*noise(i-j),3,2);
  }
  c.globalAlpha=1;
  const strike=Math.floor(t/141),burst=(t%141+141)%141;
  if(burst<15&&(burst<6||burst>9)){
    const x=noise(strike+50)*850+55,y=horizon+92+noise(strike)*112;
    const glow=c.createRadialGradient(x,y,1,x,y,90);
    glow.addColorStop(0,'#e5eaffde');glow.addColorStop(1,'#728aff00');
    c.fillStyle=glow;c.fillRect(x-90,y-90,180,180);
    c.beginPath();c.moveTo(x,y-38);
    for(let i=0;i<9;i++)c.lineTo(x+noise(i+strike)*33-17,y-31+i*9);
    c.strokeStyle='#dbe4ff';c.lineWidth=2;c.stroke();
  }
  c.restore();
  for(const [width,ink] of [[26,'#4aaff832'],[11,'#5edfff6c'],[3,'#fcffff']])ring(c,480,horizon+950,950,ink,width);
  if(p>.47){
    c.save();c.globalAlpha=fade((p-.47)*5);c.translate(480,-530+1230*(p-.47));c.rotate(-.28);
    for(let i=-8;i<=8;i++){
      const x=i*92;
      if(i===0||i===3)continue;
      const y=x*x*.00033;
      box(c,'#131933',x,y,89,69);box(c,'#485373',x,y,89,8);
      box(c,'#242f4d',x+7,y+9,69,40);box(c,'#7badd1',x+6,y+19,18,3);
      box(c,'#dc774e',x+70,y+57,8,4);
    }
    c.restore();
  }
  for(let i=0;i<12;i++){
    const u=((t+123*i)%540+540)%540/540;
    const x=1280*noise(i+92)-370*u,y=800*u-150;
    shape(c,'#ff9d6a77',x,y,x+5,y+2,x+45,y-95);
    box(c,'#ffd199',x,y,4,5);
  }
  box(c,'#040b243f',0,0,960,540);
}

// Additional near-field layers run faster than the distant orbital backdrop.
function orbit(c,index,t,p,view){
  approach(c,960,540,index,t,p,view);
  if(index===1)polarNight(c,t,p,view);
  for(let i=0;i<55;i++){
    const z=noise(i*8+index),y=(noise(i+89)*620+t*(1.3+z*4))%620-65;
    box(c,'#adeaff59',noise(i*2+32)*1040-40+view.x*(10+48*z),y+view.y*(6+23*z),1+z,6+z*21);
  }
  for(let i=0;i<7;i++){
    const n=i+index*13,z=noise(n+41);
    const y=((t*(1.1+z*2.3)+noise(n)*1680)%1680+1680)%1680-220;
    if(index===1&&(i%2||p<.15))continue;
    const x=(index===1?i%4:i%2)?960-160*noise(n+1):160*noise(n+1);
    c.save();c.translate(x+view.x*(21+36*z),y+view.y*(11+19*z));c.scale(.59+z*.55,.59+z*.55);c.rotate(.1*Math.cos(n)+.03*Math.sin(t*.01));
    if(index<7){
      // Relay masts and paired solar sails.
      box(c,'#0a142b',-8,-82,16,164);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        box(c,'#506587',0,-6,95,12);
        box(c,'#151f39',16,-44,95,88);
        for(let a=0;a<5;a++)for(let b=0;b<6;b++)box(c,b===0?'#425577':'#25365c',18+a*18,-42+b*14,16,12);
        c.restore();
      }
      ring(c,0,0,21,'#7688a7',5);
      box(c,'#f58d51',-3,-78,6,6);
    }else{
      shape(c,'#131329',-120,-99,62,-99,111,-35,111,85,-84,85,-120,33);
      box(c,'#30355a',-72,-77,120,128);
      for(let j=0;j<9;j++)box(c,'#161931',-66,-64+j*12,96,7);
      box(c,'#ff7759',60,-55,6,73);
    }
    c.restore();
  }
}
function landscape(c,index,t,p,view){
  const cave=index>=24;
  sky(c,cave?'#100d21':'#242745',cave?'#392040':'#97525f',cave?'#b3432c':'#f9ae66');
  for(let layer=0;layer<3;layer++){
    const dist=t*(.28+layer*.53)-view.x*[6,21,52][layer],color=cave?['#381c36','#22162e','#100e1d'][layer]:['#794250','#482c44','#261e33'][layer];
    const baseline=306+layer*93+view.y*[3,10,25][layer];
    for(let i=Math.floor(dist/100)-1;i<=Math.floor(dist/100)+10;i++){
      const x=i*100-dist,n=i+index*31+layer*17;
      const peak=baseline-50-noise(n)*117;
      shape(c,color,x-100,baseline,x+35,peak,x+163,baseline,x+163,541,x-100,541);
      shape(c,cave?'#ff794423':'#ffbc8033',x+35,peak,x+134,baseline,x+64,baseline);
      if(cave){
        shape(c,color,x-60,0,x+120,0,x+27,35+noise(n+4)*(157-layer*43));
        if(noise(n+15)>.55)shape(c,index>29?'#ff7d54':'#62b7c6',x,baseline,x-14,peak+39,x+19,baseline);
      }else if(layer===1&&noise(n+11)>.4){
        const y=240+90*noise(n+19);
        box(c,color,x,y,72,211);
        box(c,color,x+13,y-25,4,28);
        for(let j=0;j<7;j++)box(c,'#efa76588',x+6,y+13+j*12,38,3);
      }
    }
  }
  for(let i=0;i<55;i++){
    const x=1050-(noise(i+21)*1080+t*(1.8+noise(i)*3))%1080;
    box(c,cave?'#ff9734a8':'#ffd99977',x+view.x*63,noise(i)*600-30+view.y*34,4+noise(i+88)*14,2);
  }
  if(cave)box(c,'rgba(170,36,11,'+fade((index+p-25)*.022)+')',0,0,960,540);
}
// Goody's storm is drawn behind the combat layer. Long local pulses keep
// the bright discharges separate from weapon flashes and targeting cues.
function glow(c,x,y,w,h,colour){
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,colour);g.addColorStop(1,colour.slice(0,7)+'00');
  box(c,g,-1,-1,2,2);c.restore();
}
function discharge(c,x,y,age,seed,blue){
  const u=age/114;
  if(u<=0||u>=1)return;
  c.save();c.translate(x,y);
  c.globalAlpha*=fade(u*6)*fade((1-u)*2.2);
  glow(c,0,0,120,57,'#818effb0');
  if(blue){
    // A narrow jet fans upwards from the illuminated cloud top.
    c.rotate(.23*Math.sin(seed));c.scale(1,fade(u*4));
    glow(c,0,-115,72,168,'#315effee');
    const plume=c.createLinearGradient(0,0,0,-237);
    plume.addColorStop(0,'#b7faff');plume.addColorStop(.45,'#579affc9');plume.addColorStop(1,'#3326ff00');
    shape(c,plume,0,4,-71,-237,71,-237);
    for(let i=0;i<16;i++){
      const dx=(noise(seed+i)-.5)*123;
      shape(c,plume,0,0,dx,-143-noise(i)*99,dx+3,-190);
    }
  }else{
    // Red sprites form a cluster of columns with branching blue tips.
    const top=-270+noise(seed)*45;
    glow(c,0,top,126,91,'#e21f4d9e');
    glow(c,0,top-50,140,24,'#fa32465c');
    const plasma=c.createLinearGradient(0,top-75,0,-18);
    for(const [k,ink] of [[0,'#fc364800'],[.25,'#ff435a'],[.39,'#ff9588'],[.53,'#df325b'],[.8,'#9d6cdb99'],[1,'#7080f000']])plasma.addColorStop(k,ink);
    for(let i=-4;i<=4;i++){
      const n=seed+11*i,dx=i*13,dy=top+noise(n)*40;
      const reach=fade(u*4-noise(n)*.35);
      shape(c,plasma,dx,top-80,dx+5,dy,dx+1,dy+54,dx-4,dy);
      for(let j=-1;j<=1;j++){
        const end=dy+reach*(116+noise(n+j)*106);
        c.beginPath();c.moveTo(dx,dy);
        for(let k=1;k<=8;k++)c.lineTo(dx+(j*5+i)*k+12*(noise(n+k+j)-.5),dy+(end-dy)*k/8);
        c.lineWidth=j===0?2:1;c.strokeStyle=plasma;c.stroke();
      }
    }
  }
  c.restore();
}
function thunderheads(c,t,view){
  sky(c,'#030517','#261c4b','#101533');
  for(let i=0;i<85;i++)box(c,'#b6caff69',(noise(i)*960+t*.035)%960,noise(i+18)*342,1+i%2,1);
  glow(c,470,392,660,145,'#455edbaf');
  // A thin, expanding ELVE seen almost edge-on above the storm.
  const u=(t%218)/218;
  c.save();c.globalAlpha*=Math.sin(Math.PI*u);
  c.translate(480+190*Math.sin(Math.floor(t/218)*4),89);
  c.scale(1,.135);
  for(const [width,ink] of [[57,'#ff253a21'],[23,'#ff426236'],[6,'#ff65768c']])
    ring(c,0,0,40+490*Math.sqrt(u),ink,width);
  c.restore();
  for(let layer=0;layer<3;layer++){
    const drift=t*(.17+layer*.26)-view.x*(9+layer*19);
    const rim=['#7877b7','#435796','#263968'][layer];
    const base=['#414374','#283467','#0d1638'][layer];
    // Batch the cloud silhouettes so only the leading edges catch light.
    for(const offset of [0,5,22]){
      c.fillStyle=offset===0?rim:offset===5?base:'#060f304f';
      c.beginPath();
      for(let i=Math.floor(drift/105)-1;i<=Math.floor(drift/105)+11;i++){
        const x=i*105-drift,y=379+layer*65+view.y*(5+layer*9)+31*noise(i+9*layer)+.00018*(x-480)**2;
        c.rect(x-56,y+offset,112,180);
        for(let j=-2;j<=2;j++){
          const r=29+noise(i*7+j+layer)*33,cx=x+j*25,cy=y+offset+Math.abs(j)*7;
          c.moveTo(cx+r,cy);c.ellipse(cx,cy,r,r*.68,0,0,7);
        }
      }
      c.fill();
    }
    if(layer===0){
      for(let i=0;i<3;i++){
        const time=t+i*72,n=Math.floor(time/216),seed=n*31+i*71;
        const x=[180,780,480][i]+(noise(seed)-.5)*170;
        discharge(c,x,379+.00018*(x-480)**2,time%216,seed,(n+i)%3===1);
      }
    }
  }
  box(c,'#03061b33',0,0,960,540);
}
// Twilight above the relay. The upper ripples move independently of the
// slower, mother-of-pearl cloud banks on the planet's curved limb.
function twilight(c,t){
  sky(c,'#030921','#2e4279','#ff987f');
  for(let i=0;i<100;i++){
    const x=(noise(i)*960+t*.023)%960;
    box(c,'#c5eaff88',x,noise(i+58)*270,1+i%2,1);
  }
  glow(c,754,431,420,275,'#ffab8877');
  for(let band=0;band<3;band++){
    const x=(band*550+385+t*.42)%1650-345;
    const y=103+band*38+49*Math.sin(x*.006);
    const silver=c.createLinearGradient(x-340,0,x+340,0);
    silver.addColorStop(0,'#61b6ff00');silver.addColorStop(.38,'#81d8ff80');
    silver.addColorStop(.65,'#c3edffae');silver.addColorStop(1,'#76e5ff00');
    c.strokeStyle=silver;
    for(let j=0;j<16;j++){
      c.beginPath();
      for(let k=-34;k<=34;k++){
        const u=k*.17+j*.13+t*.005;
        c.lineTo(x+k*10,y+j*4-k*1.6+15*Math.sin(u)+7*Math.cos(2.4*u+j*.2)+4*noise(k+j*17));
      }
      c.lineWidth=1+noise(j)*3;c.stroke();
    }
  }
  for(let i=0;i<9;i++){
    const x=1400-(i*213+t*(.32+.12*(i%3)))%1917;
    const y=276+i%3*49+47*Math.sin(i*11)+.00023*(x-480)**2;
    c.save();c.translate(x,y);c.rotate((x-480)*.0004-.12);
    c.scale(.65+.55*noise(i),.55+noise(i+32));
    const pearl=c.createLinearGradient(0,-34,0,36);
    for(const [k,colour] of [[0,'#79cff600'],[.18,'#77dfe7bb'],[.32,'#ffdfb6cc'],[.5,'#f391b7bc'],[.71,'#bd97eea1'],[1,'#488ef800']])pearl.addColorStop(k,colour);
    for(let j=0;j<5;j++){
      const z=6*Math.sin(i+j+t*.005);
      c.beginPath();c.moveTo(-283,j*3);
      c.bezierCurveTo(-148,-18-j*8,14,-55+z,260,0);
      c.bezierCurveTo(100,-10+z,30,58-j*9,-283,j*3);
      c.fillStyle=pearl;c.globalAlpha=.48;c.fill();
    }
    c.restore();
  }
  const edge=c.createLinearGradient(0,419,0,540);
  edge.addColorStop(0,'#ffbe9c');edge.addColorStop(.12,'#786ba2');edge.addColorStop(1,'#0a1a43');
  c.fillStyle=edge;c.beginPath();c.arc(480,1640,1220,0,Math.PI*2);c.fill();
  ring(c,480,1640,1220,'#ffdab2aa',4);
}
// Orbit the relay on an inclined path. Only the scenery uses this camera.
function relay(c,t,view){
  const tau=2*Math.PI,a=t*tau/1080+.23,cos=Math.cos(a),sin=Math.sin(a);
  const pitch=.29+.15*Math.sin(a+.5),up=Math.cos(pitch),tilt=Math.sin(pitch);
  c.save();c.translate(480,270);c.rotate(.082*sin);c.scale(1.18,1.18);
  c.translate(-480-42*sin,-270+12*cos);
  twilight(c,t+245*sin);c.restore();
  c.save();c.translate(480+89*sin+view.x*28,271+37*cos+view.y*16);c.rotate(-.23+.16*Math.sin(a-.8));
  const distance=1030+105*cos;
  function point(x,y,z){
    const depth=x*sin+z*cos,k=990/(distance-depth*up-y*tilt);
    return [(x*cos-z*sin)*k,(y*up-depth*tilt)*k];
  }
  const dark='#0d162f',alloy='#92a3be';
  function rod(start,end,width,colour){
    c.beginPath();c.moveTo(...start);c.lineTo(...end);c.lineWidth=width;c.strokeStyle=colour;c.stroke();
  }
  function wing(side){
    const p=(x,y)=>point(side*x,y,0);
    function panel(x,y,w,h,ink){
      shape(c,ink,...p(x,y),...p(x+w,y),...p(x+w,y+h),...p(x,y+h));
    }
    rod(p(0,0),p(415,0),19,dark);rod(p(0,-6),p(415,-6),4,alloy);
    const front=cos>0;
    for(let n=0;n<3;n++){
      const x=101+n*106;
      panel(x,-70,101,140,alloy);panel(x+2,-67,97,135,dark);
      if(front){
        for(let row=0;row<6;row++)for(let col=0;col<4;col++)
          panel(x+5+col*23,-64+row*22,22,20,row===0?'#497db4':(row+col)%3?'#253566':'#344e80');
        shape(c,'#9ddfff21',...p(x+3,-64),...p(x+70,-64),...p(x+97,-14),...p(x+97,16));
      }else{
        panel(x+5,-64,91,128,'#283754');
        for(const sign of [-1,1])rod(p(x+5,sign*64),p(x+96,-sign*64),4,'#576884');
      }
    }
    rod(p(415,-70),p(415,70),4,alloy);
    rod(p(64,0),p(91,0),42,dark);rod(p(67,0),p(85,0),34,alloy);
  }
  const near=sin>=0?1:-1;
  wing(-near);
  for(const side of [-1,1]){
    const tip=point(side*47,-161,-24);
    rod(point(side*47,0,-24),tip,3,alloy);
    rod(tip,point(side*47,-169,-24),6,'#fc9268');
  }
  // Facets of the thermal blanket and radiator louvers.
  const hull=(i,y,r=70)=>point(r*Math.cos(i*tau/8),y,r*Math.sin(i*tau/8));
  for(let i=0;i<8;i++){
    const left=hull(i,0),right=hull(i+1,0);
    if(left[0]<right[0])continue;
    const face=(y,h,r,ink)=>shape(c,ink,...hull(i,y,r),...hull(i+1,y,r),...hull(i+1,y+h,r),...hull(i,y+h,r));
    face(-71,152,70,['#925740','#c28b54','#91593e','#633c3d'][i%4]);
    face(-70,12,71,alloy);face(65,16,71,dark);
    for(let j=0;j<5;j++)face(16+j*9,5,71,'#202a44');
    rod(hull(i,-71),hull(i,80),2,dark);
    shape(c,dark,...hull(i,81),...hull(i+1,81),...point(0,81,0));
  }
  wing(near);
  // A fixed parabolic antenna, with its feed in front of the bowl.
  const dish=(i,r,y)=>point(r*Math.cos(i*tau/32),y+r*.59*Math.sin(i*tau/32),r*.807*Math.sin(i*tau/32));
  const feed=point(0,-164,57);
  function mast(){
    for(const i of [0,11,21])rod(dish(i,87,-102),feed,3,alloy);
    rod(feed,point(0,-178,67),13,'#edaf74');
  }
  const facing=.59*up*cos-.807*tilt>0;
  if(!facing)mast();
  for(let i=0;i<32;i++){
    shape(c,'#52627f',...dish(i,89,-103),...dish(i+1,89,-103),...point(0,-70,0));
    rod(dish(i,89,-103),dish(i+1,89,-103),3,alloy);
  }
  if(facing){
    for(const [r,ink] of [[86,'#b0c6df'],[78,'#657ba2'],[58,'#465879']]){
      c.beginPath();
      for(let i=0;i<32;i++)c.lineTo(...dish(i,r,-103));
      c.closePath();c.fillStyle=ink;c.fill();
    }
    mast();
  }
  c.restore();
  box(c,'#04092260',0,0,960,540);
}
export function scroll(c,w,h,index,t,p,storm=0,bossClock,solar=0,view=still){
  if(index===0)return ascent(c,w,h,t,p,view);
  if(rows.size)rows.clear();
  if(index===6)return lunarPanorama(c,w,h,t,p===1?.95:.57,view);
  if(index===5)return lunarPanorama(c,w,h,t,p,view);
  c.save();c.scale(w/960,h/540);
  if(index===3)wreckage(c,t,p,bossClock,view);
  else if(index===2)moonSky(c,t,p,solar,bossClock!=null,view);
  else if(index===1&&bossClock!=null)relay(c,bossClock,view);
  else if(index===1&&storm>0){
    if(storm<84)orbit(c,index,t,p,view);
    c.globalAlpha=fade(storm/84);
    thunderheads(c,storm,view);
  }else if(index<=10)orbit(c,index,t,p,view);
  else if(index<=12){
    sky(c,'#101b4b','#405d86','#ffbc84');
    for(let i=0;i<32;i++){
      c.globalAlpha=.19+.25*noise(i);
      const z=noise(i),x=1190-((noise(i+20)*1610+t*(.7+z*2.5))%1610+1610)%1610;
      cloud(c,x+view.x*(10+44*z),noise(i+24)*560+view.y*(6+30*z),.48+z,index===12);
    }
  }else landscape(c,index,t,p,view);
  c.restore();
}

export function warning(c,w,h,page,t){
  c.save();c.scale(w/960,h/540);
  const pulse=.5+.5*Math.cos(t*.15);
  sky(c,'#08081b','#50132b','#0f0919');
  for(let i=0;i<64;i++){
    const y=(t*4+i*9)%580;
    box(c,'#ff597422',0,y,960,2);
  }
  c.save();c.translate(480,270);c.rotate(-.065);
  for(let j=0;j<4;j++)ring(c,0,0,35+(t*4+j*105)%420,'#ff535444',3);
  box(c,'#090914',-550,-90,1100,180);
  for(const side of [-1,1])for(let i=-16;i<=16;i++){
    const x=i*40+side*(t*3%40),y=side*90;
    shape(c,'#ff563f',x,y,x+23,y,x+9,y+side*19,x-14,y+side*19);
  }
  c.textAlign='center';c.fillStyle='#ffbc89';c.font='bold 22px monospace';
  c.fillText(page.id===4?'PIRATES    /    COMMAND SIGNAL LOCKED':'HOLLOW    /    COMMAND SIGNAL LOCKED',0,-55);
  c.fillStyle=pulse>.45?'#fff3e0':'#ff7454';c.font='italic 900 99px sans-serif';
  c.fillText('WARNING',0,31);
  c.fillStyle='#fff';c.font='bold 23px monospace';
  c.fillText(page.name.toUpperCase()+'   //   '+page.power.toUpperCase(),0,70,860);
  c.restore();c.restore();
}
