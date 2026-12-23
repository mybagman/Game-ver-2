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
  const stage=e.stage||1;
  e.heading=aim(e);
  if(type==='gauntlet'){
    const phase=t%219;
    if(phase<65){
      e.x+=(w*(.5+.32*Math.cos(t*.018))-e.x)*.05;e.y+=(h*.26-e.y)*.04;
      if(phase===30)for(let j=-stage;j<=stage;j++)round(e,aim(e)+j*.27,4,11);
    }
    if(phase===65){
      e.lock=aim(e);e.travel=Math.hypot(s.player.x-e.x,s.player.y-e.y)+95;sfx('alarm');
    }
    e.telegraph=phase>=65&&phase<118;
    e.braking=phase>=149;
    if(e.telegraph)e.heading=e.lock;
    if(phase>=118&&phase<149){
      e.heading=e.lock;e.x+=Math.cos(e.lock)*e.travel/31;e.y+=Math.sin(e.lock)*e.travel/31;
      if(stage>=2&&phase%10===0){
        for(const side of [-1,1])round(e,e.lock+side*Math.PI/2,3.5,10);
      }
      if(Math.hypot(e.x-s.player.x,e.y-s.player.y)<53&&!e.hit){hurt(32);e.hit=true;}
    }else e.hit=false;
    if(stage===3&&phase===150)for(let j=0;j<10;j++)round(e,e.lock+j*tau/10,3,11);
  }else if(type==='prism'){
    const cycle=Math.floor(t/164),phase=t%164;
    const points=[0,1,2].map(j=>({x:w*(.21+.29*j+.06*Math.sin(t*.04)),y:h*(.3+.13*Math.cos(j*2+t*.033))}));
    const real=points.splice((cycle*2+1)%3,1)[0];
    Object.assign(e,real);
    e.echoes=phase<131?points:[];
    if(phase===0)sfx('comms');
    if(phase===36||phase===95||stage===3&&phase===126){
      for(const a of [e,...e.echoes]){
        round(a,aim(a),4,12);
        if(stage>=2&&a!==e)round(a,aim(a)+(a.x<e.x?.23:-.23),4,10);
      }
      for(const off of [-.23,.23])round(e,aim(e)+off,4,12);
    }
  }else{
    e.x=w*(.5+.18*Math.sin(t*.012));e.y=h*(.38+.09*Math.cos(t*.017));
    e.gap=Math.PI/2+Math.floor(t/86)*(.42+(stage-1)*.12);
    if(t%86===67||stage>=2&&t%86===81){
      for(let i=2;i<=22;i++)round(e,e.gap+i*tau/24,t%86===81?2.6:3+(stage-1)*.35,12);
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
  const span=Math.min(w*.52,420),y=h-112;
  text(c,(e.stage||1)+'/3   '+a.pilot+'  /  '+a.name.toUpperCase()+'   '+Math.ceil(e.health/e.maxHealth*100)+'%',w/2,y,a.color,span);
  c.fillStyle=a.color;c.fillRect((w-span)/2,y+5,span*e.health/e.maxHealth,3);
  text(c,e.shift?'SHIELD UP   /   DODGE THE MARKED LANES':e.braking?'OVERHEATED   /   FIRE NOW':a.hint,w/2,y+23,'#fff',span);
  c.restore();
}
export function mountBatteries(d){
  d.flagship=true;d.pilot='Iona Vale';d.wreck=[];
  d.batteries=[-1,1].map(side=>{
    const gun={type:'battery',side,size:56,x:0,y:0,health:360,maxHealth:360,fromBoss:true};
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
      const spread=d.batteries.length===1?4:2;
      for(let j=-spread;j<=spread;j++)round(g,g.lock+j*.19,4.5,13);
    }
    if(g.side===1 && [88,96,104,112].includes(step)){
      round(g,g.lock,7,16);
      if(d.batteries.length===1)round(g,g.lock+(step%16===0?.22:-.22),6,12);
    }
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
  text(c,'VESPER   '+(d.stage||1)+'/3    '+(d.batteries.length?'BREAK BOTH GUNS':'REACTOR  '+Math.ceil(100*d.health/d.maxHealth)+'%'),w/2,hudY(),color,Math.min(350,w*.6));
  c.restore();
}

// Main encounters have three acts. Keep the satellites and batteries
// independently breakable so opening the core remains a distinct objective.
export function armEncounter(){
  for(const e of [...s.enemies,...s.diamonds]){
    if(!['boss','mini-boss','mother-core','diamond','molten-diamond'].includes(e.type)||e.partType==='satellite'||e.stage)continue;
    const scale=e.ace?1.4:e.type==='mini-boss'?1.24:e.type==='diamond'?1.35:1.15;
    // Double Julius after rounding the normal mini-boss HP (322 to 644).
    e.maxHealth=e.health=Math.round(e.health*scale)*(e.leader&&e.page?.id===0?2:1);
    e.stage=1;e.counterTimer=0;
  }
}
const callSign=e=>e.page?.name||e.ace?.name||({'mini-boss':'Vanguard',boss:'Siege carrier','mother-core':'Mother Core',
  diamond:e.flagship?'Vesper':'Fleet Yard','molten-diamond':'Molten Core'})[e.type];
function rays(e){
  const half=e.stage===2?2:3;
  if(e.type==='mini-boss'||e.ace?.item==='prism'){
    return Array.from({length:2*half+1},(_,i)=>e.counterAngle+(i-half)*.27);
  }
  // Leave a gap near the original bearing, slightly offset from the pilot.
  const n=e.stage===2?14:20;
  return Array.from({length:n-3},(_,i)=>e.counterAngle+(i-1)*tau/n);
}
export function counterattack(e){
  if(!e.stage||e.health<=0||e.turret)return false;
  if(e.shift){
    if(!--e.shift){
      for(const angle of rays(e))round(e,angle,e.stage===3?4.6:3.8,13);
      sfx('cannon');e.flare=26;
    }
    return true;
  }
  if(e.flare>0)e.flare--;
  if(e.stage===1||e.leader||e.ace||e.type==='diamond')return false;
  // Late campaign bosses repeat a locked fan between their normal attacks.
  const interval=e.stage===3?148:205;
  const step=++e.counterTimer%interval;
  if(step===interval-44)e.salvoAngle=aim(e);
  if(step===0&&e.salvoAngle!=null){
    for(let j=-e.stage;j<=e.stage;j++)round(e,e.salvoAngle+j*.18,5,12);
    e.salvoAngle=null;
  }
  return false;
}
export function drawEncounter(c,e){
  if(!e.stage)return;
  if(e.turret){
    c.save();
    const w=s.canvas.width,span=Math.min(340,w*.45),y=hudY();
    text(c,(s.run.pair?.servos?.some(u=>u.health>0)?'BREAK BOTH ARMS   /   LOCKED   ':'KHARN   /   WARP CANNON   ')+Math.ceil(100*e.health/e.maxHealth)+'%',w/2,y,'#9ffcff',span);
    c.fillStyle='#080d23';c.fillRect((w-span)/2,y+6,span,7);
    c.fillStyle='#73fff7';c.fillRect((w-span)/2,y+6,span*e.health/e.maxHealth,7);c.restore();
    return;
  }
  const {width:w,height:h}=s.canvas,stage=e.stage;
  const ink=['','#8deafa','#ffc658','#ff674b'][stage];
  const radius=Math.min(129,(e.size||80)*.54+9);
  c.save();c.translate(e.x,e.y);
  for(let i=0;i<stage;i++){
    c.beginPath();const a=s.frameCount*.023+i*tau/stage;
    c.arc(0,0,radius,a,a+1.14);c.strokeStyle=ink;c.lineWidth=3;c.stroke();
  }
  if(e.flare){
    c.globalAlpha=e.flare/26;ring(c,0,0,radius+(26-e.flare)*6,ink,4);c.globalAlpha=1;
  }
  if(e.shift&&e.type!=='mini-boss'){
    // Speed lines at the edges leave the playable centre visible.
    c.save();c.translate(-e.x,-e.y);
    const length=Math.min(w*.21,4*(48-e.shift)+25);
    for(let i=0;i<24;i++){
      const side=i%2?1:-1;
      const y=(i*67+s.frameCount*3)%h;
      c.fillStyle=ink+'63';
      c.fillRect(side===1?0:w,y,side*length*(.3+(i%7)/10),i%5===0?3:1);
    }
    const span=Math.min(320,w*.44);
    const cx=e.x>w/2?w*.23:w*.77,cy=h*.52;
    c.fillStyle='#080820e6';c.fillRect(cx-span/2,cy-31,span,60);
    c.fillStyle=ink;c.fillRect(cx-span/2,cy-31,span,3);
    c.fillRect(cx-span/2,cy+27,span*e.shift/48,2);
    c.textAlign='center';c.font='italic 900 21px sans-serif';
    c.fillText(stage===2?'II   //   OVERDRIVE':'III   //   LAST STAND',cx,cy-4,span-10);
    c.font='bold 13px monospace';c.fillStyle='#fff';
    c.fillText(callSign(e).toUpperCase()+'   •   BREAK LOCK',cx,cy+17,span-12);
    c.restore();
  }
  if(e.shift||e.salvoAngle!=null){
    const angles=e.shift?rays(e):Array.from({length:2*stage+1},(_,i)=>e.salvoAngle+(i-stage)*.18);
    c.strokeStyle=ink;c.lineWidth=1.6;c.setLineDash([8,7]);
    for(const a of angles){
      c.beginPath();c.moveTo(0,0);c.lineTo(460*Math.cos(a),460*Math.sin(a));c.stroke();
    }
    c.setLineDash([]);
    if(e.shift){
      ring(c,0,0,radius+e.shift,ink,3);
      c.fillStyle=ink+'38';c.beginPath();c.arc(0,0,radius,0,tau);c.fill();
    }
  }
  c.restore();
  // These ships already have a dedicated health and phase readout.
  if(e.page?.id===1||e.ace||e.flagship||e.type==='molten-diamond'||e.type==='diamond')return;
  const span=Math.min(195,w*.33),x=Math.max(span/2,Math.min(w-span/2,e.x));
  const y=e.y-radius<134?Math.min(h-100,e.y+radius+22):e.y-radius-10;
  text(c,e.shift?'SHIELD  /  EVADE   '+stage+' OF 3':callSign(e).toUpperCase()+'   '+stage+' / 3',x,y,ink,span);
  c.fillStyle='#080d23';c.fillRect(x-span/2,y+6,span,5);
  for(let i=0;i<3;i++){
    const n=Math.min(1,Math.max(0,e.health/e.maxHealth*3-i));
    c.fillStyle=ink;c.fillRect(x-span/2+i*span/3,y+6,n*(span/3-2),4);
  }
}
