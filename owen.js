// Moon Command's last sector. Units, launch doors and the visible decks
// all use the same world coordinates in the flyover and during combat.
import * as s from './state.js';
import {camera} from './lunarView.js';
import {jammed,lockTarget,lost} from './subterfuge.js';
import {salvo} from './prism.js';
import {radio} from './radio.js';
import {sfx} from './sound.js';

const live=e=>e.health>0&&s.enemies.includes(e);
const aim=(e,p)=>Math.atan2(p.y-e.y,p.x-e.x);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sites=[
  ['hq',150,190,92],['mega',124,-166,55],['mega',-292,220,55],
  ['cannon',-163,-144,27],['cannon',-367,58,27],
  ['cannon',450,295,27],['cannon',205,534,27],
  ['launcher',474,-14,31],['launcher',54,537,31]
];
export const bays=[[94,3,16],[-17,115,16]];
export function commandSite(unit){
  const posts=sites.map(([type,u,d,z],i)=>{
    const e=unit(type,0,0,i);
    return Object.assign(e,{post:true,u,d,z,hullSize:e.size});
  });
  return {posts,hq:posts[0],next:26,sortie:0,doors:[0,0],guns:posts.slice(1,3)};
}
export function placeCommand(cmd,w,h){
  const m=camera(w,h,.835*h,1),k=w/1000;
  for(const e of cmd.posts){
    [e.x,e.y]=m.xy(e.u*k,e.d*k,e.z*k);
    e.scale=m.k*k/.67;
    e.size=e.hullSize*e.scale;
  }
  return m;
}

function launch(b,m,w,make){
  const cmd=b.command,t=b.age;
  if(t<cmd.next||!live(cmd.hq))return;
  // Launch a pair, roll out armour, then park an artillery truck on a flank.
  // Only top up depleted slots. Destroying HQ cuts off all replacements.
  const n=cmd.sortie++,side=n%2,kind=['fighter','fighter','tank','launcher'][n%4];
  const stress=cmd.hq.health<cmd.hq.maxHealth*.5;
  cmd.next=t+([22,39,59,stress?132:203][n%4]);
  if(b.units.filter(e=>e.deployed&&e.type===kind&&live(e)).length>=(kind==='fighter'?2:1))return;
  const [x,y]=m.xy(...bays[side].map(a=>a*w/1000));
  const e=make(kind,x,y,n);
  Object.assign(e,{deployed:true,fromBoss:true,paid:true,side:side?1:-1,
    heading:Math.PI+(side?-.53:.53),wheel:0,drive:0,cycle:Math.floor(n/4)});
  b.units.push(e);b.launches++;
  cmd.doors[side]=t+31;
  sfx('launch');
}

function defender(e,w,h){
  if(jammed(e))return;
  const n=++e.drive,side=e.side,p=lockTarget(e);
  let x,y,v;
  if(n<36){
    const k=e.type==='fighter'?5.6:3.45;
    e.x-=k;e.y+=side*k*.577;
    e.wheel=Math.atan2(side*.577,-1);e.heading=e.wheel;return;
  }
  if(e.type==='fighter'){
    // Break apart over the runway, then make alternating passes on the pilot.
    const beat=(n-36)%224;
    x=clamp(p.x+side*Math.cos(beat*.028)*185,54,w-54);
    y=clamp(p.y+side*Math.sin(beat*.028)*h*.32,69,h-53);v=4.3;
    if(!lost(e)&&(beat===54||beat===128))salvo(e,2,.17,5.5,7,'laser',aim(e,p));
  }else{
    const tank=e.type==='tank',duration=tank?188:246;
    const leg=Math.floor((n-36)/duration),beat=(n-36)%duration;
    const lane=side*((leg+e.cycle)%2?-1:1);
    x=w*(tank ? .31+.11*Math.cos(n*.023):.37+.07*lane);
    y=h*(.53+lane*(tank ? .22 : .29));
    v=tank?2.1:2.65;
    if(!tank&&beat>117)v=0;
    e.braced=!tank&&beat>125;
    if(!lost(e)){
      if(tank&&(beat===82||beat===146))salvo(e,2,.21,4.9,9,'quad',aim(e,p));
      if(!tank&&(beat===147||beat===170))salvo(e,1,0,4.3,11,'rocket',aim(e,p)+(beat===147 ? .52 : -.52));
    }
  }
  const dx=x-e.x,dy=y-e.y,k=Math.min(.055,v/(Math.hypot(dx,dy)||1));
  e.x+=dx*k;e.y+=dy*k;
  if(k&&Math.abs(dx)+Math.abs(dy)>2)e.wheel=Math.atan2(dy,dx);
  e.heading=aim(e,p);
}

