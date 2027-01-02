import {ambushPlan} from './fireline.js';
import * as s from '../state.js';
import {sfx,dialogue} from '../sound.js';
import {shape,mask} from './ronin.js';
import {drawPlayer8Bit} from './player.js';
import {scroll} from './scroll.js';
import {ring} from './armada.js';

const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
const tau=2*Math.PI;
function origin(id){
  if(id>=24||[2,4,5,8].includes(id))return 'rock';
  if([1,6,13,16,20].includes(id))return 'base';
  if([3,9,14,17,22].includes(id))return 'carrier';
  return 'orbit';
}
export function prepareArrival(id){
  const {width:w,height:h}=s.canvas;
  const side=id===6||id>=11;
  Object.assign(s.player,{x:w*(side ? .21 : .5),y:h*(side ? .5 : .68),rotation:side?0:-Math.PI/2});
  Object.assign(s.goldStar,{x:w*(side ? .17 : .39),y:h*(side ? .34 : .71)});
  s.run.arrival={tick:0,origin:origin(id)};
}
function dock(c,type,t){
  const box=(ink,x,y,w,h)=>{c.fillStyle=ink;c.fillRect(x,y,w,h);};
  const p=(...v)=>shape(c,...v);
  const ink='#080f25',steel='#384769',rim='#8d9eb1',ice='#83fafa',amber='#ffc65d';
  if(type==='rock'){
    for(let j=0;j<17;j++){
      const a=j*tau/17,b=(j+1)*tau/17;
      const r=224+Math.sin(j*23)*45,q=224+Math.sin((j+1)*23)*45;
      const x=Math.cos(a)*r,y=Math.sin(a)*r,u=Math.cos(b)*q,v=Math.sin(b)*q;
      p(j<9?'#24172a':'#67505b',0,0,x,y,u,v);
      p(j<9?'#443043':'#9d786b',x,y,u,v,u*.76,v*.74);
      p('#392434',u,v,u*.57,v*.62,x*.71,y*.74);
      if(j%3===1)p('#fc895b',x*.57,y*.59,x*.86,y*.86,x*.67+5,y*.69);
    }
  }else if(type==='base'){
    for(const radius of [135,172]){
      ring(c,0,0,radius,ink,30);ring(c,0,0,radius,steel,21);
      ring(c,0,0,radius+7,rim,3);
    }
    c.save();c.rotate(t*.004);
    for(let j=0;j<16;j++){
      c.rotate(tau/16);
      box(ink,-12,69,24,129);box(steel,-9,76,18,116);
      box(j%4?ice:amber,-6,185,12,5);
      if(j%4===0){box(ink,-24,126,48,54);box(rim,-18,130,36,39);box(steel,-18,136,36,29);}
    }
    c.restore();
  }
  if(type!=='rock')for(const d of [-1,1]){
    c.save();c.scale(d,1);
    const l=type==='carrier'?453:320;
    p(ink,-2,-112,92,-112,l-91,-14,l,-41,l-23,108,155,160,0,134);
    p(steel,19,-99,87,-103,l-100,0,l-15,-25,l-39,38,160,80,42,92);
    p(rim,58,-103,87,-103,l-95,0,l-124,1);
    p('#a74039',101,-81,281,-12,226,-15,94,-47);
    p('#1e2941',124,31,l-50,10,l-82,97,134,124);
    for(let j=0;j<7;j++){
      const x=112+j*(l-190)/7;
      box(ink,x,44,22,14);box(j%3?ice:amber,x+3,48,15,3);
      box(steel,x,72,22,22);box(rim,x,72,22,3);
    }
    if(type==='carrier'){
      p(ink,197,-63,234,-164,252,-91,317,-54,322,123,217,152);
      p(steel,212,-49,233,-134,239,-85,301,-51,310,35,229,59);
      for(let i=0;i<3;i++){box('#1679b4',230+i*23,109,15,96);box(ice,234+i*23,109,7,73);}
    }
    c.restore();
  }
  // Retracting armoured shutters, chevrons and a recessed launch aperture.
  for(let j=0;j<3;j++){
    c.beginPath();
    for(let i=0;i<8;i++){const a=(i+.5)*tau/8,r=115-j*12;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
    c.closePath();c.fillStyle=[ink,rim,'#020712'][j];c.fill();
  }
  for(const d of [-1,1]){
    c.save();c.scale(d,1);c.translate(76*ease(t/36),0);
    p(steel,0,-80,33,-80,81,-32,81,32,33,80,0,80);
    box(ink,10,-55,14,110);box(amber,14,-50,5,99);
    for(let i=0;i<5;i++)box(ink,32,-28+12*i,31,6);
    c.restore();
  }
}
export function arrival(c,w,h,zoom){
  const r=s.run,a=r.arrival,t=a.tick++,k=Math.min(w/960,h/540);
  const u=ease((t-30)/63),settle=ease((t-86)/55),side=s.wave===6||s.wave>=11;
  if(t===1)sfx('switch');
  if(t===34)sfx('launch');
  if(t===76)sfx('boost');
  c.save();scroll(c,w,h,s.wave,t-142,0);
  c.translate(w/2,h/2);c.scale(k,k);
  const cx=side?-170:0,cy=side?0:88;
  if(a.origin!=='orbit'){
    c.save();c.translate(cx-(side?840*u*u:0),cy+(side?0:580*u*u));
    c.rotate((side?Math.PI/2:0)+.05*Math.sin(t*.04));
    const z=1.15-.5*u;c.scale(z,z);dock(c,a.origin,t);c.restore();
  }
  if(t>=31){
    const x=mix(cx+(a.origin==='orbit'?-610*(1-u):0)+Math.sin(u*Math.PI)*141,(s.player.x-w/2)/k,settle);
    const y=mix(cy-148*u,(s.player.y-h/2)/k,settle);
    const size=mix(.25+4.6*u,zoom/k,settle);
    const turn=mix(-Math.PI/2+.65*Math.cos(u*Math.PI),s.player.rotation,settle);
    const pulse=Math.sin(u*Math.PI);
    for(let i=0;i<45;i++){
      const angle=i*2.4,radius=100+(t*13+i*87)%525;
      c.save();c.rotate(angle);c.globalAlpha=pulse*.65;
      c.fillStyle=i%2?'#82eaff':'#fff7bf';c.fillRect(radius,0,90*pulse,2);c.restore();
    }
    c.save();c.translate(x,y);c.rotate(turn+Math.PI/2);c.scale(size,size);
    if(t<140)for(const d of [-1,1]){
      shape(c,'#39a6ff99',d*4-4,10,d*4+4,10,d*4,19+65*pulse);
      shape(c,'#afffff',d*4-2,11,d*4+2,11,d*4,15+40*pulse);
    }
    c.restore();
    c.save();c.translate(x,y);c.scale(size,size);
    drawPlayer8Bit(c,{...s.player,x:0,y:0,rotation:turn},1);c.restore();
    const b=u*tau*1.3;
    const mx=mix(x+(22+132*u)*Math.cos(b),(s.goldStar.x-w/2)/k,settle);
    const my=mix(y+(25+59*u)*Math.sin(b),(s.goldStar.y-h/2)/k,settle);
    if(s.goldStar.alive)mask(c,mx,my,mix(15+95*u,s.goldStar.size/k,settle),true);
  }
  c.restore();
  if(s.wave===6)ambushPlan(c,w,h,t);
  if(t>=141){
    r.arrival=null;
    if(r.chapter.id>=3&&r.chapter.id<=5)dialogue('GLITCH',r.chapter.opening,r.chapter.id>3);
    if(r.visitor)dialogue(r.chapter.name,r.radio.split('   /   ')[1]);
  }
}
