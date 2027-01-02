import {routeName} from '../prism.js';
import {calculateRegionTransparency} from './UI.js';
import * as s from '../state.js';
import {shape} from './ronin.js';
import {ring} from './armada.js';

const ink='#060b20',slate='#304467',steel='#6b8baa',silver='#b6d2de',white='#fffbea';
const red='#cf3042',gold='#ffbe46',ice='#5ffaff',violet='#d584ff';
const tau=Math.PI*2;
function box(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h);}
function dot(c,col,x,y,r){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();}
function line(c,col,w,x,y,u,v){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function engine(c,x,y,t,r){
  const thrust=r*(2.6+.55*Math.sin(t*.34+x));
  shape(c,'#368fff77',x-r,y,x,y-thrust*1.5,x+r,y);
  shape(c,ice,x-r*.74,y,x,y-thrust,x+r*.74,y);
  box(c,ink,x-r,y-r*.3,2*r,r);box(c,white,x-.7*r,y-.2*r,r*1.4,r*.45);
}
function battery(c,x,y,r){
  dot(c,ink,x,y,r);dot(c,steel,x,y,r*.79);
  for(const i of [-1,1]){
    box(c,ink,x+i*r*.32-1.6,y,3.2,1.7*r);
    box(c,silver,x+i*r*.32-.65,y,1.3,1.56*r);
  }
  box(c,gold,x-r*.48,y-r*.57,r*.96,2);
}
function carrier(c,e,t){
  const p=(...v)=>shape(c,...v);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    if(!e.falling){engine(c,47,-55,t,12);engine(c,19,-49,t,9);}
    p(ink,0,-58,23,-65,29,-48,64,-65,65,-38,81,-28,75,19,63,28,62,55,33,63,28,46,10,31,0,63);
    p(steel,1,-47,22,-58,37,-38,69,-36,76,-27,71,13,55,31,35,45,20,38,0,22);
    // Outer sponsons with paired deck guns.
    p(silver,65,-34,76,-25,71,14,62,21);
    p(red,68,-30,76,-25,74,-16,67,-21);
    battery(c,69,-11,5);battery(c,67,5,5);
    // Angled launch deck and illuminated catapult; matches launch position.
    p(ink,29,-37,60,-58,64,40,55,54,34,57);
    p(silver,32,-34,56,-52,61,39,53,52,37,52);
    p(slate,35,-31,56,-39,57,41,52,49,39,49);
    p(red,34,-34,56,-49,56,-40,34,-24);
    box(c,ink,40,-23,14,66);
    box(c,steel,46,-20,2,60);
    for(let j=0;j<7;j++){
      box(c,j===Math.floor(t/5)%7?white:gold,41,-20+j*9,2,5);
      box(c,ice,52,-20+j*9,1.6,4);
    }
    for(let j=0;j<2;j++)p(white,44,27+j*7,47,30+j*7,50,27+j*7,47,33+j*7);
    if(e.bay===side&&s.frameCount<e.flash)p(ice,40,42,53,42,47,71);
    p(ink,8,-37,18,-51,30,-41,34,26,17,49,10,28);
    p(white,11,-32,18,-44,26,-38,31,25,19,40,12,25);
    p(silver,20,-42,28,-35,30,20,22,34);
    for(let i=0;i<4;i++)box(c,slate,15,-29+i*5,11,3);
    p(red,14,14,30,11,30,21,15,25);
    battery(c,22,3,7);
    c.restore();
  }
  // Stepped bridge island and a split, forward prism emitter.
  p(ink,-15,-43,0,-67,15,-43,13,48,0,70,-13,48);
  p(steel,-10,-42,0,-58,10,-42,9,37,0,57,-9,37);
  p(white,0,-51,3,-14,0,46,-6,35,-8,-30);
  p(ink,-19,-27,-8,-39,8,-39,19,-27,10,-9,-10,-9);
  p(silver,-15,-27,-7,-36,7,-36,15,-27,8,-12,-8,-12);
  box(c,ink,-14,-29,28,10);
  for(let i=-2;i<=2;i++)box(c,ice,i*5-1.6,-26,3,4);
  dot(c,ink,0,10,15);ring(c,0,10,12,gold,2.5);
  p(ice,0,0,9,15,-9,15);p(white,0,2,-6,13,0,11);
  for(const side of [-1,1]){
    box(c,ink,side*7-3,29,6,39);
    box(c,white,side*7-2,36,4,25);
  }
  box(c,ice,-1,25,2,38);
}
function cruiser(c,e,t){
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    engine(c,13,-29,t,7);
    shape(c,ink,0,45,18,28,29,-20,20,-36,13,-32,6,-40,0,-24);
    shape(c,silver,1,37,15,25,25,-19,19,-29,6,-20);
    shape(c,steel,14,25,22,-19,15,-12,9,15);
    shape(c,red,5,11,19,5,17,16,6,19);
    box(c,ink,12,-19,9,19);
    for(let i=0;i<3;i++)dot(c,gold,16,-15+i*5,1.9);
    c.restore();
  }
  shape(c,ink,0,36,-9,5,-7,-19,0,-32,7,-19,9,5);
  box(c,ice,-5,-14,10,4);battery(c,0,7,8);
  if(e.health>0&&e.shieldActive){
    const r=44+2*Math.sin(.13*t);
    c.beginPath();c.arc(0,0,r,.13,Math.PI-.13);
    c.strokeStyle=ice;c.lineWidth=3;c.stroke();c.fillStyle='#61f6ff28';c.fill();
    for(let i=0;i<9;i++){
      const a=i*.333+.23;
      dot(c,white,r*Math.cos(a),r*Math.sin(a),1.6);
    }
  }
}
function tooth(c,t){
  // Enamel crown, two mechanical roots, faceted purple optic.
  c.save();c.rotate(t*.018);
  for(let i=0;i<6;i++){
    c.rotate(tau/6);
    shape(c,gold,-5,30,0,35,5,30,0,39);
  }
  c.restore();
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,ink,-1,-23,13,-30,25,-26,31,-14,26,1,22,23,13,32,7,29,0,10);
    shape(c,silver,-1,-19,12,-25,22,-22,26,-14,22,-2,18,20,12,28,6,7,-1,3);
    shape(c,white,-1,-19,11,-24,21,-20,24,-13,17,2,13,22,8,4,-1,1);
    shape(c,steel,12,20,14,1,20,-4,17,15);
    box(c,gold,17,-12,11,5);c.restore();
  }
  shape(c,ink,0,-18,16,-7,0,9,-16,-7);
  shape(c,violet,0,-14,11,-7,0,5,-11,-7);
  dot(c,white,0,-6,4+Math.sin(t*.16));
}
function scout(c,t){
  engine(c,0,-10,t,5);
  shape(c,ink,0,18,-20,-10,-4,-9,0,-15,4,-9,20,-10);
  shape(c,red,0,14,-15,-8,-4,-4,0,-11,4,-4,15,-8);
  shape(c,white,0,13,-5,0,0,-7,5,0);
  box(c,ink,-2,-3,4,7);
}
function burning(c,x,y,t,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  for(let i=0;i<10;i++){
    const age=(t+i*9)%90,dx=10*Math.sin(3.7*i)-age*.36;
    c.globalAlpha=1-age/90;
    dot(c,age<12?'#ff5b22':'#0b1024',dx,-age,6+.22*age);
    dot(c,age<12?'#ffd66d':'#44445c',dx+4,-age+3,4+.15*age);
  }
  c.globalAlpha=1;
  for(let i=0;i<6;i++){
    const u=8*Math.sin(i*4),v=10+21*Math.abs(Math.sin(.11*t+i*21));
    shape(c,i%2?'#ff5831':'#ffb23d',u-8,5,u+3*Math.cos(t*.12+i),-v,u+7,5);
  }
  dot(c,'#fff3b1',0,0,5);c.restore();
}
function crash(c,q,t){
  const f=q.age/q.length;
  c.save();c.translate(q.px,q.py);
  c.globalAlpha=.58;
  for(let i=0;i<20;i++){
    const a=i*11+(t%8);
    dot(c,i<4?'#fb8a4f':'#131126',-a,-a*.2+12*Math.cos(i+t*.04),10+i*.65);
  }
  c.globalAlpha=1;
  c.save();c.rotate(q.angle-Math.PI/2);
  c.scale(1+.19*f,1+.13*f);
  carrier(c,{falling:true},t);c.restore();
  burning(c,30,-15,t,.87);burning(c,-21,21,t+20,.61);
  c.restore();
}
function wreck(c,e,t){
  const age=e.age;
  c.save();c.rotate(e.heading-Math.PI/2);c.scale(1.23,1.15);
  // Furrows cut back up the approach. The broken flight decks stay powered.
  for(let i=0;i<54;i++){
    const x=Math.sin(i*73)*71,y=-i*4.3;
    dot(c,i%3?'#110e23':'#322740',x,y,11+i%11);
    if(i%3===0)box(c,steel,x,y,5+i%7,4);
  }
  for(const d of [-1,1]){
    line(c,'#121127',20,d*44,-212,d*44,30);
    line(c,'#ae4930',3,d*44,-150,d*44,-18);
  }
  carrier(c,{...e,falling:true},t);
  shape(c,ink,-74,-31,-16,-24,-32,-11,22,4,-8,0,-36,6,-1,59,-55,5,-24,-5);
  shape(c,'#f86931',-73,-31,-17,-23,-29,-11,10,0,-34,-11,-23,-22);
  shape(c,'#111322',7,-61,52,-39,23,-30,64,-13,10,-20);
  shape(c,red,22,-40,48,-38,18,-31,40,-20,12,-29);
  for(let i=0;i<24;i++){
    const x=56*Math.sin(i*19),y=-32+Math.cos(i)*19;
    dot(c,i%3?slate:ink,x,y,2+i%5);
  }
  c.restore();
  for(const g of e.guns){
    c.save();c.translate(g.offsetX,g.offsetY);c.rotate(g.heading);
    dot(c,ink,0,0,22);dot(c,steel,0,0,18);
    for(const side of [-1,1]){
      box(c,ink,0,side*6-5,41,10);box(c,silver,0,side*6-3,39,6);
      box(c,red,29,side*6-3,6,6);
      if(g.flash>s.frameCount)dot(c,gold,42,6*side,10);
    }
    dot(c,ink,0,0,12);dot(c,gold,0,0,8);dot(c,white,0,0,4);c.restore();
  }
  burning(c,68,-13,t,.87);burning(c,-2,-41,t+30,.62);
  if(e.health<e.maxHealth*.5)burning(c,-34,10,t+61,.64);
  if(age<61){
    c.save();c.globalAlpha=.86*(1-age/61);
    for(let i=0;i<27;i++){
      const r=57+age*2.7;
      dot(c,i%3?'#bdb4bb':'#847b91',r*Math.cos(i*2.4),r*.52*Math.sin(i*2.4),14+age*.44);
    }
    c.restore();
  }
}
export function fleetCraft(c,e,hud=true,t=s.frameCount){
  c.save();c.translate(e.x,e.y);c.save();
  if(e.type!=='tooth'&&e.type!=='wreck')c.rotate(e.heading-Math.PI/2);
  if(e.type==='carrier')carrier(c,e,t);
  else if(e.type==='wreck')wreck(c,e,t);
  else if(e.type==='cruiser')cruiser(c,e,t);
  else if(e.type==='tooth')tooth(c,t);
  else scout(c,t);
  c.restore();
  if(hud&&e.type==='cruiser'&&e.health>0){
    box(c,ink,-29,-51,58,9);box(c,gold,-27,-49,54*e.health/e.maxHealth,3);
    if(e.shieldActive)box(c,ice,-27,-45,54*e.shieldHealth/e.maxShieldHealth,2);
  }
  c.restore();
}
export function jackieFlyby(c,t){
  c.save();c.translate(0,-20+6*Math.sin(t*.04));c.scale(1.62,1.62);
  c.rotate(.16*Math.cos(t*.025));
  carrier(c,{},t);c.restore();
  for(const side of [-1,1]){
    c.save();c.translate(111*side,87+Math.sin(t*.045)*9);
    c.rotate(-.28*side);cruiser(c,{},t);c.restore();
  }
  c.save();c.translate(42*Math.cos(t*.04),82);c.scale(1.35,1.35);tooth(c,t);c.restore();
}

