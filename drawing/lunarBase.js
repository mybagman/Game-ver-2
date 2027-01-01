import {post} from './owen.js';
import * as s from '../state.js';
import {shape as poly} from './ronin.js';

const ink='#060e22',shadow='#15233e',steel='#3d5673',slate='#677f97',white='#c8d9e0';
const sun='#fff0cc',red='#dd4a36',gold='#ffbe54',ice='#5ff6ff';
const tau=2*Math.PI;
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function dot(c,color,x,y,r,dy=r){c.beginPath();c.ellipse(x,y,r,dy,0,0,tau);c.fillStyle=color;c.fill();}
function line(c,color,width,x,y,x2,y2){
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function bank(c,x,y,n,step=7,color=gold){
  for(let i=0;i<n;i++)box(c,i%4===2?steel:color,x+i*step,y,step*.56,2.3);
}
function mast(c,x,y,height,t){
  box(c,ink,x-2,y-height,4,height);
  box(c,slate,x-1,y-height,1,height);
  box(c,ink,x-5,y-height*.68,10,4);
  dot(c,t%66<28?'#ff5e41':red,x,y-height,2.5);
}
export function dish(c,x,y,size,t){
  c.save();c.translate(x,y);c.scale(size,size);
  poly(c,ink,-13,25,0,-6,13,25);
  poly(c,slate,-7,22,0,3,7,22);
  c.rotate(Math.sin(t*.019)*.85);
  poly(c,ink,-36,-15,36,-15,23,1,6,9,-6,9,-22,2);
  poly(c,slate,-33,-14,31,-14,18,0,4,6,-3,6,-19,0);
  poly(c,white,-32,-14,-10,-14,-3,6,-15,1);
  dot(c,ink,0,-15,36,9);dot(c,white,0,-15,33,6);dot(c,steel,0,-16,26,4);
  for(const i of [-1,1])line(c,ink,2,i*18,-13,0,-37);
  dot(c,gold,0,-36,4);dot(c,sun,0,-37,2);
  c.restore();
}
function moduleWall(c,x,y,w,h){
  box(c,ink,x,y,w,h);
  box(c,steel,x+3,y+4,w-6,h-5);
  box(c,white,x+1,y,w-2,3);
  box(c,shadow,x+w*.65,y+4,w*.32,h-5);
  for(let j=6;j<w-6;j+=16){
    box(c,ink,x+j,y+9,9,h-15);box(c,slate,x+j,y+6,9,4);
  }
  box(c,slate,x+1,y+h-7,w-2,3);
  bank(c,x+7,y+13,Math.max(1,Math.floor((w-10)/8)),8);
}
function sign(c,text,x,y,size,colour=white){
  c.fillStyle=colour;c.font='900 '+size+'px monospace';c.textAlign='center';
  c.fillText(text,x,y);
}

// The towers, deck, raised pads and rubble share world coordinates in
// both views. Each layer has real depth as the camera moves overhead.
export function drawSite(c,b,t,w,h,ground,m,origin,inbound){
  const deck=h*.106;
  if(m.lift){
    c.save();m.top(c,origin,0,0);
    box(c,'#040e2480',33,-154,w+66,357);
    box(c,steel,0,-216,w,355);
    for(const d of [-202,116]){
      box(c,ink,0,d,w,9);
      for(let i=0;i<21;i++)box(c,i%3?ice:gold,i*w/21+4,d+2,w/21-9,4);
    }
    c.restore();
  }
  // Rear skyline. The side faces are revealed behind the cranes and dishes.
  c.save();c.globalAlpha=.8+.2*m.lift;
  for(let i=0;i<15;i++){
    const x=origin+w*(i+.25)/15,hh=deck*(.83+.9*Math.sin(8*i+b.index)**2);
    const span=w*.041;
    if(m.lift)m.block(c,x,-184,0,span,80,hh);
    c.save();m.front(c,x,-104,0);
    box(c,shadow,0,-hh,span,hh);
    box(c,steel,0,-hh,span,3);box(c,ink,span*.57,-hh+4,span*.42,hh);
    bank(c,5,-hh+7,4,5,i%4===0?ice:gold);
    if(i%3===1)mast(c,8,-hh,41+11*Math.sin(i+2),t+13*i);
    if(i%5===0)dish(c,21,-hh-12,.56,t+37*i);
    if(i%5===3){
      box(c,shadow,0,-hh-32,11,38);
      box(c,ink,-23,-hh-37,92,6);
      line(c,ink,2,0,-hh-62,64,-hh-37);line(c,ink,3,0,-hh-62,0,-hh-32);
      line(c,ink,1,55,-hh-35,55,-hh+5);
      box(c,gold,51,-hh,8,6);
    }
    c.restore();
  }
  c.restore();
  if(m.lift){
    m.block(c,origin,-93,-35,w,163,54);
    c.save();m.top(c,origin,-93,19);
    for(let i=0;i<18;i++){
      const x=i*w/18;
      box(c,steel,x+1,6,w/18-2,150);box(c,slate,x+3,16,w/18-7,112);
      box(c,ink,x+4,139,w/18-8,9);bank(c,x+6,142,5,6,ice);
    }
    c.restore();
  }
  c.save();m.front(c,origin,70,0);
  box(c,ink,-4,-19,w+8,57);
  for(let i=0;i<18;i++){
    const x=i*w/18;
    moduleWall(c,x+1,-17,w/18-2,50);
    for(let j=0;j<3;j++)box(c,j===1?steel:ink,x,7+j*4,w/18,4);
    if(i%3===0)bank(c,x+6,25,5,6,ice);
  }
  c.restore();
  for(const e of b.units){
    if(!e.emplacement||!e.tier)continue;
    const width=Math.max(w*.115,e.size*1.35),x=origin+e.u*w,y=-e.tier*deck;
    if(m.lift){
      m.block(c,x-width/2,-63,0,width,122,-y);
      c.save();m.top(c,x,-63,-y);
      box(c,white,-width*.5,3,width,4);
      box(c,steel,-width*.39,17,width*.78,86);
      box(c,ink,-width*.33,26,width*.66,66);c.restore();
    }
    c.save();m.front(c,x,59,0);
    for(let j=0;j<e.tier;j++)moduleWall(c,-width/2+j*6,y+j*deck,width-j*12,deck+3);
    box(c,ink,-width*.48,y+4,width*.96,6);
    box(c,red,-width*.48,y+5,width*.96,3);
    if(e.type==='hq'){
      box(c,ink,-51,y+20,102,30);
      sign(c,'HQ  •  06',0,y+42,18,sun);
    }
    c.restore();
  }
  if(inbound){
    for(const e of b.units){
      if(!e.emplacement)continue;
      c.save();c.translate(...m.xy(origin+e.x,0,ground-e.y+15*m.lift));
      c.scale(m.k,m.k);
      installation(c,e,s.frameCount);
      c.restore();
    }
  }
  for(const e of b.rubble){
    c.save();c.translate(...m.xy(origin+e.x,0,ground-e.y-e.size*.27+15*m.lift));
    c.scale(m.k,m.k);
    poly(c,ink,-29,0,-21,-17,-9,-7,6,-14,13,-8,25,0);
    for(let i=0;i<6;i++){
      const age=(t*1.2+i*12)%72;
      c.globalAlpha=1-age/72;
      dot(c,age<16?'#ff9636':'#20253a',Math.sin(i*75)*12-age*.15,-9-age,3+.15*age);
    }
    c.restore();
  }
}
function cannon(c,e,scale){
  c.save();c.rotate(e.heading);c.scale(scale,scale);
  const recoil=e.flash>s.frameCount?4:0;c.translate(-recoil,0);
  box(c,ink,-8,-7,45,14);box(c,slate,-5,-4,40,8);
  box(c,sun,0,-4,34,2);box(c,ink,30,-8,12,16);
  box(c,red,32,-6,5,12);box(c,gold,37,-6,2,12);
  if(e.charging||recoil){
    const r=recoil?14:4+9*e.charge;
    dot(c,'#ff633d85',42,0,r*1.4);dot(c,gold,42,0,r);dot(c,sun,42,0,.55*r);
  }
  c.restore();
}
function gun(c,e,mega){
  const k=mega?1.65:1;
  c.save();c.scale(k,k);
  poly(c,ink,-28,17,-20,-1,19,-1,28,17,28,21,-28,21);
  box(c,steel,-20,10,40,7);bank(c,-16,13,6,6);
  dot(c,ink,0,0,19);dot(c,slate,0,0,16);dot(c,red,0,0,12);
  c.restore();
  cannon(c,e,k);
  dot(c,ink,0,0,11*k);dot(c,white,0,0,8*k);
  dot(c,steel,0,0,6*k);dot(c,gold,0,0,3*k);
}
function tank(c,e){
  for(const sign of [-1,1]){
    box(c,ink,sign*16-13,4,26,17);
    for(let j=-1;j<=1;j++){
      dot(c,slate,sign*16+j*8,13,3.8);dot(c,ink,sign*16+j*8,13,2);
    }
  }
  poly(c,ink,-35,9,-25,-6,-16,-12,18,-12,34,9);
  poly(c,slate,-29,5,-21,-5,17,-5,26,5);
  box(c,red,-23,2,46,5);
  cannon(c,e,.94);
  dot(c,ink,0,-3,13,10);dot(c,white,0,-4,10,7);
  box(c,ink,-8,-7,16,6);box(c,gold,-6,-6,11,2);
}
function launcher(c,e){
  moduleWall(c,-21,0,42,18);
  c.save();c.rotate(Math.max(-.43,Math.min(.43,e.heading+Math.PI/2)));
  box(c,ink,-22,-21,44,28);box(c,red,-19,-18,38,22);
  for(let i=-1;i<=1;i++){
    const x=i*12;
    box(c,ink,x-5,-16,10,18);
    const y=e.flash>s.frameCount&&i===0?-31:-21;
    box(c,white,x-3,y,6,18);poly(c,gold,x-3,y,x,y-7,x+3,y);
    box(c,red,x-3,y+2,6,4);
  }
  c.restore();
}
function generator(c,t,e){
  moduleWall(c,-36,8,72,26);
  for(const side of [-1,1]){
    box(c,ink,side*27-6,-29,12,45);box(c,white,side*27-4,-27,7,34);
    box(c,ice,side*27-2,-21,4,18);
  }
  dot(c,ink,0,-4,26);dot(c,'#1b74b5',0,-4,23);dot(c,ice,0,-4,19);
  dot(c,shadow,0,-4,16);dot(c,'#efffff',0,-4,6+Math.sin(t*.11)*3);
  c.save();c.translate(0,-4);c.rotate(t*.023);
  for(let j=0;j<6;j++){box(c,white,-3,-27,6,11);c.rotate(tau/6);}
  c.restore();
  if(!e.shieldActive)return;
  c.beginPath();c.arc(0,4,47,Math.PI,tau);c.fillStyle='#47eaff2e';c.fill();
  c.strokeStyle=ice;c.lineWidth=2;c.stroke();
}
function depot(c,ammo){
  moduleWall(c,-39,9,78,22);
  for(let j=-1;j<=1;j++){
    const x=24*j,y=j?-17:-28;
    box(c,ink,x-12,y,24,13-y);box(c,ammo?red:slate,x-9,y+3,18,6-y);
    box(c,white,x-8,y+4,13,4);
    if(ammo){
      poly(c,ink,x-8,0,x,-13,x+8,0);poly(c,gold,x-5,-1,x,-10,x+5,-1);
    }else{
      box(c,shadow,x-7,y+11,14,11);box(c,gold,x-1,y+11,2,11);
    }
  }
}
function hangar(c,e){
  poly(c,ink,-57,43,-57,-22,-34,-43,34,-43,57,-22,57,43);
  poly(c,slate,-52,37,-52,-20,-33,-38,34,-38,52,-20,52,37);
  box(c,ink,-39,-25,78,63);box(c,'#193361',-32,-21,64,54);
  bank(c,-32,-32,9,8,ice);
  for(const side of [-1,1]){
    box(c,red,side*45-4,-15,8,41);
    box(c,ice,side*35-2,-16,4,45);
    line(c,ice,2,side*10,9,side*24,33);
  }
  if(e.flash>s.frameCount)dot(c,'#a0fbffbb',0,4,29,17);
  else{
    poly(c,ink,-19,16,0,-12,19,16);poly(c,white,-15,12,0,-9,15,12,0,6);
    box(c,gold,-3,1,6,14);
  }
}
function tower(c,e,t){
  const big=e.type==='hq',k=big?1.42:.85;
  c.save();c.scale(k,k);
  moduleWall(c,-47,1,94,36);moduleWall(c,-33,-26,66,29);
  if(big){
    mast(c,0,-32,47,t);mast(c,22,-28,29,t+30);mast(c,-22,-28,29,t+30);
    poly(c,ink,-46,-34,-36,-47,36,-47,46,-34,34,-13,-34,-13);
    box(c,slate,-35,-41,70,7);box(c,red,-33,-22,66,5);
    bank(c,-34,-32,8,9,ice);bank(c,-34,-29,8,9,ice);
    dot(c,ink,0,2,18);dot(c,red,0,2,14);sign(c,'06',0,7,14,sun);
  }else{
    dot(c,white,0,-27,28,15);box(c,ink,-37,-27,74,9);bank(c,-29,-23,8,8,ice);
    mast(c,22,-32,25,t);box(c,red,-39,6,78,6);
  }
  c.restore();
}
function fighter(c,e,t){
  c.save();c.rotate(e.heading-Math.PI/2);
  const elite=e.type==='ace';
  if(!elite)c.scale(.76,.76);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    poly(c,ice,6,-11,10,-23-Math.sin(t*.27)*4,13,-11);
    poly(c,ink,0,24,8,7,23,-6,21,-16,14,-11,10,-19,4,-13,0,-15);
    poly(c,elite?gold:red,2,15,9,3,20,-7,19,-11,11,-6,3,-9);
    poly(c,white,3,5,8,-7,10,-14,13,-9,10,0);
    box(c,red,13,-9,3,7);
    c.restore();
  }
  poly(c,white,0,21,-5,-3,0,-11,5,-3);dot(c,ink,0,1,3,7);dot(c,ice,0,2,2,4);
  c.restore();
}
function installation(c,e,t){
  switch(e.type){
    case 'tank': tank(c,e);break;
    case 'launcher': launcher(c,e);break;
    case 'cannon': case 'mega': gun(c,e,e.type==='mega');break;
    case 'generator': generator(c,t,e);break;
    case 'supply': case 'magazine': depot(c,e.type==='magazine');break;
    case 'radar': moduleWall(c,-31,4,62,27);dish(c,0,-14,1,t);break;
    case 'dock': hangar(c,e);break;
    case 'outpost':case 'hq': tower(c,e,t);break;
  }
}
export function baseUnit(c,e,hud){
  c.save();c.translate(e.x,e.y);
  if(e.post){post(c,e,hud,s.frameCount);c.restore();return;}
  if(e.deployed&&e.emplacement){
    c.save();c.rotate(e.wheel);
    for(const side of [-1,1]){
      box(c,ink,-23,side*15-5,46,10);
      for(let i=-2;i<=2;i++)box(c,slate,i*8-2,side*15-3,5,6);
      if(e.braced)box(c,gold,-3,side*21-5,6,10);
    }
    box(c,red,-18,-10,36,20);c.restore();
    if(e.type==='tank'){cannon(c,e,.88);dot(c,ink,0,0,13);dot(c,slate,0,0,9);}
    else{c.save();c.scale(.76,.76);launcher(c,e);c.restore();}
  }else if(e.emplacement)installation(c,e,s.frameCount);
  else fighter(c,e,s.frameCount);
  if(hud&&e.health>0&&(e.emplacement||e.boss)){
    const width=e.boss?e.type==='hq'?112:60:37,y=e.type==='hq'?-95:e.type==='radar'?-65:-e.size*.54-9;
    box(c,ink,-width/2-2,y-2,width+4,7);box(c,e.boss?gold:'#ff7054',-width/2,y,width*e.health/e.maxHealth,3);
    if(e.pilot){
      box(c,ink,-width/2-2,y-15,width+4,13);
      sign(c,e.pilot.toUpperCase(),0,y-5,11,sun);
    }
  }
  c.restore();
}
