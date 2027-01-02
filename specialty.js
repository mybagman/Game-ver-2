import {ageConduits,relayFrom} from './conduits.js';
import {reach,emitters,auraRadius,forkRange,plasmaAim} from './energy.js';
import {calculateRegionTransparency} from './drawing/UI.js';
import {auxiliaries,batteryStep,rearMine} from './ordnance.js';
import {step,foreground} from './ultimate.js';
import {rechargeShield} from './shields.js';
import {actionLabel,beamTick,drawCannon,canOvercharge} from './classActions.js';
import {deceptionTick,drawDeception} from './subterfuge.js';
import {fitArmour,ramTick,heavyDocked,bowBlock} from './heavyGlitch.js';
import {syncBattery,recoveryRate,energyPower,hullDocked} from './tesla.js';
import {deploy,orderStatus,dockWingman,wingman,coverFire,reloadRate,engineSpeed} from './glitch.js';
import {arm,cool,recoil,finishReload,flankSpeed,siegeShell} from './ballistics.js';
import {tether,tickCaster,drawArsenal,chargeGlows,powerOffline,laserDrawing} from './arsenal.js';
import {respawnRate,commanderItems,fleet,blockShot,drawFleet} from './commander.js';
import * as s from './state.js';
import {sfx} from './sound.js';

