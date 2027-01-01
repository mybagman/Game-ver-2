import * as s from './state.js';
import {shape} from './drawing/ronin.js';
import {sfx} from './sound.js';

const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const reachable=e=>e.health>0&&!e.entry&&!e.flyby&&!e.shift&&!e.gone&&!s.protectedLang(e)&&!e.ramming;
const loose=e=>!e.boss&&!e.page&&!e.stage&&!e.emplacement&&!e.ace&&!e.partType&&!e.crew&&!e.operator&&
  !e.leader&&!e.lang&&!e.coreShip&&!e.goody&&!e.rook&&!e.lam&&!e.mother&&!e.servo&&!e.guard&&
  !e.turret&&!e.isBoss&&!e.attachedTo&&!e.raider&&!e.rigid&&!['heirloom','boss','mother-core','mini-boss','disciple'].includes(e.type);
const bow=p=>({x:p.x+45*Math.cos(p.rotation),y:p.y+45*Math.sin(p.rotation)});
export function siegeRam(k,p,u,pulse){
  if(s.enteringBattle()){u.lines=[];return;}
  const n=u.n,t=u.age,tip=bow(p);
  const all=[...s.enemies,...s.tanks,...s.walkers,...s.mechs,...s.diamonds,...s.dropships].filter(reachable);
  const lines=u.lines??=[],next=u.nextImpact??=new WeakMap();
  if(n>=2&&t>=(u.castAt||9)&&!lines.length){
    const choices=all.filter(e=>loose(e)&&s.enemies.includes(e)&&distance(p,e)<(n===2?465:580)&&distance(tip,e)>50)
      .sort((a,b)=>distance(p,a)-distance(p,b)).slice(0,n===2?3:5);
    if(choices.length){
      u.castAt=t+(n===2?115:86);sfx('launch');
      choices.forEach((e,i)=>lines.push({e,age:0,reach:0,side:i%2?1:-1}));
    }
  }
  for(let i=lines.length-1;i>=0;i--){
    const line=lines[i],e=line.e,d=distance(tip,e);
    if(!all.includes(e)||!loose(e)||++line.age>91||d>730){lines.splice(i,1);continue;}
    line.reach+=22;
    if(line.reach<d&&!line.latched)continue;
    line.latched=true;
    const f=Math.min(1,(11+n*1.8)/(d||1));
    e.x+=(tip.x-e.x)*f;e.y+=(tip.y-e.y)*f;
  }
  for(const e of all){
    const r=(e.size||e.width||32)*.5;
    if(distance(tip,e)>r+31&&distance(p,e)>r+22||next.get(e)>t)continue;
    next.set(e,t+19);
    const i=lines.findIndex(l=>l.e===e&&l.latched);
    if(i>=0)lines.splice(i,1);
    s.damageEnemy(e,((n===3?125:92)+20*(k.mods[8]||0)+(i>=0?35:0))*s.run.damage,'kinetic',{tow:true,fusionShot:true});
    if(t>=(u.shockAt||0)){
      u.shockAt=t+12;u.flash=t+8;
      pulse(tip,n===3?145:68,'#8fffc4',n===3?27:0);
      sfx('cannon');
    }
  }
}

const ink='#061324',mint='#69ffca';
export function drawLines(c,u,p){
  for(const l of u.lines||[]){
    const a=p.rotation,x=p.x-31*l.side*Math.sin(a),y=p.y+31*l.side*Math.cos(a);
    const d=Math.hypot(l.e.x-x,l.e.y-y),reach=l.latched?d:Math.min(d,l.reach);
    c.save();c.translate(x,y);c.rotate(Math.atan2(l.e.y-y,l.e.x-x));
    c.fillStyle=ink;c.fillRect(0,-4,reach,8);c.fillStyle='#839bb4';c.fillRect(0,-2,reach,4);
    c.fillStyle=l.latched?mint:'#ffe9a1';
    for(let j=12-u.age*2%12;j<reach;j+=12)c.fillRect(j,-2,6,4);
    shape(c,ink,reach+8,0,reach-8,-10,reach-14,0,reach-8,10);
    shape(c,mint,reach+5,0,reach-8,-7,reach-4,0,reach-8,7);c.restore();
  }
}
export function ramProw(c,n,t,u){
  const lit=u?.flash>u?.age;
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    const w=28+n*8;
    shape(c,ink,-1,-74,w+6,-23,w,3,23,-5,0,-27);
    shape(c,lit?'#fff':'#bcd9e4',0,-67,w,-22,w-4,-9,0,-37);
    shape(c,'#254463',0,-51,w-3,-20,w-5,-12,0,-39);
    shape(c,mint,0,-69,w+1,-23,w,-18,0,-58);
    for(let j=0;j<4;j++){
      const x=6+j*7;
      shape(c,'#fa982f',x,x-57,x+4,x-53,x+4,x-48,x,x-52);
    }
    if(n>1){
      c.translate(34,3);c.fillStyle=ink;c.fillRect(-8,-21,16,45);
      c.fillStyle='#648aa2';c.fillRect(-6,-18,12,37);
      for(let i=0;i<5;i++){c.fillStyle=(t>>2)%5===i?mint:ink;c.fillRect(-7,i*6-13,14,4);}
      shape(c,'#ffd36c',0,-28,7,-14,0,-18,-7,-14);
    }
    c.restore();
  }
}
