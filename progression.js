import {arm,supply} from './ballistics.js';
import * as s from './state.js';
import {sfx} from './sound.js';

export const branches=['Attack','Defence','Support'];
export const colors=['#ff8452','#54ecff','#e3a0ff'];
export function depth(id){
  let count=0;
  for(const step of s.run.path)if(step.lane===id)count++;
  return count;
}
export function spec(){
  const id=s.run.path.at(-1)?.lane;
  return id==null?null:{id,tier:Math.min(5,depth(id)),color:colors[id]};
}
export function loadout(){
  return s.run.kit?.name.toUpperCase()||'STOCK';
}
export const boosts=[
  {name:'RAPID',detail:'Fire rate',color:'#ff8052'},
  {name:'ROCKET',detail:'Rocket launcher',color:'#ffd862'},
  {name:'REPAIR',detail:'Repair 5 hull',color:'#44ffde'},
  {get name(){return s.run.kit?.id===1?'PWR':'BOOST';},get detail(){return s.run.kit?.id===1?'Restore 25 charge and 10% capacity':'Restore 25 charge';},color:'#bf97ff'},
  {name:'STORM',detail:'Firestorm',color:'#ff6889'},
  {name:'AMMO',detail:'Extra gun magazines',color:'#ffb649'},
  {name:'ROPE',detail:'One Tow launch',color:'#ffcb68'}
];
export const goals=[12,30,54,84];
export const rank=id=>s.run.boosts?.[id]||0;
// Stored ranks stay intact while the link is offline. The aura and pickups
// share a single charge cost, including when multiple effects are active.
export const hasPickups=()=>!!s.run.boosts?.some(Boolean);
export function linked(){
  const {player:p,goldStar:g,run:r}=s;
  return g.alive&&g.health>0&&p.health>0&&p.boostMeter>0&&!r.burnout&&
    !(r.empUntil>s.frameCount)&&!s.waveTransition&&s.goldStarAura.active;
}
export const active=id=>rank(id)>0&&linked();
export const linkedRank=id=>linked()?rank(id):0;
export const rocketNames=['','One rocket','Twin rockets','Homing missile','Twin homing missiles','Twin homing • proximity blast'];
export function clearPickups(){
  Object.assign(s.run,{boosts:[],boostUntil:0,flashAt:0,missileAt:0,salvo:null,storm:null,fireStorm:false});
}
export function dropOnLoss(){
  // A maxed track sheds one matching capsule, even if Glitch was offline.
  const ids=[0,1].filter(id=>rank(id)===5);
  clearPickups();
  if(!ids.length)return;
  const {width:w,height:h}=s.canvas;
  const radius=Math.min(72,w/4,h/4);
  const x=Math.max(radius+26,Math.min(w-radius-26,s.player.x));
  const y=Math.max(radius+36,Math.min(h-radius-36,s.player.y));
  ids.forEach((boost,i)=>{
    const a=i*2*Math.PI/ids.length-Math.PI/2;
    s.pushPowerUp({x:x+radius*Math.cos(a),y:y+radius*Math.sin(a),boost,
      type:'combat',size:26,active:true,recovery:true});
  });
}
const standard=[0,1,2,3,4],ballistic=[5,5,2,5,4],energy=[3,2,4],heavy=[6,3,4],evasion=[2,3];
export const ropeCap=5;
const rotations=[ballistic,energy,heavy,evasion,standard];
export const pickupSlots=id=>id===0?[5,2,4]:rotations[id]||standard;
export function startFlight(){
  const k=s.run.kit;
  if(k?.id===0){
    for(const m of k.mounts)Object.assign(m,arm(m.i,m.capacity),{readyAt:0});
  }else if(k?.id===1){
    for(const m of k.mounts)Object.assign(m,{ammo:0,reload:0,wait:0,readyAt:0});
  }
  clearPickups();
  Object.assign(s.run,{haul:0,marks:0,dropCount:0,nextDrop:0,stormDropAt:0,pickupUntil:0,volleys:0,weaponVolley:0,payloadClock:10,
    blockAt:0,pulse:null,repulseAt:null});
}
export function dropBoost(e,x,y){
  const r=s.run;
  if(!r.chapter||e.fromBoss||e.woven||e.sawDrone||e.servo)return;
  const count=r.dropCount=(r.dropCount||0)+1;
  if(count%3===0)return;
  const rotation=rotations[r.kit?.id]||standard;
  for(let i=0;i<rotation.length;i++){
    const index=r.nextDrop||0,id=rotation[index];
    r.nextDrop=(index+1)%rotation.length;
    if(id===5&&r.kit.mounts.length===1)continue;
    if(id===4&&count<r.stormDropAt)continue;
    const pending=s.powerUps.filter(p=>p.type==='combat'&&p.boost===id).length;
    if(id===6&&r.kit.rope+pending>=ropeCap)continue;
    if(rank(id)+pending>=(id===4?1:5))continue;
    if(id===4)r.stormDropAt=count+9;
    s.pushPowerUp({x:x+(x>s.canvas.width/2?-30:30),y:Math.max(26,y),boost:id,
      type:'combat',size:26,active:true});
    break;
  }
}
export function collectBoost(id){
  if(s.run.kit?.id===0)id=ballistic[id]??id;
  else if(!pickupSlots(s.run.kit?.id).includes(id))return;
  if(id===6&&s.run.kit?.id!==2)return;
  const r=s.run,b=boosts[id],n=rank(id)+1;
  if(!b||n>(id===4?1:5))return;
  const p=s.player;
  r.flashAt=s.frameCount+30;r.flashColor=b.color;
  if(id===6){
    r.kit.rope=Math.min(ropeCap,r.kit.rope+1);
    r.boostText='ROPE  '+r.kit.rope+'/'+ropeCap;
  }else if(id===5){
    const added=supply(r.kit);
    r.boostText=added?'AMMO  +'+added+(added===1?' MAG':' MAGS'):'AMMO FULL';
  }else if(id===2){
    const gain=s.repairHull(5);
    r.boostText=gain?'REPAIR  +'+Math.ceil(gain)+' HP':'HULL FULL';
  }else if(id===3&&r.kit?.id===1){
    const restored=Math.min(10,r.kit.capacityLoss||0);
    r.kit.capacityLoss=(r.kit.capacityLoss||0)-restored;
    const gain=s.overcharging()?0:Math.max(0,Math.min(25,p.maxBoostMeter-p.boostMeter));
    p.boostMeter+=gain;
    r.boostText='PWR '+(restored?'CAP +'+restored+'%  ':'')+(gain?'+'+Math.ceil(gain):s.overcharging()?'LOCKED':'FULL');
  }else if(id===3){
    const limit=p.maxBoostMeter+(p.boostMeter>=p.maxBoostMeter?50:0);
    const gain=Math.min(25,limit-p.boostMeter);
    p.boostMeter+=gain;
    const extra=Math.floor(p.boostMeter-p.maxBoostMeter);
    r.boostText=b.name+'  +'+Math.round(gain)+(extra>0?'   /   RESERVE '+extra:'');
  }else{
    r.boosts??=[];r.boosts[id]=n;
    if(id===1)r.salvo=null;
    const pattern=r.twin?'Twin':r.triple?'Triple':r.quad?'Quad':'';
    const rate=pattern?pattern+' +'+10*n+'% rate / +'+4*n+'% damage':'Fire rate +'+10*n+'%';
    r.boostText=id===4?'FIRESTORM STORED  /  F or tap':(id===1?rocketNames[n]:rate)+'  •  '+n+'/5';
  }
  r.boostUntil=s.frameCount+100;
  sfx('overdrive');
}
export function firestorm(){
  const r=s.run;
  r.fireStorm=false;
  if(!active(4)||r.page||s.waveTransition||s.gameOver||s.player.health<=0)return;
  r.boosts[4]=0;r.storm={x:s.player.x,y:s.player.y,at:s.frameCount};
  r.boostText='FIRESTORM';r.boostUntil=s.frameCount+45;
  s.clearLightning();
  s.filterBullets(b=>!['boss','mini-boss','enemy','mother-core'].includes(b.owner)&&!b.bossBullet&&!b.miniBossBullet);
  if(r.visitor)r.visitor.ray=null;
  const pair=r.pair;
  if(pair){
    Object.assign(pair,{shells:[],spikes:[],ray:null,twin:null,focus:null,threads:null,net:null,
      pull:null,combo:null,cosmic:null,snare:0,salvage:null});
    if(pair.spiral){pair.spiral.webs=[];pair.spiral.fan=null;}
    if(pair.reactor)pair.reactor.ray=null;
  }
  if(r.yard)Object.assign(r.yard,{chain:null,mist:null,blades:[]});
  if(r.night){r.night.bombs=[];r.night.beams=[];}
  if(r.moon?.battle)Object.assign(r.moon.battle,{beacons:[],prism:null,chaff:[]});
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(!(e.health>0&&e.x>=0&&e.x<=s.canvas.width&&e.y>=0&&e.y<=s.canvas.height)||e.flyby)continue;
      const boss=(e.nightUnit||e.raider||e.moonUnit)&&e.boss||e===pair?.pilot||e===pair?.ai||e.page||e.stage||e.operator||e.lam||e.goody||e.rook||
        e.ace||e.servo||e.cores||/boss|diamond|core|heirloom|battery/.test(e.type);
      if(e.drone||e.woven)e.health=Math.max(1,Math.ceil(e.health/2));
      else if(boss)s.damageEnemy(e,(.05+.004*r.path.length)*(e.maxHealth||e.health));
      else e.health=0;
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5;
        s.pushExplosion({x:e.x,y:e.y,dx:5*Math.cos(a),dy:5*Math.sin(a),radius:5,life:18,color:j%2?'#fff994':'#ff6234'});
      }
    }
  }
  sfx('firestorm');
}
export function bank(value){
  const r=s.run;
  r.cash+=value;
  if(!r.chapter||r.haul==null)return;
  r.haul+=value;
  const before=r.marks;
  while(r.haul>=goals[r.marks])r.marks++;
  if(before===r.marks)return;
  const bonus=(3+2*r.recycler)*(r.marks-before);
  r.cash+=bonus;
  const {x,y}=s.player;
  const radius=145+50*r.pulseGuard;
  r.pulse={x,y,at:s.frameCount,radius};
  if(r.patchKit&&s.player.health>0){
    s.repairHull(5*r.patchKit*(r.marks-before));
  }
  s.filterLightning(l=>l.wait>0||Math.hypot(l.x-x,l.y-y)>radius);
  r.pickup='PULSE '+r.marks+'/4   •   +'+bonus+' BONUS SALVAGE';
  r.pickupUntil=s.frameCount+105;
  sfx('clear');
}
export function intercept(shot){
  const r=s.run,p=s.player,t=s.frameCount;
  let reflect=false;
  if(shot&&p.voltronMode&&r.path[0]?.lane===1){
    reflect=true;
  }else{
    if(!shot||!depth(1)||t<r.blockAt)return false;
    r.blockAt=t+60*Math.max(5,11-depth(1));
    if(depth(1)>=3)r.repulseAt=t;
    reflect=depth(1)>=5;
  }
  if(reflect&&shot){
    const angle=Math.atan2(-shot.dy,-shot.dx);
    s.pushBullet({x:p.x,y:p.y,owner:'player',dx:12*Math.cos(angle),dy:12*Math.sin(angle),
      damage:shot.damage||15,homing:true,size:8,color:'#6affdd'});
    s.pushReflectionEffect({x:p.x,y:p.y,dx:-shot.dx,dy:-shot.dy,life:18,maxLife:18});
  }
  r.flashAt=t+18;r.flashColor='#70ffed';sfx('switch');return true;
}
