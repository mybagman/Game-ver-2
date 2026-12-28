import * as s from './state.js';
import {steer,flock,recall,drawRecall} from './boids.js';
import {sfx} from './sound.js';

// The second slot can specialise the first, but never opens a third slot.
const roles=[
  ['Attack','Fire staggered bursts at nearby enemies.','#ffb449',
    ['Burst power','+2 damage per round.'],['Rapid cycling','Fire more frequently.']],
  ['Shield','Project a barrier that intercepts incoming fire.','#5ae2ff',
    ['Wide screen','Extend each shield by 6 pixels.'],['Quick charge','Recharge shields 10 frames faster.']],
  ['Repair','Repair your ship or Glitch, prioritising lower HP.','#66ffc0',
    ['Repair tools','Restore 2 more HP per pulse.'],['Fast service','Shorten time between repairs.']],
  ['Siege','Attack specialist • Guided explosive missiles.','#ff715c',
    ['Warheads','+5 damage per missile.'],['Missile racks','Reduce missile reload time.']],
  ['Bulwark','Shield specialist • Deploy a multi-hit barrier.','#9fafff',
    ['Layered barrier','Absorb one more shot per charge.'],['Barrier cells','Shorten barrier recharge time.']],
  ['Restoration','Repair specialist • Repair your ship and Glitch together.','#f3acff',
    ['Healing wave','+1 HP to every unit per pulse.'],['Pulse rate','Shorten time between healing waves.']]
];
const shared=[
  ['Fleet capacity','Add a drone, up to six.',2],
  ['Threat sensors','Dodge incoming fire 4 frames earlier per rank.'],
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
function incoming(d,lookahead){
  let best=lookahead,shot;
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
  const rebuild=mod(k,14),speed=mod(k,15);
  const active=k.drones??=[];
  active.length=0;
  for(let i=0;i<count;i++){
    const role=k.types[i%k.types.length];
    const d=k.fleet[i]??={index:i,slot:i,x:g.x+44*Math.cos(i*2),y:g.y+44*Math.sin(i*2),
      health:1,maxHealth:1,next:t+i*9,charge:0,block:0,ready:0};
    d.role=role;d.team=0;
    if(d.health<=0){
      if(!d.ready)d.ready=t+330-60*rebuild;
      const cost=14-3*rebuild;
      if(t<d.ready||p.boostMeter<cost||p.voltronMode)continue;
      p.boostMeter-=cost;
      Object.assign(d,{x:g.x,y:g.y,health:1,ready:0,next:t+i*4,flockX:0,flockY:0,links:null,charge:0});
      pulse(d,32,roles[role][2]);
    }
    active.push(d);
  }
  // Glitch leads the flock, including on collection runs. HOLD keeps
  // Glitch close to the pilot and recalls the attacking wing.
  const f=t%420,guard=s.run.guard||p.health<p.maxHealth*.35||g.health<g.maxHealth*.25;
  const enemy=target(g,true),angle=enemy?Math.atan2(enemy.y-g.y,enemy.x-g.x):-Math.PI/2;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  k.formation=f>=218&&f<310?'Regroup':guard?'Guard':g.collecting?'Escort':enemy?'Deploy':'Orbit';
  for(const d of active){
    const role=d.role,a=t*.025+d.index*2*Math.PI/count;
    const attack=role%3===0,shield=role%3===1;
    // Nearby wingmates align and separate around a shared moving goal.
    // Attack bits lead, barriers screen the nose and medics cover the rear.
    const reach=!enemy?0:attack&&!guard?Math.min(148,dist(g,enemy)*.48):shield?54:attack?24:-38;
    let x=g.x+reach*dx+58*Math.cos(a),y=g.y+reach*dy+58*Math.sin(a);
    const threat=incoming(d,22+mod(k,13)*4);
    if(threat&&(!shield||!d.charge)&&t>=(d.readyDodge||0)){
      d.readyDodge=t+78-speed*10;d.bankUntil=t+22;
      d.bank=Math.atan2(threat.dy,threat.dx)+(d.index%2?1:-1)*Math.PI/2;
    }
    if(t<d.bankUntil){x+=65*Math.cos(d.bank);y+=65*Math.sin(d.bank);}
    steer(d,x,y,7.5+speed,g);
  }
  recall(k,g,f-292,s.canvas);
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
        if(service(d,p,[g],all?2+power:4+2*power,all,t)){
          d.next=t+Math.round(((all?215:138)-24*rate)*boost);
          pulse(d,all?96:32,roles[i][2]);
        }else d.next=t+12;
      }else{
        const victim=enemy;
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
    d.health=0;d.links=null;d.charge=0;
    pulse(d,43,roles[d.role][2]);sfx('blast');return 0;
  }
  return 1;
}
export function drawFleet(c,k,t,arc){
  if(!s.goldStar.alive||s.goldStar.health<=0||s.run.empUntil>t)return;
  drawRecall(c,k);
  const g=s.goldStar;
  if(k.drones?.length){
    const u=(t%90)/90;
    if(u<.5)for(const d of k.drones)if(d.health>0){
      const w=u*2;
      arc({x:g.x+(d.x-g.x)*w,y:g.y+(d.y-g.y)*w},2,roles[d.role][2],.85*(1-w));
    }
  }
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
  const speed=Math.hypot(d.flockX||0,d.flockY||0);
  const facing=role===0&&d.heading!=null?d.heading+Math.PI/2:
    speed>1?Math.atan2(d.flockY,d.flockX)+Math.PI/2:0;
  c.rotate(facing);
  // Split ceramic fins, recessed emitter and exposed vectoring thrusters.
  const shell=(fill,...xy)=>{
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let n=2;n<xy.length;n+=2)c.lineTo(xy[n],xy[n+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  };
  const dark='#07152c',length=role===0?21:role===1?12:16;
  const wing=role===1?14:role===2?10:8;
  const thrust=4+Math.min(10,speed)+2*Math.sin(s.frameCount*.37+d.x);
  shell(col,-3,8,0,10+thrust,3,8);
  shell('#fff',-1.5,8,0,11+thrust*.5,1.5,8);
  shell(dark,0,-length-2,5,-5,4,10,-4,10,-5,-5);
  shell(col,0,-length,1.5,-5,0,3,-1.5,-5);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shell(dark,2,-length+4,wing+2,-3,wing,13,2,7);
    shell(side<0?'#f0fbff':'#a9bfdc',3,-length+8,wing,-3,wing-1,10,3,5);
    shell('#546c93',wing,-3,wing-1,10,wing-4,5);
    shell(col,3,0,wing,-3,wing,0,3,3);
    if(i>=3){
      shell(dark,wing,0,wing+5,-6,wing+3,12,wing,8);
      shell('#ffd574',wing+1,1,wing+4,-3,wing+2,8);
    }
    c.restore();
  }
  if(role===2){c.fillStyle='#fff';c.fillRect(-4,0,8,2);c.fillRect(-1,-3,2,8);}
  c.restore();
  c.fillStyle='#091122';c.fillRect(d.x-11,d.y+17,22,4);
  c.fillStyle=col;c.fillRect(d.x-10,d.y+18,20,2);
}
