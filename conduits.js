// Dropped relays belong to this Energy loadout. A shot can fork once.
// The branches go through the normal ray test for armour, mirrors and cover.
import * as s from './state.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const valid=e=>e.health>0&&!e.shift&&!e.entry&&!e.flyby&&!e.gone;
export function deployRods(k,p,t){
  const rank=k.mods[10];
  if(!rank)return;
  const rods=k.rods??=[];
  for(let i=rods.length-1;i>=0;i--)if(++rods[i].age>570)rods.splice(i,1);
  if(t<(k.nextRod||0)||s.enteringBattle()||!s.enemies.some(valid)||s.run.empUntil>t)return;
  const a=p.rotation+Math.PI+((k.leftRod=!k.leftRod)?.56:-.56);
  const x=Math.max(18,Math.min(s.canvas.width-18,p.x+55*Math.cos(a)));
  const y=Math.max(30,Math.min(s.canvas.height-20,p.y+55*Math.sin(a)));
  if(rods.some(q=>Math.hypot(q.x-x,q.y-y)<40&&q.age<290))return;
  k.nextRod=t+180-25*rank;
  if(rods.length>=rank+1)rods.shift();
  rods.push({x,y,age:0,owner:'player',conduit:true});
}
function targets(q,rank){
  const all=[...s.enemies,...s.tanks,...s.diamonds,...s.mechs,...s.walkers,...s.dropships];
  return all.filter(e=>valid(e)&&dist(e,q)<340+120*rank)
    .sort((a,b)=>dist(a,q)-dist(b,q)).slice(0,rank+1);
}
export function divertArc(b){
  const k=s.run.kit;
  if(k?.id!==1||!k.rods?.length)return;
  const rank=k.mods[10];
  let best=null,score=0;
  for(const q of k.rods){
    const d=dist(b,q);
    if(d>300+50*rank||d<2)continue;
    const hits=targets(q,rank),v=hits.length*500-d;
    if(v>score){score=v;best={q,hits,d,rank};}
  }
  if(best){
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
      maxRange:340+120*rank,pathLength:0,damage:b.damage*(hits.length===1?1:.81),pierces:0};
  });
}
// Bruce's lightning can also ground through a nearby rod and feed the grid.
export function groundStrike(p){
  const k=s.run.kit;
  if(k?.id!==1)return;
  const q=k.rods?.find(q=>dist(q,p)<150);
  if(!q)return;
  q.flash=s.frameCount+22;q.returnAt=s.frameCount;
  q.returnArcs=targets(q,k.mods[10]).map(e=>{
    s.damageEnemy(e,26*s.run.damage,'energy');
    return {x:e.x,y:e.y,charge:72};
  });
  return q;
}
