import {jammed,lost,lockTarget} from './subterfuge.js';
// Patrols share the regular flight timeline, never the mid-boss squad state.
import * as s from './state.js';
import {steer,flock} from './boids.js';
import {shape} from './drawing/ronin.js';
import {ring} from './drawing/armada.js';

const roles=[
  {type:'bastion',color:'#ffb14c',label:'BALLISTIC RESIST',resist:'ballistic'},
  {type:'prism',color:'#50faff',label:'ENERGY RESIST',resist:'energy'},
  {type:'breaker',color:'#ff6659',label:'SHIELD BREAK'},
  {type:'weaver',color:'#b8ff58',label:'CROSS FIRE'},
  {type:'shrike',color:'#ff7fd7',label:'DRONE HUNTERS'},
  {type:'surge',color:'#ac90ff',label:'EMP'}
];
const tau=Math.PI*2;
const bearing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const clamp=(x,limit)=>Math.max(22,Math.min(limit-22,x));

export function deployPatrol(lead,group,stage){
  const {flight,escorts,rewards}=group;
  const focus=(flight+stage*2)%roles.length;
  lead.captain=true;
  lead.size=lead.type==='reflector'?44:38;
  lead.health=lead.maxHealth=Math.round(lead.health*(lead.type==='reflector'?1:1.45));
  lead.patrol={focus,born:s.frameCount};
  const {a,b,bend}=lead.entry;
  const width=s.canvas.width,height=s.canvas.height;
  for(let i=0;i<escorts;i++){
    // The first two flights introduce one defence each. Later wings mix
    // specialists, with only one EMP emitter per formation.
    let role=i%2===0||(!stage&&flight<2)?focus:(focus+1+(i>>1))%roles.length;
    if(role===5&&i!==0)role=(i+stage)%5;
    const spec=roles[role],angle=tau*i/escorts;
    const dx=78*Math.cos(angle),dy=59*Math.sin(angle);
    const start={x:a.x+(a.y<0?dx:Math.sign(a.x)*i*7),y:a.y+(a.y<0?-i*7:dy)};
    const end={x:clamp(b.x+dx,width),y:clamp(b.y+dy,height)};
    const health=10+2*stage;
    s.pushEnemy({...start,type:spec.type,escort:true,team:lead,index:i,role,angle,
      entry:{a:start,b:end,bend,age:0,across:false},heading:bearing(start,end),
      size:22,health,maxHealth:health,resist:spec.resist,level:1,
      // Replace the former wingmen's drops without multiplying shop income.
      paid:i>=rewards-1,next:30+i*19});
  }
}

function fire(e,linked){
  const k=s.run.kit;
  let target=lockTarget(e);
  if(linked&&e.type==='shrike'&&k?.id===4&&s.goldStar.alive&&s.run.empUntil<=s.frameCount){
    let best=Infinity;
    for(const d of k.fleet)if(d.health>0&&!d.stowed){
      const dist=Math.hypot(e.x-d.x,e.y-d.y);
      if(dist<best){best=dist;target=d;}
    }
  }
  const special=linked?e.type:null;
  // Lead a strafe or a flying drone once. Changing course beats the prediction.
  const lead=special==='weaver'?16:special==='shrike'?10:0;
  const vx=target.vx??target.flockX??0,vy=target.vy??target.flockY??0;
  const a=Math.atan2(target.y+lead*vy-e.y,target.x+lead*vx-e.x);
  const speed=special==='surge'?3.1:special==='shrike'?6:4;
  const shots=special==='weaver'?[-.27,0,.27]:[0];
  // A single fan may only damage the pilot once.
  const hits=shots.length>1?new Set():undefined;
  for(const offset of shots){
    s.pushLightning({x:e.x,y:e.y,dx:speed*Math.cos(a+offset),dy:speed*Math.sin(a+offset),
      damage:linked?6:4,size:7,hits,bondColor:linked?roles[e.role].color:'#a2afbf',
      surge:special==='surge',breaker:special==='breaker'});
  }
}

export function updatePatrols(){
  const wing=[];
  for(const e of s.enemies){
    if(!e.escort||e.health<=0||e.entry||jammed(e))continue;
    const lead=e.team,linked=lead.health>0&&s.enemies.includes(lead);
    const age=s.frameCount-lead.patrol.born;
    if(!linked&&!e.broken){
      e.broken=true;e.resist=null;e.next=78+e.index*11;
      e.flockX=4*Math.cos(e.angle);e.flockY=4*Math.sin(e.angle);
    }
    const blind=lost(e),player=blind?{x:s.canvas.width/2,y:s.canvas.height/2}:lockTarget(e);
    const origin=linked?lead:player;
    const turn=lead.serial%2?1:-1;
    const angle=e.angle+turn*age*(linked?.018:.007);
    let x,y;
    if(linked&&lead.type==='triangle'){
      // Swept wings open a central lane for the leader's gun.
      const row=1+(e.index>>1),side=e.index%2?1:-1;
      x=lead.x+side*(40+29*row);
      y=lead.y+row*23+22*Math.sin(age*.035+row);
    }else{
      const radius=!linked?195:lead.rush?126:lead.type==='reflector'?106:78;
      x=origin.x+radius*Math.cos(angle);y=origin.y+radius*.84*Math.sin(angle);
    }
    const slow=e.slowTimer>0?1-(e.slowedBy||0):1;
    if(e.slowTimer>0)e.slowTimer--;
    steer(e,x,y,(linked?lead.rush?5.6:3.7:2.1)*slow,linked?lead:null);
    e.heading=bearing(e,player);
    wing.push(e);
    if(!blind&&--e.next<=0&&Math.hypot(e.x-player.x,e.y-player.y)>75){
      fire(e,linked);
      e.next=linked?220+e.index*3:285;
    }
  }
  if(wing.length)flock(wing,s.canvas,34);
}

