import * as s from './state.js';
import {sfx} from './sound.js';

// Each row is a workshop choice, followed by the kit's exclusive modules.
const kits=[
  ['Ballistics','Gunner',0,'Heavy guns and reloads. Move 15% slower.','Explosive barrage'],
  ['Energy','Reactor',0,'Boost-powered fire. EMP drains extra charge.','Unlimited beam waves'],
  ['Heavy Armour','Sentinel',1,'+105 hull and +40 shield. Move 30% slower.','Reflecting armour rings'],
  ['Evasion','Phantom',1,'Blink and slow bullets. −15 hull, half shields.','Time freeze and blink strikes'],
  ['Drone Commander','Commander',2,'Start with 3 drones. −35% ship firepower.','Fleet swarm']
];
// Magazine, seconds to reload, frames between shots, base damage.
const guns=[
  ['Machine gun',120,1.5,5,10],['Gatling cannon',250,3,3,7],
  ['Scatter cannon',12,1.8,19,48],['Heavy autocannon',30,2.5,12,31],
  ['Explosive cannon',8,3,27,73],['Railgun',5,3.5,36,115]
];
// Charge per volley, frames, damage.
const beams=[
  ['Laser beam',3,5,10],['Plasma cannon',16,18,42],['Chain lightning',12,14,24],
  ['Crescent waves',11,16,40],['Expanding aura',21,22,48],['Particle beam',4,3,9]
];
const modules=[
  [
    ['Extended magazine','+25% rounds per rank.'],['Fast reload','−15% reload time per rank.'],
    ['Piercing rounds','Pass through one more enemy per rank.'],['Explosive ammo','Adds blast damage to direct hits.'],
    ['Ricochet','Bounce off a screen edge per rank.'],['Fragmentation','Two extra fragments per impact per rank.'],
    ['Blast radius','+18px to explosions per rank.'],['Side cannons','Fire a lateral pair every few volleys.']
  ],[
    ['Boost capacity','+30 maximum charge per rank.'],['Regeneration','+30% charge recovery per rank.'],
    ['Efficiency','−15% weapon drain per rank.'],['Penetration','Pass through one extra enemy per rank.'],
    ['Wave width','Wider crescents and more wave shots.'],['Aura radius','+35px energy field radius per rank.'],
    ['Absorption','Grazing a shot restores charge.'],['EMP resistance','Reduces extra drain and EMP duration.']
  ],[
    ['Reinforced hull','+25 hull and repair per rank.'],['Shield generators','+20 shield per rank.'],
    ['Chaff','Deflect incoming shells and aimed rounds.'],['Orbital armour','More hits per armour plate.'],
    ['Layered armour','One extra ring per rank.',2],['Suppression field','Stronger and wider slow zones.'],
    ['Reactive armour','Burst on damage. Higher ranks hit harder.'],['Interceptor guns','Shoot down nearby rounds more often.'],
    ['Kinetic ram','Auto ram with increased impact damage.'],['Shield recharge','Recover shields even after a break.']
  ],[
    ['Temporal aura','Wider, stronger bullet slowdown.'],['Second chance','Shorter lethal dodge cooldown.'],
    ['Blink','Increase dash teleport distance.'],['Phase shift','Extend invulnerability after blinking.'],
    ['Afterimage','Leave a decoy to attract incoming rounds.'],['Reflex drive','Automatically blink away from threats.'],
    ['Graze','Near misses restore boost.'],['Time fracture','Slow all shots after blinking.'],
    ['Chain teleport','Consecutive blinks before cooldown.',2],['Emergency recall','Return to Glitch on low hull.']
  ],[
    ['Assault drones','More damage from fleet guns.'],['Repair drones','Restore hull while drones survive.'],
    ['Missile drones','Launch staggered guided missiles.'],['Shield drones','Restore and expand shields.'],
    ['Interceptors','Destroy nearby projectiles.'],['Kamikaze','Sacrifice a damaged drone in a blast.'],
    ['Reconstruction','Cut rebuild delay and boost cost.'],['Fleet capacity','One extra drone up to six.'],
    ['Focus fire','Stronger attacks on priority targets.'],['Formations','Faster formation changes and firing.']
  ]
];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const kit=()=>s.run.kit;
const level=i=>kit().mods[i]||0;
const capacity=i=>Math.round(guns[i][1]*(1+.25*level(0)));
export const fusionEffect=()=>kit()?kits[kit().id][4]:'';
export const shieldGain=()=>kit()?.id===3?7.5:15;
function hull(n){
  const p=s.player;
  p.maxHealth+=n;p.health=Math.max(1,p.health+n);
}
function shield(n){
  const p=s.player;
  p.maxShieldHealth+=n;p.shieldHealth+=n;p.shieldActive=p.shieldHealth>0;
}
function choose(id){
  const p=s.player;
  s.run.kit={id,mods:[],mounts:id<2?[{i:0,ammo:120,reload:0,wait:0}]:[],plates:[],fleet:[],effects:[],
    blinkAt:0,phase:0,chain:0,saveAt:0,reflexAt:0,recallAt:0,interceptAt:0,chaffAt:0,reactAt:0,fracture:0};
  if(id===2){hull(80);shield(40);}
  if(id===3){hull(-40);p.maxShieldHealth/=2;p.shieldHealth/=2;p.dashLevel=Math.max(1,p.dashLevel);}
  if(id===4)s.miniDrones.length=0;
}
function upgrade(id,i){
  const k=kit(),p=s.player;
  k.mods[i]=level(i)+1;
  if(id===0&&i===0)for(const m of k.mounts)if(!m.reload)m.ammo=capacity(m.i);
  if(id===1&&i===0){p.maxBoostMeter+=30;p.boostMeter+=30;}
  if(id===1&&i===1)s.run.regen+=.30;
  if(id===2&&i===0)hull(25);
  if(id===2&&i===1)shield(20);
  if(id===2&&i===8)p.dashLevel=Math.max(p.dashLevel,1);
  if(id===4&&i===3)shield(10);
}
export function specialtyItems(){
  const k=kit();
  function row(name,desc,hint,lane,rank,max,cost,install){
    return {name,desc,hint,lane,rank,max,cost,install,weapon:true,special:true,owned:rank>0};
  }
  if(!k)return kits.map(([name,ai,lane,desc],id)=>({
    name,desc,lane,hint:'Glitch • '+ai+'    /    Fusion • '+kits[id][4],cost:0,starter:true,
    install(){
      choose(id);
      s.run.kit.name=name;
      s.run.path.push({id:0,lane,rank:1});
    }
  }));
  const {id}=k,[name,ai,lane]=kits[id],list=[];
  if(id<2)(id?beams:guns).forEach(([title,a,b],i)=>{
    if(k.mounts.some(m=>m.i===i))return;
    list.push(row(title,id?['','Splash damage around each hit.','Arc to a second nearby enemy.','Sweep a wide arc ahead.','Pulse damage around you and Glitch.','Sustain a fast piercing beam.'][i]:a+' rounds • '+b+'s base reload',
      id?'Stacks with your weapons and shares boost.':'Stacks with your weapons and reloads independently.',lane,0,1,35,()=>{
        k.mounts.push({i,ammo:id?0:capacity(i),reload:0,wait:0});
      }));
  });
  modules[id].forEach(([title,desc,max=3],i)=>{
    const rank=level(i);
    list.push(row(title,desc,name+' • '+ai,lane,rank,max,rank<max?[20,35,55][rank]:undefined,()=>upgrade(id,i)));
  });
  return list;
}

