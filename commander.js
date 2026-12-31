import {drainShield,damageType} from './shields.js';
import * as s from './state.js';
import {steer,flock,recall,drawRecall} from './boids.js';
import {sfx} from './sound.js';

// The second slot can specialise the first, but never opens a third slot.
const roles=[
  ['Attack','Staggered bursts. Ship guns deal 35% less damage.','#ffb449',
    ['Burst power','+2 damage per round.'],['Rapid cycling','Fire more frequently.']],
  ['Shield','Guard both ships. Laser after 2 blocks solo, 3 with a second type.','#5ae2ff',
    ['Wide screen','Extend each shield by 6 pixels.'],['Quick charge','Recharge shields 10 frames faster.']],
  ['Repair','Heal the weaker ship. Full hull boosts guns by 12%.','#66ffc0',
    ['Repair tools','Restore 1 more HP per pulse.'],['Fast service','Shorten time between repairs.']],
  ['Siege','Missiles mark targets for +30% Attack drone damage.','#ff715c',
    ['Warheads','+5 damage per missile.'],['Missile racks','Reduce missile reload time.']],
  ['Bulwark','Multi-hit shield. Last block primes a piercing shot.','#9fafff',
    ['Layered barrier','Absorb one more shot per charge.'],['Barrier cells','Shorten barrier recharge time.']],
  ['Restoration','Heal both ships. Full hull boosts guns by 18%.','#f3acff',
    ['Healing wave','+1 HP to every unit per pulse.'],['Pulse rate','Shorten time between healing waves.']]
];
// Tactical refits change the existing drone's behaviour, never its type.
const tactics=[
  ['Crossfire pods','One Attack drone holds a side position. +40% fire rate.',1],
  ['Relay screen','Each interception restores 3 boost.',1],
  ['Field service','Repair pulses also restore 5 boost.',1],
  ['Bunker buster','Siege missiles pierce twice and shred debris.',1],
  ['Shock barrier','Last block sends a damaging pulse into nearby foes.',1],
  ['Rapid response','Heal twice as often when either ship is below 35% hull.',1]
];
const shared=[
  ['Fleet capacity','Add a drone, up to six.',2],
  ['Threat sensors','Dodge incoming fire 4 frames earlier per rank.'],
  ['Mass Production','Each rank cuts 1 second and 3 boost from rebuilds.'],
  ['Flight control','Drones fly faster and dodge more often in Hold and Hunt.']
];
export function commanderItems(k,row){
  const types=k.types;
  if(types.length<2){
    const picks=types.length?[...[0,1,2].filter(i=>i!==types[0]),types[0]+3]:[0,1,2];
    return picks.map(i=>{
      const [name,desc]=roles[i];
      const linked=i===1&&types.includes(2)||i===2&&types.includes(1);
      const hint=linked?'Shields share a cooldown. Blocks and repairs charge a Glitch strike.':
        types.length?'Choose your second and final type':'One more drone type unlocks in Upgrades.';
      const a=row(name+' drones',desc,hint,2,0,1,types.length?25:0,()=>{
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
      rank<max?[20,35,55][rank]:undefined,()=>{
        k.mods[id]=rank+1;
        if(k.fusionBay?.n===1&&id===12)k.fusionBay.cap=6+capacity(k);
        for(const d of [...(k.fusionBay?.stored||k.fleet),...(k.homeFleet||[])]){
          if(id===22){
            d.maxHealth++;
            if(d.health>0)d.health++;
          }
          if(id===14){
            if(d.ready)d.ready=Math.max(s.frameCount,d.ready-60/(d.buildRate||1));
            if(d.remaining)d.remaining=Math.max(0,d.remaining-60);
          }
        }
      });
    items.push({...a,type});
  }
  for(const i of types){
    add(tactics[i],16+i,i);
    add(roles[i][3],i*2,i);add(roles[i][4],i*2+1,i);
  }
  shared.forEach((a,i)=>add(a,12+i,'fleet'));
  add(['Heavy Drones','Each rank lets all drones take one extra hit.'],22,'fleet');
  return items;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mod=(k,i)=>k.mods[i]||0;
// Linked Glitch supports the carrier from close formation. Its role timers live outside
// the flight roster so they survive recall without adding targets or ships.
function linked(k){
  return s.run.guard&&k.docked&&!k.homeFleet&&!s.player.voltronMode&&!s.goldStar.voltronMerged;
}
function interval(k,ticks){
  const rank=linked(k)?k.wingman?.ranks[3]||0:0;
  return Math.round(ticks/(1+.15*rank));
}
function chargeShield(k,d,t){
  const shield=d.role===1;
  d.radius=(shield?26+mod(k,2)*6:44)+4*(d.master||0);
  if(t>=d.block&&!d.charge)d.charge=(shield?1:3+mod(k,8))+(d.master||0);
}
function masterRoles(k,g,t){
  const rank=linked(k)&&k.wingman?.ranks[4];
  if(!rank)return null;
  const copies=k.master??=[];
  for(const role of k.types){
    let d=copies.find(q=>q.role===role);
    if(!d){
      d={role,health:1,block:0,charge:0,next:t};
      // Give a dual repair pulse priority over a single repair.
      if(role===5)copies.unshift(d);else copies.push(d);
    }
    // Upgrading a charged shield adds only the new capacity.
    if(d.charge)d.charge+=rank-d.master;
    d.x=g.x;d.y=g.y;d.master=rank;
    if(role%3===1){
      d.ward=s.player;
      chargeShield(k,d,t);
    }
  }
  return copies;
}
function incoming(d,lookahead,claimed){
  let best=lookahead,shot;
  for(const l of s.lightning){
    const v=l.dx*l.dx+l.dy*l.dy;
    if(!v||l.wait>0||claimed?.has(l))continue;
    const x=d.x-l.x,y=d.y-l.y,t=(x*l.dx+y*l.dy)/v;
    if(t>0&&t<best&&Math.abs(x*l.dy-y*l.dx)<26*Math.sqrt(v)){best=t;shot=l;}
  }
  return shot;
}
function evade(k,d,t,speed,command=0){
  const sensors=d.fused?3:mod(k,13);
  const threat=incoming(d,22+sensors*4+command*5);
  if(threat&&t>=(d.readyDodge||0)){
    d.readyDodge=t+78-speed*10-command*8;d.bankUntil=t+22;
    d.bank=Math.atan2(threat.dy,threat.dx)+(d.index%2?1:-1)*Math.PI/2;
  }
  if(t<d.bankUntil){d.goalX+=65*Math.cos(d.bank);d.goalY+=65*Math.sin(d.bank);}
}
function service(k,d,p,units,n,all,t){
  // Keep the receiver cooldown shared, including Glitch's own pulses.
  const hurt=q=>q.health>0&&q.health<q.maxHealth&&t>=(q.serviceAt||0);
  let recipient=hurt(p)?p:null;
  for(const q of units)if(hurt(q)&&(!recipient||q.health/q.maxHealth<recipient.health/recipient.maxHealth))recipient=q;
  if(!recipient)return false;
  d.links=all?[p,...units].filter(hurt):[recipient];d.linkEnd=t+20;
  for(const q of d.links){
    q.health=Math.min(q.maxHealth,q.health+n);
    q.serviceAt=t+interval(k,60);
  }
  return true;
}
// Keep shields on station even during the attack wing's regroup. Assign
// by surviving shield count so mixed fleets never leave one escort empty.
function escort(k,active,p,g,t,enemy,speed){
  const split=!s.run.guard&&!p.voltronMode&&!g.voltronMerged;
  const claimed=k.claimed??=new Set();
  claimed.clear();
  let total=0;
  for(const d of active)if(d.role%3===1)total++;
  let pilots=0,scouts=0,index=0;
  for(const d of active){
    if(d.role%3!==1)continue;
    // Reverse every other pair to distribute multi-hit Bulwarks too.
    const scout=split&&(index%4===0||index%4===3||index===total-1&&total%2===1);
    index++;
    const ward=d.ward=scout?g:p;
    const slot=scout?scouts++:pilots++;
    const n=split?(scout?Math.ceil(total/2):Math.floor(total/2)):total;
    d.team=scout?2:1;
    const online=d.charge&&t>=(k.screenAt||0);
    const threat=online&&incoming(ward,32+4*mod(k,13),claimed);
    let a=enemy?Math.atan2(enemy.y-ward.y,enemy.x-ward.x):-Math.PI/2;
    if(threat){
      claimed.add(threat);
      a=Math.atan2(threat.y-ward.y,threat.x-ward.x);
    }else a+=slot*2*Math.PI/n;
    const r=threat?45:56;
    steer(d,ward.x+r*Math.cos(a),ward.y+r*Math.sin(a),speed+(threat?11:8),ward);
    if(!online)evade(k,d,t,speed);
  }
}
// Keep charge shared across the fleet so adding drones cannot fire six
// counters on one frame. Glitch needs both support roles online to link.
function link(k){
  if(k.types.includes(1)&&k.types.includes(2))k.network=Math.min(4,(k.network||0)+1);
}
function counterfire(k,active,enemy,t,shot,pulse){
  if(!enemy||s.enteringBattle())return;
  const shield=active.find(d=>d.role===1);
  const bulwark=active.find(d=>d.role===4&&d.charged);
  const gun=bulwark||(k.counter>=(k.types.length===1?2:3)&&shield);
  if(gun&&t>=(k.counterAt||0)){
    if(bulwark)gun.charged=false;else k.counter=0;
    k.counterAt=t+interval(k,48);
    shot(gun,Math.atan2(enemy.y-gun.y,enemy.x-gun.x),(bulwark?28:24)*(1+.25*(gun.master||0)),{
      drone:true,beam:true,pierces:bulwark?2:0,color:roles[gun.role][2],size:9},18);
    pulse(gun,34,roles[gun.role][2]);
  }
  if(k.network>=4&&shield&&t>=(k.linkAt||0)){
    const repair=active.find(d=>d.role===2);
    if(!repair)return;
    k.network=0;k.linkAt=t+interval(k,120);
    for(const unit of [shield,s.goldStar,repair]){
      const color=unit===s.goldStar?'#ffe77d':roles[unit.role][2];
      shot(unit,Math.atan2(enemy.y-unit.y,enemy.x-unit.x),13,
        {drone:true,beam:true,homing:true,color,size:8},15);
      pulse(unit,38,color);
    }
    sfx('overdrive');
  }
}
// Both forms of a drone pay the same reconstruction cost. A mode switch
// pauses unfinished work, including a completed build waiting for boost.
// Measure work in base frames. A changing roster only affects unfinished work.
// Temporary bonus drones cannot slow down the permanent fleet.
export function respawnRate(k){
  let alive=0,total=0;
  for(const d of k.fleet){
    if(d.bonus)continue;
    total++;
    if(d.health>0&&!d.stowed)alive++;
  }
  const fraction=alive/(k.fusionBay?.cap||(k.homeFleet?total:capacity(k))||1);
  return fraction<=.25?1.5:fraction<=.5?1.25:fraction<=.75?1:.8;
}
function workLeft(d,t){
  return Math.max(0,(d.ready-t)*(d.buildRate||1));
}
function pauseBuild(d,t){
  if(d.ready){d.remaining=workLeft(d,t);d.ready=0;}
}
function rebuild(k,d,t){
  const rank=mod(k,14),cost=14-3*rank,rate=k.buildRate;
  if(!d.ready||d.buildRate!==rate){
    const work=d.ready?workLeft(d,t):(d.remaining??(330-60*rank));
    d.ready=t+work/rate;
    d.buildRate=rate;
    d.remaining=null;
  }
  if(t+1e-8<d.ready||s.player.boostMeter<cost||s.player.voltronMode)return false;
  s.player.boostMeter-=cost;
  d.ready=0;
  return true;
}
// Only the airborne squad participates in collisions, targeting and formation AI.
// Dock against the moving carrier, ignoring flock separation on final approach.
function recover(k,p,speed,t){
  k.formation='Docking';
  k.drones??=[];k.drones.length=0;
  if(k.wing){k.wing.drones.length=0;k.wing.recallLeader=null;}
  for(const d of k.fleet){
    if(d.health<=0){
      pauseBuild(d,t);
      continue;
    }
    if(d.stowed)continue;
    d.links=d.ward=null;d.anchored=false;
    const r=dist(d,p);
    if(r<=speed+5){d.stowed=true;continue;}
    d.flockX=(p.x-d.x)*speed/r;d.flockY=(p.y-d.y)*speed/r;
    d.x+=d.flockX;d.y+=d.flockY;
    d.heading=Math.atan2(d.flockY,d.flockX);
    k.drones.push(d);
  }
  return !k.drones.length;
}
function launchHunter(source,index,origin,t){
  return {index,slot:source.slot,source,hunter:true,role:6,team:0,health:source.health,maxHealth:source.maxHealth,
    x:origin.x,y:origin.y,strikeAt:t+index*5};
}
export const capacity=k=>(k.types.length===1?3:4)+mod(k,12);
const launchDelay=12;
const fusionColor='#ffce58';

// The combined carrier has its own temporary wing. Nothing it builds or
// loses changes the pilot's roster, pod budget or pending paid rebuilds.
export function beginFleetFusion(k,t){
  for(const d of k.fleet)pauseBuild(d,t);
  const n=k.ultimate.n;
  k.fusionBay={stored:k.fleet,n,cap:6+[0,capacity(k),24,18][n],next:t,side:-1};
  k.fleet=[];k.drones=[];k.docked=false;
  k.formation='Hunt';
  for(let role=0;role<6;role++)k.fleet.push(guardian(role,s.player,t));
  for(let i=0;i<(n===2?24:1);i++)launchFused(k,s.player,t,true);
  k.drones.push(...k.fleet);
}
export function endFleetFusion(k){
  const bay=k.fusionBay;
  if(!bay)return;
  k.fleet=bay.stored;k.fusionBay=null;k.formation='Guard';
  for(const d of k.fleet)if(d.health>0){
    Object.assign(d,{x:s.player.x,y:s.player.y,flockX:0,flockY:0,ward:null,links:null});
  }
  k.drones=k.fleet.filter(d=>d.health>0&&!d.stowed);
}
function guardian(role,p,t){
  return {index:role,slot:role,escort:true,role,x:p.x,y:p.y,health:4,maxHealth:4,
    next:t+role*2,block:0,charge:0,heading:p.rotation};
}
function guardWing(k,d,t,enemy,shot){
  const p=s.player,front=k.fusionBay.n===2;
  const a=front?p.rotation+(d.role-2.5)*.44:t*.035+d.role*Math.PI/3;
  const radius=front?92:58;
  steer(d,p.x+radius*Math.cos(a),p.y+radius*Math.sin(a),12,p);
  if(d.role%3===1){d.ward=p;chargeShield(k,d,t);}
  else if(t>=d.next){
    if(d.role%3===2){
      if(service(k,d,p,k.fleet,3,d.role===5,t))d.next=t+90;
    }else if(enemy){
      const siege=d.role===3;
      d.heading=Math.atan2(enemy.y-d.y,enemy.x-d.x);
      shot(d,d.heading,siege?30:10,{drone:true,missile:siege,homing:siege,color:roles[d.role][2]});
      d.next=t+(siege?35:10);
    }
  }
}
function launchFused(k,p,t,instant=false){
  const bay=k.fusionBay;
  if(!instant&&t<bay.next)return;
  let slot=k.fleet.findIndex(d=>d.health<=0);
  if(slot<0)slot=k.fleet.length;
  if(slot>=bay.cap)return;
  // The initial launch cadence stays fixed. Replacements use the active fleet rate.
  const rate=slot<k.fleet.length?k.buildRate:1;
  if(slot<6){k.fleet[slot]=guardian(slot,p,t);bay.next=t+6/rate;return;}
  const side=bay.side,a=p.rotation+(instant&&bay.n===2?(slot-17.5)*.1:0),dx=Math.cos(a),dy=Math.sin(a);
  const x=p.x+dx*18-dy*side*29,y=p.y+dy*18+dx*side*29;
  k.fleet[slot]={index:slot,slot,hunter:true,fused:true,role:6,team:0,
    health:4,maxHealth:4,x,y,flockX:dx*8-dy*side*4,flockY:dy*8+dx*side*4,
    heading:a,strikeAt:t+5,launched:t};
  bay.side=-side;bay.next=t+launchDelay/rate;
  if(k.effects.length<20)k.effects.push({x,y,t,r:29,color:fusionColor});
}
function huntWing(k,g,t,speed,shot,pulse,fusedTarget){
  const bay=k.fusionBay,w=k.wingman;
  const command=bay?3:w.ranks[1],protocol=bay?3:w.ranks[2];
  const lock=bay?fusedTarget:w.lock;
  const enemy=lock?.health>0&&!s.enteringBattle()?lock:null;
  const active=k.drones;
  active.length=0;
  // Reserve each pod for one loss. Other slots cannot bank build time in Hunt.
  let free=bay?0:w.pods;
  for(const d of k.fleet)if(d.ready)free--;
  for(const d of k.fleet){
    if(d.health<=0){
      if(bay)continue;
      if(!d.ready){
        if(!free)continue;
        free--;
      }
      if(!rebuild(k,d,t))continue;
      // Spending a pod replaces this slot, never a second carrier drone.
      w.pods--;
      d.source.health=d.source.maxHealth;
      Object.assign(d,launchHunter(d.source,d.index,g,t),{flockX:0,flockY:0,readyDodge:0,bankUntil:0});
      pulse(g,30,huntColor);
    }
    active.push(d);
    if(d.escort){guardWing(k,d,t,enemy,shot);continue;}
    const leader=enemy||g;
    const radius=enemy?(enemy.size||30)/2+77:bay?105:58;
    if(bay?.n===2){
      // Six escort slots stay on the carrier. Two counter-rotating
      // flights of twelve hunters converge on the shared Hunt target.
      const slot=d.index-6,outer=slot>=12;
      const angle=slot*Math.PI/6+(outer?Math.PI/12-t*.032:t*.046);
      const orbit=radius+(outer?18:-18);
      steer(d,leader.x+orbit*Math.cos(angle),leader.y+orbit*Math.sin(angle),13,leader);
    }else{
      const a=d.index*2*Math.PI/(bay?.cap||k.fleet.length)+t*.027;
      steer(d,leader.x+radius*Math.cos(a),leader.y+radius*Math.sin(a),7.5+speed,leader);
    }
    evade(k,d,t,speed,command);
    if(enemy&&t>=d.strikeAt&&(bay?.n===2||dist(d,enemy)<=radius+72+30*protocol)){
      d.heading=Math.atan2(enemy.y-d.y,enemy.x-d.x);
      shot(d,d.heading,9+3*protocol,{drone:true,glitchShot:true,size:7,color:bay?fusionColor:huntColor},15);
      d.strikeAt=t+30;
    }
  }
  k.formation=enemy?'Hunt':'Seeking';
  flock(active,s.canvas,bay?25:47);
}
function carrierDrone(k,i,g,t){
  return {index:i,slot:i,role:k.types[i%k.types.length],x:g.x+44*Math.cos(i*2),y:g.y+44*Math.sin(i*2),
    health:1+mod(k,22),maxHealth:1+mod(k,22),next:t+i*9,charge:0,block:0,ready:0};
}
const huntColor='#ff72cb';
export function productionWindow(k,t){
  if(k?.id!==4||!linked(k)||!s.goldStar.alive||s.goldStar.health<=0||s.run.empUntil>t||
      k.fleet.some(d=>d.bonus||d.doubleBuild))return;
  return k.fleet.find(d=>d.health<=0&&d.ready>t&&d.ready<=t+60);
}
export function fleet(k,p,t,shot,target,pulse){
  const g=s.goldStar;
  k.buildRate=respawnRate(k);
  if(k.terminal?.length)guide(k,t,target,pulse);
  if(k.fusionBay){
    if(!g.alive||g.health<=0||s.run.empUntil>t)return;
    launchFused(k,p,t);
    return huntWing(k,p,t,3,shot,pulse,target(p,true));
  }
  const bonus=k.fleet.at(-1);
  if(bonus?.bonus&&(!s.run.guard||bonus.health<=0||t>=bonus.until))k.fleet.pop();
  if(!g.alive||g.health<=0||s.run.empUntil>t||!k.types.length)return;
  const speed=mod(k,15),cruise=7.5+speed;
  const count=capacity(k);
  if(!s.run.guard&&!p.voltronMode&&!k.homeFleet){
    if(!recover(k,p,cruise,t))return;
    // Orders can arrive before the first simulation tick creates the fleet.
    if(!k.fleet.length){
      for(let i=0;i<count;i++)k.fleet.push({...carrierDrone(k,i,p,t),stowed:true});
    }
    const survivors=k.fleet.filter(d=>d.health>0);
    if(!survivors.length){s.run.guard=true;return;}
    k.homeFleet=k.fleet;
    k.fleet=survivors.map((d,i)=>launchHunter(d,i,p,t));
    k.wingman.pods=k.wingman.ranks[0];
    pulse(p,42,huntColor);
  }
  if(!s.run.guard&&!p.voltronMode)return huntWing(k,g,t,speed,shot,pulse);
  if(k.homeFleet){
    if(!recover(k,p,cruise,t)||!k.docked)return;
    // Only surviving hunters bring their matching role back online.
    // Include losses on the flight home, even after Glitch has docked.
    for(const d of k.fleet)if(d.health<=0){
      Object.assign(d.source,{health:0,charge:0,charged:false,ready:0,remaining:d.remaining});
    }
    for(const d of k.fleet)if(d.health>0)d.source.health=d.health;
    k.fleet=k.homeFleet;k.homeFleet=null;
    k.wingman.pods=0;
    pulse(p,42,'#69f5ff');
  }
  // Also resume any drones already inside if the player cancelled mid-swap.
  for(const d of k.fleet)if(d.stowed){
    Object.assign(d,{stowed:false,x:p.x,y:p.y,flockX:0,flockY:0,bankUntil:0});
  }
  k.buildRate=respawnRate(k);
  const canBuild=s.run.guard&&k.docked&&!p.voltronMode&&!g.voltronMerged;
  const initial=!k.fleet.length;
  const active=k.drones??=[];
  const wing=k.wing??={drones:[],fleet:true};
  active.length=wing.drones.length=0;
  // A bonus occupies only the tail slot, even if capacity changes.
  if(k.fleet.at(-1)?.bonus&&k.fleet.length<=count)k.fleet.pop();
  for(let i=0;i<count||k.fleet[i]?.bonus;i++){
    if(!initial&&!k.fleet[i]&&!canBuild)continue;
    const role=k.fleet[i]?.bonus?k.fleet[i].role:k.types[i%k.types.length];
    const d=k.fleet[i]??=carrierDrone(k,i,g,t);
    d.role=role;d.team=0;d.ward=null;
    if(d.health<=0){
      if(!canBuild){pauseBuild(d,t);continue;}
      if(!rebuild(k,d,t))continue;
      Object.assign(d,{x:p.x,y:p.y,health:d.maxHealth,ready:0,next:t+i*4,flockX:0,flockY:0,links:null,charge:0,charged:false});
      if(d.doubleBuild){
        d.doubleBuild=false;
        k.fleet[count]={...carrierDrone(k,count,p,t),role,bonus:true,until:t+600};
        pulse(p,65,'#a5ff8a');
      }
      d.anchored=false;d.launchAt=0;
      pulse(d,32,roles[role][2]);
    }
    active.push(d);
    if(role%3===1){
      chargeShield(k,d,t);
    }else wing.drones.push(d);
  }
  // The carrier squad only flies in Hold.
  const f=t%420;
  const enemy=target(g,true),angle=enemy?Math.atan2(enemy.y-g.y,enemy.x-g.x):-Math.PI/2;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  k.formation=wing.drones.length&&f>=218&&f<310?'Regroup':'Guard';
  escort(k,active,p,g,t,enemy,speed);
  for(const d of wing.drones){
    const role=d.role,a=t*.025+d.index*2*Math.PI/count;
    const attack=role%3===0;
    // Nearby wingmates align and separate around a shared moving goal.
    // Attack bits lead and medics cover the rear.
    const reach=!enemy?0:attack?24:-38;
    const x=g.x+reach*dx+58*Math.cos(a),y=g.y+reach*dy+58*Math.sin(a);
    steer(d,x,y,cruise,g);
    evade(k,d,t,speed);
  }
  recall(wing,g,f-292,s.canvas);
  if(f===218&&wing.drones.length)sfx('dronePass',1);
  // Keep the original flight and regroup behaviour between deployments.
  // The first living attack bit anchors. Others remain mobile for crossfire.
  const pod=mod(k,16)&&enemy&&f<218?wing.drones.find(d=>d.role===0):null;
  for(const d of wing.drones){
    if(d===pod&&t>=(d.launchAt||0)){
      if(!d.anchored){
        const side=g.x<s.canvas.width/2?1:-1;
        const x=Math.max(45,Math.min(s.canvas.width-45,g.x+side*126));
        const y=Math.max(45,Math.min(s.canvas.height-45,g.y-42));
        steer(d,x,y,10+speed,g);
        if(Math.hypot(x-d.x,y-d.y)<22){
          d.anchored=true;d.release=t+180;pulse(d,35,'#ffcf64');
        }
      }
    }
    if(d.anchored&&(d!==pod||t>=d.release)){
      d.anchored=false;d.launchAt=t+90;
    }
    if(d.anchored)steer(d,d.x,d.y,0,null);
  }
  flock(active,s.canvas,47);
  const master=masterRoles(k,g,t);
  // Share this list across actions and projectile checks, never steering.
  const support=k.supportUnits??=[];
  support.length=0;
  if(master)support.push(...master);
  support.push(...active);
  counterfire(k,support,enemy,t,shot,pulse);
  // One shared burst per window. Healing remains available while boosted.
  if(enemy&&p.health>=p.maxHealth&&t>=(k.nextClock||0)){
    const medic=support.find(d=>d.role===5)||support.find(d=>d.role===2);
    if(medic){
      k.clockRole=medic.role;k.clockEnd=t+(medic.role===5?120:90);
      k.nextClock=t+interval(k,180);
      pulse(p,62,roles[medic.role][2]);
    }
  }
  for(const d of support){
    if(d.role%3===1)continue;
    const i=d.role,power=mod(k,i*2),rate=mod(k,i*2+1),boost=p.voltronMode ? .8 : 1;
    if(t>=d.next){
      if(i%3===2){
        const all=i===5;
        if(service(k,d,p,[g],(all?2:3)+power+(d.master||0),all,t)){
          const urgent=all&&mod(k,21)&&(p.health<p.maxHealth*.35||g.health<g.maxHealth*.35);
          link(k);
          if(!all&&mod(k,18))restore(5);
          d.next=t+interval(k,((all?240:180)-20*rate)*(urgent?.5:1));
          pulse(d,all?96:32,roles[i][2]);
        }else d.next=t+12;
      }else{
        // Attack bits follow a live Siege mark even if Glitch switches targets.
        const mark=k.marked;
        const victim=enemy&&i===0&&t<mark?.siegeMark&&mark.health>0&&!mark.shift&&
          !mark.releasing&&(s.enemies.includes(mark)||s.diamonds.includes(mark))?mark:enemy;
        if(!victim||(!d.master&&t<(k.volleyAt||0)))continue;
        const a=Math.atan2(victim.y-d.y,victim.x-d.x),siege=i===3;
        d.heading=a;if(!d.master)k.volleyAt=t+interval(k,3);
        const bunker=siege&&mod(k,19);
        shot(d,a,(siege?19+5*power:7+2*power)*(1+.25*(d.master||0)),{
          drone:true,glitchShot:!!d.master,color:d.master?'#ffe77d':roles[i][2],
          siege,attackBit:!siege,missile:siege,homing:siege,heavy:!!bunker,pierces:bunker?2:0,plasma:siege,aoeRadius:siege?64:0},siege?9:13);
        const crossfire=d.anchored||(d.master&&!siege&&mod(k,16));
        d.next=t+interval(k,(siege?108-18*rate:34-5*rate)*boost/(crossfire?1.4:1));
      }
    }
  }
}
// A close escort projects a small last line of defence onto its ward.
// Both the physical barrier and this projection spend the same charge.
function covers(d,l){
  if(dist(l,d)<d.radius)return true;
  const q=d.ward;
  if(!q||dist(d,q)>96)return false;
  if(dist(l,q)<q.size/2+12)return true;
  const g=s.goldStar;
  return s.run.guard&&!s.player.voltronMode&&dist(q,g)<=64&&dist(l,g)<g.size/2+12;
}
function restore(n){
  const p=s.player;
  if(!p.voltronMode&&p.boostMeter<p.maxBoostMeter)p.boostMeter=Math.min(p.maxBoostMeter,p.boostMeter+n);
}
export function blockShot(k,l,t,pulse){
  if(!s.goldStar.alive||s.goldStar.health<=0||s.run.empUntil>t)return 1;
  // Linked shields share a recharge window. Let the drones evade while
  // down. Hull hits still cost one point of armour.
  const shields=linked(k)&&k.supportUnits?k.supportUnits:k.fleet;
  if(!s.isKinetic(l))for(const d of shields)if(!d.stowed&&s.run.guard&&!k.homeFleet&&d.health>0&&d.role%3===1&&d.charge&&t>=(k.screenAt||0)&&covers(d,l)){
    if(k.types.includes(2))k.screenAt=t+interval(k,36-2*mod(k,3));
    if(drainShield(d,'charge',1,damageType(l)).broken)d.block=t+interval(k,(d.role===1?55-10*mod(k,3):128-22*mod(k,9))*(s.player.voltronMode ? .85 : 1));
    if(d.role===1){
      k.counter=Math.min(3,(k.counter||0)+1);link(k);
      if(mod(k,17))restore(3);
    }else if(!d.charge)d.charged=true;
    if(d.role===4&&!d.charge&&mod(k,20))pulse(d,108,roles[4][2],14);
    pulse(l,22,roles[d.role][2]);return 0;
  }
  for(const d of k.fleet)if(!d.stowed&&d.health>0&&dist(l,d)<14){
    if(--d.health>0){pulse(d,16,"#ace2ff");return 0;}
    d.links=null;d.charge=0;
    if(d.hunter){
      const blast=d.fused||k.wingman.ranks[2]===3;
      pulse(d,32,huntColor);
      if(blast)(k.terminal??=[]).push({x:d.x,y:d.y,until:t+100});
    }else pulse(d,43,roles[d.role][2]);
    sfx('blast');return 0;
  }
  return 1;
}
function guide(k,t,target,pulse){
  k.terminal=k.terminal.filter(m=>{
    if(t>=m.until)return false;
    if(!m.lock||m.lock.health<=0||m.lock.shift||m.lock.entry||m.lock.flyby)m.lock=target(m,true);
    const e=m.lock;
    if(!e)return true;
    const r=dist(m,e);
    if(r>18+(e.size||0)/2){
      m.x+=15*(e.x-m.x)/r;m.y+=15*(e.y-m.y)/r;return true;
    }
    pulse(m,105,huntColor);
    for(const q of new Set([...s.enemies,...s.diamonds,...s.tanks,...s.walkers,...s.mechs,...s.dropships,e]))
      if(q.health>0&&!q.flyby&&!q.entry&&!q.shift&&dist(m,q)<=105+(q.size||0)/2)
        s.damageEnemy(q,30,'ballistic',{drone:true,glitchShot:true});
    return false;
  });
}
export function drawFleet(c,k,t,arc){
  for(const m of k.terminal||[]){
    arc(m,7,huntColor,.95,0,Math.PI*2,3);arc(m,3,'#fff',1);
  }
  if(!s.goldStar.alive||s.goldStar.health<=0||s.run.empUntil>t)return;
  if(k.wing&&!k.fusionBay)drawRecall(c,k.wing);
  const hit=k.fusionBay?.intercept;
  if(hit&&t-hit.t<5){
    c.save();c.strokeStyle=fusionColor;c.lineWidth=2;
    c.beginPath();c.moveTo(s.player.x,s.player.y);c.lineTo(hit.x,hit.y);c.stroke();c.restore();
  }
  if(t<k.marked?.siegeMark&&k.marked.health>0)
    arc(k.marked,(k.marked.size||30)/2+7,roles[3][2],.95,0,Math.PI*2*(k.marked.siegeMark-t)/90,3);
  if(s.droneOverclock())arc(s.player,27,roles[k.clockRole][2],.7,t*.12,t*.12+Math.PI,3);
  const g=s.goldStar;
  if(k.drones?.length){
    const u=(t%90)/90;
    if(u<.5)for(const d of k.drones)if(!d.stowed&&d.health>0){
      const w=u*2;
      const q=d.ward||g;
      arc({x:q.x+(d.x-q.x)*w,y:q.y+(d.y-q.y)*w},2,d.fused?fusionColor:d.hunter?huntColor:roles[d.role][2],.85*(1-w));
    }
  }
  if(linked(k)&&k.master)for(const d of k.master){
    if(d.charge&&t>=(k.screenAt||0))arc(g,d.radius,roles[d.role][2],.75,0,Math.PI*2,2.5);
    if(t<d.linkEnd)for(const q of d.links||[])arc(q,23+(d.linkEnd-t)*.6,roles[d.role][2],.9);
  }
  let pilotCover=false,glitchCover=false;
  for(const d of k.fleet){
    if(d.health<=0||d.stowed)continue;
    if(d.ward&&d.charge&&t>=(k.screenAt||0)&&dist(d,d.ward)<=96){
      if(d.ward===s.player)pilotCover=true;
      else glitchCover=true;
    }
    const i=d.role,col=d.fused?fusionColor:d.hunter?huntColor:roles[i][2],role=i%3;
    if(d.fused&&t-d.launched<12){
      const u=(t-d.launched)/12;
      arc(d,10+15*u,fusionColor,1-u,0,Math.PI*2,2);
    }
    if(role===1&&s.run.guard&&d.charge&&t>=(k.screenAt||0))arc(d,d.radius,col,.65,0,Math.PI*2,2+d.charge*.5);
    if(t<d.linkEnd)for(const q of d.links||[])if(q.health>0){
      c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(q.x,q.y);c.stroke();
      arc(q,15+(d.linkEnd-t)*.7,col,.7);
    }
    if(d.anchored){
      arc(d,23,col,.9,0,Math.PI*2,2);
      arc(d,27,'#fff',.85,-Math.PI/2,-Math.PI/2+Math.PI*2*(d.release-t)/180,3);
    }
    drawUnit(c,d,i,col,role);
  }
  if(pilotCover)arc(s.player,s.player.size/2+12,roles[1][2],.47);
  if(!s.player.voltronMode&&(glitchCover||pilotCover&&s.run.guard&&dist(s.player,g)<=64))
    arc(g,g.size/2+12,roles[1][2],.47);
}
export function previewSquad(c,type){
  for(const [x,y] of [[294,232],[706,232],[500,177]]){
    drawUnit(c,{x,y,flockX:0,health:1,maxHealth:1},type,roles[type][2],type%3);
  }
}
function drawUnit(c,d,i,col,role){
  c.save();c.translate(d.x,d.y);
  if(d.bonus||d.maxHealth>1){
    c.fillStyle=d.bonus?'#a5ff8a':'#cbdcff';
    for(let j=0;j<d.health;j++)c.fillRect((j-d.health/2)*5,-18,4,2);
  }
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
  if(!d.anchored)shell(col,-3,8,0,10+thrust,3,8);
  if(!d.anchored)shell('#fff',-1.5,8,0,11+thrust*.5,1.5,8);
  shell(dark,0,-length-2,5,-5,4,10,-4,10,-5,-5);
  shell(col,0,-length,1.5,-5,0,3,-1.5,-5);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    if(d.fused){
      shell('#240e42',5,1,17,-10,14,8,7,14);
      shell('#ff77e4',8,1,15,-6,12,7,9,10);
      shell('#fff4ab',10,1,14,-4,11,5);
    }
    shell(dark,2,-length+4,wing+2,-3,wing,13,2,7);
    shell(d.fused?'#9652ce':side<0?'#f0fbff':'#a9bfdc',3,-length+8,wing,-3,wing-1,10,3,5);
    shell('#546c93',wing,-3,wing-1,10,wing-4,5);
    shell(col,3,0,wing,-3,wing,0,3,3);
    if(i>=3){
      shell(dark,wing,0,wing+5,-6,wing+3,12,wing,8);
      shell(d.hunter?huntColor:'#ffd574',wing+1,1,wing+4,-3,wing+2,8);
    }
    c.restore();
  }
  if(role===2){c.fillStyle='#fff';c.fillRect(-4,0,8,2);c.fillRect(-1,-3,2,8);}
  c.restore();
  c.fillStyle='#091122';c.fillRect(d.x-11,d.y+17,22,4);
  c.fillStyle=col;c.fillRect(d.x-10,d.y+18,20*d.health/d.maxHealth,2);
}
