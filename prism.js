// Jackie's carrier group. The prism uses the same fixed beam segments for
// drawing and damage. A turn after the last beacon locks can evade the fan.
import * as s from './state.js';
import {jammed,lockTarget} from './subterfuge.js';
import {radio} from './radio.js';
import {sfx} from './sound.js';

const alive=e=>e?.health>0&&s.enemies.includes(e);
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const point=e=>({x:e.x,y:e.y});
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

export function salvo(e,n,spread,speed,damage,art='quad',dir=e.heading){
  const hits=n>1?new Set():null;
  const barrel=e.barrel??(e.type==='mega'?65:e.type==='cannon'?39:e.type==='tank'?34:0);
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
  // Only the wreck gets the final portrait, salvage and mission clearance.
  Object.assign(carrier,{page:r.chapter,screen:cruisers,shownDefeat:true,paid:true});
  const tooth=vessel('tooth',w*.5,-70,62,3000,'Tooth');
  z.battle={carrier,cruisers,tooth,tick:0,distance:0,lift:0,crash:null,wreck:null,finished:false,wing:[],launched:0,nextFighter:94,beacons:[],chaff:[],prism:null};
  r.notice='JACKIE   /   TOOTH';r.until=s.frameCount+115;
  radio('GLITCH',r.chapter.hint,216);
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
  const lead=alive(a)?a:alive(b.wreck)?b.wreck:{x:w*.5,y:h*.22};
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
  if(t<88||b.prism||b.crash)return;
  if(phase===120||phase===137)salvo(e,2,.17,5.7,9);
  if(phase===249)salvo(e,2,.96,4,11,'rocket');
}
// Only the background and formation change during the chase. The pilot
// keeps control, pickups and active weapons throughout the descent.
export const landfall=420,sectorTime=220,hideout=landfall+5*sectorTime;
const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
export const surfaceTrack=b=>.5+(b.distance-landfall)/sectorTime;
export const routeName=b=>b.crash?'CARRIER DOWN':b.wreck?'LAST STAND':b.distance<202?'FAR SIDE':
  b.distance<landfall?'DESCENT':['MARIA','HIGHLANDS','BASINS','RILLES','REGOLITH','HIDEOUT'][Math.min(5,Math.floor(surfaceTrack(b)))];