function shot(o,a,damage,props={},v=13){
  s.pushBullet({x:o.x,y:o.y,owner:'player',dx:Math.cos(a)*v,dy:Math.sin(a)*v,
    size:6,color:'#ffae54',damage,...props});
}
const bearing=(o,e)=>Math.atan2(e.y-o.y,e.x-o.x);
function target(o,priority=false,side=false){
  let best,score=Infinity;
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(!(e.health>0)||e.flyby||e.entry||e.shift||e.type==='reflector')continue;
      let d=distance(e,o);
      if(priority&&(e.stage||e.ace||e.health>200))d*=.35;
      if(side&&Math.cos(bearing(o,e)-kit().angle)>.5)d*=4;
      if(d<score){score=d;best=e;}
    }
  }
  return best;
}
function pulse(o,r,color,damage=0){
  const fx=kit().effects;
  if(fx.length<20)fx.push({x:o.x,y:o.y,r,color,t:s.frameCount});
  if(damage)for(const e of s.enemies)if(e.health>0&&!e.flyby&&distance(o,e)<r+(e.size||0)/2)s.damageEnemy(e,damage);
}
function recharge(n){
  const p=s.player;
  if(p.boostMeter<p.maxBoostMeter&&!p.voltronMode&&!(s.run.empUntil>s.frameCount))p.boostMeter=Math.min(p.maxBoostMeter,p.boostMeter+n);
}
export function primary(a,boost,fused=false){
  const k=kit(),p=s.player,r=s.run;
  if(!k||k.id>1)return 0;
  const count=k.mounts.length;
  // One common trigger clock, independent firing intervals and magazines.
  // Budget starts near stock DPS. Extra guns add 20% of the first gun's
  // budget each, shared across all mounts and normalised for cadence.
  const scale=.42*(1+.20*(count-1))/count;
  const cycle=k.mounts.some(m=>(k.id?beams[m.i][2]:guns[m.i][3])===3)?3:5;
  // All learned patterns contribute to one fan, with a bounded projectile count.
  const n=1+(r.twin?1:0)+(r.triple?2:0)+(r.quad?3:0);
  const pattern=boost*(1+.06*(r.twin+r.triple+r.quad))*(fused?2:1);
  k.angle=a;
  if(k.id&&!fused&&(r.empUntil>s.frameCount||k.empty)){
    shot(p,a,4,{color:'#adb7c9'});return -2;
  }
  let fired=false;
  for(const mount of k.mounts){
    const i=mount.i;
    if(!fused&&mount.reload>0)continue;
    if(mount.wait>0){mount.wait-=cycle;continue;}
    const period=k.id?beams[i][2]:guns[i][3];
    const base=k.id?beams[i][3]:guns[i][4];
    const power=pattern*scale*2*period/base;
    mount.wait+=period-cycle;
    fireMount(mount,i,power);
  }
  if(!fired)return -1;
  k.salvos=(k.salvos||0)+1;
  if(!k.id&&level(7)&&k.salvos%(6-level(7))===0)
    for(const side of [-1,1])shot(p,a+side*Math.PI/2,4);
  if(k.id){
    if(fused||k.sync&&k.salvos%5===0)
      for(let j=-2;j<=2;j++)shot(s.goldStar,a+j*.18,fused?3:1.2,{color:'#ed99ff',size:8});
    if(fused)shot(p,a,9,{beam:true,color:'#fff',pierces:3},20);
  }
  return cycle;

  function fireMount(mount,i,power){
    function fan(count,spread,dmg,props,v){
      for(let j=0;j<count;j++){
        const offset=j-(count-1)/2,angle=a+offset*spread;
        const o=count===2?{x:p.x-14*offset*Math.sin(a),y:p.y+14*offset*Math.cos(a)}:p;
        shot(o,angle,dmg*power/count,props,v+2*r.velocity);
      }
    }
    if(!k.id){
      fired=true;
      const [,,seconds,,dmg]=guns[i],blast=fused||i===4||level(3)>0;
      if(!fused&&--mount.ammo<=0){mount.reload=Math.round(seconds*60*(1-.15*level(1)));sfx('switch');}
      fan(i===2?5+n:n,i===2?.13:n===2?0:.115,dmg,{
        size:[5,4,5,9,12,8][i],color:i===5?'#fff6bc':'#ff943e',plasma:blast,
        aoeRadius:blast?38+12*level(3)+18*level(6)+(i===4?38:0):0,
        pierces:level(2)+(i===5?3:0),bounces:level(4),frags:level(5)},[14,15,12,13,10,21][i]);
      return;
    }
    const [,cost,interval,dmg]=beams[i];
    // Limit the drain of fast emitters so a new beam still increases output.
    const drain=Math.min(cost,.72*interval)*(1-.15*level(2))*(1+.025*(count-1))/count;
    if(!fused&&p.boostMeter<drain){
      k.empty=true;return;
    }
    fired=true;
    if(!fused)p.boostMeter-=drain;
    const d=dmg*(k.sync?1.25:1);
    if(i===4){
      pulse(p,135+35*level(5),'#53fff3',d*power*r.damage);
      if(k.sync)pulse(s.goldStar,95+35*level(5),'#e988ff',d*.45*power*r.damage);
    }else{
      const wave=i===3;
      fan(wave?5+n+level(4):n,wave?.14+.016*level(4):n===2?0:.105,d,{
        size:wave?11:i===1?14:7,color:wave?'#88ffed':'#73caff',plasma:i===1,aoeRadius:i===1?85:0,
        pierces:level(3)+(i===5?2:0),beam:i===0||i===5},wave?10:i===1?11:18);
      if(i===2)s.triggerArc(3);
    }
  }
}
export function impact(b,e){
  if(b.frags){
    for(let j=0;j<b.frags*2;j++)shot(e,j*Math.PI/b.frags,Math.min(2,b.damage*.12),{size:4});
    b.frags=0;
  }
  if(!b.pierces)return false;
  (b.struck??=new Set()).add(e);b.pierces--;b.damage*=.78;
  return true;
}

