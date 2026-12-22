import {spec,builds,boosts,goals,active,loadout} from './progression.js';
import {piercingRanks} from './railgun.js';
import {touch} from './touch.js';
import {drawPlayer8Bit} from './drawing/player.js';
import * as s from './state.js';
import { mask, shape } from './drawing/ronin.js';
import { spawnMiniDrone } from './minidrones.js';
import { respawnGoldStar } from './utils.js';
import {transmission,transit,controls} from './drawing/transit.js';
import { scene, sfx, soundLabel,nextTrack,trackName } from './sound.js';

const shots=['Single','Faster single','Triple','Faster triple','Quad','Faster quad','Triple + 1 seeker','Faster triple + 1 seeker','1 seeker + push','Faster push + 1 seeker','Plasma + 1 seeker','Lightning + 1 seeker'];
// Price ladder, live rank, purchase action, description and corresponding mask facet.
function parts(){
  const r=s.run,p=s.player,g=s.goldStar,a=s.goldStarAura;
  return [
    ['Firepower aura',[25,55,60,70,70,95,95,120,120,145,165],a,'level',n=>shots[n]+' fire inside the gold ring.',[-42,-6]],
    ['Bullet slow',[25,35,50,70,95],r,'slow',n=>'Link to slow shots '+12*n+'% near Glitch.',[42,-6]],
    ['Repair field',[20,35,50,70,90],r,'heal',n=>n+' HP/sec to both in ring.'+(n===5?' Armour + active shield regen.':n===4?' +15% armour.':''),[-58,22]],
    ['Escort drones',[35,60,100],r,'escorts',n=>n+(n===1?' escort':' escorts')+'. Replaced each wave.',[58,22]],
    ['Auto gun',[0,35,60,85,115],g,'blueCannonLevel',n=>['Offline','Single shot','Twin shots','Triple spread','Five-shot fan','Energy burst'][n]+' at nearest enemy.',[-65,-44]],
    ['Shockwave',[25,35,55,75,105],g,'redPunchLevel',n=>40*n+' damage to nearby ships.',[65,-44]],
    ['Piercing shot',[40,70,110],g,'railGunLevel',n=>piercingRanks[n].damage+' dmg • '+piercingRanks[n].pierceCount+' targets • −25% per hit • 1.5s',[0,39]],
    ['Stun pulse',[20,25,30,35,40,45,50,60,70,80],p,'reflectorLevel',n=>'Slow ships '+(30+5*n)+'% for '+(2+n/2)+' sec.',[0,-6]],
    ['Ultimate fusion',[110,145,190],r,'fusion',n=>'V at 50+ charge near mask. '+(4+2*n)+'s per 100.',[0,-49]]
  ];
}
function ship(){
  const r=s.run,p=s.player;
  return [
    ['Hull plating',[30,55,85],r,'hull',()=>'+25 maximum HP and repair 25.',null,()=>{p.maxHealth+=25;p.health+=25;}],
    ['Dash and ram',[20,35,65],p,'ramLevel',n=>'E dash + Shift ram. '+(20+20*n)+' ram damage.',null,()=>p.dashLevel++],
    ['Mega cannon',[30,45,80],p,'megaCannonLevel',n=>'Hold X for a charged blast. Base damage '+(20+20*n)+'.'],
    ['Charge recovery',[30,55,90],r,'recharge',()=>'+20% recovery speed.',null,()=>r.regen+=.2],
    ['Gun power',[30,60,95],r,'gun',n=>'+'+20*n+'% ship damage at any range.',null,()=>r.damage+=.2],
    ['Rapid fire',[35,60,95],r,'rapid',n=>'+'+15*n+'% firing speed at any range.',null,()=>r.rate+=.15],
    ['Armour',[35,60,90],r,'plates',()=>'-8% incoming damage.',null,()=>r.armour+=.08],
    ['Shield battery',[40,70,105],r,'shield',n=>15*n+' shield/wave. Space burns shield + charge.',null,()=>{
      p.maxShieldHealth+=15;p.shieldHealth+=15;p.shieldActive=true;
    }],
    ['Rear guns',[35,65,100],r,'rear',n=>['','Single','Twin','Triple'][n]+' shot behind your aim while firing.'],
    ['EMP blast',[25,35,65],p,'empLevel',n=>'Double tap fire. Slow '+(30+n*10)+'% for '+(1+n)+'s in '+(55+25*n)+'px.'],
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
const shipParts=[[0,10],[-85,60],[0,-113],[0,75],[55,8],[-55,8],[85,60],[0,-30],[37,65],[-35,12],[-37,65],[0,43]];
const tabs=['Mask AI','Your ship','Supplies','Builds'];
const edges=[30,144,290,405,510];
function buildOptions(){
  return builds.map((_,i)=>{
    const a=spec(i),equipped=s.run.build===i;
    const action=a.ready?(a.tier?'UPGRADE':'INSTALL'):!a.tier?'LOCKED':equipped?'EQUIPPED':'EQUIP';
    return {...a,action,desc:a.effect(a.preview)+' '+a.goal+'. '+a.parts};
  });
}
function options(){
  const r=s.run;
  if(r.page==='dock'&&r.tab===3)return buildOptions();
  if(r.page==='route'||r.tab===2)return (r.page==='route'?routes:consumables).map(([name,cost,desc])=>({name,cost,desc}));
  return (r.tab===0?parts():ship()).map(([name,prices,target,key,describe,point,apply])=>{
    const rank=target[key],max=prices.length;
    return {name,rank,max,point,cost:prices[rank],desc:describe(Math.min(rank+1,max)),
      install(){target[key]++;apply?.();}};
  });
}
function openDock(){
  const r=s.run;
  Object.assign(r,{page:'dock',tab:0,cursor:0,message:''});
  for(const key of Object.keys(s.keys))s.keys[key]=false;
  Object.assign(s.player,{boosting:false,boostTimer:0,megaCannonCharging:false,megaCannonChargeTime:0});
  scene('dock');
}
export function cleared(){
  const r=s.run,n=s.wave+1;
  if(r.cleared>=n||s.player.health<=0)return;
  r.boosts=[];r.boostUntil=0;r.ward=0;
  s.filterPowerUps(p=>p.type!=='combat');
  r.cleared=n;r.cash+=15+(r.hard?20:0);
  sfx('clear');
  if(!r.chapter&&n%3===0)openDock();
}
export function launch(){
  const r=s.run,p=s.player,g=s.goldStar;
  if(r.launched===s.wave)return;
  r.launched=s.wave;
  if(r.shield){
    p.shieldHealth=p.maxShieldHealth;p.shieldActive=true;
  }
  if(g.alive)for(let i=s.miniDrones.length;i<r.escorts;i++)spawnMiniDrone(g.x,g.y);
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
  if(i===1||i===2){openDock();if(i===2)tab(2);}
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
  const {cost,install,name}=options()[i];
  function deny(msg){r.message=msg;sfx('alarm');}
  if(r.page==='route'){
    r.hard=i===1;r.routeAt=r.cleared;
    if(!r.hard)p.health=Math.min(p.maxHealth,p.health+25);
    leave();return;
  }
  if(r.tab===3){
    const a=spec(i);
    if(!a.ready&&!a.tier)return deny(a.goal);
    if(a.ready)r.marksBuilt[i]++;
    r.build=i;r.volleys=0;
    r.message=loadout()+'   /   EQUIPPED';sfx('overdrive');return;
  }
  if(cost===undefined)return deny('Maximum rank reached');
  if(cost>r.cash)return deny('Need '+(cost-r.cash)+' more salvage');
  if(install){install();r.level++;}
  else if(i===0){
    if(p.health>=p.maxHealth)return deny('Hull already full');
    p.health=Math.min(p.maxHealth,p.health+50);
  }else if(i===1){
    if(g.alive&&g.health>=g.maxHealth)return deny('Mask already full');
    if(!g.alive)respawnGoldStar();
    g.health=g.maxHealth;
  }else p.lives++;
  const branch=r.tab===0?2:[2,4,5,8].includes(i)?0:[0,1,6,7].includes(i)?1:null;
  const a=install&&branch!=null?spec(branch):null;
  r.cash-=cost;
  r.message=name+'  −'+cost+(a?'  /  '+a.name+(a.ready?' ready in Builds':'  '+a.ranks+' ranks'):'');
  sfx('clear');
}
function focus(i){if(s.run.cursor!==i){s.run.cursor=i;s.run.message='';}}
function tab(i){Object.assign(s.run,{tab:i,cursor:0,message:''});}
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
  const n=options().length;
  if(key==='arrowdown'||key==='s')focus((r.cursor+1)%n);
  if(key==='arrowup'||key==='w')focus((r.cursor+n-1)%n);
  if(/^[1-9]$/.test(key)&&Number(key)<=n)focus(Number(key)-1);
  if(key==='enter'||key===' ')purchase();
  if(r.page==='dock'){
    if(key==='tab'||key==='arrowright')tab((r.tab+1)%tabs.length);
    if(key==='arrowleft')tab((r.tab+tabs.length-1)%tabs.length);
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
  if(y>=(touch.enabled?63:80)&&y<124&&x>=30&&x<510&&r.page==='dock'&&click)tab(edges.findIndex(v=>v>x)-1);
  const dense=r.tab===1&&r.page==="dock";
  const i=touch.enabled?(y<130||y>=550?-1:Math.floor((y-130)/(dense?67:84))*2+Number(x>=270)):Math.floor((y-130)/(dense?34:46)),list=options();
  if(x>=30&&x<=510&&i>=0&&i<list.length)focus(i);
  if(r.tab===0&&r.page==='dock')list.forEach(({point:[a,b]},j)=>{
    if(Math.hypot(x-750-a*1.6,y-288-b*1.6)<23)focus(j);
  });
  if(r.tab===1&&r.page==='dock')shipParts.forEach(([a,b],j)=>{
    if(Math.hypot(x-750-a,y-288-b)<18)focus(j);
  });
  if(click&&y>=(touch.enabled?537:550)&&y<=(touch.enabled?615:597)){
    if(x>=530&&x<775)purchase();
    else if(x>=790&&x<=970&&r.page==='dock')leave();
  }
}
function phoneDock(item,route){
  const pad=document.getElementById('dockPad');
  if(!pad?.querySelector)return;
  const r=s.run,key=[r.page,r.tab,r.cursor,r.cash,r.message,item.rank,r.build,item.tier,item.action].join('|');
  pad.hidden=false;
  if(pad.dataset.key===key)return;
  pad.dataset.key=key;
  const el=id=>pad.querySelector('#'+id);
  el('dockTabs').hidden=route;
  [...el('dockTabs').children].forEach((button,i)=>{
    button.classList.toggle('active',r.tab===i);
    button.onclick=()=>tab(i);
  });
  el('itemTitle').textContent=item.name+(item.max?'   '+item.rank+'/'+item.max:'');
  el('itemInfo').textContent=r.message||touchDescription(item.desc);
  el('prevItem').onclick=()=>select('arrowup');
  el('nextItem').onclick=()=>select('arrowdown');
  el('buyItem').textContent=item.action|| (route?'Confirm':item.cost===undefined?'Max rank':'Buy  '+item.cost);
  el('buyItem').onclick=()=>select('enter');
  el('leaveDock').hidden=route;
  el('leaveDock').textContent=r.travel?'Cockpit':'Launch';
  el('leaveDock').onclick=()=>select('l');
}
function touchDescription(desc){
  desc=desc.replace('Double tap fire','Tap EMP').replace('E dash + Shift ram','Double tap Move to dash. Tap Ram');
  return desc.replace('Hold X','Hold Cannon').replace('Space burns','Bomb burns').replace('V at','Fuse at');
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
  text(route?'CHOOSE A ROUTE':'WORKSHOP   /   STAGE '+r.cleared,30,48,28);
  text(loadout(),540,47,18,spec()?.color||dim,210);text(r.cash+' SALVAGE',775,48,23,gold,195);
  if(!route)tabs.forEach((t,i)=>{
    const ready=i===3&&builds.some((b,j)=>spec(j).ready);
    box(edges[i],touch.enabled?63:80,edges[i+1]-edges[i]-2,touch.enabled?60:38,i===r.tab?'#225060':'#111c33');
    text(t+(ready?' +':''),edges[i]+10,105,18,ready?gold:i===r.tab?mint:dim,edges[i+1]-edges[i]-18);
  });
  if(item.action){
    list.forEach((a,i)=>{
      const x=30+(touch.enabled?240*(i%2):0),y=130+(touch.enabled?84*Math.floor(i/2):46*i);
      box(x,y,touch.enabled?235:480,touch.enabled?79:42,i===r.cursor?'#253e58':'#101c31');
      box(x,y,5,touch.enabled?79:42,a.color);
      text(a.name.toUpperCase()+'  '+(a.tier?'MK '+a.tier:''),x+14,y+27,19,a.color);
      text(a.action,touch.enabled?x+14:x+330,y+(touch.enabled?57:27),16,a.ready?gold:dim);
    });
    text('ONE BUILD AT A TIME',33,338,22,gold);
    text('Buy matching ranks in Mask AI or Your ship.',33,371,17,pale,460);
    text('Install here for free. Switch without losing ranks.',33,400,17,pale,465);
    text('REQUIRED PARTS',33,453,18,item.color);
    text(item.parts,33,484,18,pale,460);
    text('Tier gates    Stages 1 / 2 / 3 / 4 / 8',33,516,16,dim,464);
  }else list.forEach(({name,rank,max,cost},i)=>{
    const dense=list.length>9,y=130+(dense?34:46)*i,active=i===r.cursor;
    if(touch.enabled){
      const x=30+240*(i%2),top=130+(dense?67:84)*Math.floor(i/2);
      box(x,top,235,dense?64:79,active?'#25495b':'#101c31');
      if(active)box(x,top,5,dense?64:79,mint);
      text(name,x+12,top+(dense?23:28),21,active?mint:pale,210);
      if(max){
        text(rank+'/'+max,x+12,top+(dense?46:56),18,pale);
        for(let j=0;j<max;j++)box(x+12+j*135/max,top+(dense?53:64),135/max-3,6,j<rank?gold:'#466077');
      }
      text(cost===undefined?'MAX':cost||'GO',x+175,top+(dense?48:59),20,cost>r.cash?dim:gold);
      return;
    }
    box(30,y,480,dense?32:42,active?'#254055':'#101c31');
    if(active)box(30,y,5,dense?32:42,mint);
    text(i+1,44,y+(dense?22:26),15,dim);text(name,70,y+(dense?22:26),17,active?mint:pale,185);
    if(max){
      text(rank+'/'+max,255,y+(dense?22:26),15,pale);
      for(let j=0;j<max;j++)box(310+j*115/max,y+(dense?12:16),115/max-3,9,j<rank?gold:'#466077');
    }
    text(cost===undefined?'MAX':cost||'GO',447,y+(dense?22:26),16,cost>r.cash?dim:gold);
  });
  box(530,80,440,455,'#10162c');
  text('HULL '+Math.ceil(s.player.health)+'/'+s.player.maxHealth+'    MASK '+Math.ceil(Math.max(0,s.goldStar.health))+'    LIVES '+s.player.lives,550,109,16,dim,400);
  const shipView=!route && r.tab===1;
  text(item.action?item.name.toUpperCase()+'  /  MK '+item.preview+' PREVIEW':route?'NEXT SIX WAVES':shipView?'SHIP   /   Works even if the mask goes down':r.tab===0?(touch.enabled?'MASK   /   Scout or Guard':'MASK   /   Q switches Scout / Guard'):'SUPPLIES   /   One-time purchases',550,139,15,shipView?'#71dfff':gold,400);
  c.save();c.translate(750,288);
  if(item.action){
    drawPlayer8Bit(c,{x:0,y:0,rotation:-Math.PI/2,size:188,preview:{...item,tier:item.preview}});
  }else if(shipView){
    drawPlayer8Bit(c,{x:0,y:0,rotation:-Math.PI/2,size:210});
    const [x,y]=shipParts[r.cursor];
    c.strokeStyle='#63f5ff';c.lineWidth=3;c.shadowBlur=12;c.shadowColor='#63f5ff';
    c.beginPath();c.arc(x,y,18+Math.sin(performance.now()/170)*2,0,Math.PI*2);c.stroke();
    c.fillStyle='#fff';c.fillRect(x-3,y-3,6,6);
  }else{
    c.scale(1.6,1.6);mask(c,0,0,200,true);
  }
  if(item.point){
    const [a,b]=item.point;
    c.shadowColor=mint;c.shadowBlur=14;
    c.fillStyle='#5cfff975';c.strokeStyle=mint;c.lineWidth=1.5;
    const facets=[
      [14,-2,72,-18,52,4,30,5], [14,-2,72,-18,52,4,30,5],
      [76,8,50,47,30,60,38,31], [76,8,50,47,30,60,38,31],
      [51,-50,89,-75,74,-34,53,-28], [51,-50,89,-75,74,-34,53,-28],
      [-19,23,19,23,0,72], [0,-35,15,-5,19,23,-19,23,-15,-5],
      [0,-68,26,-60,0,-35,-26,-60]
    ];
    const poly=facets[r.cursor],side=a<0?-1:1;
    c.beginPath();c.moveTo(side*poly[0],poly[1]);
    for(let i=2;i<poly.length;i+=2)c.lineTo(side*poly[i],poly[i+1]);
    c.closePath();c.fill();c.stroke();
    c.beginPath();c.arc(a,b,12+Math.sin(performance.now()/180),0,Math.PI*2);c.stroke();
    shape(c,'#fff',a,b-6,a+5,b,a,b+6,a-5,b);
  }
  c.restore();
  text(item.action?item.goal:item.name,550,456,23,shipView?mint:gold,400);
  text(item.action?item.effect(item.preview):touch.enabled?touchDescription(item.desc):item.desc,550,485,touch.enabled?19:16,pale,400);
  text(r.message||(item.action?item.parts:item.max?(item.rank===item.max?'Fully upgraded':'Next rank   '+(item.rank+1)+' / '+item.max):''),550,515,16,mint,400);
  if(touch.enabled){
    box(530,539,245,70,mint);
    text(item.action?item.action:route?'CONFIRM':item.cost===undefined?'MAX RANK':'BUY  '+item.cost,558,582,23,'#061728',210);
    if(!route){box(790,539,180,70,'#a52c40');text(r.travel?'COCKPIT':'LAUNCH',823,582,23);}
    text('Tap a part, then confirm.',30,590,21);
    c.restore();return;
  }
  box(530,550,245,47,mint);
  text(item.action?'ENTER   '+item.action:route?'ENTER   CONFIRM':item.cost===undefined?'MAX RANK':'ENTER   BUY  '+item.cost,549,581,18,'#061728',210);
  if(!route){box(790,550,180,47,'#a52c40');text(r.travel?'L  COCKPIT':'L   LAUNCH',820,581,18);}
  text('1–9 or ↑ ↓   Select     Enter   Confirm',30,573,16);
  if(!route&&!touch.enabled)text('← →   Switch tab     Esc   Leave',30,598,15,dim);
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
  ctx.fillText('LV '+r.level+'  /  '+r.cash+' SALVAGE  /  '+(s.waveTransition?'WORKSHOP':(touch.enabled?'':'Q ')+(r.guard?'GUARD':'SCOUT'))+'  /  '+(r.hard?'INTERCEPT':'PATROL'),w/2,78,306);
  ctx.fillStyle='#bdecff';
  if(r.pair?.page.id===0&&r.pair.pilot.health>0){
    const {check,fury,zen,flash}=r.pair;
    ctx.fillStyle='#170c1c';ctx.fillRect(w/2-155,63,310,23);
    ctx.fillStyle=check?'#c62141':'#9e3925';ctx.fillRect(w/2-155,63,310*(fury||0)/480,23);
    ctx.fillStyle='#fff5c3';ctx.font='bold 15px monospace';
    ctx.fillText(check?'CHECKMATE  /  IMPACT IN '+Math.ceil(check/6)/10+'s':flash?'CHECKMATE':(r.pair.pilot.rage?'ETERNAL RAGE  /  ':zen?'ZEN  /  ':'')+'FURY  '+Math.floor((fury||0)/4.8)+'%',w/2,80);
    ctx.font='bold 12px monospace';
  }
  if(r.drawingCharge||r.burnout&&!s.player.voltronMode&&(s.goldStarAura.level||r.heal||r.slow)){
    ctx.fillStyle='#101526';ctx.fillRect(w/2-80,42,160,20);ctx.fillStyle='#91ffff';
    ctx.fillText(r.burnout?'LINK RECHARGING':'AURA   '+(s.player.boostMeter/10).toFixed(1)+'s',w/2,56);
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
        ctx.beginPath();ctx.arc(x,y,12+(145-j*32)*Math.sqrt(age/32),0,Math.PI*2);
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
      if(!active(id))continue;
      const left=r.boosts[id]-t;
      ctx.fillStyle='#081328ed';ctx.fillRect(x,base-48,114,25);
      ctx.fillStyle=b.color;
      ctx.fillText(b.name+(id===2?' ×'+r.ward:'')+' '+Math.ceil(left/60)+'s',x+57,base-31,108);
      ctx.fillRect(x,base-26,114*left/540,3);
      x+=120;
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
