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
  ['Crossfire pods','Hunt anchors a flanking gun. +40% rate, no dodge.',1],
  ['Relay screen','Each interception restores 3 boost.',1],
  ['Field service','Repair pulses also restore 5 boost.',1],
  ['Bunker buster','Siege missiles pierce twice and shred debris.',1],
  ['Shock barrier','Last block sends a damaging pulse into nearby foes.',1],
  ['Rapid response','Heal twice as often when either ship is below 35% hull.',1]
];
const shared=[
  ['Fleet capacity','Add a drone, up to six.',2],
  ['Threat sensors','Dodge incoming fire 4 frames earlier per rank.'],
  ['Reconstruction','Rebuild faster when docked. Use less boost.'],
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
      rank<max?[20,35,55][rank]:undefined,()=>{k.mods[id]=rank+1;});
    items.push({...a,type});
  }
  for(const i of types){
    add(tactics[i],16+i,i);
    add(roles[i][3],i*2,i);add(roles[i][4],i*2+1,i);
  }
  shared.forEach((a,i)=>add(a,12+i,'fleet'));
  return items;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mod=(k,i)=>k.mods[i]||0;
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
function evade(k,d,t,speed){
  const threat=incoming(d,22+mod(k,13)*4);
  if(threat&&t>=(d.readyDodge||0)){
    d.readyDodge=t+78-speed*10;d.bankUntil=t+22;
    d.bank=Math.atan2(threat.dy,threat.dx)+(d.index%2?1:-1)*Math.PI/2;
  }
  if(t<d.bankUntil){d.goalX+=65*Math.cos(d.bank);d.goalY+=65*Math.sin(d.bank);}
}
function service(d,p,units,n,all,t){
  // A ship accepts one service pulse per second, even with six drones.
  const hurt=q=>q.health>0&&q.health<q.maxHealth&&t>=(q.serviceAt||0);
  let recipient=hurt(p)?p:null;
  for(const q of units)if(hurt(q)&&(!recipient||q.health/q.maxHealth<recipient.health/recipient.maxHealth))recipient=q;
  if(!recipient)return false;
  d.links=all?[p,...units].filter(hurt):[recipient];d.linkEnd=t+20;
  for(const q of d.links){
    q.health=Math.min(q.maxHealth,q.health+n);
    q.serviceAt=t+60;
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
    k.counterAt=t+48;
    shot(gun,Math.atan2(enemy.y-gun.y,enemy.x-gun.x),bulwark?28:24,{
      drone:true,beam:true,pierces:bulwark?2:0,color:roles[gun.role][2],size:9},18);
    pulse(gun,34,roles[gun.role][2]);
  }
  if(k.network>=4&&shield&&t>=(k.linkAt||0)){
    const repair=active.find(d=>d.role===2);
    if(!repair)return;
    k.network=0;k.linkAt=t+120;
    for(const unit of [shield,s.goldStar,repair]){
      const color=unit===s.goldStar?'#ffe77d':roles[unit.role][2];
      shot(unit,Math.atan2(enemy.y-unit.y,enemy.x-unit.x),13,
        {drone:true,beam:true,homing:true,color,size:8},15);
      pulse(unit,38,color);
    }
    sfx('overdrive');
  }
}
export function fleet(k,p,t,shot,target,pulse){
  const g=s.goldStar;
  if(!g.alive||g.health<=0||s.run.empUntil>t||!k.types.length)return;
  const count=(k.types.length===1?3:4)+mod(k,12);
  // Hunt lasts from deployment to recall, including gaps between targets.
  const hunting=!s.run.guard&&!p.voltronMode;
  const canBuild=s.run.guard&&k.docked&&!p.voltronMode&&!g.voltronMerged;
  const initial=!k.fleet.length;
  const rebuild=mod(k,14),speed=mod(k,15);
  const cruise=7.5+speed;
  const active=k.drones??=[];
  const wing=k.wing??={drones:[],fleet:true};
  active.length=wing.drones.length=0;
  for(let i=0;i<count;i++){
    if(!initial&&!k.fleet[i]&&!canBuild)continue;
    const role=k.types[i%k.types.length];
    const d=k.fleet[i]??={index:i,slot:i,x:g.x+44*Math.cos(i*2),y:g.y+44*Math.sin(i*2),
      health:1,maxHealth:1,next:t+i*9,charge:0,block:0,ready:0};
    d.role=role;d.team=0;d.ward=null;
    if(d.health<=0){
      if(!canBuild){
        // Preserve progress on a repair already underway without banking time in Hunt.
        if(d.ready){d.remaining=Math.max(0,d.ready-t);d.ready=0;}
        continue;
      }
      if(!d.ready){d.ready=t+(d.remaining??(330-60*rebuild));d.remaining=null;}
      const cost=14-3*rebuild;
      if(t<d.ready||p.boostMeter<cost||p.voltronMode)continue;
      p.boostMeter-=cost;
      Object.assign(d,{x:p.x,y:p.y,health:1,ready:0,next:t+i*4,flockX:0,flockY:0,links:null,charge:0,charged:false});
      d.anchored=false;d.launchAt=0;
      pulse(d,32,roles[role][2]);
    }
    active.push(d);
    if(role%3===1){
      d.radius=role===1?26+mod(k,2)*6:44;
      if(t>=d.block&&!d.charge)d.charge=role===1?1:3+mod(k,8);
    }else wing.drones.push(d);
  }
  const hunt=hunting&&k.wingman?.lock;
  if(hunt&&hunt.health>0&&!s.enteringBattle()){
    // Support drones trade their normal service for a coordinated attack.
    // Keep normal repair and shield timers intact to avoid free services on recall.
    k.formation='Hunt';wing.recallLeader=null;
    const [core,intercept]=k.wingman.ranks;
    const podDrone=mod(k,16)?active.find(q=>q.role===0):null;
    for(const d of active){
      const a=d.index*2*Math.PI/count+t*.027;
      const pod=d===podDrone;
      d.anchored=!!pod;d.links=null;d.charged=false;
      const radius=(hunt.size||30)/2+77;
      if(!pod||!d.podAt||t-d.podAt>=180||dist(d,hunt)>radius+72){
        steer(d,hunt.x+radius*Math.cos(a),hunt.y+radius*Math.sin(a),cruise,hunt);
        if(pod&&dist(d,hunt)<radius+18)d.podAt=t;
      }else steer(d,d.x,d.y,0,null);
      if(!pod)evade(k,d,t,speed);
      d.strikeAt??=t+d.index*5;
      if(t>=d.strikeAt&&dist(d,hunt)<=radius+72+12*intercept){
        d.heading=Math.atan2(hunt.y-d.y,hunt.x-d.x);
        const attack=d.role%3===0;
        shot(d,d.heading,(attack?9+2*mod(k,d.role*2):6)+2*core,
          {drone:true,glitchShot:true,size:7,color:'#ff91d9'},15);
        d.strikeAt=t+Math.round((attack?30-3*mod(k,d.role*2+1):42)/(pod?1.4:1));
      }
    }
    flock(active,s.canvas,47);
    return;
  }
  // Glitch leads the flock, including on collection runs. HOLD keeps
  // Glitch close to the pilot and recalls the attacking wing.
  const f=t%420,guard=s.run.guard||p.health<p.maxHealth*.35||g.health<g.maxHealth*.25;
  const enemy=target(g,true),angle=enemy?Math.atan2(enemy.y-g.y,enemy.x-g.x):-Math.PI/2;
  const dx=Math.cos(angle),dy=Math.sin(angle);
  k.formation=hunting?'Seeking':wing.drones.length&&f>=218&&f<310?'Regroup':guard?'Guard':g.collecting?'Escort':enemy?'Deploy':'Orbit';
  escort(k,active,p,g,t,enemy,speed);
  for(const d of wing.drones){
    const role=d.role,a=t*.025+d.index*2*Math.PI/count;
    const attack=role%3===0;
    // Nearby wingmates align and separate around a shared moving goal.
    // Attack bits lead and medics cover the rear.
    const reach=!enemy?0:attack&&!guard?Math.min(148,dist(g,enemy)*.48):attack?24:-38;
    const x=g.x+reach*dx+58*Math.cos(a),y=g.y+reach*dy+58*Math.sin(a);
    steer(d,x,y,cruise,g);
    evade(k,d,t,speed);
  }
  if(!hunting){
    recall(wing,g,f-292,s.canvas);
    if(f===218&&wing.drones.length)sfx('dronePass',1);
  }else wing.recallLeader=null;
  // Keep the original flight and regroup behaviour between deployments.
  // The first living attack bit anchors. Others remain mobile for crossfire.
  const pod=mod(k,16)&&enemy&&!guard&&f<218?wing.drones.find(d=>d.role===0):null;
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
  if(hunting)for(const d of active)d.flockSpeed=Math.min(cruise,d.flockSpeed);
  flock(active,s.canvas,47);
  counterfire(k,active,enemy,t,shot,pulse);
  // One shared burst per window. Healing remains available while boosted.
  if(enemy&&p.health>=p.maxHealth&&t>=(k.nextClock||0)){
    const medic=active.find(d=>d.role===5)||active.find(d=>d.role===2);
    if(medic){
      k.clockRole=medic.role;k.clockEnd=t+(medic.role===5?120:90);
      k.nextClock=t+180;
      pulse(p,62,roles[medic.role][2]);
    }
  }
  for(const d of wing.drones){
    const i=d.role,power=mod(k,i*2),rate=mod(k,i*2+1),boost=p.voltronMode ? .8 : 1;
    if(t>=d.next){
      if(i%3===2){
        const all=i===5;
        if(service(d,p,[g],all?2+power:3+power,all,t)){
          const urgent=all&&mod(k,21)&&(p.health<p.maxHealth*.35||g.health<g.maxHealth*.35);
          link(k);
          if(!all&&mod(k,18))restore(5);
          d.next=t+Math.round(((all?240:180)-20*rate)*(urgent?.5:1));
          pulse(d,all?96:32,roles[i][2]);
        }else d.next=t+12;
      }else{
        // Attack bits follow a live Siege mark even if Glitch switches targets.
        const mark=k.marked;
        const victim=enemy&&i===0&&t<mark?.siegeMark&&mark.health>0&&!mark.shift&&
          !mark.releasing&&(s.enemies.includes(mark)||s.diamonds.includes(mark))?mark:enemy;
        if(!victim||t<(k.volleyAt||0))continue;
        const a=Math.atan2(victim.y-d.y,victim.x-d.x),siege=i===3;
        d.heading=a;k.volleyAt=t+3;
        const bunker=siege&&mod(k,19);
        shot(d,a,siege?19+5*power:7+2*power,{drone:true,color:roles[i][2],
          siege,attackBit:!siege,missile:siege,homing:siege,heavy:!!bunker,pierces:bunker?2:0,plasma:siege,aoeRadius:siege?64:0},siege?9:13);
        d.next=t+Math.round((siege?108-18*rate:34-5*rate)*boost/(d.anchored?1.4:1));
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
  // down, keeping the normal one-hit collision rule for their hulls.
  for(const d of k.fleet)if((s.run.guard||!k.wingman?.lock)&&d.health>0&&d.role%3===1&&d.charge&&t>=(k.screenAt||0)&&covers(d,l)){
    if(k.types.includes(2))k.screenAt=t+36-2*mod(k,3);
    if(!--d.charge)d.block=t+(d.role===1?55-10*mod(k,3):128-22*mod(k,9))*(s.player.voltronMode ? .85 : 1);
    if(d.role===1){
      k.counter=Math.min(3,(k.counter||0)+1);link(k);
      if(mod(k,17))restore(3);
    }else if(!d.charge)d.charged=true;
    if(d.role===4&&!d.charge&&mod(k,20))pulse(d,108,roles[4][2],14);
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
  if(k.wing)drawRecall(c,k.wing);
  if(t<k.marked?.siegeMark&&k.marked.health>0)
    arc(k.marked,(k.marked.size||30)/2+7,roles[3][2],.95,0,Math.PI*2*(k.marked.siegeMark-t)/90,3);
  if(s.droneOverclock())arc(s.player,27,roles[k.clockRole][2],.7,t*.12,t*.12+Math.PI,3);
  const g=s.goldStar;
  if(k.drones?.length){
    const u=(t%90)/90;
    if(u<.5)for(const d of k.drones)if(d.health>0){
      const w=u*2;
      const q=d.ward||g;
      arc({x:q.x+(d.x-q.x)*w,y:q.y+(d.y-q.y)*w},2,roles[d.role][2],.85*(1-w));
    }
  }
  let pilotCover=false,glitchCover=false;
  for(const d of k.fleet){
    if(d.health<=0)continue;
    if(d.ward&&d.charge&&t>=(k.screenAt||0)&&dist(d,d.ward)<=96){
      if(d.ward===s.player)pilotCover=true;
      else glitchCover=true;
    }
    const i=d.role,col=roles[i][2],role=i%3;
    if(role===1&&(s.run.guard||!k.wingman?.lock)&&d.charge&&t>=(k.screenAt||0))arc(d,d.radius,col,.65,0,Math.PI*2,2+d.charge*.5);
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
