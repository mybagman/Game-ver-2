// Jackie's carrier group. The prism uses the same fixed beam segments for
// drawing and damage. A turn after the last beacon locks can evade the fan.
import * as s from './state.js';
import {jammed,lockTarget} from './subterfuge.js';
import {sfx} from './sound.js';

const alive=e=>e?.health>0&&s.enemies.includes(e);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const point=e=>({x:e.x,y:e.y});
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function salvo(e,n,spread,speed,damage,art='quad',dir=e.heading){
  const hits=n>1?new Set():null;
  const barrel=e.type==='mega'?65:e.type==='cannon'?39:e.type==='tank'?34:0;
  const x=e.x+barrel*Math.cos(dir),y=e.y+barrel*Math.sin(dir);
  for(let i=0;i<n;i++){
    const a=dir+spread*(i-(n-1)/2);
    s.pushLightning({x,y,dx:speed*Math.cos(a),dy:speed*Math.sin(a),hits,
      damage,size:art==='ion'?13:8,art,seeking:art==='rocket'?76:0});
  }
  e.flash=s.frameCount+6;
}
function vessel(type,x,y,size,hp,pilot){
  const fighter=type==='interceptor';
  const e={type,x,y,size,pilot,health:hp,maxHealth:hp,level:1,heading:Math.PI/2,
    moonUnit:true,carrierGroup:true,boss:!fighter,paid:fighter,fromBoss:fighter};
  s.pushEnemy(e);
  return e;
}
export function deployJackie(){
  const {width:w}=s.canvas,r=s.run,z=r.moon;
  z.wells.length=0;z.pull=0;
  const carrier=vessel('carrier',w*.5,-100,138,4250,'Jackie');
  const cruisers=[-1,1].map(side=>{
    const q=vessel('cruiser',w*(.5+side*.14),-46,79,900,side<0?'Port':'Starboard');
    return Object.assign(q,{side,shieldActive:true,shieldHealth:240,maxShieldHealth:240});
  });
  Object.assign(carrier,{page:r.chapter,screen:cruisers});
  const tooth=vessel('tooth',w*.5,-70,62,1900,'Tooth');
  z.battle={carrier,cruisers,tooth,tick:0,wing:[],launched:0,nextFighter:94,beacons:[],chaff:[],prism:null};
  r.notice='JACKIE   /   TOOTH';r.until=s.frameCount+115;
  r.radio='GLITCH   /   '+r.chapter.hint;r.radioUntil=s.frameCount+188;
}

export function toothLock(){
  const q=s.run.moon?.battle?.tooth;
  return alive(q)?q:null;
}
function move(e,x,y,speed){
  const dx=x-e.x,dy=y-e.y,k=Math.min(.116,speed/(Math.hypot(dx,dy)||1));
  e.flightX=dx*k;e.flightY=dy*k;
  e.x+=e.flightX;e.y+=e.flightY;
}
function cruiser(e,b,w,h){
  const {carrier:a,tick:t}=b,p=s.player;
  const lead=alive(a)?a:{x:w*.5,y:h*.11};
  const dir=aim(lead,p),d=Math.hypot(p.x-lead.x,p.y-lead.y);
  const reach=Math.min(d*.72,clamp(.41*d,105,198));
  const paired=b.cruisers.every(alive);
  const side=e.side*(paired?53+20*Math.sin(t*.038):17*Math.sin(t*.05));
  const x=lead.x+reach*Math.cos(dir)-side*Math.sin(dir);
  const y=lead.y+reach*Math.sin(dir)+side*Math.cos(dir);
  move(e,clamp(x,52,w-52),clamp(y,75,h-50),6.2);
  e.heading=dir;
  const phase=(t+(e.side>0?108:0))%336;
  if(phase===0){e.shieldHealth=e.maxShieldHealth;e.shieldActive=true;}
  if(phase===188)e.shieldActive=false;
  e.cover=alive(a)&&Math.hypot(e.x-x,e.y-y)<78;
  if(t<88||b.prism)return;
  if(phase===120||phase===137)salvo(e,2,.17,5.7,9);
  if(phase===249)salvo(e,2,.96,4,11,'rocket');
}
function flightDeck(b,w,h){
  const {carrier:a,tick:t}=b;
  b.wing=b.wing.filter(alive);
  if(alive(a)){
    const fury=a.health<=a.maxHealth*.4;
    move(a,w*(.5+.245*Math.sin(t*.008)),Math.max(139,h*.29)+.033*h*Math.sin(t*.02),5);
    const dir=aim(a,s.player);
    a.heading+=clamp(turn(a.heading,dir),-.021,.021);
    if(t>=b.nextFighter&&b.wing.length<5){
      const i=b.launched++,side=i%2?1:-1,dx=Math.cos(a.heading),dy=Math.sin(a.heading);
      const q=vessel('interceptor',a.x+dx*40-side*dy*48,a.y+dy*40+side*dx*48,31,48,'Wing '+(i+1));
      Object.assign(q,{age:0,slot:i,heading:a.heading});
      b.wing.push(q);b.nextFighter=t+(b.launched%5===0?312:fury?90:99);
      a.bay=side;a.flash=s.frameCount+16;sfx('launch');
    }
    if(!b.prism&&t>100&&t%(fury?95:135)===43)salvo(a,5,.24,4.3,9,'laser');
  }
  for(const q of b.wing){
    if(jammed(q))continue;
    const age=++q.age,p=lockTarget(q),angle=q.slot*2.4+t*.015;
    if(age<22){
      q.x+=4*Math.cos(q.heading);q.y+=4*Math.sin(q.heading);
    }else{
      move(q,clamp(p.x+202*Math.cos(angle),28,w-28),clamp(p.y+152*Math.sin(angle),40,h-34),3.7);
      q.heading=aim(q,p);
      if(!b.prism&&age%167===66)salvo(q,1,0,5.2,7,'laser');
    }
  }
}
function releaseChaff(b,q){
  const a=aim(q,s.player);
  for(const f of [-.78,0,.78]){
    b.chaff.push({x:q.x,y:q.y,dx:3.8*Math.cos(a+f),dy:3.8*Math.sin(a+f),age:0,r:6,left:5});
  }
  sfx('switch');
}