export function drawEscort(c,e){
  const color=e.broken?'#96a8b8':roles[e.role].color;
  const ink='#081124',lit=e.next<16||s.frameCount<e.resistFlash?'white':color;
  c.save();c.translate(e.x,e.y);c.rotate(e.heading-Math.PI/2);
  shape(c,ink,-7,-9,7,-9,9,4,0,13,-9,4);
  shape(c,color,-3,-7,0,-12,3,-7,0,-4);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    switch(e.type){
      case 'bastion': c.fillStyle=color;c.fillRect(3,-6,8,13);c.fillStyle=ink;c.fillRect(5,-4,4,7);break;
      case 'prism': shape(c,color,2,0,9,-12,11,1,4,8);break;
      case 'breaker': shape(c,color,2,-4,11,-7,6,13,3,7);break;
      case 'weaver': shape(c,color,2,1,15,-8,12,2,5,6);break;
      case 'shrike': shape(c,color,4,-4,10,-12,8,7,3,11);break;
      case 'surge': ring(c,7,0,5,color,2);break;
    }
    c.restore();
  }
  shape(c,lit,0,-5,3,1,0,9,-3,1);
  if(s.frameCount<e.resistFlash)ring(c,0,0,15,lit,2);
  if(!e.broken&&e.type==='surge'&&e.next<30)ring(c,0,0,12+e.next*.35,color,2);
  c.restore();
}

export function drawCaptain(c,e){
  const {focus,born}=e.patrol;
  const {color,label}=roles[focus];
  c.save();c.translate(e.x,e.y);
  c.fillStyle='#030b1f';c.fillRect(-24,29,48,6);
  c.fillStyle='#ffda74';c.fillRect(-23,30,46*e.health/e.maxHealth,4);
  if(!e.entry&&s.frameCount-born<152){
    const x=Math.max(65,Math.min(s.canvas.width-65,e.x))-e.x;
    const y=e.y>112?-99:98;
    c.fillStyle='#020c20ed';c.fillRect(x-64,y-13,128,17);
    c.fillStyle=color;c.font='bold 12px monospace';c.textAlign='center';
    c.fillText(label,x,y,122);
  }
  c.restore();
}

// Common region follows membership, independent of the individual role colours.
// Split distant wings so empty lanes between groups stay clear.
const flightColors=['#ffb14c','#69eaff','#ff7999','#baff80','#ca96ff','#ff9562'];
export function drawRegions(c){
  const groups=new Map();
  for(const units of [s.enemies,s.tanks,s.walkers,s.mechs])for(const e of units){
    if(!(e.health>0)||e.broken)continue;
    const drone=e.type==='satellite-drone';
    const lead=e.escort?e.team:e;
    if(e.escort&&(!(lead.health>0)||!s.enemies.includes(lead)))continue;
    const key=drone?~e.team:lead.formation;
    if(key==null)continue;
    let group=groups.get(key);
    if(!group){
      const color=lead.patrol?roles[lead.patrol.focus].color:flightColors[Math.abs(key)%flightColors.length];
      groups.set(key,group={color,ships:[]});
    }
    group.ships.push(e);
  }
  for(const {ships,color} of groups.values()){
    while(ships.length>1){
      const wing=[ships.pop()];
      for(const a of wing)for(let j=ships.length-1;j>=0;j--){
        const b=ships[j];
        if((a.x-b.x)**2+(a.y-b.y)**2<205**2)wing.push(ships.splice(j,1)[0]);
      }
      if(wing.length>1)outline(c,wing,color);
    }
  }
}

function outline(c,wing,color){
  // Rounded convex hull, including the two-ship capsule case.
  wing.sort((a,b)=>a.x-b.x||a.y-b.y);
  function half(points){
    const edge=[];
    for(const p of points){
      while(edge.length>1){
        const a=edge[edge.length-2],b=edge[edge.length-1];
        if((b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x))break;
        edge.pop();
      }
      edge.push(p);
    }
    edge.pop();return edge;
  }
  const hull=half(wing).concat(half(wing.reverse()));
  const n=hull.length;
  if(hull[0].x===hull[1].x&&hull[0].y===hull[1].y)return;
  c.save();c.beginPath();
  let normal=bearing(hull[n-1],hull[0])-Math.PI/2;
  for(let i=0;i<n;i++){
    const p=hull[i],next=bearing(p,hull[(i+1)%n])-Math.PI/2;
    c.arc(p.x,p.y,31,normal,next);
    normal=next;
  }
  c.closePath();c.fillStyle=color+'13';c.fill();
  c.strokeStyle=color+'85';c.lineWidth=1.6;c.stroke();c.restore();
}
