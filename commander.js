import * as s from './state.js';
import {steer,flock,recall,drawRecall} from './boids.js';
import {sfx} from './sound.js';

// The second slot can specialise the first, but never opens a third slot.
const roles=[
  ['Attack','Fire staggered bursts at nearby enemies.','#ffb449',
    ['Burst power','+2 damage per round.'],['Rapid cycling','Fire more frequently.']],
  ['Shield','Project a barrier that intercepts incoming fire.','#5ae2ff',
    ['Wide screen','Extend each shield by 6 pixels.'],['Quick charge','Recharge shields 10 frames faster.']],
  ['Repair','Mend damaged drones and your ship.','#66ffc0',
    ['Repair tools','Restore 2 more HP per pulse.'],['Fast service','Shorten time between repairs.']],
  ['Siege','Attack specialist • Guided explosive missiles.','#ff715c',
    ['Warheads','+5 damage per missile.'],['Missile racks','Reduce missile reload time.']],
  ['Bulwark','Shield specialist • Deploy a multi-hit barrier.','#9fafff',
    ['Layered barrier','Absorb one more shot per charge.'],['Barrier cells','Shorten barrier recharge time.']],
  ['Restoration','Repair specialist • Heal the whole squad at once.','#f3acff',
    ['Healing wave','+1 HP to every unit per pulse.'],['Pulse rate','Shorten time between healing waves.']]
];
const shared=[
  ['Fleet capacity','Add a drone, up to six.',2],
  ['Drone plating','+15 maximum HP for every drone.'],
  ['Reconstruction','Rebuild faster using less boost.'],
  ['Flight control','Improve drone speed and evasion.']
];
export function commanderItems(k,row){
  const types=k.types;
  if(types.length<2){
    const picks=types.length?[...[0,1,2].filter(i=>i!==types[0]),types[0]+3]:[0,1,2];
    return picks.map(i=>{
      const [name,desc]=roles[i];
      const a=row(name+' drones',desc,types.length?'Choose your second and final type':'One more drone type unlocks in the workshop.',2,0,1,types.length?25:0,()=>{
        if(types.length<2&&!types.includes(i)&&(!types.length?i<3:i<3||i===types[0]+3)){
          types.push(i);
        }
      });
      return {...a,droneType:true,type:i};
    });
  }
  const items=[];
  function add([title,desc,max=3],id,type){
    const rank=k.mods[id]||0;
    const a=row(title,desc,type==='fleet'?'All drones':roles[type][0]+' drones',2,rank,max,
      rank<max?[20,35,55][rank]:undefined,()=>{k.mods[id]=rank+1;});
    items.push({...a,type});
  }
  for(const i of types){
    add(roles[i][3],i*2,i);add(roles[i][4],i*2+1,i);
  }
  shared.forEach((a,i)=>add(a,12+i,'fleet'));
  return items;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mod=(k,i)=>k.mods[i]||0;
function incoming(d){
  let best=22,shot;
  for(const l of s.lightning){
    const v=l.dx*l.dx+l.dy*l.dy;
    if(!v||l.wait>0)continue;
    const x=d.x-l.x,y=d.y-l.y,t=(x*l.dx+y*l.dy)/v;
    if(t>0&&t<best&&Math.abs(x*l.dy-y*l.dx)<26*Math.sqrt(v)){best=t;shot=l;}
  }
  return shot;
}
function service(d,p,units,n,all,t){
  const hurt=q=>q.health>0&&q.health<q.maxHealth;
  let recipient=hurt(p)?p:null;
  for(const q of units)if(hurt(q)&&(!recipient||q.health/q.maxHealth<recipient.health/recipient.maxHealth))recipient=q;
  if(!recipient)return false;
  d.links=all?[p,...units].filter(hurt):[recipient];d.linkEnd=t+20;
  for(const q of d.links)q.health=Math.min(q.maxHealth,q.health+n);
  return true;
}
export function fleet(k,p,t,shot,target,pulse){
  const g=s.goldStar;
  if(!g.alive||g.health<=0||s.run.empUntil>t||!k.types.length)return;
  const count=(k.types.length===1?3:4)+mod(k,12);
  const max=45+15*mod(k,13),rebuild=mod(k,14),speed=mod(k,15);
  const active=k.drones??=[];
  active.length=0;
  for(let i=0;i<count;i++){
    const role=k.types[i%k.types.length];
    const d=k.fleet[i]??={index:i,slot:i,x:p.x+44*Math.cos(i*2),y:p.y+44*Math.sin(i*2),
      health:max,maxHealth:max,next:t+i*9,charge:0,block:0,ready:0};
    if(d.health>0)d.health+=max-d.maxHealth;
    d.maxHealth=max;d.role=role;d.team=i%k.types.length;
    if(d.health<=0){
      if(!d.ready)d.ready=t+330-60*rebuild;
      const cost=14-3*rebuild;
      if(t<d.ready||p.boostMeter<cost||p.voltronMode)continue;
      p.boostMeter-=cost;
      Object.assign(d,{x:g.x,y:g.y,health:max,ready:0,flockX:0,flockY:0,links:null,charge:0});
      pulse(d,32,roles[role][2]);
    }
    active.push(d);
  }
  const f=t%420,guard=!k.sync||s.run.guard||p.health<p.maxHealth*.35;
  const enemy=k.target,angle=enemy?Math.atan2(enemy.y-p.y,enemy.x-p.x):-Math.PI/2;
  k.formation=f>=218&&f<310?'Regroup':guard?'Guard':enemy?'Deploy':'Orbit';
  for(const d of active){
    const role=d.role,a=t*.025+d.index*2*Math.PI/count;
    const attack=role%3===0,shield=role%3===1;
    let x=p.x+70*Math.cos(a),y=p.y+70*Math.sin(a);
    if(enemy&&!guard){
      const reach=attack?Math.min(205,dist(p,enemy)*.57):shield?62:-48;
      x+=Math.cos(angle)*reach;y+=Math.sin(angle)*reach;
    }
    const threat=incoming(d);
    if(threat&&!shield&&t>=(d.readyDodge||0)){
      d.readyDodge=t+78-speed*10;d.bankUntil=t+22;
      d.bank=Math.atan2(threat.dy,threat.dx)+(d.index%2?1:-1)*Math.PI/2;
    }
    if(t<d.bankUntil){x+=65*Math.cos(d.bank);y+=65*Math.sin(d.bank);}
    steer(d,x,y,(7.5+speed)*(.7+.3*d.health/max),p);
  }
  recall(k,p,f-292,s.canvas);
  if(f===218&&active.length)sfx('dronePass',1);
  flock(active,s.canvas,47);
  for(const d of active){
    const i=d.role,power=mod(k,i*2),rate=mod(k,i*2+1),boost=p.voltronMode ? .55 : 1;
    if(i%3===1){
      d.radius=i===1?26+power*6:44;
      if(t>=d.block&&!d.charge)d.charge=i===1?1:3+power;
    }else if(t>=d.next){
      if(i%3===2){
        const all=i===5;
        if(service(d,p,active,all?2+power:4+2*power,all,t)){
          d.next=t+Math.round(((all?215:138)-24*rate)*boost);
          pulse(d,all?96:32,roles[i][2]);
        }else d.next=t+12;
      }else{
        const victim=target(d,true);
        if(!victim||t<(k.volleyAt||0))continue;
        const a=Math.atan2(victim.y-d.y,victim.x-d.x),siege=i===3;
        d.heading=a;k.volleyAt=t+3;
        shot(d,a,siege?19+5*power:7+2*power,{drone:true,color:roles[i][2],
          missile:siege,homing:siege,plasma:siege,aoeRadius:siege?64:0},siege?9:13);
        d.next=t+Math.round((siege?108-18*rate:34-5*rate)*boost);
      }
    }
  }
}
export function blockShot(k,l,t,pulse){
  if(!s.goldStar.alive||s.goldStar.health<=0||s.run.empUntil>t)return 1;
  for(const d of k.fleet)if(d.health>0&&d.role%3===1&&d.charge&&dist(l,d)<d.radius){
    if(!--d.charge)d.block=t+(d.role===1?55-10*mod(k,3):128-22*mod(k,9))*(s.player.voltronMode ? .55 : 1);
    pulse(l,22,roles[d.role][2]);return 0;
  }
  for(const d of k.fleet)if(d.health>0&&dist(l,d)<14){
    d.health=Math.max(0,d.health-(l.damage||15));pulse(l,d.health?18:43,'#ffd071');return 0;
  }
  return 1;
}
export function drawFleet(c,k,t,arc){
  if(!s.goldStar.alive||s.goldStar.health<=0)return;
  drawRecall(c,k);
  for(const d of k.fleet){
    if(d.health<=0)continue;
    const i=d.role,col=roles[i][2],role=i%3;
    if(role===1&&d.charge)arc(d,d.radius,col,.65,0,Math.PI*2,2+d.charge*.5);
    if(t<d.linkEnd)for(const q of d.links||[])if(q.health>0){
      c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(q.x,q.y);c.stroke();
      arc(q,15+(d.linkEnd-t)*.7,col,.7);
    }
    drawUnit(c,d,i,col,role);
  }
}
export function previewSquad(c,type){
  for(const [x,y] of [[294,232],[706,232],[500,177]]){
    drawUnit(c,{x,y,flockX:0,health:1,maxHealth:1},type,roles[type][2],type%3);
  }
}
function drawUnit(c,d,i,col,role){
  c.save();c.translate(d.x,d.y);
  c.rotate(role===0&&d.heading!=null?d.heading+Math.PI/2:d.flockX*.04);
  c.fillStyle='#102541';c.strokeStyle=col;c.lineWidth=2;
  c.beginPath();c.moveTo(0,-14);c.lineTo(14,9);c.lineTo(0,5);c.lineTo(-14,9);
  c.closePath();c.fill();c.stroke();
  c.fillStyle=col;
  if(role===0){for(const x of [-6,4])c.fillRect(x,-12,2,13);}
  if(role===1){c.beginPath();c.arc(0,0,7,0,Math.PI);c.fill();}
  if(role===2){c.fillRect(-6,-3,12,4);c.fillRect(-2,-7,4,12);}
  if(i>=3){c.fillStyle='#ffdc7c';for(const x of [-16,13])c.fillRect(x,-6,3,14);}
  c.restore();
  c.fillStyle='#091122';c.fillRect(d.x-16,d.y+14,32,6);
  c.fillStyle=d.health<d.maxHealth*.3?'#ff6057':col;
  c.fillRect(d.x-15,d.y+15,30*d.health/d.maxHealth,4);
}
