import {finishDecoy,upgradeText} from './subterfuge.js';
import {launchCable,cableHP,winchDelay,pistonRadius,pistonDamage,drawWinch,bore,startTow,pull,bowDelay,tubeDelay,torpedoDamage,drawBow,heavyDocked} from './heavyGlitch.js';
// One tactical order per ship. Ammo refills on docking, never on recall.
import {returnBonus,startCoil,dockCoil,coilTick,syncBattery,harvestPercent,harvestDamage,absorb,drawCoil} from './tesla.js';
import * as s from './state.js';
import {sfx} from './sound.js';
const gunNames=['Machine gun','Twin guns','Gatling gun'];
const rocketNames=['','Rocket','Twin rockets','Homing twins'];
export function gunName(){return gunNames[wingman().ranks[0]];}

export const orders=[
  {name:'Flank',color:'#ffb25a',desc:'Glitch flanks. Heavy loadouts slow you. Recall for ammo.',
   nodes:[['Main gun','Twin guns, then a Gatling gun'],['Rockets','Single, twin, then homing pairs'],['Ammo','+30 shots and 1 rocket burst'],
     ['Enhance Systems','Fly faster, reload sooner and speed up bullets'],['Point defence','Hold: block shots more often']]},
  {name:'Tesla',color:'#56f5d5',desc:'Panels closed? Recall for 50 boost.',
   nodes:[['Coil range','200px base range, +60px'],['Coil efficiency','Stay on 25% longer'],['Coil effectiveness','Zap 1 more enemy at once'],
     ['Energy Harvester','More power, faster recharge and stronger shots'],['Shield strength','Block 2 more shots on Hold']]},
  {name:'Tow',color:'#6cc8ff',desc:'Spend 1 rope. Call Glitch back to tow your ship.',
   nodes:[['Cable and Winch','Reach farther, relaunch sooner and toughen the cable'],['Siege Bore','Drill through enemies on launch'],['Pneumatic Pistons','Blast enemies ahead and on both sides when you tow'],
     ['Heavy-duty Armour','More Glitch HP. Move forward to block shots'],['Torpedo Tubes','Fire explosive torpedoes from the nose']]},
  {name:'Subterfuge',color:'#c7a2ff',desc:'Leave a decoy. Return calls it back. Switch jumps to it.',
   nodes:[['Cyber Attack','Return: stun nearby foes, except bosses'],['False Flag','Switch: shoot faster and hit harder'],
     ['Retractable Weapons','More bombs and faster Glitch fire'],['Spoofing','Docked: a fake ship draws fire'],
     ['Dazzle Camo','Docked: normal foes lose sight and aim']]},
  {name:'Hunt',color:'#ff91d9',desc:'One hunter per living drone.',
   nodes:[['Drone Pods','Replace 1 more lost hunter'],['Command Glitch','Dodge faster. Glitch blocks shots'],['Hunt Protocol','Hit harder and farther. Max: guided final strike'],
     ['Tethered Uplink','Fire, block and heal faster'],['Master Drone','Glitch does each job better']]}
];
export function orderName(){
  const r=s.run;
  return r.kit?(r.guard?'HOLD':orders[r.kit.id].name.toUpperCase()):(r.guard?'GUARD':'SCOUT');
}
export function wingman(ranks){
  const k=s.run.kit;
  if(!k.wingman){
    k.wingman={ranks:ranks??orders[k.id].nodes.map(()=>0),side:1,next:0,cooldown:0};
    if(k.id===0)rearm(k.wingman);
  }
  return k.wingman;
}
export const reloadBonus=rank=>20+10*rank;
export const speedBonus=rank=>10+5*rank;
export function engineSpeed(k){
  return k?.id===0&&k.docked&&s.run.guard?1+speedBonus(k.wingman?.ranks[3]||0)/100:1;
}
export const blockDelay=rank=>36-6*rank;
export const escortDelay=72;
const escortRadius=60;
export function reloadRate(k){
  return k.docked&&s.run.guard?1/(1-reloadBonus(k.wingman?.ranks[3]||0)/100):1;
}
export function maxRank(id,i){return i===0&&id!==4&&id!==3?2:3;}
export function supportChoices(){
  const order=orders[s.run.kit.id],{ranks}=wingman();
  return order.nodes.map(([name,desc],i)=>{
    const rank=ranks[i]||0,hold=i>=3,locked=i>0&&!hold&&!ranks[0],max=maxRank(s.run.kit.id,i);
    if(s.run.kit.id===4){
      const next=Math.min(rank+1,max);
      if(i===2&&next===3)name='Terminal Autonomous Guidance';
      desc=['Rebuild '+next+' hunter'+(next===1?'':'s')+' per Hunt. Uses time and boost.',
        'Dodge sooner. Block a shot every '+(blockDelay(next-1)/60).toFixed(1)+'s.',
        (9+3*next)+' damage, +'+30*next+' range.'+(next===3?' On destruction, home in and explode beside an enemy.':''),
        'Fire, recharge shields and heal '+15*next+'% faster.',
        'Glitch copies each role. +'+25*next+'% damage, +'+next+' heal or blocks.'][i];
    }else if(s.run.kit.id===2){
      const next=Math.min(rank+1,max);
      desc=[(235+50*next)+' px reach. '+cableHP(next)+' cable HP. Relaunch in '+winchDelay(next)/60+'s.',
        'Hit each enemy once for '+15*next+' damage on launch.',
        'Tow blasts the front and sides for '+pistonDamage(next)+' damage within '+pistonRadius(next)+' px.',
        '+'+50*next+' HP in both modes. Moving bow blocks every '+(bowDelay(next)/60).toFixed(1)+'s.',
        torpedoDamage(next)+' damage plus splash every '+(tubeDelay(next)/60).toFixed(1)+'s.'][i];
    }else if(hold&&s.run.kit.id===1){
      const next=Math.min(rank+1,max);
      desc=i===3?'Docked: +'+harvestPercent(next)+'% capacity and recharge. +'+harvestDamage(next)+'% weapon damage.':'Block '+(3+2*next)+' shots. Repair 1 every 2 seconds.';
    }else if(hold&&s.run.kit.id===0){
      const next=Math.min(rank+1,max);
      desc=i===3?'Docked: −'+reloadBonus(next)+'% reload time. +'+speedBonus(next)+'% ship and bullet speed.':'Block a shot every '+(blockDelay(next)/60).toFixed(1)+' seconds.';
    }
    if(s.run.kit.id===0&&i<2){
      name=(i?rocketNames:gunNames)[Math.min(rank+1,max)];
      desc=(i?['Fire one rocket at a time','Fire two rockets together','Both rockets chase enemies']:
        ['Fire two bullets together','Fire faster with stronger shots'])[Math.min(rank,max-1)];
    }
    if(s.run.kit.id===3)desc=upgradeText(i,Math.min(rank+1,max));
    return {name,hold,both:s.run.kit.id===2&&i===3,desc:hold||s.run.kit.id>=2?desc:desc+(s.run.kit.id===0&&i<2?'.':' per rank.'),rank,max,support:true,locked,complete:rank>=max,
      cost:locked||rank>=max?undefined:[15,30,45][rank],
      hint:s.run.kit.id===2&&i===3?'Dock and fly forward to absorb or deflect shots.':hold?'Works only when Glitch is docked.':locked?'Unlock '+order.nodes[0][0]+' first':order.desc};
  });
}
export function resetStation(){
  const w=s.run.kit?.wingman;
  if(w)Object.assign(w,{phase:null,remaining:0,returnBoost:0,arcs:[],anchor:null,lock:null,side:1,tow:null,boreHits:null,cable:null});
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const limit=(x,max)=>Math.max(20,Math.min(max-20,x));
function point(o,a,d){
  return {x:limit(o.x+d*Math.cos(a),s.canvas.width),y:limit(o.y+d*Math.sin(a),s.canvas.height)};
}
function move(goal,speed,g=s.goldStar){
  const u=Math.min(1,speed/(distance(g,goal)||1));
  g.x+=(goal.x-g.x)*u;g.y+=(goal.y-g.y)*u;
}
// The docking point moves with the hull. Only attach once Glitch reaches it.
export function dockWingman(){
  const {player:p,goldStar:g,run:r}=s,k=r.kit;
  // First make physical contact. Once linked, escort the carrier through
  // turns and dashes without making it wait for another docking pass.
  if(k.id===4&&k.docked&&!k.homeFleet){
    const w=wingman();
    w.patrol=((w.patrol??Math.atan2(g.y-p.y,g.x-p.x))+.036)%(2*Math.PI);
    move(point(p,w.patrol,48+5*Math.sin(w.patrol*3)),8);
    const excess=distance(p,g)-escortRadius;
    if(excess>0)move(p,excess);
    return;
  }
  if(k.id===2&&k.wingman?.tow)return;
  const socket=k.id===3?p:k.id===2?point(p,p.rotation,26):point(p,p.rotation+Math.PI,22);
  const arrived=k.docked||distance(g,socket)<=8;
  if(arrived){
    g.x=socket.x;g.y=socket.y;
    if(k.id===0)rearm(wingman());
  }else move(socket,8);
  k.docked=arrived;
  if(k.id===1){
    syncBattery(k);
    if(arrived&&available())dockCoil(wingman());
  }
}
export function deployed(){
  return !!s.run.kit&&!s.run.guard&&available();
}
export function gunRank(){
  const id=s.run.kit?.id;
  if(id===1||id===2||id===4)return 0;
  const rank=s.goldStar.blueCannonLevel||0;
  return deployed()?rank:Math.min(1,rank);
}
function available(fused=false){
  const {run:r,frameCount:t,player:p,goldStar:g}=s;
  return g.alive&&g.health>0&&p.health>0&&(fused||!p.voltronMode&&!g.voltronMerged)&&!r.page&&!s.waveTransition&&
    !s.enteringBattle()&&!(r.empUntil>t)&&!r.pair?.freeze?.held&&!r.pair?.grab?.held&&!(r.pair?.stunUntil>t);
}
function notice(message){
  s.run.notice=message;s.run.until=s.frameCount+130;
}
function fire(o,a,damage,color,extra={}){
  s.pushBullet({x:o.x,y:o.y,dx:14*Math.cos(a),dy:14*Math.sin(a),
    owner:'player',glitchShot:true,size:7,color,damage,...extra});
}

export function recallReady(){
  const k=s.run.kit,w=k?.wingman;
  if(!w||s.run.guard||!available())return false;
  if(k.id===1)return w.phase==='coil'&&!w.remaining;
  if(k.id===0)return !w.ammo&&!w.rockets;
  if(k.id===2)return distance(s.player,s.goldStar)>35;
  if(k.id===4)return !!k.homeFleet&&!w.pods&&!k.fleet.some(d=>d.health>0);
  return false;
}
export function orderStatus(){
  const {kit:k,guard}=s.run;
  if(!k)return orderName();
  const w=k.wingman,t=s.frameCount;
  if(!s.goldStar.alive||s.run.empUntil>t)return 'Offline';
  if(s.player.voltronMode)return k.id===0?['','Saturation','Fast Attack','Autonomous Ghost'][k.ultimate?.n||1]:'Fusion';
  if(w?.tow)return 'Towing';
  if(k.id===0){
    if(guard)return k.docked?'Hold':'Returning';
    if(!w?.ammo&&!w?.rockets)return 'Glitch empty';
    return 'Glitch '+w.ammo+(w.ranks[1]?' • '+w.rockets+' rockets':'');
  }
  if(k.id===1)return 'ENERGY / TESLA';
  if(k.id===4){
    if(guard)return k.docked&&!k.homeFleet?(w?.ranks[4]?'Master Drone':w?.ranks[3]?'Uplink':'Escort'):'Docking';
    if(!k.homeFleet)return 'Docking';
    return !w.pods&&!k.fleet.some(d=>d.health>0)?'Recall':'Pods '+w.pods;
  }
  if(k.id===2&&guard)return !k.docked?'Docking':w?.cooldown>t?'Ram • '+Math.ceil((w.cooldown-t)/60)+'s':k.rope?'Ram ready':'Find rope';
  if(k.id===3){
    if(!guard)return 'Return / Switch';
    if(!k.docked)return 'Returning';
    if(t<k.retaliateUntil)return 'Retaliation '+Math.ceil((k.retaliateUntil-t)/60)+'s';
    return t<w?.cooldown?'Decoy '+Math.ceil((w.cooldown-t)/60)+'s':'Decoy ready';
  }
  return recallReady()?'Recall to tow':'Launching';
}
export function switchOrder(action='return'){
  const {run:r,player:p,goldStar:g,frameCount:t}=s,k=r.kit;
  if(action==='switch'&&(k?.id!==3||r.guard||!available()))return;
  if(!k){r.guard=!r.guard;return;}
  const w=wingman(),[core]=w.ranks,order=orders[k.id];
  if(r.guard){
    if(!available()||w.tow)return notice('Glitch unavailable');
    if(k.id===2&&!k.rope)return notice('Collect rope to tow');
    if(k.id===4&&k.homeFleet)return notice('Wait for the squad to dock');
    if(k.id===4&&k.fleet.length&&!k.fleet.some(d=>d.health>0))return notice('Wait for a drone to rebuild');
    if(k.id===1&&w.phase==='return')return notice('Wait for Glitch to dock');
    if(t<w.cooldown)return notice(orderStatus()+' · recharging');
    if(k.id===0&&k.docked)rearm(w);
    resetStation();r.guard=false;
    k.docked=false;
    if(k.id===1){
      syncBattery(k);
      w.anchor=point(p,p.rotation,100);
      startCoil(w);
    }
    if(k.id===3){
      k.spoof=null;
      w.anchor=point(p,0,0);
      Object.assign(g,w.anchor);
    }
    if(k.id===2){k.rope--;launchCable(w);w.anchor=point(p,p.rotation,235+50*core);w.boreHits=new Set();}

    notice(order.name.toUpperCase()+'  /  '+order.desc);
    sfx('switch');return;
  }
  const live=available(),tesla=k.id===1&&live&&(w.phase==='panels'||w.phase==='coil');
  const boost=tesla?returnBonus(w):0;
  r.guard=true;
  let result='HOLD · Glitch returning',tow;
  if(k.id===2&&w.cable)w.cooldown=t+winchDelay(core);
  if(live&&k.id===2&&w.cable&&distance(p,g)>35){
    tow=startTow(w);
    result='Tow · breach the line';
  }else if(live&&k.id===3&&w.anchor){
    const swap=action==='switch';
    finishDecoy(k,w,swap);
    result=swap?(w.ranks[1]?'Switch • Retaliation':'Switch'):(core?'Cyber Attack':'Returning');
  }
  if(k.id===3)w.cooldown=t+180;
  const cable=w.cable;
  resetStation();w.tow=tow;
  if(tow)w.cable=cable;
  if(tesla){w.phase='return';w.returnBoost=boost;}
  notice(result);sfx('switch');
}
// Only the initial load and physical docking can refill these stores.
// Orders, pickups and changing targets leave ammo and fire timers alone.
function rearm(w){
  const [,rockets,belt]=w.ranks;
  w.ammo=60+30*belt;
  w.rockets=rockets?(3+belt)*(rockets>1?2:1):0;
}
export function armed(){
  const k=s.run.kit;
  return k?.id!==0||(deployed()&&wingman().ammo>0);
}
function burst(w,e,g){
  const t=s.frameCount;
  const gun=w.ranks[0],rack=w.ranks[1];
  const a=Math.atan2(e.y-g.y,e.x-g.x);
  if(w.ammo&&t>=w.next){
    const count=gun===1?Math.min(2,w.ammo):1;
    for(let j=0;j<count;j++){
      const side=count===1?0:j?5:-5;
      fire(g,a,gun===2?6:4,'#ffca65',{x:g.x-side*Math.sin(a),y:g.y+side*Math.cos(a)});
    }
    w.ammo-=count;
    w.next=t+(gun===2?3:6);
  }
  if(w.rockets&&t>=(w.nextRocket||0)){
    const count=Math.min(rack>1?2:1,w.rockets);
    for(let i=0;i<count;i++){
      const side=count===1?0:i?9:-9;
      fire(g,a,16,'#ffd862',{x:g.x-side*Math.sin(a),y:g.y+side*Math.cos(a),
        missile:true,plasma:true,aoeRadius:42,homing:rack===3,homingStrength:.14,
        dx:10*Math.cos(a),dy:10*Math.sin(a)});
    }
    w.rockets-=count;w.nextRocket=t+60;
  }
}
export function coverFire(){
  const {kit:k,guard}=s.run,t=s.frameCount,w=k.fusionBay||wingman();
  const command=k.fusionBay?3:k.id===4&&!guard&&k.homeFleet?w.ranks[1]:0;
  const escort=k.id===4&&guard&&k.docked&&!k.homeFleet;
  if(!(command||escort||k.id===0&&guard&&k.docked)||!available(!!k.fusionBay)||t<w.coverAt)return;
  const wards=command?[k.fusionBay?s.player:s.goldStar,...k.fleet]:[s.player];
  // Intercept one approaching round whose current path crosses the hull.
  let hit,nearest=145;
  for(const l of s.lightning){
    if(l.destination||l.wait>0)continue;
    const vx=l.dx||0,vy=l.dy||0;
    for(const p of wards){
      if(p.health<=0)continue;
      const x=p.x-l.x,y=p.y-l.y;
      if(x*vx+y*vy<=0||Math.abs(x*vy-y*vx)>(p.hunter?14:30)*Math.hypot(vx,vy))continue;
      const d=Math.hypot(x,y);
      if(d<nearest){nearest=d;hit=l;}
    }
  }
  if(!hit)return;
  s.filterLightning(l=>l!==hit);
  w.coverAt=t+(escort?escortDelay:blockDelay(command?command-1:w.ranks[4]||0));
  w.intercept={x:hit.x,y:hit.y,t};
  s.run.kit.effects.push({...w.intercept,r:19,color:orders[k.id].color});
}
export function flank(w,target,g=s.goldStar){
  const p=s.player;
  // Stick to the same enemy so a closer passer-by cannot pull Glitch off its flank.
  const old=w.lock;
  if(!old||old.health<=0||old.shift||s.protectedLang(old)||old.releasing||old.flyby||old.entry||
     ![s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships].some(group=>group.includes(old)))
    w.lock=target;
  // Break the lock only for the projector shielding this specific target.
  if(w.lock&&w.lock.type!=='reflector'){
    const projector=s.enemies.find(q=>q.type==='reflector'&&q.health>0&&q.shieldActive&&
      q.ward===w.lock&&!q.entry&&!q.shift&&!q.flyby);
    if(projector)w.lock=projector;
  }
  const e=w.lock;
  if(!e)return;
  const radius=135+(e.size||30)/2;
  const axis=Math.atan2(p.y-e.y,p.x-e.x);
  const station=side=>point(e,axis+side*Math.PI/2,radius);
  let goal=station(w.side);
  // Prefer a clear side. Near corners, angle back towards the open arena.
  if(distance(goal,e)<radius*.8){
    const other=station(-w.side);
    if(distance(other,e)>distance(goal,e)+10){w.side*=-1;goal=other;}
    if(distance(goal,e)<radius*.8){
      const mid=Math.atan2(s.canvas.height/2-e.y,s.canvas.width/2-e.x);
      goal=point(e,mid,radius);
    }
  }
  const d=distance(g,e);
  if(d<radius*.65){
    const away=d>1?Math.atan2(g.y-e.y,g.x-e.x):axis;
    const retreat=point(e,away,radius);
    if(distance(retreat,e)>d+8)goal=retreat;
  }
  move(goal,8,g);
  if(distance(g,p)>40&&distance(g,e)<=radius+85)burst(w,e,g);
}
export function deploy(e){
  if(!available()||s.run.guard)return;
  const k=s.run.kit,w=wingman(),g=s.goldStar,p=s.player,t=s.frameCount;
  if(k.id===0){
    flank(w,e);
  }else if(k.id===4){
    if(!k.homeFleet)return;
    if(w.ranks[1])coverFire();
    if(!w.lock||w.lock.health<=0||w.lock.shift||s.protectedLang(w.lock)||w.lock.releasing||
      ![s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships].some(group=>group.includes(w.lock)))w.lock=e;
    if(w.lock)move(point(w.lock,Math.atan2(p.y-w.lock.y,p.x-w.lock.x),125),7);
  }else{
    if(!w.anchor){s.run.guard=true;return;}
    if(k.id===2){
      const from={x:g.x,y:g.y};
      move(w.anchor,13);
      bore(w,from);
      if(distance(g,w.anchor)<.01)w.boreHits=null;
    }else move(w.anchor,11);
    if(k.id===1)coilTick(w);
  }
}
// The tow uses the normal movement/collision pass, including solid tunnels.
export function towStep(){
  const k=s.run.kit,w=k?.wingman,d=w?.tow;
  if(!d)return;
  const p=s.player;
  if(!available()||!w.cable||s.frameCount>=d.until){w.tow=w.cable=null;return;}
  pull(w);
}
export function capture(l){
  const k=s.run.kit,w=k?.wingman;
  if(!w||l.destination||!available())return false;
  const t=s.frameCount;
  if(k.id!==1||!absorb(k,w,l))return false;
  k.effects.push({x:l.x,y:l.y,r:24,color:orders[k.id].color,t});
  return true;
}
export function drawOrder(c){
  if(!available())return;
  const k=s.run.kit,w=k.wingman,g=s.goldStar,p=s.player;
  if(k.id===1){
    if(w&&(s.run.guard?k.docked:w.sun>0))drawCoil(c,k,w);
    return;
  }
  if((k.id===0&&s.run.guard&&k.docked)||k.id===4){
    const hit=w?.intercept;
    if(hit&&s.frameCount-hit.t<5){
      c.save();c.strokeStyle=orders[k.id].color;c.lineWidth=2;
      c.beginPath();c.moveTo(g.x,g.y);c.lineTo(hit.x,hit.y);c.stroke();c.restore();
    }
  }
  if(k.id===2&&w){
    if(heavyDocked())drawBow(c,w);
    drawWinch(c,w);return;
  }
  if(s.run.guard||!w)return;
  c.save();c.strokeStyle=c.fillStyle=orders[k.id].color;c.lineWidth=2;
  function ring(o,r){c.beginPath();c.arc(o.x,o.y,r,0,Math.PI*2);c.stroke();}
  if(k.id===3){
    ring(g,24+5*Math.sin(s.frameCount*.14));
  }else if(k.id===4&&w.lock){
    ring(w.lock,12+(w.lock.size||30)/2);
  }
  c.restore();
}
