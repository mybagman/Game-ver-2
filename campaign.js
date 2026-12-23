import {specialtyItems,fusionEffect,shieldGain} from './specialty.js';
import {spec,branches,colors,linked,hasPickups,depth,boosts,goals,rank,loadout,clearPickups} from './progression.js';
import {piercingRanks} from './railgun.js';
import {touch} from './touch.js';
import {drawPlayer8Bit} from './drawing/player.js';
import * as s from './state.js';
import { mask } from './drawing/ronin.js';
import { spawnMiniDrone } from './minidrones.js';
import { respawnGoldStar } from './utils.js';
import {transmission,transit,controls} from './drawing/transit.js';
import { scene, sfx, soundLabel,nextTrack,trackName } from './sound.js';

import {apex,forms} from './voltron.js';
// Price ladder, live rank, purchase action, description and corresponding mask facet.
function parts(){
  const r=s.run,p=s.player,g=s.goldStar,a=s.goldStarAura;
  return [
    ['Drone guns',[25,45,75],r,'relayGun',n=>'Escort damage +'+25*n+'%.',[-42,-6]],
    ['Bullet slow',[25,35,50,70,95],r,'slow',n=>'Link to slow shots '+12*n+'% near Glitch.',[42,-6]],
    ['Repair field',[20,35,50,70,90],r,'heal',n=>n+' HP/sec to both in ring.'+(n===5?' Armour + active shield regen.':n===4?' +15% armour.':''),[-58,22]],
    ['Escort drones',[35,60,100],r,'escorts',n=>n+(n===1?' escort':' escorts')+'. Replaced each wave.',[58,22]],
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
    ['Crossfire',[30,50,75],r,'crossfire',n=>'Two diagonal shots every '+(8-n)+' volleys.'],
    ['Last stand',[30,50,75],r,'lastStand',n=>'Below 35% hull, take '+10*n+'% less damage.'],
    ['Tractor field',[25,40,65],r,'tractor',n=>'Collect drops from '+24*n+'px farther away.'],
    ['Overcharge',[30,50,75],r,'overcharge',n=>'Above half charge, ship shots deal +'+8*n+'%.'],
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
    ['Rear guns',[35,65,100],r,'rear',n=>['','Single','Twin','Triple'][n]+' shot behind your aim while firing.'],
    ['EMP blast',[25,35,65],p,'empLevel',n=>'Auto EMP. Slow '+(30+n*10)+'% for '+(1+n)+'s in '+(55+25*n)+'px.'],
    ['Speed boost',[20,30,55],p,'speedLevel',n=>(touch.enabled?'Tap Boost':'B')+' while moving. '+(1.75+.25*n)+'x speed, 0.4s protection, 12 charge.'],
    ['Charge meter',[45,75,105],p,'chargeLevel',n=>(100+25*n)+' charge. '+(10+2.5*n)+'s aura. Longer fusion.',null,()=>{
      p.maxBoostMeter+=25;p.boostMeter+=25;
    }]
  ];
}
const consumables=[
  ['Hull repair',25,'Restore up to 50 HP.'],
  ['Mask repair',20,'Revive and fully repair Gold Star.'],
  ['Reserve ship',100,'One additional life.']
];
const routes=[['Patrol',0,'Repair 25 hull. Standard formations.'],['Intercept',0,'Elite escort each wave. +20 salvage per clear.']];
// Each fork contains a ship or mask ability for each of the three lanes.
// Remove the entire chosen fork from future offers, including its siblings.
const forks=[
  ['gun','hull','escorts'],
  ['megaCannonLevel','slow','recharge'],
  ['ramLevel','shield','heal'],
  ['relayGun','empLevel','chargeLevel'],
  ['rapid','plates','blueCannonLevel'],
  ['railGunLevel','speedLevel','recycler'],
  ['rear','reflectorLevel','redPunchLevel']
];
// Slots 1–3 share artwork with the other starters, but only the starter's
// own signature trio is available. Fill the other two with tactical choices.
// The second purchase pairs different tactics together for the rest of the run.
const tactics=[['crossfire','lastStand','tractor'],['overcharge','pulseGuard','patchKit']];
function keysFor(path,id){
  if(id===0||id>3||id===path[0].lane+1)return forks[id];
  const slot=(id-path[0].lane+2)%3-1;
  return tactics[slot].map((key,lane)=>lane===path[1].lane?tactics[1-slot][lane]:key);
}
const priorities=[[1,4,6,3,5,2],[2,6,1,5,4,3],[3,5,2,4,1,6]];
function nextFork(path,lane=path.at(-1)?.lane){
  return lane==null?0:priorities[lane].find(id=>!path.some(step=>step.id===id));
}
export function skillTree(){
  const r=s.run,all=[...ship(),...parts()];
  const ids=r.path.map(step=>step.id),next=nextFork(r.path);
  if(next!=null)ids.push(next);
  return ids.flatMap((id,row)=>keysFor(r.path,id).map((key,lane)=>{
    const [name,prices,target,,describe,point,apply]=all.find(a=>a[3]===key);
    const owned=r.path[row]?.lane===lane,closed=!!r.path[row]&&!owned;
    const value=target[key],max=prices.length,cost=prices[value];
    const lock=closed?'Other path chosen':'';
    const candidate=[...r.path,{id,lane}];
    const after=nextFork(candidate);
    const children=closed||owned||after==null?[]:keysFor(candidate,after).map(k=>all.find(a=>a[3]===k)[0]);
    const hint=lock||(owned?'Rank up any time':!children.length?'Final fork':
      (row===0?'Exclusive':'Next')+'  /  '+children.join(' · '));
    const action=lock?'LOCKED':cost==null?'MAX':(owned?'RANK UP ':'CHOOSE ')+cost;
    return {id,name,lane,row,children,rank:value,max,owned,closed,lock,cost,action,hint,point,
      desc:describe(Math.min(value+1,max)),install(){
        if(!owned)r.path.push({id,lane});
        target[key]++;apply?.();
        r.path[row].rank=target[key];
      }};
  }));
}
// The lower tree shares salvage with the seven forks. Patterns are exclusive,
// payloads stack, and the ultimate is determined by the first fork.
export function weapons(){
  const r=s.run,root=r.path[0]?.lane,form=forms[root];
  const pattern=r.twin||r.triple||r.quad;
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
    [form?.name||'Fusion','fusion',n=>form?(fusionEffect()||form.effect)+' '+(4+2*n)+'s at 100 charge.':'Your first choice determines your ultimate.']
  ];
  return nodes.map(([name,key,describe],i)=>{
    const target=i===6?s.goldStarAura:r,rank=target[key],ultimate=i===9;
    const prices=ultimate?[110,145,190]:i===6?[25,40,55,70,90]:i<3?[30,50,80]:[40,65,95];
    const max=prices.length,cost=prices[rank],closed=i<3&&!!pattern&&!rank;
    const lock=closed?'Other pattern chosen':ultimate&&r.path.length<5?'Choose 5 forks':i>=3&&i<6&&!pattern?'Choose a pattern':'';
    const hint=lock||(ultimate?'Auto vs bosses or 4+ foes near Glitch at 50 charge':i<3?'Choose one pattern for this run.':'Stacks with your other weapons. Fires automatically.');
    return {name,key,rank,max,cost,lock,closed,owned:rank>0,weapon:true,ultimate,lane:ultimate?root??0:i%3,
      desc:describe(Math.min(rank+1,max)),hint,action:lock?'LOCKED':cost==null?'MAX':(rank?'RANK UP ':'LEARN ')+cost,
      install(){target[key]++;}};
  });
}
function options(){
  const r=s.run;
  if(r.page==='dock'&&!r.supplies)return r.weapons===2?specialtyItems():r.weapons?weapons():skillTree();
  return (r.page==='route'?routes:consumables).map(([name,cost,desc])=>({name,cost,desc}));
}
function openDock(supplies=false){
  const r=s.run;
  Object.assign(r,{page:'dock',supplies,weapons:false,cursor:supplies?0:Math.min(r.path.length,6)*3,message:''});
  for(const key of Object.keys(s.keys))s.keys[key]=false;
  Object.assign(s.player,{boosting:false,boostTimer:0,megaCannonCharging:false,megaCannonChargeTime:0});
  scene('dock');
}
export function cleared(){
  const r=s.run,n=s.wave+1;
  if(r.cleared>=n||s.player.health<=0)return;
  clearPickups();
  s.filterPowerUps(p=>p.type!=='combat');
  r.cleared=n;r.cash+=15+(r.hard?20:0);
  sfx('clear');
  if(!r.chapter&&n%3===0)openDock();
}
export function launch(){
  const r=s.run,p=s.player,g=s.goldStar;
  if(r.launched===s.wave)return;
  r.launched=s.wave;
  if(r.shield||p.maxShieldHealth){
    p.shieldHealth=p.maxShieldHealth;p.shieldActive=true;
  }
  if(g.alive&&r.kit?.id!==4)for(let i=s.miniDrones.length;i<r.escorts;i++)spawnMiniDrone(g.x,g.y);
}
export function beginTravel(next,advance){
  const r=s.run;
  r.travel={tick:0,next,advance,start:s.frameCount-r.scrollStart,
    x:s.player.x/s.canvas.width*960,y:s.player.y/s.canvas.height*540};
  r.page='travel';r.cursor=0;
  for(const key of Object.keys(s.keys))s.keys[key]=false;
  Object.assign(s.player,{boosting:false,megaCannonCharging:false,megaCannonChargeTime:0});
  s.setWaveTransition(true);s.setWaveTransitionTimer(0);
  scene('dock');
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
function purchase(){
  const r=s.run,p=s.player,g=s.goldStar,i=r.cursor;
  const item=options()[i];
  if(!item)return;
  const {cost,install,name,lock}=item;
  function deny(msg){r.message=msg;sfx('alarm');}
  if(r.page==='route'){
    r.hard=i===1;r.routeAt=r.cleared;
    if(!r.hard)p.health=Math.min(p.maxHealth,p.health+25);
    leave();return;
  }
  if(lock)return deny(lock);
  if(cost===undefined)return deny('Maximum rank reached');
  if(cost>r.cash)return deny('Need '+(cost-r.cash)+' more salvage');
  if(install){install();if(cost||!item.special)r.level++;}
  else if(i===0){
    if(p.health>=p.maxHealth)return deny('Hull already full');
    p.health=Math.min(p.maxHealth,p.health+50);
  }else if(i===1){
    if(g.alive&&g.health>=g.maxHealth)return deny('Mask already full');
    if(!g.alive)respawnGoldStar();
    g.health=g.maxHealth;
  }else p.lives++;
  r.cash-=cost;
  r.message=cost?name+'  −'+cost:name+' installed';
  sfx('clear');
}
function focus(i){if(s.run.cursor!==i){s.run.cursor=i;s.run.message='';}}
function moreSkills(){
  const r=s.run;
  r.weapons=((+r.weapons||0)+1)%3;r.cursor=r.weapons?0:Math.min(r.path.length,6)*3;r.message='';
}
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
  const n=options().length,tree=r.page==='dock'&&!r.supplies;
  if(tree&&key==='g'){moreSkills();return true;}
  if(['arrowdown','s','tab'].includes(key))focus((r.cursor+1)%n);
  if(['arrowup','w'].includes(key))focus((r.cursor+n-1)%n);
  if(['arrowleft','a','arrowright','d'].includes(key))focus((r.cursor+(['arrowleft','a'].includes(key)?n-1:1))%n);
  if(/^[123]$/.test(key)&&Number(key)<=n)focus((tree&&!r.weapons?Math.min(r.path.length,6)*3:0)+Number(key)-1);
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
  const tree=r.page==='dock'&&!r.supplies;
  if(tree&&x>=30&&x<510&&click&&y>=537&&y<615){moreSkills();return;}
  if(tree&&r.weapons&&x>=30&&x<510){
    const i=options().findIndex((_,j)=>{const b=weaponBox(j,r.weapons===2);return x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+64;});
    if(i>=0)focus(i);
  }else if(tree&&x>=30&&x<510&&y>=89&&y<537){
    const i=3*Math.floor((y-89)/64)+Math.floor((x-30)/160);
    if(i<options().length)focus(i);
  }else if(!tree&&x>=30&&x<510&&y>=130&&y<130+82*options().length)focus(Math.floor((y-130)/82));
  if(click&&y>=(touch.enabled?537:550)&&y<=(touch.enabled?615:597)){
    if(x>=530&&x<775)purchase();
    else if(x>=790&&x<=970&&r.page==='dock')leave();
  }
}
function phoneDock(item,route){
  const pad=document.getElementById('dockPad');
  if(!pad?.querySelector)return;
  const r=s.run,key=[r.page,r.supplies,r.weapons,r.cursor,r.cash,r.message,item.rank,r.path.length,item.action].join('|');
  pad.hidden=false;
  if(pad.dataset.key===key)return;
  pad.dataset.key=key;
  const el=id=>pad.querySelector('#'+id);
  el('itemTitle').textContent=(item.action&&!item.weapon?branches[item.lane]+' · ':'')+item.name+(item.max?'   '+item.rank+'/'+item.max:'');
  el('itemInfo').textContent=r.message||touchDescription(item.desc)+(item.action?' '+item.hint:'');
  const more=el('moreSkills');
  more.hidden=!item.action;more.textContent=['Weapons & Fusion','Specialisation','Branches'][+r.weapons];more.onclick=moreSkills;
  el('prevItem').onclick=()=>select('arrowup');
  el('nextItem').onclick=()=>select('arrowdown');
  el('buyItem').textContent=item.action|| (route?'Confirm':item.cost===undefined?'Max rank':'Buy  '+item.cost);
  el('buyItem').onclick=()=>select('enter');
  el('leaveDock').hidden=route;
  el('leaveDock').textContent=r.travel?'Cockpit':'Launch';
  el('leaveDock').onclick=()=>select('l');
}
function touchDescription(desc){
  return desc.replace('E dash + auto ram','Double tap Move to dash. Auto ram');
}
function weaponPreview(c,i,ink){
  c.save();c.translate(766,248);c.strokeStyle=ink;c.lineWidth=3;
  const t=performance.now()/600%1,count=[2,3,4,1,1,1,1,2,1][i];
  for(let j=0;j<count;j++){
    const x=(j-(count-1)/2)*(i===0?10:12+16*t),y=66-128*t;
    c.beginPath();
    if(i===4)for(let k=0;k<10;k++)c.lineTo(k%2?10:-10,57-k*13);
    else if(i===5||i===6)c.arc(0,i===6?0:y,i===6?20+20*t:9,0,Math.PI*2);
    else if(i===3){c.moveTo(0,62);c.quadraticCurveTo(-42,10,22,y);}
    else{c.moveTo(x,y);c.lineTo(x,y+(i===8?34:13));}
    c.stroke();
  }
  c.restore();
}
function weaponBox(i,special=false){
  if(special)return {x:30+160*(i%3),y:96+84*Math.floor(i/3),w:156};
  return {x:30+160*(i%3),y:101+112*Math.floor(i/3),w:i===9?476:156};
}
export function dock(c,w,h){
  if(s.run.page==='travel'){
    if(touch.enabled){
      const pad=document.getElementById('travelPad'),r=s.run;
      if(!pad.dataset.bound){
        pad.dataset.bound='true';
        pad.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>travelAction(i));
      }
      const song=trackName(),key=[r.cleared,song,r.cash,loadout()].join('|');
      if(pad.dataset.view!==key){
        pad.dataset.view=key;
        document.getElementById('destination').textContent='NEXT   /   '+r.travel.next.title.toUpperCase();
        document.getElementById('debrief').textContent=r.chapter.end+'   •   '+loadout()+'   •   '+(r.marks||0)+'/4 pulses';
        document.getElementById('playing').textContent='♫  '+song+'   •   '+r.cash+' salvage';
      }
    }
    transit(c,w,h,touch.enabled&&document.body.classList.contains('portrait'));return;
  }
  const r=s.run,k=Math.min(w/1000,h/620),list=options(),item=list[r.cursor],route=r.page==='route';
  if(touch.enabled)phoneDock(item,route);
  const gold='#ffcd61',mint='#73f4df',pale='#edf6ff',dim='#a3b7cc';
  c.save();c.fillStyle='#060918';c.fillRect(0,0,w,h);
  c.translate((w-1000*k)/2,(h-620*k)/2);c.scale(k,k);
  const box=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
  function text(str,x,y,size=16,color=pale,max=470){
    c.textAlign='left';c.fillStyle=color;c.font='bold '+size+'px monospace';c.fillText(str,x,y,max);
  }
  const tree=!!item.action;
  text(route?'CHOOSE A ROUTE':item.special?'SPECIALISATION':item.weapon?'WEAPONS   /   FUSION':tree?'SKILL TREE   /   STAGE '+r.cleared:'SUPPLIES',30,43,27);
  text(loadout(),540,42,18,spec()?.color||dim,210);text(r.cash+' SALVAGE',775,43,23,gold,195);
  if(item.weapon){
    if(item.special)text(r.kit?'MODULES   /   '+fusionEffect():'FIRST BRANCH   /   CHOOSE ONE FOR THE RUN',32,80,16,gold);
    else ['01   MAIN FIRE   /   CHOOSE ONE','02   PAYLOADS   /   STACKABLE','03   SYSTEMS   /   STACKABLE','04   ULTIMATE   /   '+Math.min(5,r.path.length)+' OF 5 FORKS'].forEach((label,i)=>{
      text(label,32,88+112*i,17,i===3?gold:dim);
    });
    list.forEach((a,i)=>{
      const {x,y,w}=weaponBox(i,item.special),ink=colors[a.lane];
      box(x,y,w,64,r.cursor===i?mint:a.owned?ink:'#334462');
      box(x+2,y+2,w-4,60,r.cursor===i?'#244560':'#101e35');
      text(a.name,x+9,y+25,18,a.closed?dim:ink,w-18);
      text(a.lock||(a.special&&a.max===1?a.action:'Lv '+a.rank+'/'+a.max+'   '+(a.cost??'MAX')),x+9,y+49,15,pale,w-18);
    });
  }else if(tree){
    branches.forEach((name,i)=>text(name.toUpperCase(),42+160*i,77,18,colors[i]));
    r.path.forEach(({lane},j)=>{
      if((j+1)*3>=list.length)return;
      const x=108+lane*160,y=139+64*j;
      box(x-1,y,3,8,colors[lane]);box(108,y+7,321,2,colors[lane]);
      for(let k=0;k<3;k++)box(107+160*k,y+7,3,8,colors[lane]);
    });
    list.forEach((a,i)=>{
      const x=30+160*a.lane,y=89+64*a.row,ink=colors[a.lane];
      box(x,y,156,50,i===r.cursor?mint:a.owned?ink:'#223354');
      box(x+2,y+2,152,46,i===r.cursor?'#244560':a.closed?'#0b1020':'#101e35');
      text(a.name,x+8,y+20,16,a.closed?dim:pale,140);
      text(a.closed?'CLOSED':a.lock||('Lv '+a.rank+'/'+a.max+'  '+(a.cost??'MAX')),x+8,y+40,14,a.closed?dim:ink,140);
    });
    const y=89+64*list.length/3;
    if(!r.path.length){
      text('EXCLUSIVE FOLLOW-UPS',32,199,18,gold);
      text('Only the chosen column unlocks.',32,223,16,pale);
      list.forEach((root,i)=>{
        const x=30+i*160,ink=colors[i];
        box(x+77,139,2,27,ink);
        box(x,245,154,150,i===r.cursor?'#203552':'#101c31');
        box(x,245,154,3,ink);
        root.children.forEach((name,j)=>{
          box(x+8,270+46*j,6,6,colors[j]);
          text(name,x+19,279+46*j,15,i===r.cursor?pale:dim,130);
        });
      });
      text('Choose one follow-up. The other two close.',32,431,16,pale,470);
      text('Spend salvage to advance or rank up.',32,462,16,dim,470);
    }else if(y<510){
      text('Choose one per row for this run.',33,y+23,20,gold,470);
      text('Spend salvage to advance or rank up.',33,y+49,17,pale,470);
    }
  }else list.forEach((a,i)=>{
    const y=130+i*82;
    box(30,y,480,74,i===r.cursor?'#25495b':'#101c31');
    text(a.name,46,y+44,22,i===r.cursor?mint:pale);
    text(a.cost||'GO',430,y+44,21,gold);
  });
  box(530,68,440,463,'#10162c');
  text('HULL '+Math.ceil(s.player.health)+'/'+s.player.maxHealth+'    MASK '+Math.ceil(Math.max(0,s.goldStar.health))+'    LIVES '+s.player.lives,550,99,16,dim,400);
  text(item.weapon?item.name.toUpperCase():tree?branches[item.lane].toUpperCase()+'   /   '+item.name:route?'NEXT SIX WAVES':item.name,550,134,21,tree?colors[item.lane]:gold,400);
  // Preview only the selected purchase. Never mutate the installed parts.
  const preview=tree&&!item.lock&&item.cost!=null&&!r.message;
  const path=preview?r.path.slice():r.path;
  if(preview&&!item.weapon)path[item.row]={id:item.id,lane:item.lane,rank:item.rank+1};
  if(item.ultimate&&r.path.length)apex(c,750,246,1.8,performance.now()/17);
  else {
    const gear=preview&&item.weapon&&item.key!=='level'?{...r,[item.key]:item.rank+1}:r;
    const aura=preview&&item.weapon&&item.key==='level'?item.rank+1:s.goldStarAura.level;
    drawPlayer8Bit(c,{x:665,y:243,rotation:-Math.PI/2,size:118,preview:path,gear,aura});
    mask(c,866,243,156,true,1,path,gear,aura);
  }
  if(item.weapon&&!item.special&&!item.ultimate)weaponPreview(c,r.cursor,colors[item.lane]);
  text(item.lock?'LOCKED':preview?'PREVIEW   /   RANK '+(item.rank+1):'INSTALLED',550,362,15,preview?gold:mint,380);
  if(item.special)text(r.kit?'INSTALLED SPECIALISATION':'PERMANENT CHOICE',550,389,17,colors[item.lane]);
  else if(item.weapon)text(item.ultimate?'AUTOMATIC FUSION':'AUTOMATIC FIRE',550,389,17,colors[item.lane]);
  else if(tree){
    const n=depth(item.lane)+Number(!item.owned);
    text(['Wing shots every '+Math.max(4,9-n)+' volleys'+(n>=5?' · Homing':n>=3?' · Heavy':''),'Block a bullet every '+Math.max(5,11-n)+'s'+(n>=5?' · Counter':n>=3?' · Repulse':''),'Glitch link +'+12*n+'px · Repair '+n+' HP/s'][item.lane],550,389,17,colors[item.lane],400);
  }
  text(touch.enabled?touchDescription(item.desc):item.desc,550,425,18,pale,400);
  text(item.hint||'',550,461,16,gold,400);
  text(r.message||(tree&&!item.weapon&&!item.owned&&!item.lock?'Choosing locks the other two for this run.':''),550,504,16,mint,400);
  if(tree){
    box(30,540,476,64,'#233554');
    text((touch.enabled?'':'G   ')+(['↓   WEAPONS & FUSION','↓   SPECIALISATION','↑   BACK TO BRANCHES'][+r.weapons]),46,568,21,gold);
    text(touch.enabled?'Tap a skill, then confirm':'Arrows   Browse     Enter   Buy',46,591,15,pale);
  }
  if(touch.enabled){
    box(530,539,245,70,mint);
    text(item.action?item.action:route?'CONFIRM':item.cost===undefined?'MAX RANK':'BUY  '+item.cost,558,582,23,'#061728',210);
    if(!route){box(790,539,180,70,'#a52c40');text(r.travel?'COCKPIT':'LAUNCH',823,582,23);}
    if(!tree)text('Tap a choice, then confirm.',30,590,21);
    c.restore();return;
  }
  box(530,550,245,47,mint);
  text(item.action?'ENTER   '+item.action:route?'ENTER   CONFIRM':item.cost===undefined?'MAX RANK':'ENTER   BUY  '+item.cost,549,581,18,'#061728',210);
  if(!route){box(790,550,180,47,'#a52c40');text(r.travel?'L  COCKPIT':'L   LAUNCH',820,581,18);}
  if(!tree)text('1–3  Choose    Arrows  Browse    Enter  Buy',30,573,16);
  
  c.restore();
}
export function status(ctx,w,h) {
  const r=s.run;
  ctx.save();ctx.textAlign='center';ctx.font='bold 12px monospace';
  ctx.fillStyle='#061123dd';ctx.fillRect(w/2-155,64,310,20);
  if(r.chapter&&!r.deployed&&!r.visitor){
    ctx.fillStyle='#061123dd';ctx.fillRect(w/2-155,87,310,20);
    ctx.fillStyle=r.chapter.color;
    if(!r.notice||s.frameCount>=r.until){
      let label='DISCIPLES OF '+r.chapter.name.toUpperCase();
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
  ctx.fillText('LV '+r.level+'  /  '+r.cash+' SALVAGE  /  '+(s.waveTransition?'WORKSHOP':(touch.enabled?'':'Q ')+(r.kit?(r.guard?'HOLD':'ROAM'):(r.guard?'GUARD':'SCOUT')))+'  /  '+(r.hard?'INTERCEPT':'PATROL'),w/2,78,306);
  ctx.fillStyle='#bdecff';
  if(r.pair?.page.id===0&&r.pair.pilot.health>0){
    const {fury,zen}=r.pair;
    ctx.fillStyle='#170c1c';ctx.fillRect(w/2-155,63,310,23);
    ctx.fillStyle='#9e3925';ctx.fillRect(w/2-155,63,310*(fury||0)/480,23);
    ctx.fillStyle='#fff5c3';ctx.font='bold 15px monospace';
    ctx.fillText((r.pair.pilot.rage?'ETERNAL RAGE  /  ':zen?'ZEN  /  ':'')+'FURY  '+Math.floor((fury||0)/4.8)+'%',w/2,80);
    ctx.font='bold 12px monospace';
  }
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
  if(r.radioUntil>s.frameCount&&!s.waveTransition){
    const pad=touch.enabled&&document.getElementById('radioPad');
    if(pad&&document.body.classList.contains('portrait')){
      const pc=pad.getContext('2d');
      pc.clearRect(0,0,pad.width,pad.height);
      transmission(pc,pad.width,pad.height,null,true);
    }else transmission(ctx,w,h);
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
    let x=w/2-177;
    for(const [id,b] of boosts.entries()){
      const n=rank(id),cd=id===2&&n?Math.ceil((r.wardReady-t)/60):0;
      ctx.fillStyle='#081328ed';ctx.fillRect(x,base-48,68,25);
      ctx.fillStyle=n&&online?b.color:'#8490a6';
      const label=id===4?(n?(!online?'STORED':touch.enabled?'READY':'F READY'):'STORM'):b.name+' '+(cd>0?cd+'s':n);
      ctx.fillText(label,x+34,base-31,65);
      for(let j=0;j<(id===4?1:5);j++){
        ctx.fillStyle=j<n?(online?b.color:'#8897aa'):'#43546b';ctx.fillRect(x+14*j,base-26,id===4?68:12,3);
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
