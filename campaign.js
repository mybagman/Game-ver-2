import {reach} from './energy.js';
import {nightLabel} from './night.js';
import {calculateRegionTransparency} from './drawing/UI.js';
import {moonLabel} from './moon.js';
import {tiers,lore,effects,seconds} from './ultimate.js';
import {drawWingman} from './drawing/wingman.js';
import {fitArmour} from './heavyGlitch.js';
import {briefing,stopFilm,notes,tabs,tips} from './briefing.js';
import {orderName,orders,maxRank,supportChoices,wingman} from './glitch.js';
import {progress as masteryProgress,reward} from './mastery.js';
import {previewSquad} from './commander.js';
import {specialtyItems,shieldGain,refitKit} from './specialty.js';
import {spec,colors,linked,hasPickups,boosts,goals,pickupSlots,rank,loadout,clearPickups,startFlight} from './progression.js';
import {piercingRanks} from './railgun.js';
import {touch} from './touch.js';
import {drawPlayer8Bit} from './drawing/player.js';
import * as s from './state.js';
import { mask } from './drawing/ronin.js';
import { respawnGoldStar } from './utils.js';
import {transmission,transit,controls} from './drawing/transit.js';
import { scene, sfx, soundLabel,nextTrack,trackName } from './sound.js';

import {apex,deactivateVoltron} from './voltron.js';
// Price ladder, live rank, purchase action, description and corresponding mask facet.
function parts(){
  const r=s.run,p=s.player,g=s.goldStar,a=s.goldStarAura;
  return [
    ['Bullet slow',[25,35,50,70,95],r,'slow',n=>'Link to slow shots '+12*n+'% near Glitch.',[42,-6]],
    ['Repair field',[20,35,50,70,90],r,'heal',n=>n+' HP/sec to both in ring.'+(n===5?' Armour + active shield regen.':n===4?' +15% armour.':''),[-58,22]],
    ['Auto gun',[0,35,60,85,115],g,'blueCannonLevel',n=>['Offline','Single shot','Twin shots','Triple spread','Five-shot fan','Energy burst'][n]+' at nearest enemy.',[-65,-44]],
    ['Shockwave',[25,35,55,75,105],g,'redPunchLevel',n=>40*n+' damage to nearby ships.',[65,-44]],
    ['Piercing shot',[40,70,110],g,'railGunLevel',n=>piercingRanks[n].damage+' dmg • '+piercingRanks[n].pierceCount+' targets • −25% per hit • 1.5s',[0,39]],
    ['Stun pulse',[20,25,30,35,40,45,50,60,70,80],p,'reflectorLevel',n=>'Slow ships '+(30+5*n)+'% for '+(2+n/2)+' sec.',[0,-6]],
    ['Recycler',[25,45,75],r,'recycler',n=>'Salvage pulses earn '+2*n+' extra salvage.',[0,-49]]
  ];
}
function ship(){
  const r=s.run,p=s.player;
  return [
    ['Crossfire',[30,50,75],r,'crossfire',n=>'Two diagonal '+(r.kit?.id===0?'siege shells':'shots')+' every '+(8-n)+' volleys.'],
    ['Last stand',[30,50,75],r,'lastStand',n=>'Below 35% hull, take '+10*n+'% less damage.'],
    ['Tractor field',[25,40,65],r,'tractor',n=>'Collect drops from '+24*n+'px farther away.'],
    ['Reserve power',[30,50,75],r,'overcharge',n=>'Above half charge, ship shots deal +'+8*n+'%.'],
    ['Pulse guard',[25,45,70],r,'pulseGuard',n=>'Salvage pulses clear bullets within '+(145+50*n)+'px.'],
    ['Patch kit',[30,50,75],r,'patchKit',n=>'Each salvage pulse restores '+5*n+' hull.'],
    ['Hull plating',[30,55,85],r,'hull',()=>'+25 maximum HP and repair 25.',null,()=>{p.maxHealth+=25;p.health+=25;}],
    ['Dash and ram',[20,35,65],p,'ramLevel',n=>'E dash + auto ram. '+(20+20*n)+' ram damage.',null,()=>p.dashLevel++],
    ['Mega cannon',[30,45,80],p,'megaCannonLevel',n=>'Auto blast every 3s. Damage '+(20+20*n)+'.'],
    ['Charge recovery',[30,55,90],r,'recharge',()=>'+20% recovery speed.',null,()=>r.regen+=.2],
    ['Gun power',[30,60,95],r,'gun',n=>'+'+20*n+'% ship damage at any range.',null,()=>r.damage+=.2],
    ['Rapid fire',[35,60,95],r,'rapid',n=>'+'+15*n+'% firing speed at any range.',null,()=>r.rate+=.15],
    ['Armour',[35,60,90],r,'plates',()=>'-8% incoming damage.',null,()=>r.armour+=.08],
    ['Shield battery',[40,70,105],r,'shield',n=>shieldGain()*n+' shield/wave. Bomb fires on shield break.',null,()=>{
      p.maxShieldHealth+=shieldGain();p.shieldHealth+=shieldGain();p.shieldActive=true;
    }],
    r.kit?.id===0?['Seeker mines',[35,65,100],r,'rear',n=>'One mine every '+(4-n*.75)+'s. Max '+n+' active, shared with Glitch.']:
    ['Rear guns',[35,65,100],r,'rear',n=>['','Single','Twin','Triple'][n]+' shot behind your aim while firing.'],
    ['EMP blast',[25,35,65],p,'empLevel',n=>'Auto EMP. Slow '+(30+n*10)+'% for '+(1+n)+'s in '+(55+25*n)+'px.'],
    ['Speed boost',[20,30,55],p,'speedLevel',n=>(touch.enabled?'Tap Boost':'B')+' while moving. '+(1.75+.25*n)+'x speed, 0.4s protection, 12 charge.'],
    ['Charge meter',[45,75,105],p,'chargeLevel',()=>'+25 maximum charge and longer fusion.',null,()=>{
      p.maxBoostMeter+=25;p.boostMeter+=25;
    }]
  ];
}
const consumables=[
  ['Repair ship',25,'Restore up to 50 hull.'],
  ['Repair Glitch',20,'Revive Glitch and restore full health.'],
  ['Extra life',100,'Gain one extra life.']
];
const routes=[['Standard',0,'Full refit. Face regular squads.'],['Hard',0,'Fight an extra elite. Earn 20 more salvage per mission.']];
// One rotating list. Starter gear, passives and fusion follow the chosen class.
const starters=['gun','gun','hull','hull'];
// Each lesson introduces a new tool alongside alternatives. A learned skill
// can bring its follow-up forward, without permanently discarding the others.
const lessons=[
  [
    ['Bullet hose','Siege railgun','Arc caster'],
    ['Gatling cannon','Rockets','Extended magazine'],
    ['Heavy autocannon','Accelerator','Crossfire'],
    ['Explosive cannon','Fragmentation','Rapid fire'],
    ['Scatter cannon','Explosive ammo','Seeker mines'],
    ['Side missiles','Fast reload','Siege railgun']
  ],[
    ['Plasma cannon','Tether beam','Overcharger'],
    ['Special Beam Cannon','Lightning beam','Boost capacity'],
    ['Expanding aura','Penetration','Regeneration'],
    ['Particle beam','EMP resistance','Reserve power'],
    ['Efficiency','Microwave','Firepower aura'],
    ['Absorption','Overcharger','Tether beam']
  ],[],[
    ['Pursuit','Phase blade','Afterimage'],
    ['Temporal aura','Strafe drive','Blink'],
    ['Chain teleport','Reflex drive','Phase shift'],
    ['Time fracture','Emergency recall','Second chance'],
    ['Graze','Afterimage','Phase blade'],
    ['Pursuit','Strafe drive','Charge recovery']
  ]
];
const followUps=new Map([
  ['Bullet hose','Extended magazine'],['Siege railgun','Fast reload'],['Arc caster','Blast radius'],
  ['Tether beam','Regeneration'],['Overcharger','Efficiency'],
  ['Scatter cannon','Fragmentation'],['Side missiles','Crossfire'],['Fast reload','Gatling cannon'],
  ['Gatling cannon','Extended magazine'],['Heavy autocannon','Piercing rounds'],
  ['Explosive cannon','Blast radius'],['Explosive ammo','Blast radius'],
  ['Microwave','Wave width'],['Expanding aura','Aura radius'],['Efficiency','Particle beam'],
  ['Plasma cannon','Penetration'],['Absorption','Boost capacity'],
  ['Pursuit','Strafe drive'],['Phase blade','Phase shift'],['Strafe drive','Chain teleport'],
  ['Blink','Chain teleport'],['Afterimage','Time fracture'],
  ['Temporal aura','Time fracture'],['Reflex drive','Phase shift'],
]);
const ranges={megaCannonLevel:reach.fluxOrb,empLevel:reach.emp,rear:reach.ionLaser,crossfire:reach.ionLaser};
function equipment(){
  return [...ship(),...parts()].map(([name,prices,target,key,describe,point,apply])=>{
    const rank=target[key],max=prices.length;
    const prefix=s.run.kit?.id===1&&ranges[key]?ranges[key]+'px • ':'';
    return {name,key,rank,max,cost:prices[rank],desc:prefix+describe(Math.min(max,rank+1)),
      hint:['blueCannonLevel','redPunchLevel','reflectorLevel'].includes(key)?'Glitch • Deployed only':point?'Glitch upgrade':'Ship upgrade',
      install(){target[key]++;apply?.();}};
  });
}
function weapons(){
  const r=s.run,root=r.path[0]?.lane;
  const pattern=r.kit.id>=2&&(r.twin||r.triple||r.quad);
  const nodes=[
    ['Twin shot','twin',n=>'Two parallel rounds. '+(11+n)+' combined damage.'],
    ['Triple shot','triple',n=>'Centred shot with two flanking rounds. '+(12+n)+' total.'],
    ['Quad shot','quad',n=>'Four rounds in a wide fan. '+(13+n)+' total.'],
    ['Homing','seeker',n=>'One guided shot every '+(8-n)+' volleys.'],
    ['Lightning','arc',n=>'Arc between two targets every '+(12-2*n)+' volleys.'],
    ['Plasma','plasma',n=>'Splash blast every 8 volleys. Radius '+(48+14*n)+'px.'],
    ['Firepower aura','level',n=>'Near Glitch, fire '+5*n+'% faster. Uses boost.'],
    ['Repulsor','repulsor',n=>'Push back attackers every '+(10-n)+' volleys.'],
    ['Accelerator','velocity',n=>'Main shots travel '+20*n+'% faster.'],
    [tiers[Math.min(2,r.fusion)],'fusion',n=>lore[n-1]]
  ];
  if(r.kit.id===1)nodes[1]=['Special Beam Cannon','specialBeam',
    n=>reach.specialBeam+'px • Charge 1s. Pierce for 1.5s at '+(3+2*n)+' damage per pulse.'];
  return nodes.map(([name,key,describe],i)=>{
    if(r.kit.id===1){
      if(key==='arc')describe=n=>'Chain between two foes within '+reach.arcPulse+'px every '+(12-2*n)+' volleys.';
      if(key==='plasma')describe=n=>reach.fluxOrb+'px • Blast every 8 volleys. Radius '+(48+14*n)+'px.';
      if(key==='repulsor')describe=n=>reach.repulsor+'px • Push enemies back every '+(10-n)+' volleys.';
      if(key==='seeker')describe=n=>reach.ionLaser+'px • One guided shot every '+(8-n)+' volleys.';
    }
    if(r.kit.id===0){
      name=({arc:'Double tap',plasma:'Blast shells',repulsor:'Concussion rounds'})[key]||name;
      if(key==='arc')describe=n=>'Hit two nearby enemies every '+(12-2*n)+' volleys.';
    }
    const target=i===6?s.goldStarAura:r,rank=target[key],ultimate=i===9;
    const prices=ultimate?[110,145,190]:i===6?[25,40,55,70,90]:i<3?[30,50,80]:[40,65,95];
    const max=prices.length,cost=prices[rank],closed=i<3&&!!pattern&&!rank;
    const lock=closed?'Other pattern chosen':ultimate&&r.kit.purchases<5?'Requires five upgrades':'';
    const hint=lock||(ultimate?effects[r.kit.id][Math.min(2,rank)]+' • '+seconds(Math.min(3,rank+1))+'s at 100 charge':i<3?(r.kit.id<2?'Adds to your existing firing patterns.':'Choose one pattern for this run.'):'Stacks with your other weapons. Fires automatically.');
    return {name,key,rank,max,cost,lock,closed,owned:rank>0,weapon:true,ultimate,lane:ultimate?root??0:i%3,
      desc:key!=='specialBeam'&&i<3&&r.kit.id<2?['Parallel shots','Triple spread','Four-shot fan'][i]+' • +'+6*(rank+1)+'% weapon damage.':describe(Math.min(rank+1,max)),hint,
      install(){target[key]++;}};
  }).filter(item=>r.kit.id!==1||item.key!=="quad");
}
export function workshopChoices(){
  const r=s.run,k=r.kit;
  if(!k)return specialtyItems();
  const step=k.steps||0;
  if(k.id===2){
    const pool=specialtyItems().filter(a=>a.cost!=null);
    if(!k.tank)return pool;
    // Rotate within the chosen build. When fusion unlocks, reserve a slot.
    const recent=a=>k.shown?.[a.name]??-1;
    pool.sort((a,b)=>recent(a)-recent(b)||a.rank-b.rank);
    const fusion=weapons().find(a=>a.ultimate&&!a.lock&&a.cost!=null);
    if(fusion){
      if((k.purchases-5)%3===0||pool.length<3)pool.unshift(fusion);
    }
    return pool.length?pool.slice(0,3):[{name:'Build complete',complete:true,desc:'All armour upgrades installed.',hint:'Ready for launch.'}];
  }
  if(k.id===4){
    const pool=specialtyItems().filter(a=>a.cost!=null);
    if(k.types.length<2)return pool;
    const fusion=weapons().find(a=>a.ultimate&&!a.lock&&a.cost!=null);
    if(fusion)pool.push(fusion);
    // Give each selected type a slot, then rotate fleet-wide upgrades.
    const age=a=>k.shown?.[a.name]??-1;
    pool.sort((a,b)=>age(a)-age(b)||a.rank-b.rank);
    const picks=fusion&&(k.purchases-5)%3===0?[fusion]:[];
    for(const type of [...k.types,'fleet']){
      const pick=pool.find(a=>(a.type??'fleet')===type);
      if(pick&&picks.length<3&&!picks.includes(pick))picks.push(pick);
    }
    for(const a of pool)if(picks.length<3&&!picks.includes(a))picks.push(a);
    return picks.length?picks:[{name:'Fleet complete',complete:true,desc:'All drones fully upgraded.',hint:'Ready for launch.'}];
  }
  const items=[...specialtyItems(),...weapons(),...equipment()].filter(item=>{
    if(k.id<=1&&item.key==='ramLevel')return false;
    if(k.id<=1&&item.key==='blueCannonLevel')return false;
    if(item.name==='Wave width'&&!k.mounts.some(m=>m.i===3))return false;
    if(item.name==='Aura radius'&&!k.mounts.some(m=>m.i===4))return false;
    if(item.name==='Blast radius'&&!k.mods[8]&&!k.mods[3]&&!k.mounts.some(m=>m.i===4))return false;
    if(item.lock||item.cost==null)return false;
    return true;
  });
  const choices=[];
  function add(item){
    if(item&&choices.length<3&&!choices.includes(item))choices.push(item);
  }
  const byName=name=>items.find(a=>a.name===name);
  const fusion=items.find(a=>a.ultimate);
  if(fusion&&k.purchases>=5&&(k.purchases-5)%3===0)add(fusion);
  const lesson=lessons[k.id][step]||[];
  const first=byName(lesson[0]);
  if(first&&!first.rank)add(first);
  const follow=byName(followUps.get(k.last));
  if(follow&&!follow.rank)add(follow);
  for(const name of lesson.slice(1)){const a=byName(name);if(a&&!a.rank)add(a);}
  // Rotate through skills that haven't been offered recently. Prefer first
  // ranks, and leave one slot for developing a skill the pilot already uses.
  const recent=a=>k.shown?.[a.name]??-1;
  const available=items.filter(a=>recent(a)!==step-1||!step);
  available.sort((a,b)=>recent(a)-recent(b)||a.rank-b.rank||a.cost-b.cost);
  if(step>=5){
    add(available.find(a=>a.special&&!a.rank&&!choices.includes(a)));
    add(available.find(a=>!a.rank&&!choices.includes(a)));
    add(available.find(a=>a.rank&&a.special&&!choices.includes(a)));
  }
  for(const a of available)if(!a.rank)add(a);
  for(const a of available)add(a);
  for(const a of items)add(a);
  if(r.preflight&&step===0)return choices.map(a=>{
    const hint=k.id===0?'Main gun reloads itself. Grab ammo for extra guns.':
      k.id===1?'Tap Overcharge to fire on empty for 3s. You fly slower.':a.hint;
    return {...a,cost:0,hint};
  });
  return choices.length?choices:[{name:'Fully upgraded',desc:'All available upgrades installed.',hint:'Ready for launch.',complete:true}];
}
function options(){
  const r=s.run;
  if(r.page==='dock'&&r.support)return supportChoices();
  if(r.page==='dock'&&!r.supplies)return r.offers??=workshopChoices();
  return (r.page==='route'?routes:consumables).map(([name,cost,desc],i)=>
    r.page==='dock'&&r.travel&&i<2?{name,cost:0,desc:'Free full repair at next launch.'}:{name,cost,desc});
}
function installUpgrade(item){
  const r=s.run;
  item.install();
  if(item.starter){
    stopFilm();
    const k=r.kit;
    k.purchases=0;k.steps=0;k.shown={};
    if(starters[k.id])equipment().find(part=>part.key===starters[k.id]).install();
    r.message=item.name+' selected';
  }else{
    for(const offer of r.offers)r.kit.shown[offer.name]=r.kit.steps;
    r.kit.steps++;
    r.kit.last=item.name;
    if(item.cost>0){
      r.level++;
      r.kit.purchases++;
      // Preserve the seven visual stages and passive bonus cap.
      if(r.path.length<7)r.path.push({id:r.path.length,lane:r.path[0].lane,rank:1});
      r.path[0].rank=Math.min(3,1+Math.floor(r.kit.purchases/3));
    }
    r.message=item.name+(item.rank?' upgraded':' learned');
  }
  r.cash-=item.cost;
  if(r.preflight&&!item.starter){
    const start=r.preflight;
    r.preflight=null;r.page=null;r.offers=null;r.message='';
    const pad=document.getElementById('dockPad');
    if(pad)pad.hidden=true;
    start();return;
  }
  const next=r.offers=workshopChoices();
  if(r.preflight)r.message='';
  r.cursor=Math.max(0,next.findIndex(a=>a.cost<=r.cash));
  if(r.kit.purchases===5&&item.cost)r.message='Fusion unlocked';
}
export function preflight(start){
  s.run.guide=0;
  s.run.preflight=start;
  openDock();
}
function openDock(supplies=false){
  const r=s.run;
  Object.assign(r,{page:'dock',supplies,support:false,cursor:0,message:'',offers:null});
  if(!supplies&&r.kit){
    const next=options().findIndex(item=>(item.cost>0||!item.owned)&&item.cost<=r.cash);
    if(next>=0)r.cursor=next;
  }
  for(const key of Object.keys(s.keys))s.keys[key]=false;
  Object.assign(s.player,{boosting:false,boostTimer:0,megaCannonCharging:false,megaCannonChargeTime:0});
  if(!r.travel)scene('dock');
}
export function cleared(){
  const r=s.run,n=s.wave+1;
  if(r.cleared>=n||s.player.health<=0)return;
  // Return control from Glitch before applying any dock purchases to the hull.
  deactivateVoltron();
  clearPickups();
  s.filterPowerUps(p=>p.type!=='combat');
  r.cleared=n;r.cash+=15+(r.hard?20:0);
  r.mastery=reward(r.kit?.id);
  sfx('clear');
  if(!r.chapter&&n%3===0)openDock();
}
export function launch(){
  const r=s.run;
  if(r.launched===s.wave)return;
  deactivateVoltron();
  r.guard=true;
  if(r.kit)refitKit();
  s.refitShips();
  startFlight();
  r.launched=s.wave;
}
export function beginTravel(next,advance){
  const r=s.run;
  r.travel={tick:0,next,advance,start:s.frameCount-r.scrollStart,
    x:s.player.x/s.canvas.width*960,y:s.player.y/s.canvas.height*540};
  r.page='travel';r.cursor=0;
  for(const key of Object.keys(s.keys))s.keys[key]=false;
  Object.assign(s.player,{boosting:false,megaCannonCharging:false,megaCannonChargeTime:0});
  s.setWaveTransition(true);s.setWaveTransitionTimer(0);
  scene('travel');
}
function travelAction(i){
  const r=s.run;
  if(r.travel.tick<96){r.travel.tick=96;return;}
  sfx('switch');
  if(i===0)leave();
  if(i===1||i===2)openDock(i===2);
  if(i===3)nextTrack();
}
function leave(){
  const r=s.run;
  if(r.preflight)return;
  r.offers=null;
  if(r.travel&&r.page==='dock'){
    r.page='travel';r.cursor=0;
    if(touch.enabled)document.getElementById('dockPad').hidden=true;
    return;
  }
  if(r.cleared%6===0 && r.routeAt!==r.cleared){
    r.page='route';r.cursor=0;r.message='';return;
  }
  r.page=null;
  if(touch.enabled)document.getElementById('dockPad').hidden=true;
  scene('battle');
  if(r.travel){
    const {advance}=r.travel;r.travel=null;
    advance();
  }
}
function canSwitchTree(){
  const r=s.run;
  return r.page==='dock'&&r.kit&&!r.supplies&&!r.preflight;
}
function purchase(){
  const r=s.run,p=s.player,g=s.goldStar,i=r.cursor;
  const item=options()[i];
  if(!item)return;
  const {cost,install,name}=item;
  function deny(msg){r.message=msg;sfx('alarm');}
  if(r.page==='route'){
    r.hard=i===1;r.routeAt=r.cleared;
    leave();return;
  }
  if(item.locked)return deny(item.hint);
  if(cost===undefined)return deny('Maximum rank reached');
  if(cost>r.cash)return deny('Need '+(cost-r.cash)+' more salvage');
  if(item.support){
    wingman().ranks[i]=item.rank+1;
    if(r.kit.id===2&&i===3)fitArmour(r.kit);
    r.cash-=cost;r.message=name+' installed';sfx('clear');return;
  }
  if(install){installUpgrade(item);sfx('clear');return;}
  if(i===0){
    if(p.health>=p.maxHealth)return deny('Hull already full');
    p.health=Math.min(p.maxHealth,p.health+50);
  }else if(i===1){
    if(g.alive&&g.health>=g.maxHealth)return deny('Glitch is at full health');
    if(!g.alive)respawnGoldStar();
    g.health=g.maxHealth;
  }else p.lives++;
  r.cash-=cost;
  r.message=cost?name+'  −'+cost:name+' installed';
  sfx('clear');
}
function focus(i){if(s.run.cursor!==i){s.run.cursor=i;s.run.message='';}}
export function select(key){
  const r=s.run;
  if(!r.page){
    if(key==='u'&&s.waveTransition&&!s.gameOver&&!s.cinematic.playing&&!r.transform){openDock();return true;}
    return false;
  }
  if(r.page==='travel'){
    const n=controls.length;
    if(['arrowright','arrowdown','d','s'].includes(key))focus((r.cursor+1)%n);
    if(['arrowleft','arrowup','a','w'].includes(key))focus((r.cursor+n-1)%n);
    if(key==='u')travelAction(1);
    if(key==='l')travelAction(0);
    if(key==='enter'||key===' ')travelAction(r.cursor);
    return true;
  }
  if(key==='g'&&r.preflight&&!r.kit){r.guide=((r.guide||0)+1)%tabs.length;return true;}
  if(key==='g'&&canSwitchTree()){
    r.support=!r.support;r.cursor=0;r.message='';sfx('switch');return true;
  }
  const n=options().length;
  if(['arrowdown','s','tab'].includes(key))focus((r.cursor+1)%n);
  if(['arrowup','w'].includes(key))focus((r.cursor+n-1)%n);
  if(['arrowleft','a','arrowright','d'].includes(key))focus((r.cursor+(['arrowleft','a'].includes(key)?n-1:1))%n);
  if(/^[1-5]$/.test(key)&&Number(key)<=n)focus(Number(key)-1);
  if(key==='enter'||key===' ')purchase();
  if(r.page==='dock'){
    if(key==='escape'||key==='l')leave();
  }
  return true;
}
export function dockPointer(event,click){
  const r=s.run;
  if(!r.page)return;
  const box=s.canvas.getBoundingClientRect(),k=Math.min(box.width/1000,box.height/620);
  if(r.page==='travel'){
    const x=(event.clientX-box.left)*960/box.width,y=(event.clientY-box.top)*540/box.height;
    const i=Math.floor((x-18)/233);
    if(click&&r.travel.tick<96){r.travel.tick=96;return;}
    if(touch.enabled&&document.body.classList.contains('portrait'))return;
    if(i>=0&&i<controls.length&&y>=451&&y<=536){
      focus(i);if(click)travelAction(i);
    }
    return;
  }
  const x=(event.clientX-box.left-box.width/2)/k+500,y=(event.clientY-box.top-box.height/2)/k+310;
  if(!click)return;
  if(r.page==='dock'&&!r.supplies){
    if(r.preflight&&!r.kit){
      if(touch.enabled&&document.body.classList.contains('portrait'))return;
      if(y>=72&&y<=494){
        if(x>=10&&x<=90)select('arrowleft');
        if(x>=910&&x<=990)select('arrowright');
      }else if(y>=510&&y<=596){
        if(x>=100&&x<505)r.guide=Math.floor((x-100)/135);
        if(x>=518&&x<=900)purchase();
      }
      return;
    }
    if(canSwitchTree()&&y>=10&&y<=76&&x>=26&&x<=304){select('g');return;}
    if(r.kit&&y>=86&&y<169){
      const idx=Math.floor((x-32)/choiceWidth());
      if(idx>=0&&idx<options().length)focus(idx);
    }else if(y>=100&&y<488){
      if(x>=24&&x<=155)select('arrowleft');
      if(x>=845&&x<=976)select('arrowright');
    }else if(y>=505&&y<=599){
      if(x>=164&&x<(r.preflight?836:632))purchase();
      else if(x>=650&&x<=836)leave();
    }
    return;
  }
  if(x>=30&&x<510&&y>=130&&y<130+82*options().length)focus(Math.floor((y-130)/82));
  if(y>=537&&y<=615){
    if(x>=530&&x<775)purchase();
    else if(x>=790&&x<=970&&r.page==='dock')leave();
  }
}
function action(item){
  if(item.locked)return 'Locked';
  if(item.starter)return 'Choose '+item.name;
  if(item.complete)return 'Complete';
  if(!item.cost)return s.run.preflight?'Equip & start':'Equip free';
  if(s.run.cash<item.cost)return 'Need '+(item.cost-s.run.cash)+' more salvage';
  return (item.rank?'Upgrade':'Unlock')+'  •  '+item.cost;
}
function caption(item){
  if(item.support)return (item.locked?'Locked':'Rank '+item.rank+' / '+item.max)+' • '+(item.both?'Hold + Tow':item.hold?'Hold':orders[s.run.kit.id].name);
  if(item.starter)return 'Free for this run • '+item.hint;
  if(item.complete)return 'Ready';
  if(item.build)return 'Free • Keep this build for the run';
  if(s.run.preflight)return item.droneType?'Starting squad • 3 drones':'Choose one free starting skill';
  if(item.droneType)return 'Final drone type • '+item.cost+' salvage';
  if(item.special&&item.max===1)return 'New skill • '+item.cost+' salvage';
  return 'Rank '+(item.rank+1)+' of '+item.max+'    •    '+item.cost+' salvage';
}
function description(item){
  return touch.enabled?item.desc.replace('E dash + auto ram','Double tap Move to dash. Auto ram'):item.desc;
}
function phoneDock(item,route,shop){
  const pad=document.getElementById('dockPad');
  if(!pad?.querySelector)return;
  const r=s.run,key=[r.page,r.guide,r.supplies,r.support,r.cursor,r.cash,r.message,item.rank,item.name,!!r.travel].join('|');
  pad.hidden=false;
  if(pad.dataset.key===key)return;
  pad.dataset.key=key;pad.scrollTop=0;
  const el=id=>pad.querySelector('#'+id);
  el('itemTitle').textContent=item.name+(shop?' • '+(item.starter?masteryProgress(item.classId):caption(item)):'');
  el('itemInfo').textContent=description(item)+(shop&&!item.starter?' '+item.hint:'');
  const guide=el('guideTabs');
  if(guide)guide.hidden=!item.starter;
  if(item.starter){
    const id=item.classId,tab=r.guide||0;
    el('itemTitle').textContent=item.name+'  /  '+orders[id].name;
    const info=tab===2?[item.desc,item.hint,masteryProgress(id),axes.map((a,i)=>a+' '+profiles[id][i]).join(' · ')]:
      notes(item,tab).map(([label,line])=>label+' — '+line);
    if(tab===0){info.unshift(item.desc);info.push(id===3?'Tap Decoy, then Return or Switch.':'Tap Glitch once to send out. Tap again to call back.');}
    if(tab===1)info.push(tips(id));
    el('itemInfo').textContent=info.join('\n');
    guide?.querySelectorAll('button').forEach((b,i)=>{
      b.textContent=tabs[i];
      b.classList.toggle('active',tab===i);b.onclick=()=>{r.guide=i;};
    });
  }
  const swap=el('switchTree');
  if(swap){
    swap.hidden=!canSwitchTree();
    swap.textContent=r.support?'Ship upgrades':'Glitch upgrades';
    swap.onclick=()=>select('g');
  }
  const choices=el('skillChoices'),show=shop&&!!r.kit;
  choices.hidden=!show;
  el('prevItem').parentElement.hidden=show;
  if(show){
    const list=options();
    choices.querySelectorAll('button').forEach((button,i)=>{
      const a=list[i];
      button.hidden=!a;
      if(!a)return;
      button.classList.toggle('active',i===r.cursor);
      button.textContent=a.name+(a.locked?' · Locked':a.cost!=null?' · '+a.cost:a.complete?' · Max':'');
      button.onclick=()=>focus(i);
    });
  }
  el('prevItem').onclick=()=>select('arrowup');
  el('nextItem').onclick=()=>select('arrowdown');
  el('buyItem').textContent=shop?action(item):route?'Confirm':'Buy  '+item.cost;
  el('buyItem').disabled=!!item.locked||!!item.complete||item.cost>r.cash;
  el('buyItem').onclick=()=>select('enter');
  el('leaveDock').hidden=route||!!r.preflight;
  el('leaveDock').textContent=r.travel?'Back':'Launch';
  el('leaveDock').onclick=()=>select('l');
}
// Relative starting profiles, rated 1–5. Keep axis order fixed as players browse.
const axes=['Power','Speed','Defence','Support','Uptime'];
const profiles=[
  [5,2,3,1,2], // Ballistics
  [5,3,2,2,2], // Energy
  [3,1,5,2,4], // Heavy Armour
  [3,5,1,1,5], // Evasion
  [2,3,3,5,4]  // Drone Commander
];
function statsCircle(c,id,ink){
  const values=profiles[id];
  c.save();c.translate(659,225);
  const points=values.map((_,i)=>[Math.sin(i*2*Math.PI/5),-Math.cos(i*2*Math.PI/5)]);
  c.lineWidth=1.5;
  for(let j=1;j<=5;j++){
    c.beginPath();c.arc(0,0,j*17,0,2*Math.PI);
    c.strokeStyle=j===5?'#7092b7':'#304966';c.stroke();
  }
  c.beginPath();
  for(const [x,y] of points){c.moveTo(0,0);c.lineTo(x*85,y*85);}
  c.strokeStyle='#526e92';c.stroke();
  c.beginPath();
  points.forEach(([x,y],i)=>c.lineTo(x*values[i]*17,y*values[i]*17));
  c.closePath();c.fillStyle=ink;c.globalAlpha=.28;c.fill();
  c.globalAlpha=1;c.strokeStyle=ink;c.lineWidth=3;c.stroke();
  c.font='bold 18px monospace';c.textAlign='center';
  points.forEach(([x,y],i)=>{
    c.beginPath();c.arc(x*values[i]*17,y*values[i]*17,4,0,Math.PI*2);
    c.fillStyle='#f4faff';c.fill();
    c.fillText(axes[i]+' '+values[i],x*130,y*110+6,94);
  });
  c.restore();
}