// Each row is a workshop choice, followed by the kit's exclusive modules.
const laserCost=100/30;
const kits=[
  ['Ballistics','Gunner',0,'30 shots. Your main gun always reloads.','Gunship broadsides'],
  ['Energy','Reactor',0,reach.ionLaser+'px ion gun. More active weapons drain more boost.','Piercing beams and reactor bursts'],
  ['Heavy Armour','Sentinel',1,'Hits drain boost. Dodge for 3s to recharge.','Armoured ram and multiple winch cables'],
  ['Evasion','Phantom',1,'Dodge fast. Fly close to hit harder.','Phase blades and decoy crossfire'],
  ['Drone Commander','Commander',2,'Tap +1 Drone just before a rebuild finishes.','Stock gun. Build a new fleet from zero.']
];
// Magazine, seconds to reload, frames between shots, base damage.
const guns=[
  ['Machine gun',30,2.4,5,10],['Gatling cannon',30,4,3,6],
  ['Scatter cannon',8,2.8,26,48],['Heavy autocannon',14,3.6,18,34],
  ['Explosive cannon',2,5,60,118],['Siege railgun',1,7,90,200]
];
// Charge per volley, frames, base damage. Cost is shared across installed emitters.
const beams=[
  ['Ion gun',laserCost,5,12],['Plasma cannon',0,300,92],['Lightning beam',4,5,6],
  ['Microwave',13,300,108],['Expanding aura',28,28,44],['Particle beam',3.3,3,6],
  ['Plasma missile',9,105,66],['Photon bomb',14,210,120]
];
const modules=[
  [
    ['Extended magazine','+25% rounds per rank.'],['Fast reload','−15% reload time per rank.'],
    ['Piercing rounds','Pass through one more enemy per rank.'],['Explosive ammo','Adds blast damage to direct hits.'],
    ['Fragmentation','Two extra fragments per impact per rank.'],
    ['Blast radius','+18px to explosions per rank.'],['Side missiles','Launch homing missiles from both sides. Faster per rank.'],
    ['Bullet hose','Faster light rounds. Track one target at 100–360px for up to +55%.',1],
    ['Arc caster','Stick a charge. Three follow-up hits chain a blast through four foes and erase nearby shots.',1],
    ['Rockets','Single rocket → twin rockets → heavy twins.']
  ],[
    ['Boost capacity','+30 maximum charge per rank.'],['Regeneration','+30% charge recovery per rank.'],
    ['Efficiency','−15% weapon drain per rank.'],['Penetration','Pass through one extra enemy per rank.'],
    ['Wave width','Wider crescents and more wave shots.'],['Aura radius','+35px energy field radius per rank.'],
    ['Absorption','Grazing a shot restores charge.'],['EMP resistance','Reduces extra drain and EMP duration.'],
    ['Overcharger','Start at 75% power. Hits build fire rate. Split at 60% momentum. Damage resets it.',1],
    ['Tether beam','Drain boost to lock on within '+reach.tether+'px. Cover breaks the link.',1],
    ['Lightning conduits','Drop rods that split lightning into longer arcs.']
  ],[
    ['Reinforced hull','+25 hull and repair per rank.'],['Shield generators','+20 boost and shield capacity per rank.'],
    ['Chaff','Deflect incoming shells and aimed rounds.'],['Orbital armour','More hits per armour plate.'],
    ['Layered armour','One extra ring per rank.',2],['Suppression field','Stronger and wider slow zones.'],
    ['Reactive armour','Burst on damage. Higher ranks hit harder.'],['Interceptor guns','Shoot down nearby rounds more often.'],
    ['Kinetic ram','+20 direct ram damage per rank.'],['Shield recharge','Recover 1 boost/s per rank after 3s without damage.'],
    ['Ablative lining','Block 1 more damage per hit, up to half.'],
    ['Life siphon','+1% drain and +0.5 hull per second to the cap.'],
    ['Nanite repair','Heal 1 hull per second after 3s without hull damage.'],
    ['Damage refund','Recover 10% of hull lost after 2 seconds.'],
    ['Emergency patch','Below 35% hull, repair 10 HP. 15s cooldown.'],
    ['Rapid rearm','Reduce ram cooldown by 0.5s per rank.'],
    ['Breach wave','Extend the ram shockwave by 20px per rank.'],
    ['Brace','Take 15% less collision damage per rank.']
  ],[
    ['Temporal aura','Stronger shot slowdown and 10% more beam resistance per rank.'],['Second chance','Shorter lethal dodge cooldown.'],
    ['Blink','Increase dash teleport distance.'],['Phase shift','Extend invulnerability after blinking.'],
    ['Afterimage','Blink or incoming fire deploys a decoy that draws aim and catches shots.'],['Reflex drive','Auto-dodge shots and cut beam cooldown by 0.75s per rank.'],
    ['Graze','Near misses restore boost.'],['Time fracture','Slow all shots after blinking.'],
    ['Chain teleport','Consecutive blinks before cooldown.',2],['Emergency recall','Return to Glitch on low hull.'],
    ['Pursuit','Refresh blink on a kill or six hits on one foe. 2s recovery, shorter per rank.'],
    ['Strafe drive','Firing gives brief speed bursts. +20% movement per rank.'],
    ['Phase blade','Blink to cut bullets ahead for 0.2s. Each rank widens the arc.']
  ]
];
// The opening choice fixes the workshop pool until the next run.
// Module IDs refer to the Heavy Armour rows above, in offer order.
const tanks=[
  {name:'Barrier',title:'Barrier / Mitigation',color:'#58dcff',
    desc:'+30 boost capacity and block 1 damage per hit, up to half.',
    hint:'Shields and plates charge a piercing kinetic cannon.',
    skills:[1,10,9,3,2,5,4,7]},
  {name:'Sustain',title:'Sustain / Drain',color:'#68ffbc',
    desc:'Heal 4% of damage dealt, up to 2 hull per second.',
    hint:'Repairs fuel a damaging pulse. Excess healing counts twice.',
    skills:[11,12,13,14,0,6]},
  {name:'Soak',title:'Soak / Engage',color:'#ffb35e',
    desc:'+60 hull, dash and automatic close-range ram.',
    hint:'Ram for +20% max hull damage. Guns hit 25% harder for 2s.',
    skills:[0,8,17,15,16,6,5]}
];
function tankChoices(k,row){
  if(!k.tank)return tanks.map(build=>({
    ...row(build.title,build.desc,build.hint,1,0,1,0,()=>{
      if(k.tank)return;
      k.tank=build.name;k.tint=build.color;
      if(k.tank==='Barrier'){k.kinetic=0;shield(30);}
      if(k.tank==='Sustain'){k.reactor=0;k.drain=0;k.refund=0;k.hullHit=0;k.patchReady=0;}
      if(k.tank==='Soak'){hull(60);s.player.dashLevel=Math.max(1,s.player.dashLevel);}
    }),tint:build.color,build:true
  }));
  const build=tanks.find(b=>b.name===k.tank);
  return build.skills.map(i=>{
    const [name,desc,max=3]=modules[2][i],rank=level(i);
    return row(name,desc,build.title+' • Heavy Armour',1,rank,max,
      rank<max?[20,35,55][rank]:undefined,()=>upgrade(2,i));
  });
}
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
function flightSystems(){
  return {plates:[],fleet:[],effects:[],kinetic:0,reactor:0,drain:0,refund:0,hullHit:0,patchReady:0,
    blinkAt:0,beamAt:0,phase:0,chain:0,saveAt:0,reflexAt:0,recallAt:0,interceptAt:0,chaffAt:0,reactAt:0,fracture:0};
}
// Carry the workshop selections across, building clean combat systems just
// once per stage. Remember applied capacity bonuses so they never stack.
export function refitKit(){
  const {id,name,mods,mounts,tank,tint,types,rope,wingman:old,glitchArmour,extraCapacity,
    purchases,steps,last,shown}=kit();
  const k=s.run.kit={...flightSystems(),id,name,mods,mounts,tank,tint,types,rope,glitchArmour,
    extraCapacity,purchases,steps,last,shown,docked:true};
  wingman(old?.ranks);
  if(id===1)syncBattery(k);
  if(id===2)fitArmour(k);
}
function choose(id){
  const p=s.player;
  s.run.guard=true;
  s.run.kit={...flightSystems(),id,mods:[],mounts:id<2?[id?{i:0,ammo:0,reload:0,wait:0}:arm(0,guns[0][1])]:[]};
  if(id===2){hull(80);s.run.kit.rope=2;}
  if(id===3){hull(-40);p.maxShieldHealth/=2;p.shieldHealth/=2;p.dashLevel=Math.max(1,p.dashLevel);}
  s.miniDrones.length=0;
  if(id===4)s.run.kit.types=[];
}
function upgrade(id,i){
  const k=kit(),p=s.player;
  k.mods[i]=level(i)+1;
  if(id===0&&i===0)for(const m of k.mounts){
    m.capacity=capacity(m.i);
    if(m.ammo)m.ammo=m.capacity;
  }
  if(id===1&&i===8)k.heat=0;
  if(id===1&&i===0){p.boostCapacity+=30;p.boostMeter+=30;}
  if(id===1&&i===1)s.run.regen+=.30;
  if(id===2&&i===0)hull(25);
  if(id===2&&i===1)shield(20);
  if(id===2&&i===3)for(const plate of k.plates)if(plate.hp>0)plate.hp++;

}
export function specialtyItems(){
  const k=kit();
  function row(name,desc,hint,lane,rank,max,cost,install){
    return {name,desc,hint,lane,rank,max,cost,install,weapon:true,special:true,owned:rank>0};
  }
  if(!k)return kits.map(([name,ai,lane,desc],id)=>({
    name,desc,lane,classId:id,hint:'Fusion • '+kits[id][4],cost:0,starter:true,
    install(){
      choose(id);
      s.run.kit.name=name;
      s.run.path.push({id:0,lane,rank:1});
    }
  }));
  const {id}=k,[name,ai,lane]=kits[id],list=[];
  if(id===2)return tankChoices(k,row);
  if(id===4)return commanderItems(k,row);
  if(id<2)(id?beams:guns).forEach(([title,a,b],i)=>{
    if(k.mounts.some(m=>m.i===i))return;
    const desc=id?[
      '',reach.fluxOrb+'px • Free when fired alone. Curves up in air and spreads in space.',
      reach.arcPulse+'px • Sustain lightning for 1.2s to reach 2.4× power.',
      'Heavy wave every 5s. Fades to zero at '+reach.sonicPulse+'px.',
      'Pulse within '+auraRadius(level(5))+'px of you and '+auraRadius(level(5),true)+'px of linked Glitch.',
      reach.particleGun+'px • Sustain a fast piercing beam.',
      reach.plasmaMissile+'px • Guided plasma strike with a 65px blast.',
      reach.photonBomb+'px • Homing bomb detonates in a 135px radius.'
    ][i]:null;
    list.push(row(title,id?desc:i===5?'Pierces 3 foes. Shock wave hits nearby ships. '+b+'s reload':i===4?'Two shells, 1s apart • '+b+'s reload':a+' rounds • '+b+'s base reload',
      id?i===1?b/60+'s independent recharge • Heavy recoil':a+' base boost • '+(b>=60?b/60+'s recharge':'Higher drain during volleys'):'Stacks with your weapons and reloads independently.',lane,0,1,35,()=>{
        k.mounts.push(id?{i,ammo:0,reload:0,wait:0}:arm(i,capacity(i)));
      }));
  });
  modules[id].forEach(([title,desc,max=3],i)=>{
    if(id===1&&i===10&&!k.mounts.some(m=>m.i===2))return;
    const rank=level(i);
    const next=Math.min(rank+1,max);
    const hint=id===3&&i===4?(2+next)+' shots • '+(1.5+(next-1)*.5)+'s lure • auto every '+(6-next)+'s':name+' • '+ai;
    if(id===1&&i===5)desc='Pulse radius increases to '+auraRadius(next)+'px for you and '+auraRadius(next,true)+'px for Glitch.';
    if(id===1&&i===10)desc='Glitch drops one rod on Tesla return. Max '+next+(next===1?' rod, ':' rods, ')+(next+1)+' targets within '+forkRange(next)+'px.';
    if(id===0&&i===9)desc=['','Fire a forward rocket every 1.2s.','Fire twin rockets together.','Larger twin rockets with more damage and blast radius.'][next];
    list.push(row(title,desc,hint,lane,rank,max,rank<max?[20,35,55][rank]:undefined,()=>upgrade(id,i)));
  });
  return list;
}

