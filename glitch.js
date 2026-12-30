import {readySignal} from './drawing/ready.js';
// One tactical order per ship. Only ranks and cooldowns survive a recall.
import * as s from './state.js';
import {sfx} from './sound.js';
import {finishReload} from './ballistics.js';

export const orders=[
  {name:'Flank',color:'#ffb25a',desc:'Crossfire fills a reserve. Recall during reload to finish it.',
   nodes:[['Afterburner','+2 flank speed'],['Crossfire','+2 damage per shot'],['Quick feed','One fewer volley to fill the reserve']]},
  {name:'Conduit',color:'#56f5d5',desc:'Sweep the tether through bullets. Recall to recover boost.',
   nodes:[['Capacitor','Store one more hostile round'],['Dynamo','Recover +2 boost per round'],['Wide net','Catch shots 4px farther from the tether']]},
  {name:'Tow',color:'#6cc8ff',desc:'Launch a beacon ahead. Recall to rush there through gunfire.',
   nodes:[['Cable','+50 launch range'],['Plough','+10 damage per enemy crossed'],['Winch','Cut cooldown by 0.5 seconds']]},
  {name:'Bait',color:'#c7a2ff',desc:'Draw fire away. Recall to turn captured shots into seekers.',
   nodes:[['Hologram','+0.5 seconds of enemy distraction'],['Catch field','+8 capture radius'],['Reversal','+3 damage per seeker']]},
  {name:'Hunt',color:'#ff91d9',desc:'All drones attack one target. Recall restores shields and repairs.',
   nodes:[['Squadron','+2 damage per drone strike'],['Intercept','+2 pursuit speed'],['Extraction','Clear bullets +20px farther on a kill recall']]}
];
export function orderName(){
  const r=s.run;
  return r.kit?(r.guard?'HOLD':orders[r.kit.id].name.toUpperCase()):(r.guard?'GUARD':'SCOUT');
}
export function wingman(){
  return s.run.kit.wingman??={ranks:[0,0,0],side:1,next:0,cooldown:0,stored:0};
}
export function supportChoices(){
  const order=orders[s.run.kit.id],{ranks}=wingman();
  return order.nodes.map(([name,desc],i)=>{
    const rank=ranks[i],locked=i>0&&!ranks[0],max=i?3:2;
    return {name,desc:desc+' per rank.',rank,max,support:true,locked,complete:rank>=max,
      cost:locked||rank>=max?undefined:[15,30,45][rank],
      hint:locked?'Unlock '+order.nodes[0][0]+' first':order.desc};
  });
}
export function resetStation(){
  const w=s.run.kit?.wingman;
  if(w)Object.assign(w,{anchor:null,lock:null,stored:0,side:1,baitUntil:0,kill:false,tow:null});
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const limit=(x,max)=>Math.max(20,Math.min(max-20,x));
function point(o,a,d){
  return {x:limit(o.x+d*Math.cos(a),s.canvas.width),y:limit(o.y+d*Math.sin(a),s.canvas.height)};
}
function move(goal,speed){
  const g=s.goldStar,u=Math.min(1,speed/(distance(g,goal)||1));
  g.x+=(goal.x-g.x)*u;g.y+=(goal.y-g.y)*u;
}
export function deployed(){
  return !!s.run.kit&&!s.run.guard&&available();
}
export function gunRank(){
  const rank=s.goldStar.blueCannonLevel||0;
  return deployed()?rank:Math.min(1,rank);
}
function available(){
  const {run:r,frameCount:t,player:p,goldStar:g}=s;
  return g.alive&&g.health>0&&p.health>0&&!p.voltronMode&&!g.voltronMerged&&!r.page&&!s.waveTransition&&
    !s.enteringBattle()&&!(r.empUntil>t)&&!r.pair?.freeze?.held&&!r.pair?.grab?.held&&!(r.pair?.stunUntil>t);
}
function notice(message){
  s.run.notice=message;s.run.until=s.frameCount+130;
}
function fire(o,a,damage,color,extra={}){
  s.pushBullet({x:o.x,y:o.y,dx:14*Math.cos(a),dy:14*Math.sin(a),
    owner:'player',drone:true,glitchShot:true,size:7,color,damage,...extra});
}
const capacity=(k,w)=>[7-w.ranks[2],4+w.ranks[0],1,6,1][k.id];
export function recallReady(){
  const k=s.run.kit,w=k?.wingman;
  if(!w||s.run.guard||!available())return false;
  if(k.id===0)return w.stored>=capacity(k,w);
  if(k.id===2)return distance(s.player,s.goldStar)>35;
  return w.kill||w.stored>0;
}
export function orderStatus(){
  const {kit:k,guard}=s.run;
  if(!k)return orderName();
  const w=k.wingman,t=s.frameCount,name=orders[k.id].name;
  if(!s.goldStar.alive||s.run.empUntil>t)return 'Offline';
  if(s.player.voltronMode)return 'Fusion';
  if(w?.tow)return 'Towing';
  if(guard)return w?.cooldown>t?name+' '+Math.ceil((w.cooldown-t)/60)+'s':'Hold · '+name;
  if(!w)return name;
  if(k.id===2)return recallReady()?'Recall to tow':'Launching';
  if(k.id===4)return w.kill?'Recall · clear':w.lock?'Hunting':'Seeking';
  if(k.id===0&&w.stored>=capacity(k,w))return k.mounts.some(m=>m.reload)?'Recall now':'Reserve full';
  if(k.id===3&&t>=w.baitUntil)return 'Recall · '+w.stored;
  return name+' '+w.stored+'/'+capacity(k,w);
}
export function switchOrder(){
  const {run:r,player:p,goldStar:g,frameCount:t}=s,k=r.kit;
  if(!k){r.guard=!r.guard;return;}
  const w=wingman(),[core,left,right]=w.ranks,order=orders[k.id];
  if(r.guard){
    if(!available()||w.tow)return notice('Glitch unavailable');
    if(t<w.cooldown)return notice(orderStatus()+' · recharging');
    resetStation();r.guard=false;w.volley=k.salvos;
    if(k.id===1||k.id===3)w.anchor=point(p,0,0);
    if(k.id===2)w.anchor=point(p,p.rotation,235+50*core);
    if(k.id===3)w.baitUntil=t+150+30*core;
    notice(order.name.toUpperCase()+'  /  '+order.desc);
    sfx('switch');return;
  }
  const live=available(),n=w.stored;
  r.guard=true;
  let result='HOLD · Glitch returning',tow;
  if(live&&k.id===0&&n>=capacity(k,w)){
    const m=k.mounts.find(m=>m.reload&&m.spares);
    if(m){finishReload(m);result='Crossfire · magazine loaded';}
    else{
      const gun=k.mounts[0];
      if(gun)gun.ammo=Math.min(gun.capacity,gun.ammo+8);
      result='Crossfire · magazine topped up';
    }
  }else if(live&&k.id===1&&n){
    p.boostMeter=Math.max(p.boostMeter,Math.min(p.maxBoostMeter,p.boostMeter+n*(7+2*left)));
    result='Conduit · boost recovered';
  }else if(live&&k.id===2&&distance(p,g)>35){
    tow={x:g.x,y:g.y,hit:new Set(),until:t+22};
    w.cooldown=t+270-30*right;result='Tow · breach the line';
  }else if(live&&k.id===3&&n){
    const angle=w.lock?Math.atan2(w.lock.y-g.y,w.lock.x-g.x):p.rotation;
    for(let i=0;i<n;i++)fire(g,angle+(i-(n-1)/2)*.25,12+3*right,order.color,{homing:true,homingStrength:.18});
    result='Reversal · '+n+' seekers';
  }else if(live&&k.id===4&&(w.kill||w.lock?.health<=0)){
    const radius=100+20*right;
    s.filterLightning(l=>l.destination||distance(l,p)>radius);
    k.effects.push({x:p.x,y:p.y,r:radius,color:order.color,t});
    result='Extraction · local fire cleared';
  }
  if(k.id===3)w.cooldown=t+180;
  resetStation();w.tow=tow;
  notice(result);sfx('switch');
}
export function deploy(e){
  if(!available()||s.run.guard)return;
  const k=s.run.kit,w=wingman(),g=s.goldStar,p=s.player,t=s.frameCount;
  const [core,left]=w.ranks,{color}=orders[k.id];
  if(k.id===0){
    const a=p.rotation+w.side*Math.PI/2;
    let flank=point(p,a,155);
    if(distance(flank,p)<108){
      const other=point(p,a+Math.PI,155);
      if(distance(other,p)>distance(flank,p)){w.side*=-1;flank=other;}
    }
    move(flank,8+2*core);
    // Bank one unit per player volley, regardless of pellet count.
    if(e&&k.salvos!==w.volley&&k.salvos&&distance(p,g)>72&&t>=w.next){
      w.volley=k.salvos;w.next=t+10;
      w.stored=Math.min(capacity(k,w),w.stored+1);
      fire(g,Math.atan2(e.y-g.y,e.x-g.x),5+2*left,color);
    }
  }else if(k.id===4){
    if(w.lock?.health<=0)w.kill=true;
    if(!w.lock||w.lock.health<=0||w.lock.shift||w.lock.releasing||
      ![s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships].some(group=>group.includes(w.lock)))w.lock=e;
    if(w.lock)move(point(w.lock,Math.atan2(p.y-w.lock.y,p.x-w.lock.x),125),7+left*2);
  }else{
    if(!w.anchor){s.run.guard=true;return;}
    move(w.anchor,k.id===2?13:11);
    if(k.id===3)w.lock=e;
  }
}
// The tow uses the normal movement/collision pass, including solid tunnels.
export function towStep(){
  const k=s.run.kit,w=k?.wingman,d=w?.tow;
  if(!d)return;
  const p=s.player;
  if(!available()||s.frameCount>=d.until){w.tow=null;return;}
  const u=Math.min(1,23/(distance(p,d)||1));
  p.x+=(d.x-p.x)*u;p.y+=(d.y-p.y)*u;
  s.run.glideX=s.run.glideY=0;
  for(const e of s.enemies){
    if(e.health<=0||e.entry||e.flyby||e.shift||d.hit.has(e)||distance(e,p)>25+(e.size||0)/2)continue;
    d.hit.add(e);s.damageEnemy(e,25+10*w.ranks[1],'ram',{tow:true});
  }
  if(u===1)w.tow=null;
}
export function capture(l){
  const k=s.run.kit,w=k?.wingman;
  if(!w||s.run.guard||l.destination||!w.anchor||!available()||w.stored>=capacity(k,w))return false;
  const p=s.player,g=s.goldStar,t=s.frameCount;
  if(k.id===1){
    const dx=g.x-p.x,dy=g.y-p.y,len=dx*dx+dy*dy;
    if(len<60*60||len>340*340||t<w.next)return false;
    const u=((l.x-p.x)*dx+(l.y-p.y)*dy)/len;
    if(u<0||u>1||Math.hypot(l.x-p.x-u*dx,l.y-p.y-u*dy)>12+4*w.ranks[2])return false;
    w.next=t+12;
  }else if(k.id!==3||t>=w.baitUntil||distance(l,g)>36+8*w.ranks[1])return false;
  w.stored++;
  k.effects.push({x:l.x,y:l.y,r:24,color:orders[k.id].color,t});
  return true;
}
export function drawOrder(c){
  if(!available()||s.run.guard)return;
  const k=s.run.kit,w=k.wingman,g=s.goldStar,p=s.player;
  if(!w)return;
  c.save();c.strokeStyle=c.fillStyle=orders[k.id].color;c.lineWidth=2;
  function ring(o,r){c.beginPath();c.arc(o.x,o.y,r,0,Math.PI*2);c.stroke();}
  if(k.id===1||k.id===2){
    const d=distance(p,g);
    c.globalAlpha=k.id===1&&(d>340||d<60||w.stored===capacity(k,w))?.24:.78;
    c.beginPath();c.moveTo(p.x,p.y);c.lineTo(g.x,g.y);c.stroke();
    ring(g,25);
  }else if(k.id===3&&s.frameCount<w.baitUntil){
    ring(g,36+8*w.ranks[1]);ring(g,25+6*Math.sin(s.frameCount*.14));
  }else if(k.id===4&&w.lock){
    ring(w.lock,12+(w.lock.size||30)/2);
  }
  c.globalAlpha=1;
  c.globalAlpha=1;
  readySignal(c,k.id,g.x,g.y,s.frameCount/60,w.stored,capacity(k,w),recallReady(),Math.atan2(p.y-g.y,p.x-g.x));
  for(let i=0;i<w.stored;i++)c.fillRect(g.x+(i-w.stored/2)*7,g.y-33,5,4);
  c.restore();
}
