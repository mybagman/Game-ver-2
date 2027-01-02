import * as s from '../state.js';
import {shape} from './ronin.js';
import {bays} from '../owen.js';

const ink='#050c20',slate='#263753',blue='#516985',white='#dae8eb',red='#d94039',gold='#ffc754',ice='#7effff';
const tau=2*Math.PI;
function box(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function oval(c,color,x,y,r,v=r){
  c.beginPath();c.ellipse(x,y,r,v,0,0,tau);c.fillStyle=color;c.fill();
}
function lights(c,x,y,n,col){
  for(let j=0;j<n;j++)box(c,j%4===3?blue:col,x+j*7,y,5,3);
}

// All coordinates are measured from the HQ deck, including the two
// vehicle exits. The deck can be cached independently of the live weapons.
export function commandDeck(c,b,m,origin,w){
  const k=w/1000,cmd=b.command;
  function block(x,d,z,u,v,h,paint){
    m.block(c,origin+x*k,d*k,z*k,u*k,v*k,h*k,paint);
  }
  c.save();m.top(c,origin,0,0);c.scale(k,k);
  shape(c,'#08112add',-442,-189,-352,-284,463,-284,632,-12,632,588,454,709,-253,709,-442,503);
  shape(c,blue,-458,-209,-359,-268,469,-268,581,-132,581,553,436,634,-350,634,-458,526);
  for(let i=0;i<10;i++)for(let j=0;j<8;j++){
    box(c,(i+j)%3?'#3c506b':'#435976',-393+94*i,-218+101*j,91,98);
    box(c,slate,-383+94*i,-211+101*j,9,17);
  }
  for(const [x,d] of bays){
    c.save();c.translate(x,d);c.rotate(d>50?Math.PI:Math.PI*1.5);
    box(c,ink,0,-63,861,126);box(c,slate,0,-48,861,96);
    for(let j=0;j<18;j++){
      box(c,white,49*j,-51,31,4);box(c,white,49*j,47,31,4);
      box(c,gold,49*j,-4,19,8);
    }
    c.restore();
  }
  c.restore();
  block(31,62,0,297,298,49,[blue,slate,ink]);
  block(40,70,49,277,281,19,[white,red,red]);
  block(47,76,68,265,265,18,[blue,slate,ink]);
  for(const post of cmd.posts.slice(1)){
    if(post.roof)continue;
    const a=post.type==='mega'?89:56;
    block(post.u-a,post.d-a,0,2*a,2*a,post.z-10,[blue,slate,ink]);
    block(post.u-a+6,post.d-a+6,post.z-10,2*a-12,2*a-12,7,[white,red,slate]);
    c.save();m.top(c,origin+post.u*k,post.d*k,post.z*k);
    oval(c,ink,0,0,(a-7)*k);oval(c,blue,0,0,(a-15)*k);
    c.restore();
  }
  for(const [x,d] of bays){
    block(x-52,d-30,0,104,60,24,[ink,slate,ink]);
    c.save();m.top(c,origin+x*k,d*k,25*k);c.scale(k,k);
    box(c,ink,-51,-28,102,56);
    for(let i=-4;i<=4;i++)box(c,gold,i*11-4,-24,6,7);
    c.restore();
  }
}
function centre(c){
  // Stepped command island and forward observation windows.
  for(let i=0;i<3;i++){
    const r=78-i*13,y=18-i*19;
    shape(c,ink,-r,y,0,y-r*.57,r,y,r,y+15,0,y+r*.57+15,-r,y+15);
    shape(c,blue,-r+3,y,0,y-r*.57+3,r-3,y,0,y+r*.57-3);
    shape(c,i===1?red:slate,-r+3,y+4,0,y+r*.57+2,0,y+r*.57+11,-r+3,y+13);
    for(let j=0;j<7;j++){
      const x=7+j*(r-10)/7;
      for(const side of [-1,1])box(c,i===1?gold:ice,side*x-2,y+(r-x)*.57+5,4,3);
    }
  }
  for(const side of [-1,1]){
    const x=side*30;
    box(c,ink,x-2,-66,5,42);box(c,white,x-1,-63,1,36);
    oval(c,s.frameCount%60<36?gold:red,x,-66,3);
  }
  oval(c,ink,0,-27,25,16);oval(c,red,0,-27,21,12);
  c.font='900 14px monospace';c.textAlign='center';c.fillStyle=white;c.fillText('06',0,-23);
}
function driver(c,e,t){
  const q=e.charge/55||0;
  oval(c,ink,0,4,44,32);oval(c,blue,0,1,39,28);oval(c,slate,0,-1,32,24);
  c.rotate(e.heading);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    shape(c,ink,-34,0,-26,21,11,23,29,14,72,13,78,5,78,0);
    shape(c,white,-31,2,-23,17,9,18,25,12,68,11,72,6,72,2);
    box(c,blue,10,2,55,6);box(c,red,-22,10,27,6);
    for(let i=0;i<6;i++)box(c,i<q*6||e.beam?gold:ink,21+i*7,2,4,10);
    box(c,ink,63,1,11,14);box(c,red,67,1,4,14);
    c.restore();
  }
  box(c,ink,0,-3,74,6);box(c,q||e.beam?white:ice,0,-1.5,73,3);
  oval(c,ink,-9,0,16);oval(c,red,-9,0,12);oval(c,white,-9,0,7);
  if(q){
    const r=5+20*q;
    oval(c,'#ff764e61',71,0,r*1.58);oval(c,gold,71,0,r);oval(c,white,71,0,r*.7);
    for(let i=0;i<14;i++){
      const a=t*.12+i*2.4,d=r+((i*31-t*3)%36+36)%36;
      oval(c,gold,71+d*Math.cos(a),d*Math.sin(a),1.6);
    }
  }
}
export function post(c,e,hud,t){
  c.save();c.scale(e.scale,e.scale);
  if(e.roof){
    const lift=37*e.rise;
    oval(c,ink,0,lift,37,20);oval(c,gold,0,lift,31,15);oval(c,ink,0,lift,27,12);
    for(let i=0;i<lift;i+=7){
      box(c,ink,-20,lift-i-6,40,6);box(c,blue,-16,lift-i-6,32,4);
      box(c,ice,8,lift-i-6,4,4);
    }
    const open=.3+.7*e.rise;
    c.scale(open,open);
  }
  if(e.type==='mega')driver(c,e,t);
  else if(e.type==='hq')centre(c);
  else{
    oval(c,ink,0,0,29,21);oval(c,blue,0,-3,25,18);
    c.rotate(e.heading);
    if(e.type==='cannon'){
      for(const y of [-7,7]){
        box(c,ink,-11,y-5,51,10);box(c,white,0,y-3,37,6);box(c,red,29,y-3,5,6);
        if(e.flash>t)oval(c,gold,40,y,7);
      }
      oval(c,ink,-5,0,15);oval(c,red,-5,0,11);oval(c,white,-5,0,6);
    }else{
      box(c,ink,-16,-22,34,44);
      for(let j=-1;j<=1;j++){
        box(c,red,-14,13*j-5,27,10);
        box(c,white,-10,13*j-3,22,6);
        shape(c,gold,12,13*j-5,23,13*j,12,13*j+5);
      }
    }
  }
  c.restore();
  if(hud&&e.health>0){
    const hq=e.type==='hq',big=e.type==='mega',w=hq?112:big?66:36;
    const y=-(hq?78:big?43:32)*e.scale;
    box(c,ink,-w/2-2,y-2,w+4,8);box(c,e.boss?gold:'#ff7457',-w/2,y,w*e.health/e.maxHealth,4);
    if(hq){
      box(c,ink,-38,y-18,76,17);
      c.textAlign='center';c.fillStyle=white;c.font='900 12px monospace';c.fillText('OWEN',0,y-5);
    }
  }
}
export function commandLights(c,b,m,origin,w,inbound){
  const k=w/1000;
  for(const [i,[x,d,z]] of bays.entries()){
    c.save();m.top(c,origin+x*k,d*k,(z+10)*k);c.scale(k,k);
    const lit=b.age<b.command.doors[i];
    box(c,lit?'#47e8ff88':slate,-43,-14,86,33);
    lights(c,-35,11,10,lit?white:gold);c.restore();
  }
  for(const e of b.command.posts){
    if(!inbound&&e.health>0)continue;
    c.save();c.translate(...m.xy(origin+e.u*k,e.d*k,e.z*k));
    if(inbound)post(c,{...e,scale:m.k*k/.67},false,s.frameCount);
    else{
      const t=s.frameCount;
      c.scale(k*m.k/.67,k*m.k/.67);
      const r=e.type==='hq'?61:e.type==='mega'?36:21;
      oval(c,ink,0,0,r,.63*r);
      for(let i=0;i<7;i++){
        const a=(t+i*37)%76;
        c.globalAlpha=1-a/76;
        oval(c,a<24?'#ff7c37':'#192034',r*.51*Math.sin(i*13)-a*.22,-a*.81,r*.13+a*.14);
      }
    }
    c.restore();
  }
}
export function beams(c,cmd){
  for(const e of cmd.guns){
    const r=e.beam;
    if(!r||e.health<=0)continue;
    c.save();c.translate(r.x,r.y);c.rotate(Math.atan2(r.dy,r.dx));
    const d=r.radius;
    for(const [scale,colour] of [[2.1,'#ff343438'],[1.47,'#ff550794'],[1,'#ff982d'],[.77,'#ffe161'],[.53,'#fffceb']]){
      const h=d*scale;
      box(c,colour,0,-h,r.length,2*h);
    }
    for(let i=0;i<24;i++){
      const x=(i*71+23*r.age)%r.length,y=(i%2?-1:1)*d*(1.03+.58*Math.cos(i+23*r.age));
      shape(c,white,x,y,x+15,y-1,x+65,y,x+10,y+1);
    }
    for(let i=0;i<6;i++){
      const x=(i*157+r.age*31)%r.length;
      c.beginPath();c.ellipse(x,0,7,d*1.54,0,0,tau);c.strokeStyle='#fff2c293';c.lineWidth=2;c.stroke();
    }
    oval(c,gold,0,0,d*1.74);oval(c,white,0,0,d*1.24);c.restore();
  }
}