export function mobility(){
  return [0.85,1,0.7,1.4,1][kit()?.id]??1;
}
function blink(x,y){
  const k=kit(),p=s.player,t=s.frameCount;
  pulse(p,50,'#a68aff');
  if(level(4)||k.sync)k.decoy={x:p.x,y:p.y,end:t+20+30*level(4)};
  p.x=Math.max(24,Math.min(s.canvas.width-24,x));
  p.y=Math.max(24,Math.min(s.canvas.height-24,y));
  s.run.glideX=s.run.glideY=0;
  k.phase=t+14+7*level(3);k.fracture=t+15*level(7);
  pulse(p,70,'#74faff');sfx('switch');
}
function escape(anchor=false){
  const p=s.player,g=s.goldStar;
  let x=g.x,y=g.y,best=-1;
  if(!anchor)for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b={x:p.x+110*Math.cos(a),y:p.y+110*Math.sin(a)};
    if(b.x<24||b.y<24||b.x>s.canvas.width-24||b.y>s.canvas.height-24)continue;
    let clear=170;
    for(const group of [s.lightning,s.enemies])for(const e of group)clear=Math.min(clear,distance(e,b)-(e.size||10)/2);
    if(clear>best){best=clear;x=b.x;y=b.y;}
  }
  blink(x,y);
}
export function blinkDash(dx,dy){
  const k=kit(),p=s.player;
  if(k?.id!==3)return false;
  const step=(86+25*level(2))/Math.max(.1,Math.hypot(dx,dy));
  blink(p.x+step*dx,p.y+step*dy);
  if(s.frameCount>=k.blinkAt)k.chain=0;
  k.blinkAt=s.frameCount+48;
  p.dashCooldown=++k.chain>=2+level(8)?60:9;
  return true;
}
export function defend(damage,contact){
  const k=kit(),t=s.frameCount,p=s.player;
  if(k?.id===2){
    if(level(6)&&t>=k.reactAt){pulse(p,105,'#ffb544',15*level(6));k.reactAt=t+60;}
    return damage*.6;
  }
  if(k?.id!==3)return damage;
  if(t<k.phase)return 0;
  if(contact)damage*=2;
  if(damage>=p.health+(p.shieldActive?p.shieldHealth:0)&&t>=k.saveAt){
    k.saveAt=t+1800-300*level(1);escape(k.sync);return 0;
  }
  return damage;
}
function armour(k,p,t){
  const count=(1+level(4)+(p.voltronMode?2:0))*4;
  k.plates.length=Math.min(count,k.plates.length);
  for(let i=0;i<count;i++){
    const ring=i>>2,a=t*.028*(ring%2?-1:1)+i*Math.PI/2+ring*.51;
    const plate=k.plates[i]??={hp:2+level(3),ready:0};
    plate.a=a;plate.x=p.x+(52+ring*24)*Math.cos(a);plate.y=p.y+(52+ring*24)*Math.sin(a);
    if(plate.hp<=0&&t>=plate.ready)plate.hp=2+level(3);
    if(k.sync&&plate.hp<=0)plate.ready--;
  }
  if(level(9)&&t%30===0)restoreShield(level(9));
  if(k.sync&&k.target){
    const a=bearing(p,k.target);
    k.wall={x:p.x+70*Math.cos(a),y:p.y+70*Math.sin(a),a};
    const g=s.goldStar;
    if(!g.collecting&&!p.voltronMode){
      g.x+=(k.wall.x-g.x)*.10;g.y+=(k.wall.y-g.y)*.10;
    }
  }else k.wall=null;
}
function restoreShield(n){
  const p=s.player;
  p.shieldHealth=Math.min(p.maxShieldHealth,p.shieldHealth+n);
  p.shieldActive=p.shieldHealth>0;
}
function fleet(k,p,t){
  const count=Math.min(6,2+s.run.escorts+level(7)),g=s.goldStar,e=k.target;
  const mode=!k.sync?'Orbit':p.health<p.maxHealth*.45?'Fortress':
    e&&(e.stage||e.ace||e.health>200)?'Execution':s.enemies.length>4?'Swarm':
    s.lightning.length>15||!e?'Orbit':'Spearhead';
  k.formation=mode;
  if(!g.alive||s.run.empUntil>t)return;
  for(let i=0;i<count;i++){
    const d=k.fleet[i]??={x:g.x,y:g.y,hp:45,ready:0,next:t+i*5};
    if(d.hp<=0){
      if(!d.ready)d.ready=t+330-60*level(6);
      const cost=14-3*level(6);
      if(t<d.ready||p.boostMeter<cost||p.voltronMode)continue;
      p.boostMeter-=cost;Object.assign(d,{x:g.x,y:g.y,hp:45,ready:0});
    }
    const victim=mode==='Swarm'?target(d):e;
    const a=t*.038+i*2*Math.PI/count,dist=mode==='Fortress'?36:72;
    let x=p.x+dist*Math.cos(a),y=p.y+dist*Math.sin(a);
    if(mode==='Spearhead'){x=p.x+(i-(count-1)/2)*35;y=p.y-90+Math.abs(x-p.x)*.55;}
    if(mode==='Swarm'&&victim){x=victim.x+85*Math.cos(a);y=victim.y+85*Math.sin(a);}
    const step=Math.min(1,(4+level(9))/Math.max(1,Math.hypot(x-d.x,y-d.y)));
    d.x+=(x-d.x)*step;d.y+=(y-d.y)*step;
    if(t%60===0&&k.repairedAt!==t){
      k.repairedAt=t;
      p.health=Math.min(p.maxHealth,p.health+level(1)*(mode==='Fortress'?2:1));
      if(level(3))restoreShield(2*level(3));
    }
    if(!victim||t<d.next)continue;
    const angle=bearing(d,victim);
    if(d.hp<16&&level(5)){
      shot(d,angle,32*level(5),{drone:true,missile:true,homing:true,plasma:true,aoeRadius:85});
      d.hp=0;continue;
    }
    const damage=(6+2*level(0))*(1+(mode==='Execution'?.2:.1)*level(8));
    shot(d,angle,damage,{drone:true,color:'#eaadff',homing:mode==='Execution'});
    if(level(2)&&t>=(d.missileAt||0)&&t>=(k.volleyAt||0)){
      k.volleyAt=t+4;
      shot(d,angle,13,{drone:true,homing:true,missile:true,color:'#ffd666'},9);
      d.missileAt=t+150-28*level(2);
    }
    d.next=t+(p.voltronMode?12:36-4*level(9));
  }
  if(p.voltronMode&&e&&t%5===0){
    const o={x:p.x+115*Math.cos(t),y:p.y+115*Math.sin(t)};
    shot(o,bearing(o,e),12,{drone:true,homing:true,color:'#fbdcff'});
  }
}
// Called before enemy displacement. Zero consumes the round.
export function field(l){
  const k=kit(),p=s.player,t=s.frameCount;
  if(!k)return 1;
  const d=distance(l,p);
  if(k.id===4){
    if(!s.goldStar.alive||s.run.empUntil>t)return 1;
    for(const drone of k.fleet)if(drone.hp>0){
      const gap=distance(l,drone);
      if(level(4)&&gap<45&&t>=(drone.block||0)){drone.block=t+70-16*level(4);pulse(l,22,'#f193ff');return 0;}
      if(gap<12){drone.hp-=l.damage||15;pulse(l,18,'#ffd071');return 0;}
    }
    return 1;
  }
  if(k.id===2){
    if(d>200&&(!k.sync||distance(l,s.goldStar)>=90))return 1;
    if((k.sync||level(2))&&t>=k.chaffAt&&(l.destination||d<95)){
      k.chaffAt=t+150-30*level(2);pulse(p,110,'#fff5b7');
      if(l.destination)l.destination={x:p.x+(p.x<150?150:-150),y:p.y};
      else {l.dx=(l.x-p.x)*.1;l.dy=(l.y-p.y)*.1;}
    }
    if(level(7)&&d<108&&t>=k.interceptAt){k.interceptAt=t+34-9*level(7);pulse(l,28,'#88ffff');return 0;}
    const plate=k.plates.find(o=>o.hp>0&&distance(l,o)<19);
    if(plate||k.wall&&distance(k.wall,l)<32&&t>=(k.wallAt||0)){
      if(p.voltronMode)shot(l,bearing(l,p)+Math.PI,17,{homing:true});
      else if(plate){if(--plate.hp<=0)plate.ready=t+420;}
      else k.wallAt=t+45;
      pulse(l,26,'#5cf9ff');return 0;
    }
    return d<96+24*level(5)||k.sync&&distance(l,s.goldStar)<90?.78-.13*level(5):1;
  }
  if(k.id!==3&&k.id!==1)return 1;
  if(!l.grazed&&d>p.size/2+3&&d<p.size/2+18){
    l.grazed=true;recharge(k.id===3?1+level(6):level(6));
  }
  if(k.id===1)return 1;
  if(k.decoy?.end>t&&!l.lured&&distance(k.decoy,l)<100){
    const a=bearing(l,k.decoy),v=Math.hypot(l.dx,l.dy);
    l.dx=v*Math.cos(a);l.dy=v*Math.sin(a);l.lured=true;
  }
  if((level(5)||k.sync)&&d<36&&t>=k.reflexAt&&t>=k.phase){
    k.reflexAt=t+330-65*level(5);escape();
  }
  if(p.voltronMode)return .12;
  if(t<k.fracture)return .24;
  return d<94+24*level(0)||k.sync&&distance(s.goldStar,l)<95?.58-.10*level(0):1;
}
export function specialtyTick(){
  const k=kit(),p=s.player,g=s.goldStar,r=s.run,t=s.frameCount;
  if(!k||s.waveTransition||p.health<=0)return;
  const online=g.alive&&g.health>0&&!(r.empUntil>t);
  k.sync=online&&(p.voltronMode||distance(p,g)<=Math.max(90,s.goldStarAura.radius));
  if(k.id===2||k.id===4)k.target=target(p,true);
  k.mode=online?k.sync?kits[k.id][1]:'Scout':'Offline';
  if(online&&!k.sync){
    recharge(.12*r.regen);
    if(t%35===0){
      const e=target(g,true);
      if(e)shot(g,bearing(g,e),7,{drone:true,color:'#ffe88c'});
    }
  }
  if(k.id===0){
    let loading=false;
    for(const m of k.mounts)if(m.reload>0&&!p.voltronMode){
      m.reload=Math.max(0,m.reload-(k.sync?1.35:1));
      if(!m.reload){m.ammo=capacity(m.i);sfx('switch');}
      else loading=true;
    }
    if(k.sync&&!p.voltronMode&&t%(loading?15:48)===0){
      const e=target(g,false,true);
      if(e)shot(g,bearing(g,e),7,{drone:true,plasma:true,aoeRadius:46,color:'#ffa654'});
    }
  }else if(k.id===1){
    if(r.empUntil>t&&r.empUntil!==k.empEnd){
      const scale=1-.24*level(7);
      p.boostMeter=Math.max(0,p.boostMeter-65*scale);
      r.empUntil=k.empEnd=t+Math.ceil((r.empUntil-t)*scale);
      k.empty=true;
    }
    if(k.empty)r.burnout=true;
    if(k.sync)recharge(.12*r.regen);
    if(k.empty&&p.boostMeter>=p.maxBoostMeter*.65){k.empty=false;r.burnout=false;}
  }else if(k.id===2)armour(k,p,t);
  else if(k.id===3){
    if(p.voltronMode&&t%48===0){
      escape();for(let i=0;i<8;i++)shot(p,i*Math.PI/4,12,{homing:true});
    }else if(k.sync&&level(9)&&p.health<p.maxHealth*.3&&t>=k.recallAt){
      escape(true);k.recallAt=t+720-120*level(9);
    }
  }else fleet(k,p,t);
}
export function drawSpecialty(c){
  const k=kit(),p=s.player,t=s.frameCount;
  if(!k)return;
  const color=['#ffb65a','#72ffe9','#58dcff','#bcaaff','#f69cff'][k.id];
  c.save();
  function arc(o,r,col,alpha=1,start=0,end=2*Math.PI,width=2){
    c.strokeStyle=col;c.globalAlpha=alpha;c.lineWidth=width;c.beginPath();c.arc(o.x,o.y,r,start,end);c.stroke();c.globalAlpha=1;
  }
  k.effects=k.effects.filter(f=>t-f.t<18);
  for(const f of k.effects){const u=(t-f.t)/18;arc(f,f.r*u,f.color,1-u);}
  if(k.id===2||k.id===3){
    const u=t%70/70;
    arc(p,(k.id===2?96+24*level(5):94+24*level(0))*u,color,.55*(1-u));
    if(k.sync)arc(s.goldStar,90*u,color,.45*(1-u));
    for(const o of k.plates)if(o.hp>0)arc(p,distance(o,p),color,.86,o.a-.27,o.a+.27,6);
    if(k.wall&&t>=(k.wallAt||0))arc(p,70,'#fff',.8,k.wall.a-.45,k.wall.a+.45,4);
    if(k.decoy?.end>t)arc(k.decoy,17,color,.8);
    if(t<k.phase)arc(p,26,'#fff');
  }
  if(k.id===4&&s.goldStar.alive)for(const d of k.fleet)if(d.hp>0){
    arc(d,7,color,1,0,Math.PI*2,4);arc(d,11,'#fff',.9,-1.57,-1.57+6.28*d.hp/45);
  }
  const detail=k.id===0?(p.voltronMode?'Unlimited ammo':k.mounts.map(m=>m.reload?'R'+Math.ceil(m.reload/(k.sync?81:60)):m.ammo).join(' / ')):
    k.id===1?(k.empty?'BACKUP':k.mounts.length+' emitters')+'  '+Math.floor(p.boostMeter):
    k.id===2?'Plates '+k.plates.filter(o=>o.hp>0).length+'/'+k.plates.length:
    k.id===3?(t<k.saveAt?'Dodge '+Math.ceil((k.saveAt-t)/60)+'s':'Dodge ready'):
    (k.formation||'Orbit')+' '+k.fleet.filter(d=>d.hp>0).length+'/'+k.fleet.length;
  c.font='bold 13px monospace';c.textAlign='center';
  const w=Math.min(290,s.canvas.width-12),x=s.canvas.width/2;
  c.fillStyle='#040d20dc';c.fillRect(x-w/2,139,w,20);
  c.fillStyle=color;c.fillText((k.mode||'Scout')+'  /  '+detail,x,153,w-8);
  c.restore();
}