// A canister detonates up to five rounds outside the hull. A sustained
// barrage can burn through the cloud, or the pilot can wait for it to fade.
export function hitChaff(shot){
  const b=s.run.moon?.battle;
  if(!b?.chaff.length||!alive(b.tooth))return false;
  for(const q of b.chaff){
    if(q.left<=0||(shot.x-q.x)**2+(shot.y-q.y)**2>q.r*q.r)continue;
    q.left--;q.flash=s.frameCount+5;
    for(let i=0;i<9;i++){
      const angle=2*Math.PI*i/9;
      s.pushExplosion({x:shot.x,y:shot.y,dx:4*Math.cos(angle),dy:4*Math.sin(angle),
        color:i%2?'#ff9658':'#fcffff',radius:i%2?5:3,life:11});
    }
    sfx('airburst');return true;
  }
  return false;
}
function segments(b){
  const beams=[],p=b.prism;
  let start=p.origin;
  for(const next of b.beacons){
    beams.push([start,next]);start=next;
  }
  const reach=Math.hypot(s.canvas.width,s.canvas.height);
  for(const f of [-.32,0,.32]){
    const a=p.dir+f;
    beams.push([start,{x:start.x+reach*Math.cos(a),y:start.y+reach*Math.sin(a)}]);
  }
  return beams;
}
function touches([a,b],p){
  const dx=b.x-a.x,dy=b.y-a.y;
  const k=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
  return Math.hypot(a.x+k*dx-p.x,a.y+k*dy-p.y)<p.size*.5+6;
}
function circuit(b,hurt,w,h){
  const {carrier:a,tooth:q,tick:t}=b,beat=t%391;
  if(!alive(q)){
    b.beacons.length=b.chaff.length=0;b.prism=null;return;
  }
  const side=Math.floor(t/391)%2?-1:1;
  const route=(beat-161)*Math.PI/166;
  move(q,w*(.5+side*.345*Math.sin(route)),h*(.447+.16*Math.cos(2*route)),7.2);
  q.heading=aim(q,s.player);
  b.chaff=b.chaff.filter(c=>{
    c.age++;c.x+=c.dx;c.y+=c.dy;c.dx*=.955;c.dy*=.955;
    c.r=Math.min(39,5+c.age*1.55,2*(104-c.age));
    return c.left>0&&c.age<104;
  });
  if(beat===86||beat===254)releaseChaff(b,q);
  if(!alive(a)){
    b.prism=null;b.beacons.length=0;
    if(t%92===18)salvo(q,5,.29,4.7,9,'laser');
    return;
  }
  if([87,161,245].includes(beat)){
    b.beacons.push({...point(q),born:t});
    sfx('comms');
  }
  if(beat===273&&b.beacons.length===3){
    b.prism={origin:point(a),age:0,dir:aim(b.beacons.at(-1),s.player)};
    b.prism.beams=segments(b);
    sfx('overdrive');
  }
  if(!b.prism)return;
  const p=b.prism;
  // Only the muzzle moves with the carrier. The reflected rays lock once.
  p.origin.x=a.x+61*Math.cos(a.heading);p.origin.y=a.y+61*Math.sin(a.heading);
  if(++p.age===52)sfx('cannon');
  if(p.age>=52&&!p.hit&&p.beams.some(line=>touches(line,s.player))){
    hurt(31,false,false,a,false,'energy');p.hit=true;
  }
  if(p.age>=78){b.prism=null;b.beacons.length=0;}
}

export function prismTurn(b,hurt){
  const {width:w,height:h}=s.canvas;
  b.tick++;
  flightDeck(b,w,h);
  for(const q of b.cruisers)if(alive(q))cruiser(q,b,w,h);
  circuit(b,hurt,w,h);
  for(const e of [b.carrier,b.tooth,...b.cruisers]){
    if(!alive(e)&&!e.scored){e.scored=true;s.addScore(e===b.carrier?500:130);}
  }
  if(!alive(b.carrier)&&!alive(b.tooth)&&!b.cruisers.some(alive)){
    for(const e of b.wing)e.health=0;
    s.filterEnemies(e=>!b.wing.includes(e));b.wing.length=0;
  }
}