const colours=['#ff5081','#6bffef','#f8cb53'];
export function prismEffects(c,b){
  const {tick:t,beacons,prism:p}=b;
  c.save();
  if(b.crash)crash(c,b.crash,t);
  for(const q of b.cruisers)if(q.health>0&&q.cover&&q.shieldActive&&b.carrier.health>0){
    line(c,'#72e9ff57',3,q.x,q.y,b.carrier.x,b.carrier.y);
  }
  for(const q of b.chaff){
    if(!q.left)continue;
    const flash=q.flash>s.frameCount;
    if(q.smoke){
      const r=q.r;
      for(let i=0;i<17;i++){
        const a=i*2.4+t*.012,d=r*Math.sqrt(i/17)*.72;
        const x=q.x+d*Math.cos(a),y=q.y+d*Math.sin(a);
        dot(c,i%3?'#b5cfe452':'#7067858a',x,y,r*.5);
        dot(c,flash?'#ffe9c383':'#27304577',x,y+4,r*.42);
      }
      continue;
    }
    dot(c,flash?'#ffeebb80':'#bda0ff23',q.x,q.y,q.r);
    for(let i=0;i<25;i++){
      const a=i*4.5+t*.037,r=q.r*(.5+.48*Math.sin(i*73+t*.035));
      const x=q.x+r*Math.cos(a),y=q.y+r*Math.sin(a);
      line(c,i%4?'#fff3d7':'#d68bff',1.6,x,y,x+3*Math.cos(a),y+5*Math.sin(a));
    }
  }
  if(p){
    const fire=p.age>=52;
    for(const [i,[a,q]] of p.beams.entries()){
      const col=colours[i%3];
      if(fire){
        line(c,col+'58',22,a.x,a.y,q.x,q.y);
        line(c,col,11,a.x,a.y,q.x,q.y);
        line(c,white,4,a.x,a.y,q.x,q.y);
      }else{
        // Travelling sparks mark the charging paths without blocking shots.
        const dx=q.x-a.x,dy=q.y-a.y,len=Math.hypot(dx,dy);
        const gap=len/Math.max(1,Math.round(len/53));
        for(let j=(t*3)%gap;j<len;j+=gap){
          dot(c,col,a.x+dx*j/len,a.y+dy*j/len,1.1+p.age/37);
        }
      }
    }
  }
  beacons.forEach((q,i)=>{
    const col=colours[i];
    const radius=12+4*Math.sin(.14*(t-q.born));
    c.save();c.translate(q.x,q.y);c.rotate(.05*t);
    ring(c,0,0,radius,col,2);
    shape(c,ink,0,-13,11,8,-11,8);shape(c,col,0,-10,8,6,-8,6);dot(c,white,0,0,3);
    c.restore();
  });
  c.restore();
}
export function carrierStatus(c,w,b){
  if((b.tick<118&&!b.crash)||s.run.clearAt)return;
  c.save();c.translate(w/2,86);c.textAlign='center';c.font='bold 12px monospace';
  c.globalAlpha=calculateRegionTransparency(w/2-155,86,310,32);
  box(c,'#060d20ee',-155,0,310,32);
  const ship=b.wreck||b.carrier;
  const name=b.wreck?'JACKIE II':b.crash?'IMPACT':'JACKIE';
  for(const [x,nameTag,e,col] of [[-98,name,ship,b.wreck?'#ff7651':gold],[98,'TOOTH',b.tooth,violet]]){
    c.fillStyle=e.health>0?col:steel;c.fillText(nameTag,x,13);
    box(c,slate,x-49,20,98,4);box(c,col,x-49,20,98*Math.max(0,e.health/e.maxHealth),4);
  }
  c.fillStyle=white;c.fillText(b.prism?'PRISM':routeName(b),0,13,87);
  if(b.beacons.length)for(let i=0;i<3;i++)box(c,i<b.beacons.length?colours[i]:steel,(i-1)*23-9,20,18,4);
  else for(let i=0;i<5;i++)box(c,i<b.wing.length?ice:steel,(i-2)*15-6,20,12,4);
  c.restore();
}