const choiceWidth=()=>936/(s.run.support?orders[s.run.kit.id].nodes.length:3);
function choiceCard(c,item,count){
  const r=s.run;
  if(item.starter){
    briefing(c,item,r.guide||0,touch.enabled,touch.enabled&&document.body.classList.contains('portrait'),statsCircle);
    return;
  }
  const lane=r.path[0].lane,ink=item.tint||r.kit?.tint||colors[lane];
  const white='#f1f6ff',muted='#aec3de',gold='#ffce63';
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function label(str,x,y,size,color,width=630){
    c.textAlign='center';c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(str,x,y,width);
  }
  if(canSwitchTree()){
    box(26,10,278,66,'#234567');
    label((touch.enabled?'':'G  ')+(r.support?'SHIP UPGRADES':'GLITCH UPGRADES'),165,51,22,'#a0f5ff',260);
    label(r.support?'GLITCH UPGRADES':(r.kit.tank||r.kit.name).toUpperCase(),510,54,26,white,375);
  }else label(item.build?'CHOOSE YOUR ARMOUR BUILD':(r.preflight?'FREE SKILL':'UPGRADES')+'   /   '+(r.kit.tank||r.kit.name).toUpperCase(),330,54,29,white,590);
  label(r.preflight?(item.build?'2 / 2   FREE BUILD':'2 / 2   FREE SKILL'):r.cash+' SALVAGE',833,54,24,gold,268);
  box(164,90,672,397,'#101e35');box(164,90,672,5,ink);
  if(count>1)for(const side of [-1,1]){
    const x=500+side*410;
    box(x-62,100,124,387,'#142842');
    label(side<0?'‹':'›',x,294,75,ink,100);
    label(side<0?'PREV':'NEXT',x,344,19,white,110);
  }
  options().forEach((a,i)=>{
    const width=choiceWidth(),x=32+width*i,mid=x+(width-8)/2,on=i===r.cursor;
    box(x,86,width-8,81,on?ink:'#203453');
    label(a.name,mid,121,width<200?18:22,on?'#07132a':white,width-20);
    label(a.locked?'LOCKED':a.cost==null?'COMPLETE':a.cost===0?'FREE':a.cost+' SALVAGE',mid,150,17,on?'#07132a':gold,width-20);
  });
  c.save();
  c.translate(500,232);c.scale(.8,.8);c.translate(-500,-211);
  const path=r.path;
  if(item.support){
    const scheme=orders[r.kit.id];
    const ranks=wingman().ranks;
    drawWingman(c,r.kit.id,ranks,500,242,2.12,s.frameCount);
    for(let i=0;i<scheme.nodes.length;i++){
      const x=[500,302,698,302,698][i],y=i>=3?274:i?229:168;
      if(i&&i<3){
        c.strokeStyle=wingman().ranks[0]?scheme.color:'#526783';
        c.lineWidth=3;c.beginPath();c.moveTo(500+(i===1?-90:90),163);c.lineTo(x,163);c.lineTo(x,y-28);c.stroke();
      }
      label(scheme.nodes[i][0],x,y,19,i===r.cursor?gold:scheme.color,165);
      const limit=maxRank(r.kit.id,i);
      for(let j=0;j<limit;j++)box(x-(limit===3?25:16)+j*18,y+7,14,6,j<wingman().ranks[i]?gold:'#43546b');
    }
  }else if(item.ultimate)apex(c,500,211,r.kit.id===0 ? .94 : 1.15,performance.now()/17,1,item.rank+1);
  else{
    const gear=item.weapon&&!item.special&&item.key!=='level'?{...r,[item.key]:item.rank+1}:r;
    const aura=item.key==='level'?item.rank+1:s.goldStarAura.level;
    drawPlayer8Bit(c,{x:423,y:211,rotation:-Math.PI/2,size:80,preview:path,gear,aura,classId:item.classId});
    drawWingman(c,r.kit.id,r.kit.wingman?.ranks,578,211,2.45,s.frameCount);
    if(item.droneType)previewSquad(c,item.type);
  }
  c.restore();
  label(item.name,500,318,36,ink,630);
  label(caption(item),500,353,21,gold);
  label(description(item),500,399,23,white);
  label(item.hint,500,435,19,muted);
  const progress=item.both?'Extra HP stays active during Tow':item.hold?'Recall Glitch to use this upgrade':item.support&&r.kit.id===3?(touch.enabled?'Decoy • Return or Switch':'Q Decoy / Return • X Switch'):item.support?'Deploy with '+(touch.enabled?'Glitch':'Q')+' • Tap again to recall':!r.preflight&&r.kit&&r.kit.purchases<5?(5-r.kit.purchases)+' more paid upgrade'+(r.kit.purchases===4?'':'s')+' for fusion':'';
  label(r.message||progress,500,472,18,'#7af2d9');
  const disabled=item.locked||item.complete||item.cost>r.cash;
  const buttonX=r.preflight?500:398;
  box(164,505,r.preflight?672:468,94,disabled?'#324663':gold);
  label(action(item),buttonX,561,26,disabled?white:'#07132a',438);
  if(!r.preflight){
    box(650,505,186,94,'#274361');
    label(r.travel?'Back':'Launch',743,561,24,white,165);
  }
  if(!touch.enabled){
    label('←   →',90,562,18,muted,116);if(!r.preflight)label('L  Back',910,562,17,muted,115);
    label(disabled?'':'Enter to confirm',buttonX,590,15,disabled?muted:'#263858');
  }
}
export function dock(c,w,h){
  if(s.run.page==='travel'){
    if(touch.enabled){
      const pad=document.getElementById('travelPad'),r=s.run;
      if(!pad.dataset.bound){
        pad.dataset.bound='true';
        pad.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>travelAction(i));
      }
      const song=trackName(),key=[r.cleared,song,r.cash,loadout(),s.player.health,s.player.lives,s.goldStar.health].join('|');
      if(pad.dataset.view!==key){
        pad.dataset.view=key;
        document.getElementById('destination').textContent='MISSION '+(r.travel.next.id+1)+'   /   '+r.travel.next.title.toUpperCase();
        document.getElementById('debrief').textContent=(r.mastery?r.mastery+'   •   ':'')+r.chapter.end+'   •   '+loadout()+'   •   '+(r.marks||0)+'/4 pulses';
        document.getElementById('playing').textContent='♫  '+song+'   •   '+r.cash+' salvage';
      }
    }
    transit(c,w,h,touch.enabled&&document.body.classList.contains('portrait'));return;
  }
  const r=s.run,k=Math.min(w/1000,h/620),list=options(),item=list[r.cursor],route=r.page==='route';
  const shop=!route&&!r.supplies;
  if(touch.enabled)phoneDock(item,route,shop);
  const gold='#ffcd61',mint='#73f4df',pale='#edf6ff',dim='#a3b7cc';
  c.save();c.fillStyle='#060918';c.fillRect(0,0,w,h);
  c.translate((w-1000*k)/2,(h-620*k)/2);c.scale(k,k);
  const box=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  function text(str,x,y,size=16,color=pale,max=470){
    c.textAlign='left';c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(str,x,y,max);
  }
  if(shop){choiceCard(c,item,list.length);c.restore();return;}
  text(route?'CHOOSE DIFFICULTY':'REPAIRS & LIVES',30,43,27);
  text(r.cash+' SALVAGE',775,43,23,gold,195);
  list.forEach((a,i)=>{
    const y=130+i*82;
    box(30,y,480,74,i===r.cursor?'#25495b':'#101c31');
    text(a.name,46,y+44,22,i===r.cursor?mint:pale);
    text(a.cost||'GO',430,y+44,21,gold);
  });
  box(530,68,440,463,'#10162c');
  text('HULL '+Math.ceil(s.player.health)+'/'+s.player.maxHealth+'    GLITCH '+Math.ceil(Math.max(0,s.goldStar.health))+'    LIVES '+s.player.lives,550,99,16,dim,400);
  text(route?'NEXT SIX MISSIONS':item.name,550,134,21,gold,400);
  drawPlayer8Bit(c,{x:665,y:243,rotation:-Math.PI/2,size:118});
  if(r.kit)drawWingman(c,r.kit.id,r.kit.wingman?.ranks,866,243,3.6,s.frameCount);
  else mask(c,866,243,156,true);
  text(item.desc,550,425,18,pale,400);
  text(r.message||'',550,504,16,mint,400);
  if(touch.enabled){
    box(530,539,245,70,mint);
    text(route?'CONFIRM':item.cost===undefined?'MAX RANK':'BUY  '+item.cost,558,582,23,'#061728',210);
    if(!route){box(790,539,180,70,'#a52c40');text(r.travel?'BACK':'LAUNCH',823,582,23);}
    text('Tap a choice, then confirm.',30,590,21);
    c.restore();return;
  }
  box(530,550,245,47,mint);
  text(route?'ENTER   CONFIRM':item.cost===undefined?'MAX RANK':'ENTER   BUY  '+item.cost,549,581,18,'#061728',210);
  if(!route){box(790,550,180,47,'#a52c40');text(r.travel?'L  BACK':'L   LAUNCH',820,581,18);}
  text(route?'1–2  Choose     Enter  Confirm':'1–3  Choose     Enter  Buy',30,573,16);
  
  c.restore();
}
export function status(ctx,w,h) {
  const r=s.run;
  ctx.save();ctx.textAlign='center';ctx.font='bold 12px monospace';
  if(r.moon?.battle)ctx.globalAlpha=calculateRegionTransparency(w/2-155,64,310,20);
  ctx.fillStyle='#061123dd';ctx.fillRect(w/2-155,64,310,20);
  if(r.chapter&&!r.deployed&&!r.visitor){
    ctx.fillStyle='#061123dd';ctx.fillRect(w/2-155,87,310,20);
    ctx.fillStyle=r.chapter.color;
    if(!r.notice||s.frameCount>=r.until){
      let label=r.night?nightLabel(r.night):r.moon?moonLabel(r.moon):'DISCIPLES OF '+r.chapter.name.toUpperCase();
      if(s.wave===2){
        const distance=Math.round(100+383900*r.progress);
        const zone=distance<2000?'LOW EARTH ORBIT':'CISLUNAR';
        label=r.trio&&!r.trio.done?'L   /   A   /   M':zone+'   /   '+distance.toLocaleString('en-NZ')+' km';
      }
      ctx.fillText(label,w/2,101,304);
    }
    ctx.fillStyle='#32425f';ctx.fillRect(w/2-155,83,310,4);
    ctx.fillStyle='#58dfeb';ctx.fillRect(w/2-155,83,310*r.progress,4);
    ctx.fillStyle='#ff9673';
    for(let i=1;i<=4;i++)ctx.fillRect(w/2-155+77.5*i-3,82,3,6);
  }
  ctx.fillStyle='#ffd374';
  const site=r.moon?.base||r.moon?.crossing?.to;
  if(site)ctx.fillText('MOON COMMAND CENTRE   /   '+(site.index+1)+' OF 5',w/2,78,306);
  else ctx.fillText('LV '+r.level+'  /  '+r.cash+' SALVAGE  /  '+(s.waveTransition?'UPGRADES':(touch.enabled?'':'Q ')+orderName())+'  /  '+(r.hard?'HARD':'STANDARD'),w/2,78,306);
  ctx.fillStyle='#bdecff';
  if(r.pair?.page.id===0&&r.pair.pilot.health>0){
    const {fury,zen}=r.pair;
    ctx.fillStyle='#170c1c';ctx.fillRect(w/2-155,63,310,23);
    ctx.fillStyle='#9e3925';ctx.fillRect(w/2-155,63,310*(fury||0)/480,23);
    ctx.fillStyle='#fff5c3';ctx.font='bold 15px monospace';
    ctx.fillText((r.pair.pilot.rage?'ETERNAL RAGE  /  ':zen?'ZEN  /  ':'')+'FURY  '+Math.floor((fury||0)/4.8)+'%',w/2,80);
    ctx.font='bold 12px monospace';
  }
  ctx.globalAlpha=1;
  const stocked=hasPickups(),online=linked();
  if(stocked||r.drawingCharge||r.burnout&&!s.player.voltronMode&&(s.goldStarAura.level||r.heal||r.slow)){
    const label=!s.goldStar.alive||r.empUntil>s.frameCount?'GLITCH OFFLINE':
      r.burnout||s.player.boostMeter<=0?'LINK RECHARGING':
      !online?'MOVE NEAR GLITCH':'LINK   '+(s.player.boostMeter/10).toFixed(1)+'s';
    ctx.fillStyle='#101526';ctx.fillRect(w/2-80,42,160,20);ctx.fillStyle=online?'#91ffff':'#ffcd61';
    ctx.fillText(label,w/2,56);
  }
  if(s.waveTransition&&r.chapter){
    ctx.fillStyle='#080f21';ctx.fillRect(w*.14,h*.5+44,w*.72,36);
    ctx.fillStyle='#ffdb91';ctx.font='bold 17px monospace';
    ctx.fillText(r.chapter.end,w/2,h*.5+68,w*.7);
  }
  if(!s.waveTransition&&r.chapter){
    const t=s.frameCount,base=h-(touch.enabled?10:21),age=t-r.pulse?.at;
    if(age>=0&&age<32){
      const {x,y}=r.pulse;
      ctx.save();ctx.globalAlpha=1-age/32;
      for(let j=0;j<2;j++){
        ctx.beginPath();ctx.arc(x,y,12+((r.pulse.radius||145)-j*32)*Math.sqrt(age/32),0,Math.PI*2);
        ctx.strokeStyle=j?'#ffcd5f':'#88fff8';ctx.lineWidth=5-j*2;ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha=Math.abs(s.player.x-w/2)<194&&s.player.y>base-94 ? .4 : 1;
    ctx.fillStyle='#040d20da';ctx.fillRect(w/2-178,base-21,356,25);
    ctx.font='bold 14px monospace';ctx.fillStyle=spec()?.color||'#fff';
    ctx.fillText(loadout(),w/2-111,base-4,120);
    ctx.fillStyle='#ffdb68';
    ctx.fillText(r.marks===4?'4 PULSES':('PULSE '+r.haul+'/'+goals[r.marks]),w/2+25,base-4,106);
    for(let i=0;i<4;i++){
      ctx.fillStyle=i<r.marks?'#ffdb68':'#41546c';
      ctx.fillRect(w/2+88+i*21,base-14,17,9);
    }
    const slots=pickupSlots(r.kit?.id);
    let x=w/2-35.5*slots.length;
    for(const id of slots){
      const b=boosts[id],n=id===6?r.kit.rope:rank(id),instant=id===2||id===3||id===5;
      ctx.fillStyle='#081328ed';ctx.fillRect(x,base-48,68,25);
      ctx.fillStyle=instant||n&&online?b.color:'#8490a6';
      const label=id===6?'ROPE '+n:id===5?'AMMO +1':instant?(id===2?'HP +5':b.name+'+25'):id===4?(n?(!online?'STORED':touch.enabled?'READY':'F READY'):'STORM'):(id===1&&n>=3?'SEEK':b.name)+' '+n;
      ctx.fillText(label,x+34,base-31,65);
      for(let j=0;j<(instant?0:id===4?1:5);j++){
        ctx.fillStyle=j<n?(online||id===6?b.color:'#8897aa'):'#43546b';ctx.fillRect(x+14*j,base-26,id===4?68:12,3);
      }
      x+=71;
    }
    const note=r.boostUntil>t?r.boostText:r.pickupUntil>t?r.pickup:'';
    if(note){
      const y=base-(x>w/2-177?62:36);
      ctx.fillStyle='#070e26d9';ctx.fillRect(w/2-153,y-15,306,21);
      ctx.fillStyle=r.boostUntil>t?r.flashColor:'#ffda75';ctx.fillText(note,w/2,y,300);
    }
    ctx.restore();
  }
  if(!touch.enabled)ctx.fillText(soundLabel(),w/2,h-9,290);
  if(!r.visitor && r.notice && s.frameCount<r.until){
    ctx.fillStyle='#041024df';ctx.fillRect(w/2-175,87,350,24);
    ctx.fillStyle='#73ffed';ctx.fillText(r.notice,w/2,104,340);
  }
  ctx.restore();
}

export function targets(ctx,w,h){
  ctx.save();
  ctx.textAlign='center';ctx.font='bold 12px monospace';
  if(s.run.objective){
    const hp=s.run.objective.hp;
    ctx.strokeStyle=ctx.fillStyle=hp?'#69fff0':'#ff7158';
    ctx.beginPath();ctx.arc(w/2,h/2,34,0,Math.PI*2);ctx.stroke();
    ctx.fillText('RELAY',w/2,h/2-3);ctx.fillText(hp+'%',w/2,h/2+14);
  }
  for(const e of s.enemies)if(e.elite){
    ctx.strokeStyle=ctx.fillStyle='#ff704d';
    ctx.beginPath();ctx.arc(e.x,e.y,e.rook?45:32,0,Math.PI*2);ctx.stroke();
    if(!e.rook)ctx.fillText('ELITE',e.x,e.y-38);
  }
  ctx.restore();
}

export function radioPanel(ctx,w,h){
  const r=s.run;
  if(r.radioUntil>s.frameCount&&!s.waveTransition){
    const pad=touch.enabled&&document.getElementById('radioPad');
    if(pad&&document.body.classList.contains('portrait')){
      const pc=pad.getContext('2d');
      pc.clearRect(0,0,pad.width,pad.height);
      transmission(pc,pad.width,pad.height,null,true);
    }else transmission(ctx,w,h);
  }
}