function shot(o,a,damage,props={},v=13){
  if(props.gun!=null&&kit()?.docked&&s.run.guard){
    v*=engineSpeed(kit());
    props.stabilized=true;
  }
  s.pushBullet({x:o.x,y:o.y,owner:'player',dx:Math.cos(a)*v,dy:Math.sin(a)*v,
    size:6,color:'#ffae54',damage,...props});
}
const bearing=(o,e)=>Math.atan2(e.y-o.y,e.x-o.x);
function target(o,priority=false,side=false){
  const focus=priority&&!side&&s.lunarFocus();
  if(focus)return focus;
  let best,score=Infinity;
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(!(e.health>0)||e.flyby||e.entry||e.shift||s.protectedLang(e)||e.type==='reflector'&&kit().id!==0&&!kit().fusionBay)continue;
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
  if(damage)for(const e of s.enemies)if(e.health>0&&!e.flyby&&distance(o,e)<r+(e.size||0)/2)s.damageEnemy(e,damage,kit().id===1?'energy':undefined);
}
function recharge(n){
  const p=s.player;
  if(p.boostMeter<p.maxBoostMeter&&!p.voltronMode&&!(s.run.empUntil>s.frameCount))p.boostMeter=Math.min(p.maxBoostMeter,p.boostMeter+n);
}
function inReach(k,i,d){
  if(!d)return true; // manual aim
  if(i===4)return s.enemies.some(e=>e.health>0&&!e.flyby&&(
    distance(s.player,e)<auraRadius(level(5))+(e.size||0)/2||
    k.sync&&distance(s.goldStar,e)<auraRadius(level(5),true)+(e.size||0)/2));
  return d<=reach[emitters[i]]||i===2&&!!relayFrom(s.player);
}
const freeShot=()=>true;
// Charge once per weapon that fires, regardless of the number of pellets.
// Share a single budget between main mounts, EMP, cannon and auxiliary guns.
export function reactorVolley(){
  const k=kit(),p=s.player,t=s.frameCount;
  if(k?.id!==1||p.voltronMode||s.overcharging())return freeShot;
  let active=Number(!!k.link)+Number(k.cannon?.fire<=t&&t<k.cannon.end);
  let peak=0,total=0,paid=0;
  return (cost,stock=false)=>{
    const load=[100,125,150,180][Math.min(active,3)];
    // Largest draw plus 20% of the rest. Bill the difference so the same
    // volley costs the same in any purchase order. Only the ion gun can
    // spend the last fraction of a charge.
    const highest=Math.max(peak,cost);
    const bill=(highest+.2*(total+cost-highest))*(1-.15*level(2))*load/100;
    const drain=bill-paid;
    if(k.empty||p.boostMeter<=0||(!stock&&p.boostMeter+1e-8<drain))return false;
    p.boostMeter=Math.max(0,p.boostMeter-drain);
    if(p.boostMeter<1e-8)p.boostMeter=0;
    peak=highest;total+=cost;paid=bill;active++;
    k.load=load;k.loadUntil=t+10;
    if(stock)k.laserUntil=t+10;
    return true;
  };
}
export function primary(a,boost,fused=false,targetDistance=0,draw=null){
  const k=kit(),p=s.player,r=s.run;
  if(!k||k.id>1)return 0;
  const count=k.mounts.length;
  // One common trigger clock, independent firing intervals and magazines.
  // Share the burst budget. A slow cannon's volley has a fixed yield
  // independent of its cooldown, so longer waits cannot amplify damage.
  const scale=.42*(1+(k.id ? .23 : .19)*(count-1))/count;
  const hose=!k.id&&level(7);
  const hot=k.id&&level(8);
  const cycle=hose||k.mounts.some(m=>(k.id?beams[m.i][2]:guns[m.i][3])===3)?3:5;
  // All learned patterns contribute to one fan, with a bounded projectile count.
  const n=1+(r.twin?1:0)+(k.id?0:(r.triple?2:0)+(r.quad?3:0));
  const pattern=boost*(1+.06*(r.twin+(k.id?0:r.triple+r.quad)))*(fused?2:1);
  k.angle=a;
  if(!k.id||targetDistance<=reach.specialBeam)k.triggerAt=s.frameCount;
  if(k.id&&!fused&&powerOffline())return -1;
  if(k.id&&!fused&&r.empUntil>s.frameCount){
    shot(p,a,4,{color:'#adb7c9',emitter:'backupPulse'});return -2;
  }
  if(k.id&&!fused&&!draw)draw=reactorVolley();
  let fired=false;
  for(const mount of k.mounts){
    const i=mount.i;
    if(!fused&&!k.id&&(mount.reload||!mount.ammo||mount.vent))continue;
    if(mount.readyAt>s.frameCount)continue;
    if(mount.wait>0){mount.wait-=cycle;continue;}
    // Keep ready mounts charged until they can reach the target or a rod.
    if(k.id&&!inReach(k,i,targetDistance))continue;
    const period=k.id?beams[i][2]:hose&&!i?3:guns[i][3];
    const artillery=!k.id&&i>=4;
    const independent=k.id===1&&period>=60;
    const power=pattern*scale*(hot?.75+.0035*(k.heat||0):1)*(hose&&!i ? .6 : 1);
    // Artillery cycles on the simulation clock even if all other guns
    // are reloading. Rapid fire cannot turn a broadside into a stream.
    if(artillery)mount.readyAt=s.frameCount+period;
    else if(!independent)mount.wait+=period-cycle;
    fireMount(mount,i,power);
    if(k.id&&!fused&&powerOffline())break;
  }
  // Waiting mounts still consume one trigger interval. Polling them every
  // frame would speed up other guns whenever the main magazine runs dry.
  if(k.empty&&!fused)return -1;
  if(!fired)return -cycle;
  if(!k.id&&!fused)auxiliaries(k,p,a);
  if(k.id&&fused){
    for(let j=-2;j<=2;j++)shot(s.goldStar,a+j*.18,3,{color:'#ed99ff',size:8});
    shot(p,a,9,{beam:true,color:'#fff',pierces:3},20);
  }
  return cycle;

  function fireMount(mount,i,power){
    const t=s.frameCount;
    let aim=k.id||fused?a:a+recoil(mount)*(k.docked ? .9 : 1);
    if(k.id===1&&i===1&&s.wave<2&&targetDistance)aim=plasmaAim(a,targetDistance,6+2*r.velocity);
    const heavy=k.id?i===1:i===5;
    if(!k.id&&i>=4&&!fused)k.recoil=t+(i===4?10:16);
    function fan(count,spread,dmg,props,v){
      props.mountShot=true;
      if(!k.id)props.gun=i;
      props.heavy=heavy;
      // Keep most damage in the original pattern when the two wings open.
      const split=hot&&k.heat>=60&&!props.sonic;
      if(split){
        count+=2;spread=spread||.105;
      }
      for(let j=0;j<count;j++){
        const offset=j-(count-1)/2,angle=aim+offset*spread;
        const o=count===2?{x:p.x-14*offset*Math.sin(a),y:p.y+14*offset*Math.cos(a)}:p;
        if(props.sonic)props.segment=offset;
        const outer=j===0||j===count-1;
        const share=split?(outer ? .14 : .72/(count-2)):1/count;
        shot(o,angle,dmg*power*share,props,k.id?v+2*r.velocity:Math.min(v+3,v*.85+2*r.velocity));
      }
    }
    if(!k.id){
      fired=true;
      const [,,seconds,,dmg]=guns[i],blast=fused||i===4||level(3)>0;
      if(!fused&&--mount.ammo<=0){
        mount.duration=Math.round(seconds*60*(1-.15*level(1)));
        mount.reload=i===0||mount.spares?mount.duration:0;
        mount.wait=0;mount.capacity=capacity(i);sfx('magazine');
      }
      const sticky=!i&&level(8)&&(mount.sequence=(mount.sequence||0)+1)%9===1;
      if(sticky){
        shot(p,aim,dmg*power,{mountShot:true,gun:i,sticky:true,size:11,
          color:'#ff5637'},Math.min(17,13+2*r.velocity));
        return;
      }
      if(i===5){fan(n,n===2?0:.115,dmg,siegeShell(k.mods,fused),21);return;}
      fan(i===2?5+n:n,i===2?.13:n===2?0:.115,dmg,{
        gunSound:['rifle','rotary','buckshot','autocannon','shellGun'][i],
        tracker:!i&&hose,size:[5,4,5,9,12][i],color:'#ff943e',plasma:blast,
        aoeRadius:blast?38+12*level(3)+18*level(5)+(i===4?38:0):0,
        pierces:level(2),frags:level(4)},[hose?19:14,15,12,13,10][i]);
      return;
    }
    const emitter=emitters[i];
    const [,cost,,dmg]=beams[i];
    if(!fused&&!draw(cost,i===0))return;
    fired=true;
    if(beams[i][2]>=60){
      mount.readyAt=t+beams[i][2];
      if(!fused&&heavy)k.recoil=t+12;
    }
    const d=dmg*(k.sync?1.25:1)*energyPower(k);
    if(i>=6){
      const bomb=i===7;
      shot(p,aim,d*power,{emitter,mountShot:true,guidedEnergy:true,homing:true,
        homingStrength:bomb?.14:.21,aoeRadius:bomb?135:65,size:bomb?16:9,
        color:bomb?'#ffdc63':'#ff86f5'},bomb?6:11);
    }else if(i===2){
      // Sustain one arc along the firing direction. Its charge depends on
      // uninterrupted firing, independently of the laser's target lock.
      const last=k.arcBeam;
      const elapsed=last?t-last.at:Infinity;
      const charge=elapsed<=9?Math.min(72,last.charge+elapsed):0;
      const arc=k.arcBeam={at:t,charge,x:p.x,y:p.y};
      shot(p,a,d*power*(1+1.4*charge/72),{arc,emitter,mountShot:true,
        pierces:level(3),color:'#cb9fff',size:6},9);
    }else if(i===4){
      sfx(emitter);
      pulse(p,auraRadius(level(5)),'#53fff3',d*power*r.damage);
      if(k.sync)pulse(s.goldStar,auraRadius(level(5),true),'#e988ff',d*.45*power*r.damage);
    }else{
      const wave=i===3,spread=wave ? .14+.016*level(4) : n===2?0:.105;
      fan(wave?5+n+level(4):n,spread,wave?d*2:d,{
        emitter,sonic:wave?{x:p.x,y:p.y,angle:a,spread,born:s.frameCount}:null,
        size:wave?11:i===1?23:7,color:wave?'#88ffed':'#73caff',plasma:i===1,aoeRadius:i===1?85:0,
        pierces:level(3)+(i===5||i===1?2:0),beam:i===0||i===5},wave?10:i===1?6:18);
    }
  }
}
export function impact(b,e){
  if(b.frags){
    for(let j=0;j<b.frags*2;j++)shot(e,j*Math.PI/b.frags,Math.min(2,b.damage*.12),{size:4,fragment:true,fusionShot:b.fusionShot});
    b.frags=0;
  }
  if(!b.pierces)return false;
  (b.struck??=new Set()).add(e);b.pierces--;b.damage*=.78;
  return true;
}

