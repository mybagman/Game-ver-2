import * as s from '../state.js';
import {shape} from './ronin.js';
import {baseUnit} from './lunarBase.js';
import {nightLabel,lengths,ease} from '../night.js';
import {calculateRegionTransparency} from './UI.js';

const ink='#060c21',steel='#48577a',silver='#afc7dc',white='#f4ffff',gold='#ffbf49',
  crimson='#be2946',hot='#ff4e52',ice='#61eaff',violet='#c681ff',tau=Math.PI*2;
const {cos,sin,PI}=Math;
function box(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
function disc(c,col,x,y,r){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
function ring(c,col,x,y,r,v=2){
  c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=col;c.lineWidth=v;c.stroke();
}
function label(c,text,x,y,col,size=12){
  c.fillStyle=col;c.textAlign='center';c.font='bold '+size+'px monospace';c.fillText(text,x,y);
}
function jet(c,x,y,k,t,col){
  const a=k*(25+5*sin(.31*t+y));
  shape(c,col+'88',x,y-7*k,x-a,y,x,y+7*k);
  shape(c,white,x,y-3*k,x-.7*a,y,x,y+3*k);
}
function mirror(c,draw){
  for(const side of [-1,1]){c.save();c.scale(1,side);draw(side);c.restore();}
}
function crystal(c,x,y,v,col){
  disc(c,ink,x,y,v+4);disc(c,steel,x,y,v+2);disc(c,ink,x,y,v);
  shape(c,col,x-v,y,x,y-v,x+v,y,x,y+v);disc(c,white,x,y,.41*v);
}
function bruce(c,t){
  // Crescent interceptor, with two insulated lightning rails.
  mirror(c,()=>{
    jet(c,-26,13,1,t,ice);
    shape(c,ink,62,-1,34,12,29,31,47,59,7,50,-21,29,-42,28,-28,9,-40,-1);
    shape(c,'#338bba',54,0,23,10,20,33,35,51,11,43,-26,19,-15,2);
    shape(c,silver,44,0,12,15,15,31,25,42,-8,21,-26,22,-13,7);
    shape(c,'#332e6c',22,7,7,24,-16,18,-9,5);
    shape(c,ice,29,15,26,33,40,54,31,34,40,13);
    for(let j=0;j<4;j++)box(c,j%2?ice:violet,-7+j*7,19+j*4,6,4);
    box(c,ink,-12,12,57,6);box(c,white,6,13,40,2);
    shape(c,gold,38,10,55,14,38,18,44,14);
  });
  shape(c,white,-29,0,-6,-7,52,0,-6,7);
  crystal(c,-4,0,10,violet);disc(c,ice,43,0,4+sin(.36*t));
}
function bird(c,t){
  mirror(c,()=>{
    c.save();c.rotate(.22*sin(.12*t));
    shape(c,ink,17,3,5,23,-24,46,-21,17,-4,3);
    for(let j=0;j<5;j++){
      const x=10-j*5,y=5+j*5;
      shape(c,ink,x+4,y,x-3,y+12,x-19,y+19,x-10,y);
      shape(c,j%2?gold:silver,x,y,x-5,y+9,x-15,y+15,x-9,y+2);
      shape(c,crimson,x-6,y+6,x-14,y+14,x-9,y+4);
    }
    c.restore();
    shape(c,ink,-7,0,-26,14,-39,11,-24,1);
    shape(c,gold,-11,0,-28,10,-33,9,-23,1);
    shape(c,ink,22,0,7,13,-10,12,-21,0);
    shape(c,silver,18,0,6,10,-8,9,-16,0);
    shape(c,gold,13,3,9,9,2,8);
  });
  shape(c,ink,3,-6,20,-10,36,1,15,10,3,6);
  shape(c,gold,16,-6,31,1,18,6,22,1);disc(c,hot,13,0,4);crystal(c,-7,0,6,hot);
}
function cruiser(c,e,t){
  const heavy=e.type==='goliath',shield=e.type==='aegis',tint=shield?ice:heavy?gold:hot;
  const plate=shield?'#22719e':heavy?'#983456':crimson;
  if(heavy)c.scale(1.39,1.39);
  else if(e.type==='pursuer')c.scale(.77,.77);
  mirror(c,side=>{
    if(!e.wreck){jet(c,-49,11,1.05,t,tint);jet(c,-55,30,.64,t,tint);}
    shape(c,ink,-60,-1,71,-1,56,23,27,30,-12,44,-58,38,-44,23,-55,21);
    shape(c,steel,-47,2,64,1,49,18,26,26,-13,39,-51,34,-37,19,-49,16);
    shape(c,plate,-43,11,55,3,44,15,17,17,-3,30,-42,26,-20,17);
    shape(c,white,52,5,42,13,13,14,26,8);
    shape(c,silver,-11,21,11,20,-9,36,-39,31);
    shape(c,tint,-44,35,-9,38,17,23,-6,42);
    box(c,ink,-39,14,30,14);
    for(let i=0;i<4;i++){
      box(c,steel,i*7-37,16,5,10);
      box(c,tint,i*7-36,18,3,5);
    }
    if(heavy){
      shape(c,ink,-30,20,-12,51,26,48,53,26,37,20);
      shape(c,crimson,-24,23,-9,46,18,44,45,28,34,24);
      box(c,ink,-12,25,44,14);
      for(let i=0;i<5;i++)box(c,gold,-10+i*8,28,4,8);
      shape(c,silver,-16,38,-9,47,22,43);
      box(c,ink,15,12,50,7);box(c,silver,24,13,37,4);
    }
    if(shield){
      shape(c,ink,33,16,50,19,18,52,5,36);
      shape(c,ice,35,20,44,22,18,45,13,36);
    }
  });
  shape(c,ink,-49,-9,24,-11,68,0,24,11,-49,9);
  shape(c,silver,-39,-5,12,-9,61,0,12,9,-39,5);
  box(c,ink,-12,-4,83,8);box(c,tint,5,-2,65,4);
  crystal(c,-14,0,11,tint);
}
function cannon(c,g,e){
  if(!Number.isFinite(g.heading))return;
  c.save();c.translate(g.x-e.x,g.y-e.y);c.rotate(g.heading);
  for(const d of [-1,1]){
    box(c,ink,0,4*d-4,23,8);box(c,silver,2,4*d-2,19,4);
    if(g.flash>s.frameCount)disc(c,gold,23,d*4,6);
  }
  disc(c,ink,0,0,11);disc(c,steel,0,0,8);disc(c,hot,0,0,5);
  c.restore();
}
export function goliathFlyby(c,t){
  c.save();c.rotate(2.63+.07*sin(t*.06));c.scale(1.42,1.42);
  cruiser(c,{type:'goliath'},t);c.restore();
  c.save();c.translate(cos(.022*t)*125,89+26*sin(.022*t));c.rotate(2.9);c.scale(1.34,1.34);bird(c,t);c.restore();
}
function missile(c,e,t){
  if(e.light)c.scale(.62,.62);
  jet(c,-41,0,2.3,t,'#ff7431');
  mirror(c,()=>{
    shape(c,ink,-47,-1,51,0,24,13,-12,13,-46,23);
    shape(c,crimson,-43,3,-15,9,-44,19);
    shape(c,white,-38,0,45,0,20,10,-38,10);
    shape(c,hot,20,0,47,0,19,10);
    box(c,steel,-34,3,31,6);box(c,ink,4,0,10,10);box(c,gold,7,0,3,10);
  });
}
function port(c,t){
  box(c,ink,-39,-14,78,43);box(c,steel,-35,-11,70,35);
  box(c,ink,-28,-6,56,20);
  for(let j=0;j<6;j++)box(c,j===Math.floor(t/7)%6?white:hot,-27+j*9,17,7,4);
  for(const d of [-1,1]){box(c,silver,d*32-4,-26,8,41);disc(c,hot,32*d,-24,5);}
  label(c,'UAV',0,8,gold);
}
function diver(c,t){
  jet(c,-11,0,.72,t,hot);
  mirror(c,()=>{
    shape(c,ink,22,-1,-17,17,-10,6,-20,-1);
    shape(c,hot,19,0,-12,13,-6,5,-14,0);
    shape(c,white,12,0,-6,6,-1,0);
  });
  disc(c,ink,-1,0,8);disc(c,t%12<6?white:gold,-1,0,5);
  ring(c,'#ff8a49a8',-1,0,17+sin(t*.21)*3);
}

// Goliath falls onto a mobile recovery deck. Vehicle ramps align with
// the approaching tracks and the two fighter hatches.
export function crashDeck(c,q,w,h){
  const t=q.age,since=t-q.impact,open=ease(1+since/79);
  c.save();c.translate(0,h*(.64+.63*(1-open)));
  const r=h*.225;
  shape(c,ink,0,-r*.72,w*.2,-r,w*.78,-r,w,-r*.72,w,r*.72,w*.8,r,w*.2,r,0,r*.72);
  for(let i=0;i<22;i++){
    const x=w*i/22,y=.67+.26*ease(Math.min(i,21-i)/4);
    box(c,i%2?'#344764':'#42516b',x,-r*y,w/22-2,2*r*y);
    for(const side of [-1,1]){
      box(c,ink,x,side*r*(y-.08),w/22-1,4);
      box(c,hot,x+5,side*r*(y-.08),w/22-12,2);
    }
  }
  for(const side of [-1,1]){
    c.save();c.translate(w*.5,0);c.scale(side,1);
    for(const [dx,dy] of [[.12,.085],[.235,-.11]]){
      c.save();c.translate(w*dx,h*dy);c.rotate(Math.atan2(64*side,w*(.55-dx)));
      box(c,ink,-28,-21,w*.46,42);box(c,steel,-22,-18,w*.46,36);
      for(let i=0;i<14;i++){
        box(c,'#a2bfd88a',i*30,-16,3,32);
        box(c,(Math.floor(t/6)+i)%5===0?white:gold,i*30,14,14,3);
      }
      c.restore();
    }
    box(c,ink,w*.31-49,-23,98,46);
    for(let i=0;i<8;i++)box(c,t%48<20?hot:gold,w*.31-47+i*12,-21,8,4);
    c.restore();
  }
  c.restore();
  const f=ease(t/q.impact);
  c.save();c.translate(q.x,q.y);
  c.save();c.rotate(q.heading);c.scale(1-.13*f,1-.35*f);
  cruiser(c,{type:'goliath',wreck:true},t);
  shape(c,ink,-44,-31,-1,-14,13,-23,-9,8,-40,11,-12,-9);
  shape(c,hot,-37,-25,-1,-12,10,-20,-9,3,-3,-9);
  c.restore();
  for(let i=0;i<31;i++){
    const a=(t+13*i)%75,k=(1-f)*a*.9;
    const x=(i%2?-22:16)+9*sin(i*13)-a*.37-k,y=12*sin(i*42)-a*.88;
    c.globalAlpha=1-a/75;
    disc(c,a<12?gold:a<23?hot:i%2?'#202335':'#444150',x,y,6+a*.18);
  }
  c.globalAlpha=1;
  if(since>=0&&since<33){
    c.globalAlpha=1-since/33;
    ring(c,gold,0,0,16+since*5,5);
    disc(c,'#ffc96c77',0,0,100);
  }
  c.restore();
}
export function nightShip(c,e,hud=true){
  const t=e.age,kind=e.type;
  if(['tank','launcher','ace','fighter'].includes(kind)){baseUnit(c,e,hud);return;}
  c.save();c.translate(e.x,e.y);c.save();c.rotate(e.heading);
  if(kind==='bruce')bruce(c,t);
  else if(kind==='raptor')bird(c,t);
  else if(kind==='warhead')missile(c,e,t);
  else if(kind==='diver')diver(c,t);
  else if(kind==='emitter'){
    c.rotate(s.frameCount*.036);
    disc(c,ink,0,0,24);ring(c,hot,0,0,22,3);
    for(let j=0;j<6;j++){c.rotate(tau/6);box(c,gold,13,-4,12,8);}
    crystal(c,0,0,10,hot);
    if(e.charging)ring(c,'#ff604daa',0,0,24+13*e.charging,2);
  }else if(kind==='dronePort'){c.rotate(-e.heading);port(c,t);}
  else if(kind==='sentry'){
    mirror(c,()=>{box(c,ink,-12,3,24,9);box(c,hot,-10,5,18,4);});crystal(c,0,0,6,gold);
  }else cruiser(c,e,t);
  c.restore();
  for(const g of e.guns||[])cannon(c,g,e);
  if(e.shieldActive){
    ring(c,'#63eaff7e',0,0,59+sin(t*.07),3);
    c.save();c.rotate(e.heading);c.beginPath();c.arc(0,0,62,-1.17,1.17);c.lineWidth=5;c.strokeStyle=ice;c.stroke();c.restore();
  }
  if(hud&&e.health>0&&!e.ordnance&&kind!=='sentry'){
    const w=e.boss?77:56,y=-.58*e.size-4;
    box(c,ink,-w/2-2,y-2,w+4,10);box(c,e.boss?gold:hot,-w/2,y,w*e.health/e.maxHealth,4);
    if(e.shieldActive)box(c,ice,-w/2,y+5,w*e.shieldHealth/e.maxShieldHealth,2);
    if(e.pilot){box(c,ink,-41,y-18,82,16);label(c,e.pilot.toUpperCase(),0,y-6,white);}
  }
  c.restore();
}

function ray(c,b){
  const r=b.radius,age=b.age-b.delay,x=b.end.x-b.origin.x,y=b.end.y-b.origin.y,d=Math.hypot(x,y);
  const arc=b.kind==='arc',tint=arc?violet:b.kind==='raptor'?gold:b.kind==='siege'?hot:'#fc62df';
  c.save();c.translate(b.origin.x,b.origin.y);c.rotate(b.dir);
  if(age<0){
    const k=1+age/b.delay;
    disc(c,tint+'55',0,0,8+24*k);disc(c,white,0,0,3+10*k);
    for(let j=0;j<10;j++){
      const a=.09*age+j*.628,v=22+38*(1-k);
      disc(c,tint,v*cos(a),v*sin(a),3);
    }
    for(let i=0;i<15;i++)box(c,tint+'9c',d*((i+.015*b.age)%15)/15,2*sin(4*i)-2,8,3);
    if(arc)ring(c,violet,d,0,36-20*k);
  }else if(arc){
    for(let j=0;j<4;j++){
      c.beginPath();c.moveTo(0,0);
      for(let x=6;x<d;x+=11)c.lineTo(x,20*sin(4.1*x+age+j*1.43));
      c.lineTo(d,0);c.lineWidth=j?2:14;c.strokeStyle=j?j===1?white:ice:'#9234ffb0';c.stroke();
    }
    disc(c,white,d,0,9);
  }else{
    for(const [k,col] of [[1.7,tint+'55'],[1,tint],[.66,'#ffdb88'],[.4,white]])box(c,col,0,-r*k,d,r*2*k);
    for(let j=0;j<12;j++)ring(c,white,(j*120+age*24)%d,0,r*.89,1);
    disc(c,white,0,0,r*1.2);
  }
  c.restore();
}
export function nightFire(c,z){
  for(const b of z.beams)ray(c,b);
  for(const q of z.bombs){
    if(q.age<62){
      disc(c,ink,q.x,q.y,12);disc(c,hot,q.x,q.y,7);disc(c,white,q.x,q.y,3);
      ring(c,gold,q.x,q.y,13+(62-q.age)*.37);
    }else{
      const f=(q.age-62)/21;
      disc(c,'#ffa04150',q.x,q.y,q.radius*(1-f));ring(c,hot,q.x,q.y,q.radius*(.6+f),6*(1-f));
    }
  }
}
export function nightStatus(c,z){
  const w=s.canvas.width,o=z.point;
  c.save();c.translate(w*.5,87);
  c.globalAlpha=calculateRegionTransparency(w/2-155,87,310,56);
  if(o){
    const y=0;
    const col=o.hp/o.max<.33?hot:'#66ffc0';
    box(c,ink,-155,y,310,28);
    label(c,'DEFEND   /   '+o.name.toUpperCase()+'   '+Math.ceil(o.hp)+' HP   '+Math.max(0,Math.ceil((lengths[z.phase]-z.age)/60))+'s',0,y+12,white);
    box(c,steel,-148,y+16,296,6);box(c,col,-148,y+16,296*o.hp/o.max,6);
    if(o.shield)box(c,ice,-148,y+23,296*o.shield/132,3);
  }else if(z.outcome){
    box(c,ink,-155,0,310,21);label(c,nightLabel(z),0,15,z.outcome.saved?ice:gold);
  }
  c.restore();
}