function pursuit(b,w,h){
  const a=b.carrier;
  if(!alive(a)&&!b.wreck&&!b.crash){
    const length=Math.round(129+(hideout-b.distance)*.126);
    b.crash={...point(a),heading:a.heading,at:b.distance,age:0,length};
    b.beacons.length=0;b.prism=null;
    sfx('rupture');
  }
  const q=b.crash;
  if(q){
    const f=++q.age/q.length;
    b.distance=q.at+(hideout-q.at)*(1-(1-f)**1.6);
    const descent=ease((f-.37)/.63);
    const u=ease(f);
    q.px=q.x*(1-u)+w*.624*u+Math.sin(f*Math.PI)*w*.087;
    q.py=q.y*(1-descent)+h*.56*descent+Math.sin(f*Math.PI*4)*14*(1-f);
    q.angle=q.heading+turn(q.heading,Math.PI*5/6)*u+Math.sin(f*Math.PI*2)*.37;
    if(q.age%4===0){
      s.pushExplosion({x:q.px,y:q.py,dx:-2,dy:1.4,color:q.age%8?'#ff973c':'#29304e',radius:13,life:24});
    }
    if(q.age>=q.length){
      b.distance=hideout;
      const hull=b.wreck=vessel('wreck',q.px,q.py,177,2480,'Jackie');
      Object.assign(hull,{heading:Math.PI*5/6,page:s.run.chapter,age:0,emplacement:true,
        guns:[-1,1].map(side=>({side,offsetX:side*32,offsetY:side*52,barrel:41}))});
      b.crash=null;b.nextFighter=b.tick+58;
      sfx('megaton');
      radio('Jackie','The guns still work. Launch the reserve wing!',184);
      for(let i=0;i<52;i++){
        const v=2+i%9;
        s.pushExplosion({x:q.px,y:q.py,dx:v*Math.cos(i*2.4),dy:.65*v*Math.sin(i*2.4),
          color:['#ff6426','#fff6a0','#7b7684'][i%3],radius:5+i%12,life:20+i%29});
      }
    }
  }else if(!b.wreck){
    b.distance=Math.min(hideout,b.distance+1+.65*(1-clamp(a.health/a.maxHealth,0,1)));
  }
  b.lift=ease((b.distance-202)/(landfall-202));
}
function launchWing(b,a,side,wreck){
  const i=b.launched++;
  const dx=Math.cos(a.heading),dy=Math.sin(a.heading),l=wreck?56:40,r=wreck?59:48;
  const q=vessel('interceptor',a.x+dx*l-side*dy*r,a.y+dy*l+side*dx*r,31,48,'Wing '+(i+1));
  Object.assign(q,{age:0,slot:i,heading:a.heading});
  b.wing.push(q);
  b.nextFighter=b.tick+(b.launched%5===0?312:wreck?115:a.health<=a.maxHealth*.4?90:99);
  a.bay=side;a.flash=s.frameCount+16;sfx('launch');
}
function wreckTurn(b,w,h){
  const a=b.wreck,t=++a.age;
  a.x=w*.624;a.y=h*.56;
  const hot=a.health<a.maxHealth*.42;
  for(const g of a.guns){
    g.x=a.x+g.offsetX;g.y=a.y+g.offsetY;
    g.heading=aim(g,s.player);
    const phase=(t+(g.side>0?81:0))%162;
    if(t>46&&(phase===24||phase===39)){
      salvo(g,hot?4:3,.19,4.7,10,'quad');sfx('cannon');
    }
    if(phase===115&&t>80)salvo(g,1,0,6.2,18,'ion');
  }
  if(t%238===154)salvo(a,2,1.05,4.3,11,'rocket',aim(a,s.player));
  if(b.tick>=b.nextFighter&&b.wing.length<5)launchWing(b,a,b.launched%2?1:-1,true);
}
function flightDeck(b,w,h){
  const {carrier:a,tick:t}=b;
  b.wing=b.wing.filter(alive);
  if(alive(a)){
    const fury=a.health<=a.maxHealth*.4,k=b.lift;
    const x=w*((.5+.245*Math.sin(t*.008))*(1-k)+(.64+.19*Math.sin(t*.012))*k);
    const y=(Math.max(139,h*.29)+.033*h*Math.sin(t*.02))*(1-k)+h*(.46+.128*Math.sin(t*.017))*k;
    move(a,x,y,5);
    const dir=aim(a,s.player);
    a.heading+=clamp(turn(a.heading,dir),-.021,.021);
    if(t>=b.nextFighter&&b.wing.length<5)launchWing(b,a,b.launched%2?1:-1,false);
    if(!b.prism&&t>100&&t%(fury?95:135)===43)salvo(a,5,.24,4.3,9,'laser');
  }else if(alive(b.wreck))wreckTurn(b,w,h);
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
// Keep Tooth on the incoming side of the formation. Its lateral sweep
// places three different prism beacons even if the player holds still.
function screenFleet(b,q,w,h,beat){
  const pair=b.cruisers.filter(alive),p=s.player;
  const lead=pair[0]||(alive(b.carrier)?b.carrier:alive(b.wreck)?b.wreck:{x:w*.5,y:h*.2});
  const a=pair.length===2?{x:(lead.x+pair[1].x)/2,y:(lead.y+pair[1].y)/2}:lead;
  const dir=aim(a,p),d=Math.hypot(p.x-a.x,p.y-a.y);
  const reach=Math.min(d*.62,100+17*Math.cos(beat*.032));
  const sweep=Math.min(d*.38,pair.length===2?80:45)*Math.sin((beat-161)*2*Math.PI/391);
  move(q,clamp(a.x+reach*Math.cos(dir)-sweep*Math.sin(dir),37,w-37),
    clamp(a.y+reach*Math.sin(dir)+sweep*Math.cos(dir),49,h-38),9.6);
  if(beat!==119&&beat!==319)return;
  for(const e of pair){
    const angle=aim(e,p),offset=Math.min(64,.55*Math.hypot(e.x-p.x,e.y-p.y));
    b.chaff.push({smoke:true,x:e.x+offset*Math.cos(angle),y:e.y+offset*Math.sin(angle),
      dx:.3*Math.cos(angle),dy:.3*Math.sin(angle),age:0,r:12,left:7});
  }
  if(pair.length)sfx('switch');
}
function circuit(b,hurt,w,h){
  const {carrier:a,tooth:q,tick:t}=b,beat=t%391;
  if(!alive(q)){
    b.beacons.length=b.chaff.length=0;b.prism=null;return;
  }
  screenFleet(b,q,w,h,beat);
  q.heading=aim(q,s.player);
  b.chaff=b.chaff.filter(c=>{
    c.age++;c.x+=c.dx;c.y+=c.dy;c.dx*=.955;c.dy*=.955;
    const life=c.smoke?134:104;
    c.r=Math.min(c.smoke?56:39,5+c.age*1.55,2*(life-c.age));
    return c.left>0&&c.age<life;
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
  if(b.finished)return;
  b.tick++;
  pursuit(b,w,h);
  flightDeck(b,w,h);
  for(const q of b.cruisers)if(alive(q))cruiser(q,b,w,h);
  circuit(b,hurt,w,h);
  for(const e of [b.wreck,b.tooth,...b.cruisers]){
    if(!e)continue;
    if(!alive(e)&&!e.scored){e.scored=true;s.addScore(e===b.wreck?500:130);}
  }
  if(b.wreck&&!alive(b.wreck)&&!alive(b.tooth)&&!b.cruisers.some(alive)){
    b.finished=true;
    for(const e of b.wing)e.health=0;
    s.filterEnemies(e=>!b.wing.includes(e));b.wing.length=0;
  }
}
