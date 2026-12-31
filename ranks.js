import {jammed,lost,lockTarget} from './subterfuge.js';
import {dropBoost,bank} from './progression.js';
import * as s from './state.js';

// Permanent upgrades count, replacement lives and consumables do not.
// The first upgrade unlocks veterans. Late ranks take more purchases.
export function fleetLevel(level=s.run.level){
  return 1+[2,4,8,13,20].filter(n=>level>=n).length;
}
export function muster(){
  const units=[...s.enemies,...s.diamonds,...s.tanks,...s.walkers,...s.mechs,...s.dropships];
  const cap=fleetLevel();
  for(const e of units){
    if(e.level||e.flyby||!Number.isFinite(e.health)||e.health<=0)continue;
    // These formations already scale through shared shields and repairs.
    const pair=s.run.pair;
    if(e.lam||e.woven||pair?.page?.id===2&&(e===pair.pilot||e===pair.ai)){e.level=1;continue;}
    const chief=e.page||e.stage||e.rook||e.goody||e.operator||e.lam||e.type==='heirloom';
    const level=e.level=Math.max(1,cap-(!chief&&e.serial%4===0?1:0));
    const rank=level-1;
    e.rankClock=(s.run.spawnOrder++*47)%115;
    if(!rank)continue;
    const gain=chief ? .095 : e.drone ? .12 : .22;
    const bonus=Math.round(e.health*rank*gain);
    e.maxHealth=(e.maxHealth||e.health)+bonus;e.health+=bonus;
    if(e.type==='reflector')e.pilotLevel=level+Math.floor(s.wave/7);
    e.armourCap=3+rank*3;e.plate=e.armourCap;
    if(e.cores)for(const core of e.cores)core.health=Math.round(core.health*(1+.14*rank));
  }
  return units;
}

// Only one supplementary attack per pilot cycle. Higher ranks lead the
// target, fire crossing volleys, then add a delayed central shot.
export function tactics(units){
  for(const e of units){
    if(jammed(e)||!(e.level>1)||e.health<=0||e.shift||e.entry||e.attachedTo||e.guard)continue;
    const n=e.level,period=308-n*21,f=++e.rankClock%period;
    if(n>=3&&f===period-78)e.plate=e.armourCap;
    // Veteran patrols sidestep an approaching shot, then commit to
    // their committed rush or firing line without further dodging.
    if(n>=4&&e.relic&&!e.rook&&!e.windup&&!e.rush&&!e.recover&&!e.shieldActive){
      if(!e.evade&&f%78===0){
        const b=s.bullets.find(b=>{
          const x=e.x-b.x,y=e.y-b.y,v=Math.hypot(b.dx,b.dy);
          return v>0&&Math.hypot(x,y)<200&&x*b.dx+y*b.dy>0&&Math.abs(x*b.dy-y*b.dx)<30*v;
        });
        if(b)e.evade={a:Math.atan2(b.dy,b.dx)+(e.serial%2?1:-1)*Math.PI/2,left:7+n};
      }
      if(e.evade){
        e.x+=2.7*Math.cos(e.evade.a);e.y+=2.7*Math.sin(e.evade.a);
        if(!--e.evade.left)e.evade=null;
      }
    }
    if(e.goody||e.role==='repair'||e.role==='shield')continue;
    if(lost(e)){e.lockAngle=null;continue;}
    if(f===period-34){
      const target=lockTarget(e);
      const lead=n>=3?Math.min(23,Math.hypot(e.x-s.player.x,e.y-s.player.y)/9):0;
      e.lockAngle=Math.atan2(target.y-e.y+(target.vy||0)*lead,target.x-e.x+(target.vx||0)*lead);
    }
    if(f===0&&e.lockAngle!=null){
      const offsets=n<4?[0]:n===4?[-.12,.12]:[-.24,0,.24];
      for(const off of offsets){
        const a=e.lockAngle+off,v=3.5+.26*n;
        s.pushLightning({x:e.x,y:e.y,dx:Math.cos(a)*v,dy:Math.sin(a)*v,damage:7,size:7,
          wait:n===6&&!off?16:0,bondColor:'#ff9952'});
      }
      e.lockAngle=null;
    }
  }
}
const radius=e=>(e.size||e.width||42)*.5+7;
export function deflect(b,damage){
  if(b.megaCannon||s.run.level<2)return false;
  for(const e of s.run.ranked||[]){
    if(!e.plate||e.health<=0||e.entry||e.attachedTo)continue;
    const x=b.x-e.x,y=b.y-e.y,d=Math.hypot(x,y);
    if(Math.abs(d-radius(e))>8)continue;
    const a=Math.atan2(s.player.y-e.y,s.player.x-e.x);
    if(x*Math.cos(a)+y*Math.sin(a)<d*Math.cos(.47+.19*e.level))continue;
    e.plate=Math.max(0,e.plate-damage*(s.weaponType(b)==="energy"?.8:1));
    return true;
  }
  return false;
}
export function insignia(c){
  c.save();c.textAlign='center';c.font='bold 12px monospace';
  for(const e of s.run.ranked||[]){
    if(!(e.level>1)||e.health<=0||e.entry||e.attachedTo)continue;
    const r=radius(e),a=Math.atan2(s.player.y-e.y,s.player.x-e.x),arc=.47+.19*e.level;
    if(e.plate){
      c.beginPath();c.arc(e.x,e.y,r,a-arc,a+arc);c.strokeStyle='#6be8ff';c.lineWidth=2;c.stroke();
    }
    c.fillStyle='#070e24';c.fillRect(e.x+r-8,e.y-r-10,21,14);
    c.fillStyle='#ffdc88';c.fillText('L'+e.level,e.x+r+2,e.y-r+1);
  }
  c.restore();
}

// Cover kills by splash, AI, rams and direct shots even when the target
// has already been spliced out of its array by a collision handler.
export function salvage(units){
  for(const e of units){
    if(e.paid||!(e.health<=0)||e.flyby||!Number.isFinite(e.x+e.y))continue;
    e.paid=true;
    const value=(e.stage||e.goody||e.rook||e.operator||e.lam?9:e.type==='reflector'?5:s.wave>=11?3:2)+Math.floor((e.level||1)/3);
    dropBoost(e,Math.max(16,Math.min(s.canvas.width-16,e.x)),Math.min(s.canvas.height-24,e.y));
    // Bank salvage for classes that only leave combat capsules.
    if([1,2,3].includes(s.run.kit?.id)){bank(value);continue;}
    s.pushPowerUp({type:'salvage',value,x:Math.max(12,Math.min(s.canvas.width-12,e.x)),
      y:Math.max(12,Math.min(s.canvas.height-12,e.y)),size:18,active:true});
  }
}
