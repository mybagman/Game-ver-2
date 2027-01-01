// Dropped relays belong to this Energy loadout. A shot can fork once.
// The branches go through the normal ray test for armour, mirrors and cover.
import {reach,forkRange} from './energy.js';
import * as s from './state.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=e=>e.health>0&&!e.shift&&!e.entry&&!e.flyby&&!e.gone;
// Only a completed Tesla recall can deploy a rod. Existing rods age
// independently of Glitch's next order and are discarded on stage refit.
export function dropConduit(k,g){
  const rank=k.mods[10];
  if(k.id!==1||!rank)return;
  const rods=k.rods??=[];
  if(rods.length>=rank+1)rods.shift();
  rods.push({x:g.x,y:g.y,age:0,owner:'player',conduit:true});
  return true;
}
export function ageConduits(k){
  const rods=k.rods;
  if(!rods)return;
  for(let i=rods.length-1;i>=0;i--)if(++rods[i].age>570)rods.splice(i,1);
}
function targets(q,rank){
  const all=[...s.enemies,...s.tanks,...s.diamonds,...s.mechs,...s.walkers,...s.dropships];
  return all.filter(e=>valid(e)&&dist(e,q)<=forkRange(rank))
    .sort((a,b)=>dist(a,q)-dist(b,q)).slice(0,rank+1);
}
export function relayFrom(b){
  const k=s.run.kit;
  if(k?.id!==1||!k.rods?.length)return;
  const rank=k.mods[10];
  let best=null,score=0;
  for(const q of k.rods){
    const d=dist(b,q);
    if(d>reach.arcPulse)continue;
    const hits=targets(q,rank),v=hits.length*500-d;
    if(v>score){score=v;best={q,hits,d,rank};}
  }
  return best;
}
export function divertArc(b){
  const best=relayFrom(b);
  if(best?.d){
    b.dx=9*(best.q.x-b.x)/best.d;b.dy=9*(best.q.y-b.y)/best.d;
  }
  return best;
}
export function splitArc(b,{q,hits,rank}){
  q.flash=s.frameCount+10;
  const rays=b.arc.rays=[];
  return hits.map(e=>{
    const a=Math.atan2(e.y-q.y,e.x-q.x);
    const tip={x:q.x,y:q.y,charge:b.arc.charge};
    rays.push(tip);
    return {...b,x:q.x,y:q.y,dx:9*Math.cos(a),dy:9*Math.sin(a),arc:tip,
      maxRange:forkRange(rank),pathLength:0,damage:b.damage*(hits.length===1?1:.81),pierces:0};
  });
}
// Bruce's lightning can also ground through a nearby rod and feed the grid.
export function groundStrike(p){
  const k=s.run.kit;
  if(k?.id!==1)return;
  const q=k.rods?.find(q=>dist(q,p)<=reach.arcPulse);
  if(!q)return;
  q.flash=s.frameCount+22;q.returnAt=s.frameCount;
  q.returnArcs=targets(q,k.mods[10]).map(e=>{
    s.damageEnemy(e,26*s.run.damage,'energy');
    return {x:e.x,y:e.y,charge:72};
  });
  return q;
}