// The same muzzle, ordered endpoints and core radius drive drawing and hits.
export function insideBeam(ray,p){
  const x=p.x-ray.x,y=p.y-ray.y;
  const d=clamp(x*ray.dx+y*ray.dy,0,ray.length);
  return Math.hypot(x-d*ray.dx,y-d*ray.dy)<ray.radius+p.size/2;
}
function siegeGun(e,t,cmd,hurt,w,h){
  const offset=e.slot===1?0:119;
  if(jammed(e)){e.charge=0;e.beam=null;return;}
  // Never change a committed firing direction. A surviving gun reloads faster.
  if(!e.beam&&!e.charge){
    e.heading=aim(e,lockTarget(e));
    if(t<(e.ready??(45+offset)))return;
    e.charge=1;sfx('overdrive');
  }else if(e.charge){
    if(++e.charge<55)return;
    e.charge=0;e.beam={age:0,dx:Math.cos(e.heading),dy:Math.sin(e.heading),hit:false};
    sfx('cannon');
  }
  if(!e.beam)return;
  const r=e.beam;
  if(++r.age>40){
    e.beam=null;
    e.ready=t+(!live(cmd.hq)||cmd.hq.health<cmd.hq.maxHealth*.5||!cmd.guns.every(live)?96:152);
    return;
  }
  r.x=e.x+r.dx*71*e.scale;r.y=e.y+r.dy*71*e.scale;
  r.length=Math.hypot(w,h);r.radius=21*e.scale*Math.min(1,r.age/4,(41-r.age)/6);
  if(!r.hit&&insideBeam(r,s.player)){
    hurt(38,false,false,e,false,'energy');r.hit=true;
  }
}
// One pair of independently destructible lifts, only while HQ can order it.
function roofBattery(b,make){
  const cmd=b.command;
  if(!cmd.roof){
    if(!live(cmd.hq))return;
    const losses=cmd.posts.filter(e=>(e.type==='cannon'||e.type==='mega')&&!live(e)).length;
    if(losses<2)return;
    radio('Owen','Raise the roof battery! Launch missiles!');
    sfx('launch');
    cmd.roof=[-1,1].map((side,i)=>{
      const e=make(i?'launcher':'cannon',cmd.hq.x,cmd.hq.y,9+i);
      Object.assign(e,{post:true,roof:true,hullSize:e.size,rise:0,health:155,maxHealth:155,
        u:164+side*81,d:185+side*79,z:86});
      cmd.posts.push(e);b.units.push(e);
      return e;
    });
  }
  for(const e of cmd.roof){
    if(!live(e))continue;
    e.rise=Math.min(1,e.rise+1/56);
    e.z=86+67*e.rise**2*(3-2*e.rise);
  }
}
export function commandTurn(b,w,h,hurt,make){
  roofBattery(b,make);
  const cmd=b.command,t=b.age,m=placeCommand(cmd,w,h);
  b.units=b.units.filter(e=>!e.deployed||live(e));
  launch(b,m,w,make);
  for(const e of b.units){
    if(!e.moonUnit||!live(e))continue;
    const x=e.x,y=e.y;
    if(e.deployed)defender(e,w,h);
    else if(e.type==='mega')siegeGun(e,t,cmd,hurt,w,h);
    else if(!jammed(e)&&!lost(e)){
      const target=lockTarget(e);
      e.heading=aim(e,target);
      if(e.roof){
        if(e.rise===1){
          const phase=++e.age%164;
          if(e.type==='cannon'&&(phase===9||phase===25))salvo(e,3,.17,5.1,10,'quad');
          if(e.type==='launcher'&&(phase===45||phase===68))salvo(e,2,.64,4.1,11,'rocket');
        }
      }else if(t>43&&!cmd.guns.some(g=>live(g)&&g.beam)){
        if(e.type==='hq'&&t%203===67)salvo(e,4,.29,4.6,9,'laser');
        if(e.type==='cannon'&&(t+e.slot*41)%183===0)salvo(e,2,.19,4.4,8);
        if(e.type==='launcher'&&(t+e.slot*113)%251===16)salvo(e,1,0,4,10,'rocket',e.heading-.55);
      }
    }
    e.flightX=e.x-x;e.flightY=e.y-y;
  }
}
