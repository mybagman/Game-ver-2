// Resolute's three battle stations share one isometric hull. Use a cached
// side elevation for the armour panels below the deck.
import {shape} from './ronin.js';
import {moonSky} from './moon.js';
import {farSide} from './farSide.js';
import {landfall,sectorTime} from '../prism.js';
import {camera} from '../lunarView.js';
import {deckStations,ease,lengths,deckView} from '../night.js';
const {sin,cos,PI}=Math;
const tau=2*PI,ink='#050e22',navy='#102140',steel='#426085',rim='#8dacbd',
  white='#dfedec',gold='#ffc35e',ice='#6cfaff',red='#e65333';
const noise=i=>{const a=sin(i*7.835+12.75)*13557;return a-Math.floor(a);};
const mod=(x,n)=>(x%n+n)%n;
const mix=(a,b,u)=>a+(b-a)*u;
function bar(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
function oval(c,col,x,y,r,h=r){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fill();
}
function glow(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');bar(c,g,x-r,y-r,r*2,r*2);
}
function windows(c,x,y,n,step,width,height,col=gold){
  for(let i=0;i<n;i++)bar(c,i%7===5?ink:col,x+i*step,y,width,height);
}
function script(c,str,x,y,size,color){
  c.fillStyle=color;c.textAlign='center';c.font='900 '+size+'px monospace';c.fillText(str,x,y);
}
function turret(c,x,y,d=1){
  c.save();c.translate(x,y);c.scale(d,1);
  for(const b of [0,8,16]){
    c.save();c.translate(b,0);c.rotate(-.48);
    bar(c,ink,0,-5,92,10);bar(c,rim,10,-3,78,3);bar(c,red,77,-3,5,6);c.restore();
  }
  shape(c,ink,-46,19,-39,-12,-19,-22,25,-22,43,-8,49,19);
  shape(c,steel,-42,11,-36,-10,-17,-18,23,-18,40,-6,43,11);
  bar(c,white,-17,-18,42,4);bar(c,navy,-35,-5,66,13);windows(c,-29,-2,9,6,4,3);
  c.restore();
}
function module(c,x,y,w,h){
  const a=Math.min(h*.44,13);
  shape(c,ink,x,y+h,x,y+a,x+a,y,x+w-a,y,x+w,y+a,x+w,y+h);
  shape(c,steel,x+2,y+h,x+2,y+a,x+a,y+2,x+w-a,y+2,x+w-2,y+a,x+w-2,y+h);
  bar(c,rim,x+a,y+2,w-2*a,3);bar(c,navy,x+6,y+a+2,w-12,Math.max(2,h-a-6));
  for(let j=0;j<w-22;j+=14)bar(c,j%3?steel:ink,x+8+j,y+a+4,10,Math.max(2,h-a-10));
}
function unit(c,x,kind){
  c.save();c.translate(x,0);
  module(c,-168,5,336,65);
  if(kind==='engines'){
    for(const d of [-94,0,94]){
      module(c,d-46,-15,92,70);
      c.save();c.translate(d,18);
      for(const [r,col] of [[37,ink],[34,rim],[29,steel],[27,ink],[22,'#098fca'],[17,ice],[10,white]])oval(c,col,0,0,r);
      for(let j=0;j<16;j++){c.rotate(tau/16);bar(c,navy,-2,25,4,10);}
      c.restore();
    }
  }else if(kind==='shields'){
    for(const d of [-93,0,93]){
      module(c,d-45,0,90,50);
      for(const k of [-1,1]){
        bar(c,ink,d+32*k-5,-43,10,52);bar(c,rim,d+32*k-3,-41,5,50);
        oval(c,ice,d+32*k,-43,4);
      }
      bar(c,ice,d-12,-29,24,47);
      for(let j=0;j<6;j++){
        oval(c,ink,d,-23+j*8,28,5);oval(c,rim,d,-25+j*8,25,3);
        bar(c,ice,d-9,-26+j*8,18,2);
      }
    }
  }else{
    module(c,-84,-12,168,54);
    for(const [u,d] of [[-97,78],[58,107],[85,69],[-64,90]]){
      bar(c,ink,u-2,-d,5,d+23);bar(c,rim,u,-d,1,d);oval(c,hotLight,u,-d,2);
      windows(c,u-11,-d+16,4,6,5,3,rim);
    }
    module(c,-36,-65,68,64);
    for(const [v,y] of [[47,-45],[76,-31],[112,-12],[134,10]]){
      shape(c,ink,-v,y,v,y,v-13,y+21,13-v,y+21);
      bar(c,white,-v,y,v*2,3);windows(c,5-v,y+5,Math.floor((v*2-5)/9),9,7,7,ice);
      bar(c,steel,11-v,y+14,2*v-22,6);
    }
    oval(c,rim,-8,-65,19,11);oval(c,white,-11,-68,12,6);
  }
  bar(c,ink,-70,34,140,14);script(c,kind.toUpperCase(),0,45,11,white);
  c.restore();
}
const hotLight='#ff7143',length=3000,margin=160;
let plate;
function destroyer(){
  if(plate)return plate;
  plate=document.createElement('canvas');plate.width=length;plate.height=416;
  const c=plate.getContext('2d');c.translate(0,margin);
  shape(c,ink,12,45,194,12,415,35,748,5,920,30,1737,24,2321,4,2688,38,3000,22,2948,99,2580,163,1711,211,1227,199,944,224,278,164,69,182);
  shape(c,steel,42,59,306,24,2274,28,2653,45,2973,37,2920,86,2565,151,1672,184,910,193,104,159);
  shape(c,navy,264,60,2931,48,2897,77,2588,123,1112,178,167,127);
  for(let j=0;j<61;j++){
    const x=44+46*j,y=54+11*noise(j+7);
    bar(c,ink,x,y,45,32);bar(c,j%2?steel:navy,x+2,y+3,41,24);
    windows(c,x+5,y+7,6,6,4,3,j%3?gold:ice);
    if(x<2480)module(c,x,99,46,25+22*noise(j));
  }
  for(let j=0;j<7;j++){
    module(c,113+j*353,-1,342,60);bar(c,red,144+j*353,12,280,5);
  }
  for(let j=0;j<43;j++){
    const x=107+64*j;
    module(c,x,7-28*noise(137+j),47,39+25*noise(34+j));
    bar(c,rim,x-6,43,60,4);windows(c,x,32,7,7,5,4);
  }
  for(const x of [576,725,905,1119,1615,1796,1911,2120,2676,2819])turret(c,x,0,x>1250?1:-1);
  for(const [name,f] of Object.entries(deckStations))unit(c,length*f,name);
  for(const y of [10,78,146]){
    module(c,8,y,148,59);bar(c,ink,0,y+2,47,56);bar(c,ice,1,y+9,8,43);
    for(let j=0;j<6;j++)bar(c,rim,13+j*5,y+8,2,44);
  }
  for(let i=0;i<24;i++)bar(c,white,2680+10*i,49,6,4);
  script(c,'E F N    /    R E S O L U T E     0 7',1660,156,27,white);
  return plate;
}
function blast(c,x,y,r,t){
  if(t<0||t>165)return;
  const f=1-ease(t/165),a=ease(t/25);
  c.save();c.translate(x,y);
  glow(c,0,0,r*1.8*f,'#ff62278f');
  for(let j=0;j<24;j++){
    const d=j*2.4,l=r*(.13+.9*noise(j))*a;
    oval(c,t>51+noise(j*12)*60?'#191629':j%2?red:gold,cos(d)*l,sin(d)*l,r*(.16+.23*noise(j+98))*f);
  }
  oval(c,'#fff5b5',0,0,r*.82*(1-ease(t/65)));
  if(t<42){c.strokeStyle='#fffcc0a6';c.lineWidth=4;c.beginPath();c.arc(0,0,r*(.26+t*.062),0,tau);c.stroke();}
  c.restore();
}

// Orthographic three-axis projection shared with Moon Command. The hull is
// built as eight linked sections, so a kill can separate it at the bulkheads.
const steelBox=['#7696ac','#2c4564','#13243d'],greyBox=['#a7c4d0','#43607c','#223350'],
  darkBox=['#334d6d','#192c48','#0d182c'],copper=['#bb6750','#733644','#321c38'];
const standard=camera(1000,600,183,1),axis=standard.k*Math.SQRT1_2;
function deck(c,i,t,iso){
  const x=i*375;
  const edge=i===7?55:i===0?73:87;
  iso.block(c,x,-edge,-98,375,2*edge,98,steelBox);
  c.save();
  iso.front(c,x,edge,0);
  c.drawImage(destroyer(),x,margin+18,375,176,0,0,375,99);
  bar(c,ink,0,0,375,7);bar(c,white,0,2,375,2);
  windows(c,7,10,26,14,8,3,ice);c.restore();
  c.save();iso.top(c,x,-edge,0);
  for(let j=0;j<8;j++){
    const u=46.7*j;
    bar(c,j%2?'#405b77':'#536e8a',u,2,46,edge*2-6);
    bar(c,navy,u+2,5,42,edge*2-14);
    bar(c,'#304961',u+4,9,38,edge*2-25);
    windows(c,u+6,edge*2-12,4,9,5,3,j%2?gold:ice);
    for(let f=0;f<3;f++)bar(c,steel,u+7,edge+8*f,31,4);
  }
  bar(c,rim,0,edge-23,375,2);bar(c,rim,0,edge+22,375,2);
  windows(c,0,edge,19,20,12,2,white);
  c.restore();
  for(let j=0;j<5;j++){
    const u=x+8+j*74;
    iso.block(c,u,-edge+5,0,62,18,7,darkBox);
    iso.block(c,u,edge-24,0,62,18,6,steelBox);
    if(j%2===0)iso.block(c,u+4,edge-21,6,37,11,3,copper);
  }
  if(i===0){
    for(const v of [-46,0,46]){
      const [a,b]=iso.xy(0,v,-47);
      for(const [r,col] of [[19,ink],[16,steel],[13,ice],[9,white]])oval(c,col,a,b,r*.79,r);
      const j=86+11*sin(t*.24+v);
      shape(c,'#59bbff73',a,b-13,a-j,b+j*.577,a,b+14);
      shape(c,'#7afbffdf',a,b-8,a-j*.66,b+j*.38,a,b+8);
    }
  }
}
function emplacement(c,u,t,fire,iso){
  iso.block(c,u-29,-29,0,58,58,13,darkBox);
  iso.block(c,u-21,-21,13,42,42,24,greyBox);
  for(const side of [-1,0,1]){
    const [x,y]=iso.xy(u+side*11,-9,31);
    c.save();c.translate(x,y);c.rotate(-2.53);
    bar(c,ink,0,-3,48,6);bar(c,rim,0,-2,47,2);bar(c,red,40,-2,4,3);
    if(fire>=0&&fire<82){
      const a=50+fire*30;
      bar(c,'#ff511f65',a-66,-12,79,24);bar(c,gold,a-47,-5,62,10);bar(c,white,a-33,-2,41,4);
      if(fire<25)glow(c,47,0,54-fire*2,'#fff7b0fc');
    }
    c.restore();
  }
}
function site(c,name,t,damaged,iso){
  const u=deckStations[name]*length;
  iso.block(c,u-110,-51,0,220,102,11,darkBox);
  iso.block(c,u-101,-46,11,202,92,8,greyBox);
  c.save();iso.top(c,u-105,50,12);
  bar(c,ink,0,0,210,17);
  windows(c,4,3,8,6,3,10,gold);windows(c,162,3,8,6,3,10,gold);
  script(c,name==='shields'?'SHIELD GRID':name.toUpperCase(),105,13,12,white);c.restore();
  if(damaged){
    for(let j=0;j<15;j++){
      const x=u-88+noise(j)*156,d=noise(j+5)*71-42;
      iso.block(c,x,d,20,25,22,18*noise(j+3),darkBox);
      const [a,b]=iso.xy(x,d,34);
      oval(c,j%3?ink:'#97341a',a,b,9);
      if(j%4===0)blast(c,a,b,14,(t+j*17)%143);
    }
    return;
  }
  if(name==='bridge'){
    for(let j=0;j<3;j++){
      const v=126-j*22,h=56-j*10,z=19+17*j;
      iso.block(c,u-v/2,-h/2,z,v,h,17,j===1?steelBox:greyBox);
      c.save();iso.front(c,u-v/2,h/2,z+14);bar(c,ink,0,0,v,9);
      windows(c,2,2,Math.floor(v/7),7,5,5,ice);c.restore();
    }
    for(const d of [-1,1]){
      const a=u+d*29;
      iso.block(c,a,-6,70,4,4,d>0?36:20,steelBox);
      const [x,y]=iso.xy(a,0,d>0?106:90);
      oval(c,t%52<26?hotLight:white,x,y,1.7);
      iso.block(c,a-11,-4,83,22,4,2,greyBox);
    }
    const [x,y]=iso.xy(u,0,72);oval(c,rim,x,y,9,6);oval(c,white,x-2,y-2,6,4);
  }else{
    for(const d of [-65,0,65]){
      const a=u+d;
      iso.block(c,a-25,-34,19,50,68,8,steelBox);
      if(name==='engines'){
        iso.block(c,a-22,-25,27,44,52,12,darkBox);
        for(let k=0;k<5;k++)iso.block(c,a-19+8*k,-23,39,4,46,6,greyBox);
        c.save();iso.front(c,a,27,38);
        for(const [r,col] of [[16,ink],[14,rim],[11,navy],[8,ice],[5,white]])oval(c,col,0,6,r);
        c.restore();
      }else{
        const [x,y]=iso.xy(a,0,32);
        bar(c,ice,x-5,y-21,10,21);
        for(let j=0;j<5;j++){
          oval(c,navy,x,y-4*j,13,5);oval(c,silverColor,x,y-4*j-1,13,4);
          oval(c,'#188cc8',x,y-4*j-2,10,3.5);oval(c,ice,x,y-4*j-2,7,3);
        }
        glow(c,x,y-24,17,'#69fcffaa');
      }
    }
  }
}
const silverColor='#839fb9';
const guns=[115,555,769,995,1163,1676,1865,2090,2245,2700,2870];
function hull(c,w,h,x,y,size,station,angle,t,breaking=-1,fire=-1,parts={},iso=standard){
  const scale=size/(axis*length),separate=ease(breaking/367);
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  const [cx,cy]=iso.xy(length*station,0,36);
  c.translate(-cx,-cy);
  for(let i=7;i>=0;i--){
    if(size>w*2&&Math.abs(station-(i+.5)/8)*size>w*.88+size*.069)continue;
    const [a,b]=iso.xy((i+.5)*375,0,0);
    c.save();
    if(breaking>=0){
      c.translate(a+((i-3.5)*86+30*cos(i))*separate,b+(sin(i*31)*455+228)*separate);
      c.rotate((noise(i+66)-.5)*separate*4);c.translate(-a,-b);
    }
    deck(c,i,t,iso);
    for(const [j,u] of guns.entries())if(Math.floor(u/375)===i)emplacement(c,u,t,fire-j*5,iso);
    for(const [name,f] of Object.entries(deckStations))if(Math.floor(f*8)===i)site(c,name,t,parts[name]?.hp<=0,iso);
    if(breaking>=0)blast(c,a,b,83,breaking-25*Math.abs(i-3)-7*i);
    c.restore();
  }
  if(breaking>=0)for(let j=0;j<128;j++){
    const l=breaking*(.35+1.15*noise(j+12));
    bar(c,j%4?rim:gold,cx+cos(j*2.4)*l,cy+sin(j*2.4)*l,2+j%11,2+j%6);
  }
  c.restore();
}

function escort(c,x,y,k,hostile,shot,t){
  c.save();c.translate(x,y);c.scale(hostile?-k:k,k);
  c.rotate(-PI/6);
  shape(c,'#79e4ff94',-40,-5,-70-6*sin(t*.21),1,-40,7);
  shape(c,'#04091b',-48,-9,-25,-14,13,-10,56,-2,40,5,-7,12,-44,8);
  shape(c,hostile?'#77274c':'#304b72',-42,-8,5,-7,53,-2,23,4,-39,2);
  shape(c,hostile?'#be5e64':'#769dc2',-45,-9,-9,-11,49,-3,-18,-3);
  bar(c,navy,-21,-15,12,14);bar(c,rim,-20,-18,9,5);
  windows(c,-30,2,6,7,4,2,hostile?red:gold);
  if(shot<32)bar(c,hostile?'#ff6b64ba':'#8bcfffa6',50+shot*10,0,37,2);
  c.restore();
}
function theatre(c,w,h,t,layer){
  c.save();
  for(let i=0;i<19;i++){
    const k=.14+.48*noise(i+74),x=mod(w*noise(i+120)-t*k*.24,w+160)-80;
    const y=mod(h*noise(i+47)+t*k*.14,h+98)-49;
    if(!layer||y<h*.4)escort(c,x,y,k,!!(i%3),(i*43+t)%166,t);
  }
  for(let j=0;j<8;j++){
    const x=noise(j+341)*w,y=noise(j+45)*h*(layer?.36:1);
    const age=(t+59*j)%301;
    if(age<87)blast(c,x,y,.017*w,age*1.85);
  }
  c.restore();
}
function orbit(c,w,h,z){
  const t=z.tick;
  const g=c.createLinearGradient(w*.16,h,w*.73,-h*.15);
  g.addColorStop(0,'#0c3051');g.addColorStop(.54,'#111832');g.addColorStop(1,'#070b1c');
  bar(c,g,0,0,w,h);
  glow(c,w*.83,h*.15,w*.45,'#c13a433d');glow(c,w*.17,h*.9,w*.6,'#155fff38');
  c.save();c.translate(-w*.32,h*1.91);c.rotate(-.46);
  const r=h*1.44;
  const earth=c.createRadialGradient(0,0,0,0,0,r+20);
  earth.addColorStop(0,'#02061c');earth.addColorStop(.76,'#142e5d');earth.addColorStop(.94,'#276bb1');
  earth.addColorStop(.961,'#96eeff');earth.addColorStop(.97,'#508aff47');earth.addColorStop(1,'#3860ff00');
  oval(c,earth,0,0,r+20);c.restore();
  for(let i=0;i<180;i++){
    const k=.15+noise(i+63),x=mod(w*noise(i+34)-k*t*.36,w),y=mod(h*noise(i+9)+k*t*.208,h);
    bar(c,i%3?'#98b9df80':'#ffedcea3',x,y,k+1,k+.5);
  }
  theatre(c,w,h,t,false);
  bar(c,'#05092142',0,0,w,h);
}
function arrival(c,w,h,z){
  const t=z.age;
  const x=w*(.46+.06*sin(t*.005)),y=h*.5;
  const f=ease((t-102)/125);
  c.save();c.globalAlpha=ease(t/133)*(1-ease((t-657)/231));
  hull(c,w,h,x,y,w*(.66+.18*f),.5,.21,t,t<239?-1:t-239);
  if(t>148&&t<344){
    c.save();c.translate(x,y);c.rotate(-2.56);
    const k=ease((t-148)/81)*(1-ease((t-268)/76));
    for(const [r,col] of [[63,'#ff644b77'],[37,'#ff494c'],[19,'#ffba66'],[10,white]]){
      bar(c,col,-w,-r*k,w+(t<227?0:w*.95),2*r*k);
    }
    c.restore();glow(c,x,y,280*k,'#ffb261dd');
  }
  blast(c,x,y,116,t-232);
  c.restore();
}
function closeIn(c,w,h,z){
  const p=z.phase,d=deckStations,t=z.age;
  if(p==='mayday'){
    const a=t/lengths.mayday,u=ease(a),near=u**3;
    hull(c,w,h,w*mix(.7,.49,u),h*mix(.33,.71,u),w*(.26+9.74*near),
      mix(.51,d.engines,ease(a/.79)),.23*(1-u),t);
    if(a<.72){
      const f=mod(t,104),x=w*(.54+.12*cos(.015*t)),y=h*.45;
      if(f<52){
        c.save();c.translate(x+(52-f)*5,y-(52-f)*6);c.rotate(-.89);bar(c,gold,0,-2,36,4);c.restore();
      }else blast(c,x,y,23,f-52);
    }
    return;
  }
  const transit=p==='forward'||p==='conning';
  const to=p==='forward'?d.shields:d.bridge,from=p==='forward'?d.engines:d.shields;
  const pos=transit?mix(from,to,ease(t/lengths[p])):d[p]||d.bridge;
  const q=z.outcome,view=deckView(z,w,h);
  const zoom=ease((q?.age||0)/176);
  const iso=camera(1000,600,183,1,mix(view.yaw,PI/4,zoom),mix(view.pitch,Math.asin(1/Math.sqrt(3)),zoom));
  if(!q){
    hull(c,w,h,view.x,view.y,w*view.zoom,pos,view.roll,z.tick,-1,-1,z.parts,iso);
    bar(c,'#08133421',0,0,w,h);
    const o=z.point;
    if(o){
      const {x,y}=o,r=66+3*cos(t*.08);
      c.save();c.translate(x,y);
      if(o.shield){
        c.beginPath();c.ellipse(0,0,121,99,-.48,0,tau);
        c.fillStyle='#53ccff29';c.fill();c.strokeStyle=ice;c.lineWidth=2;c.stroke();
      }
      for(let j=0;j<4;j++){
        c.rotate(PI/2);c.strokeStyle=o.hp/o.max<.3?hotLight:ice;c.lineWidth=3;
        c.beginPath();c.arc(0,0,r,-.16,.16);c.stroke();
      }
      if(z.tick-o.hit<21)glow(c,0,0,120,'#ffac5fbb');
      c.restore();
    }
    return;
  }
  const a=q.age,veer=ease((a-146)/275);
  const x=mix(view.x,w*.49,zoom)+w*veer*(q.saved?.97:.14),y=mix(view.y,h*.49,zoom)+h*(q.saved?-.39:.17)*veer;
  c.save();c.globalAlpha=1-ease((a-336)/80);
  hull(c,w,h,x,y,w*(.68+(view.zoom-.68)*(1-zoom)**2),mix(d.bridge,.52,zoom),
    view.roll*(1-zoom)+zoom*.23-veer*.34,a,q.saved?-1:Math.max(0,a-70),q.saved?a-219:-1,z.parts,iso);
  if(!q.saved){
    blast(c,x,y,132,a);
    if(a>85)blast(c,x-w*.12,y+29,96,a-85);
    if(a>132)blast(c,x+w*.16,y-24,88,a-132);
  }
  c.restore();
}
export function nightSky(c,w,h,z){
  const p=z.phase,t=z.tick,low=p==='launch'||p==='skim';
  if(low||p==='orbit'||p==='bruce'||(p==='fleet'&&z.age<108)){
    // Sweep from the launch pad onto the ground plane, then bank into orbit.
    const side=z.side;
    const climb=p==='skim'&&z.age>503;
    const track=p==='launch'?1.24+(z.age-765)/285:1.925+z.age/225;
    const relief={tick:t,lift:z.tilt,distance:landfall+sectorTime*Math.min(4.74,track),
      carrier:{health:0},cruisers:[],wing:[]};
    moonSky(c,w,h,{moon:{tick:t,down:z.down,across:z.across,side,dark:1,
      high:side*(.4+.6*ease((z.age-380)/158)*(p==='skim'?1:0)),
      battle:climb?relief:null},progress:p==='launch'?.36:.36+.49*ease((z.age-300)/655)});
    if(low){
      theatre(c,w,h,t,true);
      if(z.tilt>0&&!climb)farSide(c,relief,w,h);
    }
    if(z.assist>0)for(let j=0;j<55;j++){
      const v=.33+noise(j)*.67;
      const x=mod(noise(j+46)*w-z.scroll*side*v,w),y=mod(noise(j+16)*h+z.scroll*(1-side)*v,h);
      c.save();c.translate(x,y);c.rotate(-PI*(1-side)/2);
      bar(c,z.burn?'#ffda9191':'#93dfff85',0,0,v*48*z.assist,1);c.restore();
    }
    if(p!=='fleet')return;
  }
  if(p==='fleet'&&z.age<108){
    c.save();c.globalAlpha=ease(z.age/108);orbit(c,w,h,z);c.restore();
  }else orbit(c,w,h,z);
  if(p==='fleet')arrival(c,w,h,z);
  else closeIn(c,w,h,z);
}

// The flight computer overlays the route recovered in Jackie's hangar.
export function ambushPlan(c,w,h,t){
  if(t>=134)return;
  const k=Math.min(w/995,h/550);
  c.save();c.translate(w*.705,h*.36);c.scale(k,k);
  c.globalAlpha=ease(t/10)*(1-ease((t-107)/27));
  bar(c,'#040f22ed',-219,-135,438,279);bar(c,gold,-219,-135,438,3);
  script(c,'JACKIE’S HIDEOUT    /    INTERCEPT 07',0,-108,15,gold);
  for(let i=-10;i<11;i++){
    bar(c,'#578ab527',i*20,-89,1,166);
    if(i>=-4&&i<=4)bar(c,'#578ab527',-210,i*20,420,1);
  }
  oval(c,'#637da1',-64,-12,62);oval(c,'#10223e',-75,-6,57);
  for(let j=0;j<8;j++)oval(c,'#263852',-72+34*cos(j*4),-5+28*sin(j),4+j);
  script(c,'MOON',-68,-5,13,white);
  c.beginPath();c.moveTo(-202,-64);
  c.bezierCurveTo(-93,-171,67,19,-28,60);
  c.bezierCurveTo(-94,89,-102,24,146,-37);
  c.strokeStyle=hotLight;c.lineWidth=3;c.stroke();
  for(let j=0;j<5;j++)escort(c,145+19*cos(3*j),-36+20*sin(j*3),.21,false,40,t);
  script(c,'FEDERATION',133,10,13,ice);
  shape(c,hotLight,91,-39,116,-31,97,-21);
  bar(c,'#12263c',-219,88,438,56);
  script(c,'ELIAS   /   LUNAR SLINGSHOT',0,109,17,white);
  script(c,'AMBUSH IN PROGRESS',0,132,15,t%42<23?gold:'#ff7369');
  c.restore();
}
