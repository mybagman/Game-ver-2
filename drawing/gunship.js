// Ballistics fusion. The same top-down hull is used in flight and in the dock.
// Forward is negative Y. Each wing unfolds around the central armoured spine.
import {shape as panel,mask} from './ronin.js';
import {gunDeck} from '../ordnance.js';

const ink='#080c18',iron='#262c39',steel='#535f70',rim='#a9bac4',white='#fff4d3';
const bronze='#865130',gold='#e6a549',light='#ffe293',red='#b73528',fire='#ff6121';
const paint=[null,
  {base:'#626f64',edge:'#abb5a0',shade:'#39453e',stripe:'#b43b23',jet:'#ff9123'},
  {base:'#a52e25',edge:'#ec6a45',shade:'#591c24',stripe:'#ffde9d',jet:'#32e9ff'},
  {base:'#354a68',edge:'#7295b9',shade:'#192940',stripe:'#e7a44e',jet:'#58aaff'}
];
function bar(c,col,x,y,w,h){
  c.fillStyle=col;c.fillRect(x,y,w,h);
}
function disk(c,col,x,y,r){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function stack(c,x,y,r,outer,inner){
  disk(c,ink,x,y,r);disk(c,outer,x,y,r-1.5);disk(c,inner,x,y,r-3);
}
function flash(c,x,y,f){
  if(!f)return;
  const d=18*f;
  panel(c,'#ff4a14d9',x,y-2,x+5*f,y-5*f,x+d,y,x+6*f,y+5*f,x,y+2);
  panel(c,'#fff5ae',x,y-2,x+d*.83,y,x,y+2);
}
function flame(c,x,y,w,length,color){
  panel(c,color,x-w,y,x+w,y,x+w*.64,y+length*.56,x,y+length,x-w*.63,y+length*.57);
  panel(c,'#fffce9',x-w*.67,y,x+w*.67,y,x,y+length*.72);
}
// Twin tail booms, vertical stabilisers and a squared horizontal tailplane.
function tail(c,n,p,open,t){
  const end=24+(n===2?26:n===3?23:16)*open;
  panel(c,ink,-1,40,end-4,36,end+3,41,end+1,54,7,56,-1,53);
  panel(c,p.base,0,43,end-3,39,end-3,51,0,52);
  bar(c,gold,2,49,end-3,2);
  panel(c,ink,end-5,41,end-4,25,end,21,end+5,42,end+3,63,end-4,60);
  panel(c,p.edge,end-3,39,end,27,end+3,42,end+1,60,end-3,56);
  panel(c,p.base,end-1,35,end+3,42,end+1,59,end-1,53);
  bar(c,p.stripe,end-3,46,6,5);bar(c,white,end-3,52,6,2);
  if(n===2){
    bar(c,ink,end-17,12,14,32);bar(c,steel,end-15,13,10,27);
    for(let y=21;y<38;y+=5)bar(c,iron,end-15,y,10,2);
    bar(c,light,end-15,40,10,2);
    flame(c,end-10,43,5,23+4*Math.sin(t*.38),p.jet);
  }
}
// A large round intake and a ribbed thrust bell sit high on each aft boom.
// The fan turns inside the armoured rim, independently of the exhaust.
function nacelle(c,n,p,t,side){
  c.save();c.translate(n===3?24:22,15);
  const length=(n===2?27:19)+3*Math.sin(t*.35+side);
  flame(c,0,34,8,length,p.jet);
  panel(c,ink,-13,-1,13,-1,13,19,10,26,10,36,-10,36,-10,26,-13,19);
  panel(c,steel,-11,2,11,2,11,17,7,26,-7,26,-11,18);
  bar(c,iron,-7,4,15,20);bar(c,rim,-10,6,3,13);
  for(let i=0;i<3;i++){
    bar(c,ink,-9,18+5*i,18,3);bar(c,i===0?gold:rim,-8,18+5*i,16,1.25);
  }
  bar(c,steel,-8,30,16,4);bar(c,white,-7,33,14,2);
  for(let i=-6;i<=6;i+=4)bar(c,ink,i,29,1.6,4);
  stack(c,0,0,14.5,n===3?gold:rim,p.base);
  disk(c,ink,0,0,10.3);
  c.save();c.rotate(t*.137*side);
  for(let j=0;j<10;j++){
    c.rotate(Math.PI/5);
    panel(c,j%2?steel:rim,2,0,7,-5,9,-2,3,1);
  }
  c.restore();
  disk(c,ink,0,0,5);disk(c,gold,0,0,3);disk(c,white,-.8,-.9,1.45);
  for(const x of [-12,10])bar(c,light,x,-3,2,6);
  c.restore();
}
// A stepped naval turret, with a fixed barbette and separate recoiling tubes.
// The turret points right in local coordinates.
function turret(c,guns,reach,elapsed,cap){
  const triple=guns.length===3,r=triple?12:10;
  const kick=5*Math.max(0,1-elapsed/11),f=Math.max(0,1-elapsed/6);
  stack(c,0,0,r+1.5,bronze,iron);
  for(const y of guns){
    const d=reach-kick;
    bar(c,ink,3,y-3,d-3,6);
    bar(c,steel,4,y-2,d-5,4);bar(c,white,5,y-2,d-7,1.4);
    bar(c,ink,12,y-3,3,6);bar(c,bronze,12,y-2,2,4);
    if(d>28){
      bar(c,iron,15,y,6,2);bar(c,ink,20,y-2.5,2.5,5);bar(c,rim,20,y-2,2.5,2);
    }
    bar(c,ink,d-7,y-3,7,6);bar(c,gold,d-6,y-2,3.5,4);bar(c,light,d-6,y-2,3.5,1.5);
    flash(c,d,y,f);
  }
  panel(c,ink,-10,-r+4,-5,-r,6,-r,11,-r+3,11,r-3,6,r,-5,r,-10,r-4);
  panel(c,steel,-8,-r+5,-4,-r+2,6,-r+2,9,-r+4,9,r-4,5,r-2,-4,r-2,-8,r-5);
  panel(c,rim,-8,-r+5,-4,-r+2,6,-r+2,9,-r+4,0,-r+4,-8,-r+7);
  panel(c,cap,-6,-r+6,0,-r+3,5,-r+4,5,r-4,0,r-3,-6,r-6);
  bar(c,ink,5,-r+3,3,2*r-6);bar(c,gold,5,-r+3,1.5,2*r-6);
  panel(c,iron,-6,-3,-4,-5,1,-5,3,-3,3,3,1,5,-4,5,-6,3);
  panel(c,light,-5,0,-2,-3,2,0,-2,3);
  disk(c,bronze,-2,0,1.5);
  for(const y of [-r+3,r-3])bar(c,white,2,y-1,1.6,1.6);
  for(const y of guns)bar(c,rim,7.5,y-1,2.5,2);
}
// The vertical row of ports ejects seekers sideways. The front pair holds
// the straight rockets. Empty sockets glow briefly as a round leaves.
function launcher(c,deck,rocket,side){
  c.save();c.translate(deck.podX,deck.podY);
  panel(c,ink,-10,-7,-7,-10,7,-10,10,-7,10,10,6,14,-7,14,-10,10);
  bar(c,bronze,-8,-8,16,19);bar(c,gold,-8,-8,3,18);bar(c,light,-8,-8,16,2);
  bar(c,iron,-7,-6,14,14);
  for(const x of [-3,3]){
    for(const y of [-3,3]){
      disk(c,ink,x,y,3);
      disk(c,(y<0?rocket:side)?fire:'#c94228',x,y,2.2);
      disk(c,white,x-.45,y-.6,1.05);
    }
    if(rocket){
      c.save();c.rotate(-Math.PI/2);flash(c,8,x,rocket);c.restore();
    }
    flash(c,8,x,side);
  }
  bar(c,steel,-6,8,12,2);
  for(let j=0;j<3;j++)panel(c,ink,-6+4*j,10,-4+4*j,8,-2+4*j,8,-4+4*j,10);
  c.restore();
}
function wing(c,n,p,deck,open,age){
  const x=deck.x,top=deck.podY+5,low=n===3?25:22;
  // Long straight wing spars carry the outer gun decks. Cut away the
  // trailing edge of Fast Attack to expose both auxiliary drives.
  panel(c,ink,7,-29,x-14,top-4,x+7,top-4,x+13,top+2,x+13,low-4,x+5,low+2,
    x-8,low+2,x-16,n===2?10:17,8,24);
  panel(c,p.base,9,-26,x-14,top-1,x+6,top-1,x+10,top+4,x+10,low-5,x+4,low-1,
    x-8,low-1,x-14,n===2?7:14,11,20);
  panel(c,p.edge,10,-26,x-14,top-1,x+6,top-1,x+10,top+4,x-14,top+3,10,-20);
  panel(c,p.shade,12,-3,x-16,2,x+10,low-5,x+4,low-1,x-8,low-1,x-14,n===2?7:14,11,20);
  bar(c,bronze,x-8,top,5,low-top);bar(c,light,x-8,top,1.5,low-top);
  bar(c,p.stripe,x-20,top,7,38);bar(c,white,x-19,top,2,36);
  bar(c,ink,x-22,-10,13,17);
  for(let i=0;i<3;i++){
    const y=-9+i*5;
    panel(c,gold,x-21,y,x-11,y,x-13,y+3,x-18,y+3);
  }
  if(n===3){
    // Buttressed weapons chapels and a pair of warning beacons.
    for(let j=0;j<2;j++){
      const q=32+j*7;
      const tip=-51+j*10;
      panel(c,ink,q-4,7,q-4,-28,q,tip,q+4,-28,q+4,7);
      panel(c,gold,q-2.5,4,q-2.5,-27,q,tip+5,q+2.5,-27,q+2.5,4);
      panel(c,iron,q-2,1,q-2,-18,q,-25,q+2,-18,q+2,1);
      for(let y=-16;y<3;y+=6)bar(c,light,q-1,y,2,3);
      bar(c,rim,q-3,-29,6,2);
    }
    panel(c,ink,x-18,2,x-8,4,x-9,29,x-14,24,x-19,27);
    panel(c,red,x-17,5,x-10,6,x-11,24,x-14,21,x-17,23);
    bar(c,gold,x-15,8,2,10);bar(c,white,x-16,10,5,2);
  }
  for(const mount of deck.turrets){
    c.save();c.translate(x,mount.y);
    turret(c,mount.guns,deck.tip-x,age.battery,p.base);
    c.restore();
  }
  launcher(c,deck,age.rocket,age.side);
  // Forward siege mounts sit inboard of the pod racks.
  c.save();c.translate(20,-18);c.rotate(-Math.PI/2);
  turret(c,[-3,3],25,age.battery,p.shade);
  c.restore();
  if(n===1){
    c.save();c.translate(37,12);c.rotate(Math.PI/2*open);
    c.scale(.72,.72);turret(c,[-3,3],30,age.battery,p.base);c.restore();
  }
}
// Bolted bathtub, split windscreen and a short rotary cannon under the chin.
function fuselage(c,n,p,t,age){
  const kick=age.rotary*2;
  c.save();c.translate(-1,kick);
  bar(c,ink,-6,-76,12,24);
  for(let j=-4;j<=4;j+=4){
    bar(c,steel,j-1.4,-74,2.8,18);bar(c,white,j-1.3,-74,1.25,16);
  }
  for(const y of [-73,-67]){bar(c,ink,-6,y,12,3);bar(c,gold,-5,y,10,1.5);}
  c.save();c.rotate(-Math.PI/2);flash(c,75,0,age.rotary*.57);c.restore();
  c.restore();
  panel(c,ink,-7,-64,7,-64,13,-55,14,-33,18,-12,14,8,8,52,0,59,-8,52,-14,8,-18,-12,-14,-33,-13,-55);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    panel(c,p.base,-.2,-61,6,-61,11,-53,11,-34,15,-12,10,9,6,50,0,54);
    panel(c,side===1?p.shade:p.edge,4,-60,10,-53,10,-31,15,-12,10,9,5,47,4,17,9,-14,7,-36);
    panel(c,gold,10,-41,12,-38,15,-19,14,6,11,10,11,-14);
    bar(c,p.stripe,0,-60,6,5);
    // Contrasting shark teeth and swept cheek armour.
    panel(c,ink,2,-55,11,-51,12,-41,5,-45);
    panel(c,red,3,-54,9,-51,11,-43,5,-46);
    panel(c,white,3,-54,6,-52,5,-48,7,-51,10,-50,9,-45,7,-48,6,-45);
    bar(c,ink,3,20,4,24);bar(c,gold,3,26,2,18);
    for(let y=9;y<23;y+=5)bar(c,light,5,y,3,2);
    if(n<3){
      stack(c,15,-3,8,bronze,iron);
      c.save();c.translate(15,-3);c.rotate(t*.06);
      for(let j=0;j<6;j++){c.rotate(Math.PI/3);bar(c,light,-.9,-6,1.8,3.5);}
      c.restore();disk(c,rim,15,-3,2);
    }
    c.restore();
  }
  panel(c,ink,0,-52,8,-43,9,-27,5,-21,-5,-21,-9,-27,-8,-43);
  panel(c,'#237386',0,-49,6,-42,7,-28,0,-24,-7,-28,-6,-42);
  panel(c,'#79f3fa',0,-49,6,-42,5,-39,-6,-37,-6,-42);
  panel(c,white,-5,-43,0,-48,-3,-42,-4,-35);
  bar(c,ink,-7,-38,14,2);bar(c,ink,-7,-31,14,2);
  for(let j=0;j<4;j++){
    const y=25+j*5;
    panel(c,iron,-6,y,0,y+2,6,y,5,y+3,0,y+5,-5,y+3);
  }
  if(n<3){
    const y=n===1?-23:1;
    stack(c,0,y,12,gold,iron);
    mask(c,0,y,22,true);
    const slot=n===1?0:-20;
    for(let i=0;i<4;i++)bar(c,i===0?light:steel,-6,slot-5+i*4,12,2);
  }
}
// True Fusion trades the mask mount for a high, illuminated command tower.
function citadel(c,t,open){
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    panel(c,ink,-1,-17,10,-13,15,3,10,25,0,32);
    panel(c,bronze,-1,-14,8,-11,12,5,8,22,0,28);
    panel(c,iron,0,-12,7,-9,9,6,6,19,0,24);
    bar(c,gold,9,-25,2,41);
    const h=-34-18*open;
    bar(c,ink,9,h,3,31);bar(c,rim,9.5,h,1.5,30);
    disk(c,t%36<17?'#ff4035':light,10,h,2);
    for(const y of [-8,3,14]){
      panel(c,ink,-.5,y-5,12,y-1,12,y+6,-.5,y+3);
      panel(c,gold,-.5,y-4,13,y,13,y+2,0,y-1);
      for(const x of [2.5,6,9.5])bar(c,light,x,y+x*.35,2,3);
    }
    panel(c,red,11,4,16,7,13,27,11,22);
    c.restore();
  }
  panel(c,ink,-4,-10,0,-24,4,-10,2,13,0,18,-2,13);
  panel(c,light,-2,-10,0,-20,2,-10,0,10);
  disk(c,red,0,9,3.5);disk(c,white,-1,8,1.25);
}
export function drawGunship(c,n,t,open,u,crossfire){
  const p=paint[n],deck=gunDeck(n,open),period=n===2?3:4;
  const elapsed=(field,gap)=>u?u.age-(u[field]??-80):t%(gap*period);
  const pulse=(field,gap,life)=>Math.max(0,1-elapsed(field,gap)/life);
  const age={battery:elapsed('firedAt',12),rocket:pulse('rocketAt',8,6),
    side:pulse('sideAt',10,5),rotary:pulse('gunAt',1,2.5)};
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    tail(c,n,p,open,t);
    wing(c,n,p,deck,open,age);
    nacelle(c,n,p,t,side);
    if(crossfire){
      c.save();c.translate(26,-28);c.rotate(.7-Math.PI/2);
      bar(c,ink,-11,-3,11,6);bar(c,rim,-9,-1.5,9,3);bar(c,gold,-4,-2,3,4);
      flash(c,0,0,pulse('crossAt',8-crossfire,6));
      c.restore();
    }
    c.restore();
  }
  fuselage(c,n,p,t,age);
  if(n===3)citadel(c,t,open);
}
