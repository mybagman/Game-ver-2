import * as s from './state.js';
import { spawnMiniDrone } from './minidrones.js';
import { respawnGoldStar } from './utils.js';
import { scene, sfx, soundLabel } from './sound.js';

const roles = [
  ['Berserker','Red Punch +1. Punch charges twice as fast.'],
  ['Artillery','Blue Cannon +1. Blue Cannon fires 50% faster.'],
  ['Guardian','Restore 30 shield at each wave launch.'],
  ['Commander','Launch with at least two escort drones each wave.'],
  ['Fusion','Merged flight uses 40% less boost and aura.']
];
const upgrades = [
  ['Accelerator','+20% base shot damage.',r=>r.damage+=.2],
  ['Reinforced hull','+25 maximum hull and repair 25.',()=>{s.player.maxHealth+=25;s.player.health+=25;}],
  ['Overdrive','+15% firing speed.',r=>r.rate+=.15],
  ['Capacitors','+35% boost recovery.',r=>r.regen+=.35],
  ['Drone bay','Deploy a drone. Replace it on the next launch.',r=>r.escorts++],
  ['Reactive armour','Take 10% less damage per rank, up to 40%.',r=>r.armour+=.1,r=>r.armour<.39],
  ['Afterburner','Upgrade Dash and Ram speed and impact.',()=>{s.player.dashLevel++;s.player.ramLevel++;},()=>s.player.ramLevel<3],
  ['Heavy ordnance','Upgrade Mega Cannon damage, blast and recharge.',()=>s.player.megaCannonLevel++,()=>s.player.megaCannonLevel<3],
  ['Field medic','Repair 8 hull at every launch.',r=>r.repair+=8],
  ['Salvager','Earn 12 extra salvage per cleared wave.',r=>r.bonus+=12]
];
const routes = [
  ['Patrol','Standard formations. Repair 25 hull now.'],
  ['Intercept','Elite escort each wave. Earn 30 extra salvage per clear.']
];
function choices() {
  const pool=upgrades.filter(u=>!u[3] || u[3](s.run));
  return Array.from({length:3},()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
}
function page(name) {
  const r=s.run;
  r.page=name;
  r.options=name==='role'?roles:name==='route'?routes:name==='upgrade'?choices():[];
  r.message='';
  scene(name?'dock':'battle');
}
export function cleared() {
  const r=s.run, n=s.wave+1;
  if (r.cleared>=n || s.player.health<=0) return;
  r.cleared=n;
  r.cash+=15+r.bonus+(r.hard?30:0);
  sfx('clear');
  if (n%3===0) {
    for(const k of Object.keys(s.keys)) s.keys[k]=false;
    Object.assign(s.player,{boosting:false,boostKey:null,megaCannonCharging:false,megaCannonChargeTime:0});
    page(r.role?'upgrade':'role');
  }
}
export function launch() {
  const r=s.run,p=s.player,g=s.goldStar;
  if (r.launched===s.wave) return;
  r.launched=s.wave;
  p.health=Math.min(p.maxHealth,p.health+r.repair);
  if(r.role==='Guardian'){
    p.maxShieldHealth=Math.max(100,p.maxShieldHealth||0);
    p.shieldHealth=Math.min(p.maxShieldHealth,(p.shieldHealth||0)+30);
    p.shieldActive=true;
  }
  if(g.alive) for(let i=s.miniDrones.length;i<r.escorts;i++) spawnMiniDrone(g.x,g.y);
}
function buy(cost, action) {
  const r=s.run;
  if(r.cash<cost){ r.message='Need '+(cost-r.cash)+' more salvage'; sfx('alarm');return; }
  r.cash-=cost;
  action();
  r.message='Purchase confirmed';
  sfx('clear');
}
export function select(key) {
  const r=s.run,p=s.player,g=s.goldStar;
  if(!r.page)return false;
  if(r.page==='shop'){
    if(key==='enter') page((s.wave+1)%6===0?'route':null);
    if(key==='1'){
      if(p.health>=p.maxHealth)r.message='Hull already full';
      else buy(35,()=>p.health=Math.min(p.maxHealth,p.health+50));
    }
    if(key==='2'){
      if(g.alive && g.health>=g.maxHealth)r.message='Gold Star already full';
      else buy(25,()=>{if(!g.alive)respawnGoldStar();g.health=g.maxHealth;});
    }
    if(key==='3')buy(90,()=>p.lives++);
    if(key==='4')buy(65,()=>r.damage+=.1);
    return true;
  }
  if(key==='r' && r.page==='upgrade'){
    buy(20,()=>r.options=choices());
    return true;
  }
  const pick=r.options[Number(key)-1];
  if (!pick)return true;
  sfx('clear');
  if(r.page==='role'){
    r.role=pick[0];
    if(r.role==='Berserker')g.redPunchLevel=Math.min(5,g.redPunchLevel+1);
    if(r.role==='Artillery')g.blueCannonLevel=Math.min(5,g.blueCannonLevel+1);
    if(r.role==='Commander')r.escorts+=2;
    if(r.role==='Fusion'){p.voltronBoostDrainRate=.18;p.voltronAuraDrainRate=.006;}
    page('upgrade');
  }else if(r.page==='upgrade'){
    pick[2](r); r.build.push(pick[0]); page('shop');
  }else{
    r.hard=pick===routes[1]; page(null);
  }
  return true;
}
export function dock(ctx,w,h) {
  const r=s.run,p=s.player,g=s.goldStar;
  const titles={role:'Choose Gold Star’s role',upgrade:'Choose one upgrade',shop:'Salvage bay',route:'Choose the next route'};
  const list=r.page==='shop'?[
    ['Hull repair   /   35','Restore up to 50 hull.'],
    ['Gold Star   /   25','Revive or fully repair your companion.'],
    ['Reserve ship   /   90','Add one life.'],
    ['Weapon tuning   /   65','+10% base shot damage for this run.']
  ]:r.options;
  const hint={shop:'ENTER   Launch and bank remaining salvage',role:'One role for this run   /   Press 1–5',upgrade:'Press 1–3   /   R   Reroll for 20 salvage',route:'Press 1 or 2   /   Until the next route choice'};
  ctx.save();
  ctx.fillStyle='#030817';ctx.fillRect(0,0,w,h);
  const scale=Math.min(w/680,h/560);
  ctx.translate((w-660*scale)/2,(h-540*scale)/2);ctx.scale(scale,scale);
  const cyan='#55f0de',gold='#ffc55a';
  function line(str,x,y,size,color='#e6f6ff'){
    ctx.fillStyle=color;ctx.font='bold '+size+'px monospace';ctx.textAlign='left';ctx.fillText(str,x,y,640-x);
  }
  line('GHOST   /   WAVE '+(s.wave+1)+' CLEAR',18,25,15,cyan);
  line(r.cash+' SALVAGE',480,25,17,gold);
  line(titles[r.page],18,67,32);
  line('HULL '+Math.ceil(p.health)+'/'+p.maxHealth+'   STAR '+Math.max(0,Math.ceil(g.health))+'   LIVES '+p.lives+'   '+(r.role||'UNASSIGNED').toUpperCase(),18,97,16);
  list.forEach(([name,desc],i)=>{
    const y=115+i*68;
    ctx.fillStyle='#112038';ctx.fillRect(18,y,624,61);
    ctx.fillStyle=i===1 && r.page==='route'?gold:cyan;ctx.fillRect(18,y,4,61);
    line('['+(i+1)+']',32,y+37,21,gold);line(name,92,y+24,18);line(desc,92,y+46,15,'#b3cadc');
  });
  if(r.page==='shop')line('Installed   /   '+r.build.slice(-3).join(' + '),18,425,15,cyan);
  line(r.message,18,475,16,gold);line(hint[r.page],18,512,18,cyan);
  ctx.restore();
}
export function status(ctx,w,h) {
  const r=s.run;
  ctx.save();ctx.textAlign='center';ctx.font='bold 12px monospace';
  ctx.fillStyle='#061123dd';ctx.fillRect(w/2-155,64,310,20);
  ctx.fillStyle='#ffd374';
  ctx.fillText(r.cash+' SALVAGE  /  '+(r.role||'GOLD STAR').toUpperCase()+'  /  '+(r.hard?'INTERCEPT':'PATROL'),w/2,78,306);
  ctx.fillStyle='#bdecff';
  ctx.fillText(soundLabel(),w/2,h-9,205);
  if(r.notice && s.frameCount<r.until){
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
    ctx.beginPath();ctx.arc(e.x,e.y,32,0,Math.PI*2);ctx.stroke();
    ctx.fillText('ELITE',e.x,e.y-38);
  }
  ctx.restore();
}
