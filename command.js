import * as s from './state.js';
import {sfx} from './sound.js';
import {craft,carrier,ring} from './drawing/armada.js';

const captains={
  5:{pilot:'Rin Okada',item:'gauntlet',name:'Sun Gauntlet',color:'#ff8754',hp:540,hint:'Dodge the charge. Fire as she brakes.'},
  7:{pilot:'Asha Noor',item:'prism',name:'Echo Prism',color:'#db97ff',hp:610,hint:'Find the solid prism. Ignore the echoes.'},
  8:{pilot:'Tane Vale',item:'compass',name:'Tide Compass',color:'#64fbd9',hp:760,hint:'Follow the green gap through each salvo.'}
};
const tau=2*Math.PI;
const aim=e=>Math.atan2(s.player.y-e.y,s.player.x-e.x);
const round=(e,a,v,damage)=>s.pushLightning({x:e.x,y:e.y,dx:v*Math.cos(a),dy:v*Math.sin(a),size:8,damage});
export function spawnAce(index){
  const ace=captains[index];
  const e={type:'boss',x:s.canvas.width/2,y:s.canvas.height*.28,health:ace.hp,maxHealth:ace.hp,ace,size:78,t:0,echoes:[]};
  s.pushEnemy(e);e.pilot=ace.pilot;
  return e;
}
function constrain(n,max){const m=Math.min(48,max/2);return Math.max(m,Math.min(max-m,n));}
export function updateAce(e,hurt){
  const {width:w,height:h}=s.canvas,t=e.t++,type=e.ace.item;
  e.heading=aim(e);
  if(type==='gauntlet'){
    const phase=t%219;
    if(phase<65){
      e.x+=(w*(.5+.32*Math.cos(t*.018))-e.x)*.05;e.y+=(h*.26-e.y)*.04;
      if(phase===30)for(let j=-1;j<=1;j++)round(e,aim(e)+j*.32,4,11);
    }
    if(phase===65){
      e.lock=aim(e);e.travel=Math.hypot(s.player.x-e.x,s.player.y-e.y)+95;sfx('alarm');
    }
    e.telegraph=phase>=65&&phase<118;
    e.braking=phase>=149;
    if(e.telegraph)e.heading=e.lock;
    if(phase>=118&&phase<149){
      e.heading=e.lock;e.x+=Math.cos(e.lock)*e.travel/31;e.y+=Math.sin(e.lock)*e.travel/31;
      if(Math.hypot(e.x-s.player.x,e.y-s.player.y)<53&&!e.hit){hurt(32);e.hit=true;}
    }else e.hit=false;
  }else if(type==='prism'){
    const cycle=Math.floor(t/164),phase=t%164;
    const points=[0,1,2].map(j=>({x:w*(.21+.29*j+.06*Math.sin(t*.04)),y:h*(.3+.13*Math.cos(j*2+t*.033))}));
    const real=points.splice((cycle*2+1)%3,1)[0];
    Object.assign(e,real);
    e.echoes=phase<131?points:[];
    if(phase===0)sfx('comms');
    if(phase===36||phase===95){
      for(const a of [e,...e.echoes])round(a,aim(a),4,12);
      for(const off of [-.23,.23])round(e,aim(e)+off,4,12);
    }
  }else{
    e.x=w*(.5+.18*Math.sin(t*.012));e.y=h*(.38+.09*Math.cos(t*.017));
    e.gap=Math.PI/2+Math.floor(t/86)*.42;
    if(t%86===67){
      for(let i=2;i<=22;i++)round(e,e.gap+i*tau/24,3,12);
    }
  }
  e.x=constrain(e.x,w);e.y=constrain(e.y,h);
}
function text(c,word,x,y,color,width){
  c.font='bold 13px monospace';c.textAlign='center';c.fillStyle='#050919ea';c.fillRect(x-width/2,y-14,width,20);
  c.fillStyle=color;c.fillText(word,x,y,width-8);
}
export function drawAce(c,e){
  c.save();
  const {width:w,height:h}=s.canvas,a=e.ace;
  for(const pos of e.echoes){
    c.globalAlpha=.58;craft(c,{...e,...pos},e.t);
    ring(c,pos.x,pos.y,44,'#ba86ff');c.globalAlpha=1;
  }
  if(e.telegraph){
    c.save();c.translate(e.x,e.y);c.rotate(e.lock);
    c.fillStyle='#ff452538';c.fillRect(0,-32,e.travel,64);
    c.fillStyle='#ff975e';c.fillRect(0,-1,e.travel,2);c.restore();
  }
  if(a.item==='compass'){
    c.save();c.translate(e.x,e.y);c.rotate(e.gap);
    c.fillStyle='#58ffd334';c.beginPath();c.moveTo(0,0);c.arc(0,0,245,-.37,.37);c.fill();
    c.restore();
  }
  craft(c,e,e.t);ring(c,e.x,e.y,46,a.color,2);
  const span=Math.min(w*.52,420),y=h-88;
  text(c,a.pilot+'  /  '+a.name.toUpperCase()+'   '+Math.ceil(e.health/e.maxHealth*100)+'%',w/2,y,a.color,span);
  c.fillStyle=a.color;c.fillRect((w-span)/2,y+5,span*e.health/e.maxHealth,3);
  text(c,e.braking?'OVERHEATED   /   FIRE NOW':a.hint,w/2,y+23,'#fff',span);
  c.restore();
}
export function mountBatteries(d){
  d.flagship=true;d.pilot='Iona Vale';d.wreck=[];
  d.batteries=[-1,1].map(side=>{
    const gun={type:'battery',side,size:56,x:0,y:0,health:245,maxHealth:245,fromBoss:true};
    s.pushEnemy(gun);return gun;
  });
  position(d);
}
function position(d){
  const {width:w,height:h}=s.canvas;
  d.width=Math.min(w*.96,h*1.73);
  d.x=w*.5;d.y=h*.365;
  for(const g of d.batteries){
    g.x=d.x+g.side*.282*d.width;g.y=d.y+.029*d.width;
    g.size=Math.max(36,d.width*.069);
  }
}
export function batteriesActive(d){
  if(!d.flagship)return false;
  d.width=Math.min(s.canvas.width*.96,s.canvas.height*1.73);
  if(!d.batteries.length)return false;
  position(d);
  d.batteries=d.batteries.filter(g=>{
    if(g.health>0&&s.enemies.includes(g))return true;
    d.wreck.push(g.side);sfx('blast');return false;
  });
  if(!d.batteries.length){d.phase=null;return false;}
  d.phase='batteries';d.clock=(d.clock||0)+1;
  for(const g of d.batteries){
    const step=(d.clock+(g.side===1?51:0))%118;
    if(step===70)g.lock=aim(g);
    g.charging=step>=70&&step<112;
    if(g.side===-1 && step===112){
      for(let j=-2;j<=2;j++)round(g,g.lock+j*.19,4.5,13);
    }
    if(g.side===1 && [88,96,104,112].includes(step))round(g,g.lock,7,16);
  }
  return true;
}
function hudY(){return s.canvas.height-82;}
export function drawFlagship(c,d){
  const w=s.canvas.width;
  c.save();carrier(c,d.x,d.y,d.width,s.frameCount,d.wreck);
  for(const g of d.batteries){
    if(g.charging){
      c.save();c.translate(g.x,g.y);c.rotate(g.lock);c.fillStyle='#ff76566b';c.fillRect(0,-2,w,4);c.restore();
    }
    ring(c,g.x,g.y,g.size/2+4,'#ffe667',3);
    text(c,(g.side===1?'BURST ':'FAN ')+Math.ceil(g.health/g.maxHealth*100)+'%',g.x,g.y+g.size*.6+16,'#fff599',90);
  }
  const color=d.vulnerable?'#ff6645':'#8ef6ff';
  ring(c,d.x,d.y,33,color,4);
  if(!d.vulnerable){c.fillStyle='#30daed44';c.beginPath();c.arc(d.x,d.y,32,0,tau);c.fill();}
  text(c,'HOLLOW   /   VESPER     '+(d.batteries.length?'BREAK BOTH GUNS':'REACTOR  '+Math.ceil(100*d.health/d.maxHealth)+'%'),w/2,hudY(),color,Math.min(350,w*.6));
  c.restore();
}
