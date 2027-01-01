// Continuous relief strip in the same isometric frame as Moon Command.
// Bake the soil once per region. Ridgelines and the hideout rise off the map.
import {shape} from './ronin.js';
import {camera} from '../lunarView.js';
import {hideout,surfaceTrack} from '../prism.js';

const ink='#06091b',lavender='#aeaffb',ice='#93f3ff',amber='#ffb268';
const tau=Math.PI*2,noise=i=>{const q=Math.sin(i*83.72+4.71)*3245.61;return q-Math.floor(q);};
function box(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
function oval(c,col,x,y,r,v=r){
  c.beginPath();c.ellipse(x,y,r,v,0,0,tau);c.fillStyle=col;c.fill();
}
function line(c,col,r,x,y,u,v){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=r;c.strokeStyle=col;c.stroke();
}
function basin(c,x,y,r,sharp){
  if(sharp)for(let i=0;i<79;i++){
    const a=tau*noise(2*i),l=r*(1+noise(i)**5*2.8);
    shape(c,'#a1bfe827',x,y,x+l*Math.cos(a),y+l*Math.sin(a),x+r*.15,y+r*.11);
  }
  oval(c,'#8193b48a',x,y,r);
  oval(c,'#161d40',x+.04*r,y+.04*r,.94*r);
  oval(c,'#0d122a',x+.11*r,y+.13*r,.79*r);
  oval(c,'#3a4869',x+.17*r,y+.19*r,.69*r);
  oval(c,'#263150',x+.13*r,y+.15*r,.56*r);
  if(sharp){
    for(let i=0;i<54;i++){
      const a=tau*i/54,rx=r*(.83+.13*noise(i));
      shape(c,i%2?'#8593b37c':'#080d28ab',x+r*Math.cos(a),y+r*Math.sin(a),
        x+rx*Math.cos(a+.09),y+rx*Math.sin(a+.09),x+.6*r*Math.cos(a+.06),y+.6*r*Math.sin(a+.06));
    }
  }
}
function fracture(c,x,y,n){
  const points=[];
  for(let j=0;j<88;j++){
    points.push([x+54*Math.sin(j*.14+n)+24*Math.sin(j*.33+n)+noise(j+n)*18,y+j*12]);
  }
  for(const [col,r] of [['#7884ad',43],['#1c2446',40],[ink,28],['#721f54',9],['#ee594b',3]]){
    for(let j=1;j<points.length;j++)line(c,col,r*(.65+.4*noise(j+132)),...points[j-1],...points[j]);
  }
  for(const j of [16,51,74]){
    const [u,v]=points[j];
    oval(c,'#6d7ca4',u,v,54,68);oval(c,ink,u+4,v+2,52,65);
    oval(c,'#451938',u+11,v+15,34,41);oval(c,'#f77056',u+15,v+21,21,26);
    oval(c,ink,u+18,v+22,20,23);
  }
}
const maps=new Map();
function map(i){
  if(maps.has(i))return maps.get(i);
  const img=document.createElement('canvas'),w=img.width=768,h=img.height=1380;
  const c=img.getContext('2d'),g=c.createLinearGradient(0,0,w,0);
  const mid=['#101931','#405074','#364162','#2a2241','#465877','#1b2441'][i];
  g.addColorStop(0,'#253452');g.addColorStop(.32,mid);g.addColorStop(.68,mid);g.addColorStop(1,'#253452');
  box(c,g,0,0,w,h);
  const r=j=>noise(j+1933*i);
  for(let j=0;j<330;j++){
    const x=r(j)*w,y=r(j+335)*h,radius=3+Math.min(x,w-x)*r(j+56)*.46;
    oval(c,j%2?'#050c2119':'#bdcaf209',x,y,radius,radius*(i===0 ? .33 : .89));
  }
  if(i===0)for(let j=0;j<6;j++)oval(c,'#060b2066',410+118*Math.sin(j),650+122*Math.cos(j),212,176);
  for(let j=0;j<125;j++){
    const size=2+r(j+23)**6*(i===2?91:31);
    basin(c,size+r(3*j)*(w-size*2),r(j+729)*h,size,false);
  }
  if(i===2){
    basin(c,397,687,254,true);basin(c,124,998,103,true);
    basin(c,632,372,116,true);basin(c,535,863,63,true);
  }
  if(i===3){fracture(c,241,87,5);fracture(c,548,317,2);}
  for(let j=0;j<4800;j++){
    const x=r(j*7)*w,y=r(j+10356)*h,l=r(j+14)**4*(i===4?19:7);
    box(c,j%3?'#01041854':'#dde1ff44',x,y,l+1,1+r(j+543)*2);
    if(i===4&&j%7===0){
      shape(c,ink,x,y,x+l,y+l*.82,x,y+l*.4);
      shape(c,'#8798b4',x,y,x-l*.46,y+l*.25,x,y+l*.4);
    }
  }
  if(i===5)basin(c,438,648,243,true);
  if(maps.size>=3)maps.delete(maps.keys().next().value);
  maps.set(i,img);
  return img;
}

// Peaks cast long, hard-edged shadows in the light from the lunar limb.
function peak(c,m,x,d,r,z){
  if(!m.visible(x,d,3*r))return;
  const p=m.xy(x,d,z),a=m.xy(x-r,d),b=m.xy(x,d+r),e=m.xy(x+r,d),f=m.xy(x,d-r);
  shape(c,'#04091bb3',...a,...m.xy(x+z*.6,d+2.3*z),...e,...f);
  shape(c,'#384964',...f,...a,...p);
  shape(c,'#7f95b7',...a,...b,...p);
  shape(c,'#202b49',...p,...b,...e);
  shape(c,'#b1c2d9',...p,...a,...m.xy(x-.46*r,d+.19*r,z*.34));
  shape(c,'#536889',...e,...p,...m.xy(x+.42*r,d+.17*r,z*.4));
}
function hideaway(c,m,x,k,t){
  const deck=(a,d,z,w,v,h,p)=>m.block(c,x+a*k,d*k,z*k,w*k,v*k,h*k,p);
  for(let j=0;j<18;j++){
    const a=j/17*3.5-2.52;
    peak(c,m,x+k*(440+405*Math.cos(a)),k*(139+449*Math.sin(a)),k*(92+noise(j)*147),k*(115+noise(5*j)*230));
  }
  c.save();m.top(c,x,0,0);c.scale(k,k);
  box(c,'#10182e',-485,24,1044,269);
  for(let i=0;i<21;i++)for(const d of [37,264]){
    box(c,'#475777',-480+i*49,d-5,48,23);
    box(c,amber,-470+i*49,d,22,8);
  }
  for(let i=0;i<6;i++){
    const a=i*104-416;
    shape(c,'#849abd',a,97,a+54,153,a,207,a+16,207,a+70,153,a+16,97);
  }
  c.restore();
  const dark=['#5e759d','#273a56','#0b1528'];
  deck(340,-98,0,380,528,128,dark);
  deck(305,-61,127,400,440,38,['#859ab4','#522f57','#a14452']);
  deck(366,0,165,239,331,42,dark);
  c.save();m.top(c,x+366*k,0,207*k);c.scale(k,k);
  for(const d of [22,222]){
    box(c,ink,24,d,190,82);
    for(let j=0;j<9;j++)box(c,'#425575',31+j*20,d+7,11,68);
  }
  box(c,ink,17,127,205,55);box(c,'#9e425a',26,134,187,41);
  for(let j=0;j<6;j++)box(c,lavender,38+j*28,145,20,17);
  c.restore();
  // The opening faces down the approach, set into the crater wall.
  const [X,Y]=m.xy(x+339*k,-23*k,0),v=m.k*k;
  c.save();c.transform(.707*v,.408*v,0,.816*v,X,Y);
  box(c,ink,0,-127,358,127);box(c,'#373257',19,-110,320,110);
  box(c,'#060b1d',32,-96,294,96);
  for(let i=0;i<11;i++){
    box(c,i===Math.floor(t/6)%11?ice:'#be68cd',12+i*31,-124,22,7);
    box(c,amber,40+i*25,-8,14,6);
  }
  shape(c,lavender,178,-90,216,-33,140,-33);
  shape(c,ink,178,-71,198,-42,158,-42);
  c.restore();
  for(const side of [-1,1]){
    const d=150+side*255;
    deck(221,d-44,0,102,101,122,dark);deck(229,d-38,122,86,90,24);
    const [u,y]=m.xy(x+274*k,d*k,146*k);
    line(c,ink,5,u,y,u,y-89*v);line(c,lavender,2,u,y,u,y-89*v);
    oval(c,t%66<32?'#ff534d':amber,u,y-89*v,3);
  }
}

let cached;
function landscape(c,w,h,b){
  const m=camera(w,h,h*.835,1),k=w/1000;
  const track=surfaceTrack(b);
  const width=2380*k,depth=Math.max(2050*k,h*2.6);
  box(c,'#152143',-w*.2,-h*.2,1.4*w,1.4*h);
  for(let i=Math.floor(track)-1;i<=Math.floor(track)+1;i++){
    const x=(i-track)*width,n=Math.max(0,Math.min(5,i));
    c.save();m.top(c,x,-depth,0);
    c.drawImage(map(n),0,0,width+2,2*depth);c.restore();
  }
  for(let i=0;i<5;i++){
    const a=(i-track)*width;
    if(Math.abs(a+width*.5)>width*1.4)continue;
    if(i===1||i===4){
      const high=i===1;
      for(let j=0;j<(high?97:64);j++){
        const x=a+width*(.08+.84*noise(j+21));
        const d=width*(noise(j*11+14)-.5);
        peak(c,m,x,d,k*(high?71+noise(j*3)*158:16+noise(j)*43),k*(high?86+noise(j+444)*241:17+noise(j)*40));
      }
    }
    if(i===2)peak(c,m,a+width*.52,0,142*k,146*k);
  }
  const gate=(5.5-track)*width;
  if(gate<width)hideaway(c,m,gate,k,b.tick);
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,'#01061b94');shade.addColorStop(.48,'#070e292b');shade.addColorStop(1,'#02071d8a');
  box(c,shade,-w*.2,-h*.2,1.4*w,1.4*h);
}
export function farSide(c,b,w,h){
  if(!b.lift)return;
  c.save();
  if(b.lift<1){
    const y=h*(1.13-1.36*b.lift);
    c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(w*.5,y-.23*h,w,y);
    c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.clip();
    // Scale the terrain around the horizon and allow the tiles to bleed
    // off both edges. Keep shadows in the ships' screen coordinates.
    c.save();c.translate(w*.5,h*.5);c.scale(.76+.24*b.lift,.76+.24*b.lift);c.translate(-w*.5,-h*.5);
  }
  if(b.distance>=hideout){
    if(!cached||cached.width!==w||cached.height!==h){
      cached=document.createElement('canvas');cached.width=w;cached.height=h;
      landscape(cached.getContext('2d'),w,h,b);
      maps.clear();
    }
    c.drawImage(cached,0,0);
    const k=w/1000,m=camera(w,h,h*.835,1);
    c.save();m.top(c,0,0,0);c.scale(k,k);
    for(let i=Math.floor(b.tick/6)%6;i<16;i+=6)for(const d of [37,264]){
      box(c,'#ffc15455',-481+i*49,d-8,45,25);
      box(c,'#fff4d1',-470+i*49,d,22,8);
    }
    c.restore();
  }else landscape(c,w,h,b);
  if(b.lift<1)c.restore();
  // Project moving shadows onto the ground as the carrier loses altitude.
  c.globalAlpha=b.lift*.41;
  for(const e of [b.carrier,...b.cruisers,...b.wing]){
    if(e.health<=0)continue;
    const d=e.size*.5;
    oval(c,ink,e.x+16,e.y+39,d,d*.52);
  }
  c.restore();
}