export function mobility(){
  const k=kit();
  if(k?.id===3&&s.frameCount<k.strideEnd)return 1.4*(1+.2*level(11));
  const thrust=s.frameCount<k?.recoil&&!s.player.dashing?.65:1;
  const flanking=k?.id===0&&!s.run.guard&&s.goldStar.alive&&!s.player.voltronMode;
  const dockSpeed=flanking?flankSpeed(k,s.run,s.player):k?.id===1&&hullDocked() ? .85 : 1;
  return dockSpeed*(s.overcharging() ? .55 : 1)*thrust*engineSpeed(k)*([0.85,1,0.7,1.4,1][k?.id]??1);
}
function positionEcho(d,p){
  const {width,height}=s.canvas;
  d.x=Math.max(24,Math.min(width-24,p.x+d.offsetX));
  d.y=Math.max(24,Math.min(height-24,p.y+d.offsetY));
  // Keep the two ships distinct even if a blink ends against a wall.
  if(distance(d,p)<55){
    d.offsetX=p.x<width/2?90:-90;
    d.offsetY=0;
    d.x=p.x+d.offsetX;d.y=p.y;
  }
  d.rotation=p.rotation;
}
function afterimage(k,p,t,offsetX,offsetY){
  const rank=level(4),life=60+30*rank;
  const d=k.decoy={offsetX,offsetY,size:p.size,end:t+life,life,shots:2+rank,catches:[]};
  positionEcho(d,p);
  k.cloak=d.end;
  pulse(d,64,'#69fff2');
}
function interceptEcho(k,p,t,l,range){
  if(l.destination||l.wait>0)return false;
  const speed=Math.hypot(l.dx,l.dy);
  if(!speed)return false;
  const x=p.x-l.x,y=p.y-l.y;
  const threat=range<160&&x*l.dx+y*l.dy>0&&
    Math.abs(x*l.dy-y*l.dx)<speed*(p.size/2+(l.water||0)+3);
  if(threat&&!(k.decoy?.end>t)&&!(t<k.autoEchoAt)&&!p.invulnerable&&!p.boosting&&!s.phased()&&!p.voltronMode){
    const side=((s.canvas.width/2-p.x)*l.dy-(s.canvas.height/2-p.y)*l.dx>=0?100:-100)/speed;
    afterimage(k,p,t,l.dy*side,-l.dx*side);
    k.autoEchoAt=t+60*(6-level(4));
  }
  const d=k.decoy;
  if(!d||d.end<=t||!d.shots||(!threat&&distance(l,d)>24+speed))return false;
  // Take the shot out of collision handling immediately. Only its trail travels
  // to the hologram, so crossing that trail cannot hurt the player or Glitch.
  d.shots--;
  d.catches.push({x:l.x,y:l.y,t});
  pulse(d,37,'#98f9ff');
  return true;
}
function blink(x,y){
  const k=kit(),p=s.player,t=s.frameCount;
  pulse(p,50,'#a68aff');
  const a=Math.atan2(y-p.y,x-p.x);
  const oldX=p.x,oldY=p.y;
  if(level(12))k.blade={a,end:t+12};
  p.x=Math.max(24,Math.min(s.canvas.width-24,x));
  p.y=Math.max(24,Math.min(s.canvas.height-24,y));
  s.run.glideX=s.run.glideY=0;
  if(level(4))afterimage(k,p,t,oldX-p.x,oldY-p.y);
  else if(k.sync)k.decoy={x:oldX,y:oldY,end:t+20};
  // Phasing sheds soft control effects. Hard captures still lock manual input.
  p.slowTimer=0;
  if(s.run.yard)s.run.yard.mistSlow=0;
  if(s.run.pair){s.run.pair.snare=0;s.run.pair.pull=0;}
  k.phase=t+14+7*level(3);k.fracture=t+15*level(7);
  pulse(p,70,'#74faff');sfx('switch');
}
function escape(anchor=false,beamAngle=null){
  const p=s.player,g=s.goldStar;
  let x=g.x,y=g.y,best=-1;
  if(!anchor)for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b={x:p.x+110*Math.cos(a),y:p.y+110*Math.sin(a)};
    if(b.x<24||b.y<24||b.x>s.canvas.width-24||b.y>s.canvas.height-24)continue;
    let clear=170;
    for(const group of [s.lightning,s.enemies])for(const e of group)clear=Math.min(clear,distance(e,b)-(e.size||10)/2);
    // Prefer open space perpendicular to the beam, including at screen edges.
    if(beamAngle!==null)clear+=150*Math.abs(Math.sin(a-beamAngle));
    if(clear>best){best=clear;x=b.x;y=b.y;}
  }
  blink(x,y);
}
// A locked ray has no moving projectile for field() to intercept. Resolve
// only an actual overlap, leaving the attack's normal single-hit rules intact.
export function beamHit(hurt,damage,angle){
  const k=kit(),p=s.player,t=s.frameCount;
  if(k?.id===2&&Number.isFinite(angle)){
    hurt(damage,false,true,{dx:Math.cos(angle),dy:Math.sin(angle)},true);return true;
  }
  if(k?.id!==3){hurt(damage);return true;}
  if(p.invulnerable||p.boosting||p.ramMode||p.dashing||p.health<=0||t<k.phase)return false;
  if(t>=(k.beamAt??0)){
    k.beamAt=t+300-45*level(5);
    escape(false,angle);
    return false;
  }
  // Keep shield absorption and Second Chance in the normal damage path.
  hurt(damage*(.75-.1*level(0)));
  return t>=k.phase;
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
export function absorb(amount){
  const k=kit();
  if(k?.id===1)s.player.boostMeter=Math.max(0,s.player.boostMeter-amount*.5);
  if(k?.tank==='Barrier'&&amount>0)k.kinetic=Math.min(24,(k.kinetic||0)+amount);
}
export function defend(damage,contact,shield){
  const k=kit(),t=s.frameCount,p=s.player;
  if(k?.id===2){
    if(level(6)&&t>=k.reactAt){pulse(p,105,'#ffb544',15*level(6));k.reactAt=t+60;}
    const reduced=damage*.78*(contact&&k.ultimate?.n===3?.15:1);
    if(k.tank==='Barrier')return Math.max(reduced*.5,reduced-1-level(10));
    if(k.tank==='Soak'&&contact)return reduced*(1-.15*level(17));
    return reduced;
  }
  if(k?.id!==3)return damage;
  if(t<k.phase)return 0;
  if(contact)damage*=2;
  if(damage>=p.health+shield&&t>=k.saveAt){
    k.saveAt=t+1800-300*level(1);escape(k.sync);return 0;
  }
  return damage;
}
function mendHull(k,p,t){
  // Pay out once per second, including excess healing at full hull.
  let heal=0;
  if(t%60===0){
    heal=k.drain;k.drain=0;
    if(t-k.hullHit>=180)heal+=level(12);
  }
  if(k.refund&&t>=k.refundAt){heal+=k.refund;k.refund=0;}
  if(level(14)&&p.health<p.maxHealth*.35&&t>=k.patchReady){
    heal+=10*level(14);k.patchReady=t+900;
  }
  if(heal>0&&s.repairHull(heal)>0)pulse(p,49,k.tint);
  if((k.reactor||0)<12||s.enteringBattle()||t<(k.pulseAt||0))return;
  // A reactor pulse cannot leech from its own damage.
  const radius=255;
  let fired=false;
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(e.health<=0||e.flyby||e.entry||e.shift||e.releasing||e.type==='diamond'&&!e.vulnerable)continue;
      if(distance(p,e)>radius+(e.size||0)/2)continue;
      s.damageEnemy(e,32*s.run.damage,'reactor');
      fired=true;
    }
  }
  if(fired){
    k.reactor=0;k.pulseAt=t+90;
    pulse(p,radius,k.tint);sfx('repulseGun');
  }
}
function armour(k,p,t){
  if(k.tank==='Sustain')mendHull(k,p,t);
  if(k.tank==='Barrier'&&k.kinetic>=24&&k.target&&!s.enteringBattle()&&t>=(k.cannonAt||0)){
    shot(p,bearing(p,k.target),42,{heavy:true,size:14,pierces:2,ballistic:'siegeGun'},19);
    k.kinetic=0;k.cannonAt=t+105;pulse(p,65,k.tint);sfx('siegeGun');
  }
  const count=(1+level(4)+(p.voltronMode?2:0))*4;
  k.plates.length=Math.min(count,k.plates.length);
  for(let i=0;i<count;i++){
    const ring=i>>2,a=t*.028*(ring%2?-1:1)+i*Math.PI/2+ring*.51;
    const plate=k.plates[i]??={hp:1+level(3),ready:0};
    plate.a=a;plate.x=p.x+(52+ring*24)*Math.cos(a);plate.y=p.y+(52+ring*24)*Math.sin(a);
    if(plate.hp<=0&&t>=plate.ready)plate.hp=1+level(3);
    if(k.sync&&plate.hp<=0&&t%4===0)plate.ready--;
  }
  if(level(9)&&t%60===0&&!s.shieldDelay())restoreShield(level(9));
  if(heavyDocked()&&!s.enteringBattle())ramTick(k,wingman(),shot);
  if(p.voltronMode&&k.target){
    const a=bearing(p,k.target);
    k.wall={x:p.x+70*Math.cos(a),y:p.y+70*Math.sin(a),a};
  }else k.wall=null;
}
function restoreShield(n){
  const p=s.player;
  rechargeShield(p,'shieldHealth',p.maxShieldHealth,n);
  p.shieldActive=p.shieldHealth>0;
}
// Called before enemy displacement. Zero consumes the round.
export function field(l){
  const k=kit(),p=s.player,t=s.frameCount;
  if(!k)return 1;
  const d=distance(l,p);
  if(k.id===4)return blockShot(k,l,t,pulse);
  if(k.id===2){
    const blocked=bowBlock(k,l);
    if(blocked){
      if(blocked==='absorb')absorb(l.damage??8);
      pulse(l,18,'#8aeaff');return 0;
    }
    if(d>200&&(!k.sync||distance(l,s.goldStar)>=90))return 1;
    let ready=p.voltronMode||t>=(k.gridAt||0);
    if(ready&&(k.sync||level(2))&&t>=k.chaffAt&&(l.destination||d<95)){
      ready=p.voltronMode;
      k.gridAt=t+36;k.chaffAt=t+150-30*level(2);pulse(p,110,'#fff5b7');
      if(l.destination)l.destination={x:p.x+(p.x<150?150:-150),y:p.y};
      else {l.dx=(l.x-p.x)*.1;l.dy=(l.y-p.y)*.1;}
    }
    if(ready&&level(7)&&d<108&&t>=k.interceptAt){k.gridAt=t+36;k.interceptAt=t+74-10*level(7);pulse(l,28,'#88ffff');return 0;}
    const plate=k.plates.find(o=>o.hp>0&&distance(l,o)<19);
    // One impact at a time. Bursts can pass through while the grid resets.
    if(ready&&(plate||k.wall&&!s.isKinetic(l)&&distance(k.wall,l)<32&&t>=(k.wallAt||0))){
      k.gridAt=t+36;
      absorb(l.damage??8);
      if(p.voltronMode)shot(l,bearing(l,p)+Math.PI,17,{homing:true});
      else if(plate){if(--plate.hp<=0)plate.ready=t+480;}
      else k.wallAt=t+100;
      pulse(l,26,'#5cf9ff');return 0;
    }
    return d<96+24*level(5)||k.sync&&distance(l,s.goldStar)<90?.78-.13*level(5):1;
  }
  if(k.id!==3&&k.id!==1)return 1;
  if(!l.grazed&&d>p.size/2+3&&d<p.size/2+18){
    l.grazed=true;recharge(k.id===3?1+level(6):level(6));
  }
  if(k.id===1)return 1;
  if(k.blade?.end>t&&d<=84&&Math.cos(bearing(p,l)-k.blade.a)>.5-.18*(level(12)-1)){
    pulse(l,19,'#bafcff');sfx('parry');return 0;
  }
  if(level(4)){
    if(interceptEcho(k,p,t,l,d))return 0;
  }else if(k.decoy?.end>t&&!l.lured&&distance(k.decoy,l)<100){
    const a=bearing(l,k.decoy),v=Math.hypot(l.dx,l.dy);
    l.dx=v*Math.cos(a);l.dy=v*Math.sin(a);l.lured=true;
  }
  if((level(5)||k.sync)&&d<36&&t>=k.reflexAt&&t>=k.phase){
    k.reflexAt=t+330-65*level(5);escape();
  }
  return temporalSpeed(l,d);
}
export function temporalSpeed(l,d=distance(l,s.player)){
  const k=kit(),p=s.player;
  if(k?.id!==3)return 1;
  if(p.voltronMode)return .12;
  if(s.frameCount<k.fracture)return .24;
  return d<94+24*level(0)||k.sync&&distance(s.goldStar,l)<95?.58-.10*level(0):1;
}
export function specialtyTick(){
  const k=kit(),p=s.player,g=s.goldStar,r=s.run,t=s.frameCount;
  if(!k||s.waveTransition||p.health<=0)return;
  const online=g.alive&&g.health>0&&!(r.empUntil>t);
  if(k.ultimate){
    const enemy=s.enteringBattle()?null:target(p,true);
    step(k,p,enemy,pulse);
    if(k.id===0)batteryStep(k,p,enemy,target);
  }
  if(k.id===2)fitArmour(k);
  if(online&&r.guard&&!p.voltronMode&&!g.voltronMerged)dockWingman();
  else{
    k.docked=false;
    if(k.id===1)syncBattery(k);
  }
  if(k.id===3)deceptionTick(k,t);
  if(k.id===2)k.target=target(p,true);
  if(online&&!r.guard&&!p.voltronMode)deploy(k.id===2?k.target:target(g,true));
  k.sync=online&&(p.voltronMode||(k.id===0?k.docked:distance(p,g)<=Math.max(90,s.goldStarAura.radius)));
  k.mode=orderStatus();
  if(online&&!k.sync&&!laserDrawing())recharge(.12*recoveryRate());
  if(k.id===0){
    if(k.lock&&t>=k.lockUntil){k.focus=0;k.lock=null;}
    tickCaster(k,t);
    if(!k.ultimate&&r.rear)rearMine(k,p,t);
    for(const m of k.mounts){
      cool(m);
      if(!m.reload)continue;
      m.reload=Math.max(0,m.reload-(p.voltronMode?2.5:reloadRate(k)));
      if(!m.reload){finishReload(m);sfx('magazine');}
    }
    if(online&&r.guard&&k.docked&&!p.voltronMode)coverFire();
  }else if(k.id===1){
    ageConduits(k);
    if(k.arcBeam&&(t-k.arcBeam.at>9||k.empty||r.empUntil>t||s.enteringBattle()))k.arcBeam=null;
    if(r.empUntil>t&&r.empUntil!==k.empEnd){
      const scale=1-.24*level(7);
      p.boostMeter=Math.max(0,p.boostMeter-(r.pair?.page?.id===2?35:65)*scale);
      r.empUntil=k.empEnd=t+Math.ceil((r.empUntil-t)*scale);
      powerOffline();
    }
    if(!powerOffline()&&level(9)&&!s.enteringBattle()){
      tether(k,p,t);
      powerOffline();
    }
    if(k.sync&&!laserDrawing())recharge(.12*recoveryRate());
    powerOffline();
    beamTick(k,p,t);
  }else if(k.id===2)armour(k,p,t);
  else if(k.id===3){
    const d=k.decoy;
    if(d&&t>=d.end)k.decoy=null;
    else if(d&&level(4))positionEcho(d,p);
    if(p.voltronMode&&!s.enteringBattle()&&t%48===0){
      escape();for(let i=0;i<8;i++)shot(p,i*Math.PI/4,12,{homing:true});
    }else if(k.sync&&level(9)&&p.health<p.maxHealth*.3&&t>=k.recallAt){
      escape(true);k.recallAt=t+720-120*level(9);
    }
  }else{
    fleet(k,p,t,shot,s.enteringBattle()?()=>null:target,pulse);
    if(online&&(k.fusionBay||r.guard&&k.docked&&!k.homeFleet))coverFire();
  }
}
export function drawSpecialty(c,hud=true){
  foreground(c,kit());
  const k=kit(),p=s.player,t=s.frameCount;
  if(!k)return;
  const color=k.tint||['#ffb65a','#72ffe9','#58dcff','#bcaaff','#f69cff'][k.id];
  c.save();
  function arc(o,r,col,alpha=1,start=0,end=2*Math.PI,width=2){
    c.strokeStyle=col;c.globalAlpha=alpha;c.lineWidth=width;c.beginPath();c.arc(o.x,o.y,r,start,end);c.stroke();c.globalAlpha=1;
  }
  chargeGlows(arc);
  if(k.id===1)drawCannon(c,k,p,t);
  if(k.id===3)drawDeception(c,k,t);
  if(k.id<2)drawArsenal(c,k,p,t,arc,hud);
  k.effects=k.effects.filter(f=>t-f.t<18);
  for(const f of k.effects){
    const u=(t-f.t)/18;
    arc(f,f.r*u,f.color,1-u);
    if(k.id===1)for(let i=1;i<=4;i++){
      const radius=f.r*u-i*(7+4*Math.sin(u*8-i*.7));
      if(radius>0)arc(f,radius,f.color,(1-u)*.62);
    }
  }
  if(k.id===2||k.id===3){
    const u=t%70/70;
    arc(p,(k.id===2?96+24*level(5):94+24*level(0))*u,color,.55*(1-u));
    if(k.sync)arc(s.goldStar,90*u,color,.45*(1-u));
    for(const o of k.plates)if(o.hp>0)arc(p,distance(o,p),color,.86,o.a-.27,o.a+.27,6);
    if(k.wall&&t>=(k.wallAt||0))arc(p,70,'#fff',.8,k.wall.a-.45,k.wall.a+.45,4);
    if(k.decoy?.end>t)arc(k.decoy,17,color,.8);
    if(t<k.phase)arc(p,26,'#fff');
    if(k.blade?.end>t){
      const half=Math.acos(.5-.18*(level(12)-1)),a=k.blade.a,u=(k.blade.end-t)/12;
      arc(p,84-18*u,'#90eaff',u,a-half,a+half,7);
      arc(p,87-18*u,'#fff',u,a-half,a+half,2);
    }
    if(t<k.refreshFlash)arc(p,30+(k.refreshFlash-t),'#80ffb9',.85,0,2*Math.PI,3);
    if(t<k.strideEnd)arc(p,22,'#befaff',.8,p.rotation+2.2,p.rotation+4.08,3);
  }
  if(k.id===4)drawFleet(c,k,t,arc);
  if(k.tank==='Soak')for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs])
    for(const e of group)if(t<e.breachEnd&&e.health>0)
      arc(e,(e.size||48)/2+8,k.tint,.95,-Math.PI/2,Math.PI*2*(e.breachEnd-t)/120-Math.PI/2,3);
  if(!hud){c.restore();return;}
  if(s.run.moon)c.globalAlpha=calculateRegionTransparency(s.canvas.width/2-145,139,290,37);
  if(k.id===1){
    c.font='bold 13px monospace';c.textAlign='center';
    c.fillStyle='#040d20dc';c.fillRect(s.canvas.width/2-75,139,150,20);
    const load=t<k.loadUntil?k.load:0;
    c.fillStyle=k.capacityLoss?'#ffba74':color;
    c.fillText('CAP '+(100-(k.capacityLoss||0))+'%  '+(load?'DRAW '+load+'%':'TESLA'),s.canvas.width/2,153,146);
    c.fillStyle='#040d20dc';c.fillRect(s.canvas.width/2-75,159,150,17);
    const ready=canOvercharge(k,t);
    c.fillStyle=ready||s.overcharging()?color:'#a0b2c8';
    c.fillText((ready?'V ':'')+actionLabel(k,t),s.canvas.width/2,172,146);
    c.restore();return;
  }
  const detail=k.id===0?(p.voltronMode?'Unlimited ammo':k.mounts.map(m=>m.vent?'VENT':m.reload?'R'+Math.ceil(m.reload/(60*reloadRate(k))):m.ammo).join(' / ')):
    k.id===2?(k.tank==='Soak'?'Soak • Ram '+(p.ramModeCooldown?Math.ceil(p.ramModeCooldown/60)+'s':'ready'):
      k.tank==='Sustain'?'Sustain • Drain '+(4+level(11))+'%':
      'Barrier • Plates '+k.plates.filter(o=>o.hp>0).length+'/'+k.plates.length):
    k.id===3?'Beam '+(t<k.beamAt?Math.ceil((k.beamAt-t)/60)+'s':'ready')+
      ' • Save '+(t<k.saveAt?Math.ceil((k.saveAt-t)/60)+'s':'ready'):
    (k.formation||'Orbit')+' '+k.fleet.filter(d=>d.health>0&&!d.stowed).length+'/'+(k.fusionBay?.cap||k.fleet.length)+' • Rebuild '+Math.round(respawnRate(k)*100)+'%';
  c.font='bold 13px monospace';c.textAlign='center';
  const w=Math.min(290,s.canvas.width-12),x=s.canvas.width/2;
  c.fillStyle='#040d20dc';c.fillRect(x-w/2,139,w,20);
  let status='';
  if(!k.id&&!p.voltronMode){
    const heat=Math.ceil(Math.max(...k.mounts.map(m=>m.heat)));
    status='Mags ∞'+k.mounts.slice(1).map(m=>'/'+m.spares).join('')+' • Heat '+heat+'%';
    if(!s.run.guard&&s.goldStar.alive)status+=' • Speed '+Math.round(100*flankSpeed(k,s.run,p))+'%';
  }
  if(k.tank==='Sustain')status='Blood reactor '+Math.floor((k.reactor||0)*100/12)+'%';
  if(k.tank==='Barrier')status='Kinetic cannon '+Math.floor((k.kinetic||0)*100/24)+'%';
  if(k.tank==='Soak'&&t<k.target?.breachEnd)status='Armour breached  +25%';
  if(k.id===4&&!k.fusionBay&&s.run.guard&&!k.homeFleet&&s.goldStar.alive&&s.goldStar.health>0&&!(s.run.empUntil>t)){
    const clock=s.droneOverclock();
    status=[clock?'Overclock +'+Math.round(clock*100)+'%':'',
      k.types.includes(1)?'Counter '+Math.min(k.counter||0,k.types.length===1?2:3)+'/'+(k.types.length===1?2:3):'',
      k.types.includes(1)&&k.types.includes(2)?'Link '+(k.network||0)+'/4':'',
      t<k.marked?.siegeMark&&k.marked.health>0?'Siege lock +30%':''].filter(Boolean).join(' • ');
  }
  if(k.id===4){
    if(actionLabel(k,t))status='V • BONUS DRONE NOW';
    else if(k.fleet.some(d=>d.doubleBuild))status='Bonus drone queued';
    else if(k.fleet.at(-1)?.bonus)status='Extra drone • '+Math.ceil((k.fleet.at(-1).until-t)/60)+'s';
  }
  if(k.id===2&&k.wingman?.cable){
    const line=k.wingman.cable;
    status='Cable '+Math.ceil(line.hp)+'/'+line.max+' • Glitch '+Math.ceil(s.goldStar.health)+' HP';
  }
  if(status){
    c.fillStyle='#040d20dc';c.fillRect(x-w/2,159,w,17);
    c.fillStyle=color;c.fillText(status,x,172,w-8);
  }
  if(k.id===3){
    const chain=t<k.blinkAt?k.chain:0;
    const left=Math.max(0,2+level(8)-chain);
    const dash=p.dashCooldown>9?'Blink '+(p.dashCooldown/60).toFixed(1)+'s':'Blink ×'+left;
    const pursuit=!level(10)?'':t<k.refreshFlash?' • RESET':t<k.refreshAt?
      ' • Reset '+((k.refreshAt-t)/60).toFixed(1)+'s':' • Hits '+(t<k.streakEnd?Math.min(6,k.streak):0)+'/6';
    const echo=!level(4)?'':' • Auto echo '+(t<k.autoEchoAt?Math.ceil((k.autoEchoAt-t)/60)+'s':'ready');
    c.fillStyle='#040d20dc';c.fillRect(x-w/2,159,w,17);
    c.fillStyle=t<k.refreshFlash?'#80ffb9':'#c5c6ff';c.fillText(dash+pursuit+echo,x,172,w-8);
  }
  const bonus=k.id===3&&t<k.closeUntil&&k.closeBonus;
  c.fillStyle=bonus?'#87ffe3':color;
  c.fillText((bonus&&s.run.guard?'Close +'+bonus+'%':k.mode||orderStatus())+'  /  '+detail,x,153,w-8);
  c.restore();
}
