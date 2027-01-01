// Fire in the Night Sky. Combat, camera and objectives use the same simulation
// clock, including the flight along the ten-screen Federation destroyer.
import * as s from './state.js';
import {spawnTriangles,spawnRedSquares,spawnReflectors,createExplosion} from './utils.js';
import {enterFlight} from './stages.js';
import {salvo} from './prism.js';
import {jammed,lockTarget} from './subterfuge.js';
import {groundStrike} from './conduits.js';
import {sfx} from './sound.js';

const {sin,cos,PI,hypot}=Math;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const ease=v=>clamp(v)**2*(3-2*clamp(v));
const aim=(o,p)=>Math.atan2(p.y-o.y,p.x-o.x);
const dist=(o,p)=>hypot(p.x-o.x,p.y-o.y);
const point=o=>({x:o.x,y:o.y});
const alive=e=>e?.health>0&&s.enemies.includes(e);
export const lengths={launch:960,skim:980,orbit:490,bruce:0,fleet:930,mayday:1050,
  engines:1020,forward:246,shields:1080,conning:246,ready:0,bridge:1380};
const phases=Object.keys(lengths);
const names={launch:'FAR SIDE  /  BREAK THROUGH',skim:'TRAILING EDGE',orbit:'ORBITAL PURSUIT',
  bruce:'BRUCE  /  MOON FIGHTER',fleet:'FEDERATION FLEET',mayday:'MAYDAY  /  CLOSE ON DESTROYER',
  engines:'01   DEFEND ENGINES',forward:'MOVING TO SHIELD DECK',shields:'02   DEFEND GENERATORS',
  conning:'MOVING TO BRIDGE',ready:'CLEAR THE APPROACH',bridge:'03   DEFEND BRIDGE'};
export const deckStations={engines:.112,shields:.463,bridge:.824};
export function nightRun(){
  return {phase:'launch',age:0,tick:0,scroll:0,side:1,tilt:0,orbit:0,assist:0,burn:false,
    squadrons:0,beams:[],bombs:[],parts:{},point:null,attack:0,outcome:null,finished:false};
}
export function nightLabel(z){
  if(z.outcome)return z.outcome.saved?'BRIDGE SECURE  /  REJOINING FLEET':'BRIDGE LOST  /  ABANDON SHIP';
  if(z.phase==='skim'&&z.age>=290&&z.age<=640)return z.burn?'OBERTH BURN  /  +ENERGY':'FLY LOW  /  BOOST AT CLOSEST PASS';
  return names[z.phase];
}
function say(who,line,duration=174){
  const r=s.run;
  r.radio=who+'   /   '+line;r.radioUntil=s.frameCount+duration;
}
function spawn(type,x,y,size,hp,props={}){
  const e={type,x,y,size,health:hp,maxHealth:hp,age:0,level:1,nightUnit:true,heading:PI/2,...props};
  s.pushEnemy(e);return e;
}
function move(e,x,y,speed){
  const dx=x-e.x,dy=y-e.y,k=Math.min(.095,speed/(hypot(dx,dy)||1));
  e.x+=dx*k;e.y+=dy*k;
}
function squad(z,n=3){
  const slot=z.squadrons++,across=z.side>.52;
  const room=Math.max(0,7-s.enemies.filter(e=>!e.nightUnit&&e.health>0).length);
  const count=Math.min(n,room);
  for(let i=0;i<count;i++){
    const handler=i===2&&slot%3===1?spawnReflectors:(slot+i)%2?spawnTriangles:spawnRedSquares;
    handler(1);
    const e=s.enemies.at(-1);
    e.mentor=s.run.chapter;e.formation=slot;
    e.health=e.maxHealth=Math.ceil(e.health*1.32);e.speed*=1.19;
    if(z.point&&i===0)e.sortie={site:z.point,count:0};
    enterFlight(e,{shape:slot%5,slot:i,total:count,sidePass:across},s.canvas.width,s.canvas.height,6);
  }
}
function cruiser(z,i,role='guard'){
  const {width:w,height:h}=s.canvas;
  const shield=role==='shield',orbital=role==='orbital';
  const a=spawn(shield?'aegis':orbital?'pursuer':'guardCruiser',w*(.4+.35*i),-68,
    shield?102:orbital?81:103,shield?780:orbital?290:410,
    {role,slot:i,rigid:true,armored:true,boss:shield,guns:[-1,1].map(side=>({side,barrel:22}))});
  if(shield)Object.assign(a,{shieldActive:true,shieldHealth:250,maxShieldHealth:250,cover:true});
  return a;
}
function start(z,phase){
  const {width:w,height:h}=s.canvas;
  z.phase=phase;z.age=0;s.run.until=0;
  if(phase==='skim'){
    say('GLITCH','Skim low behind the Moon. Fire your thrusters at closest approach.',253);
    for(let i=0;i<4;i++)spawn('ace',w+40+i*55,h*.22,44,124,{slot:i});
    cruiser(z,0,'orbital');cruiser(z,1,'orbital');
  }
  if(phase==='orbit'){
    say('CHEETAH MAN','I can see the fleet. The whole sky’s on fire.');
    squad(z);
  }
  if(phase==='bruce'){
    z.bruce=spawn('bruce',w*.66,-70,104,1970,{pilot:'Bruce',boss:true,rigid:true});
    say('Bruce','My squadron owns this orbit. Turn back!');sfx('intercept');
  }
  if(phase==='fleet'){
    say('GLITCH','Elias brought his inner guard. Their cruisers are cutting the fleet apart.');
    cruiser(z,0);squad(z);
  }
  if(phase==='mayday'){
    say('CAPTAIN','Mayday! Heavy destroyer Resolute. Ballistic missiles inbound!',210);
    sfx('comms');
  }
  if(phase in deckStations){
    const cap={engines:205,shields:221,bridge:216}[phase];
    z.point=z.parts[phase]={name:phase,hp:cap,max:cap,shield:phase==='bridge'&&z.parts.shields.hp>0?132:0,
      x:w*.49,y:h*.71};
    z.attack=0;z.nextMissile=phase==='bridge'?135:55;z.nextBeam=phase==='bridge'?210:129;
    if(phase!=='bridge'){
      squad(z,3);cruiser(z,0);
      if(phase==='shields')cruiser(z,1);
      say('GLITCH',phase==='engines'?'Intercept the missiles. Shoot the red beam emitters to protect the engines.':
        'Two cruisers over the shield deck. Keep power to the bridge!',211);
    }
  }
}
export function deployGoliath(){
  const z=s.run.night,{width:w}=s.canvas;
  start(z,'bridge');
  const guard=[cruiser(z,0,'shield'),cruiser(z,1,'shield')];
  z.goliath=spawn('goliath',w*.5,-120,154,4900,{pilot:'Goliath',page:s.run.chapter,
    boss:true,rigid:true,screen:guard,armored:true});
  z.bird=spawn('raptor',w*.2,-70,62,1120,{boss:true,rigid:true,pilot:'Raptor'});
  say('GLITCH',s.run.chapter.hint,210);
}
function camera(z){
  const t=z.age,phase=z.phase,p=s.player,h=s.canvas.height;
  if(phase==='launch'){
    z.side=1;z.tilt=ease((t-765)/195);
  }else if(phase==='skim'){
    z.tilt=1-ease((t-263)/130);
    z.side=1-ease((t-630)/330);
    z.orbit=1-z.side;
    const low=clamp((p.y/h-.4)/.36),near=Math.sin(PI*clamp((t-170)/610))**2;
    if(!z.burn&&t>=290&&t<=640&&low>.5&&(p.boosting||p.dashing||p.ramMode||p.voltronMode)){
      z.burn=true;sfx('overdrive');say('GLITCH','Burn confirmed. We’re gaining on the fleet!',116);
    }
    // The trailing pass always gains speed. Lower altitude and a timed burn
    // add velocity and transfer extra energy to the ship's boost reservoir.
    z.assist=Math.min(1,z.assist+near*(.00165+.00095*low+(z.burn?.0024:0)));
    if(!p.voltronMode&&!p.boosting&&!s.run.kit.empty)
      p.boostMeter=Math.min(p.maxBoostMeter,p.boostMeter+near*(.07+.08*low+(z.burn?.32:0)));
  }else{
    z.side=z.tilt=0;z.orbit=1;
    if(phase!=='orbit')z.assist=Math.max(0,z.assist-.003);
  }
  z.scroll+=2+5.2*z.assist;
  if(z.side>.5)p.y=Math.min(p.y,(.806+.21*z.tilt+.39*(1-z.side))*h);
}
export function nightMotion(z,p){
  if(!p.vx&&!p.vy)p.targetRotation=-(1-z.side)*PI/2-z.tilt*PI/6;
}
function surface(z,e,w,h){
  const a=++e.age,tank=e.type==='tank';
  e.x-=2+(tank?1.2:0);e.y=.833*h-e.size*.37;
  if(e.x<-60){e.paid=true;e.health=0;return;}
  if(jammed(e)||e.x>w-10)return;
  e.heading=aim(e,lockTarget(e));
  if(tank&&a%115===40)salvo(e,2,.16,4.7,9);
  if(e.type==='launcher'&&a%144===61)salvo(e,2,.76,4,10,'rocket',-PI/2);
  if(e.type==='dronePort'&&a%166===45){
    for(const side of [-1,1])spawn('sentry',e.x+19*side,e.y-21,28,31,{side,paid:true});
    sfx('launch');
  }
}
function pilot(z,e,w,h){
  const t=++e.age,a=t*.017+(e.slot||0)*1.57,p=lockTarget(e);
  if(e.type==='sentry'){
    if(t<31){e.y-=4;e.x+=e.side*1.8;}
    else move(e,clamp(p.x+e.side*154,27,w-27),clamp(p.y+91*sin(a*2),46,h-42),3.7);
    if(t%132===72)salvo(e,1,0,5.3,7,'laser',aim(e,p));
  }else{
    const u=sin(t*.011)**4;
    move(e,w*(.69+.17*cos(a))*(1-u)+clamp(p.x+144*cos(a),40,w-40)*u,
      h*(.38+.21*sin(a))*(1-u)+clamp(p.y+110*sin(a),55,h-65)*u,5.4);
    if((t+e.slot*24)%165===58)salvo(e,2,.12,5.5,8,'laser',aim(e,p));
  }
  e.heading=aim(e,p);
}
function battleship(z,e,w,h){
  const t=++e.age,i=e.slot,side=i?1:-1,p=lockTarget(e);
  const guard=e.type==='aegis',lead=z.goliath;
  if(guard&&alive(lead)){
    const a=aim(lead,p);
    move(e,clamp(lead.x+116*cos(a)-side*97*sin(a),59,w-59),
      clamp(lead.y+116*sin(a)+side*97*cos(a),80,h-58),5);
    e.cover=dist(e,lead)<203;
  }else move(e,w*(.49+side*.235+.116*cos(.014*t+i)),
    h*(.32+.13*sin(.019*t+i)+(e.role==='orbital'?.12:0)),3.5);
  e.heading=aim(e,p);
  if(guard&&t%498===0){e.shieldActive=true;e.shieldHealth=e.maxShieldHealth;}
  for(const gun of e.guns){
    const d=gun.side,a=e.heading;
    gun.x=e.x+15*cos(a)-d*26*sin(a);gun.y=e.y+15*sin(a)+d*26*cos(a);
    gun.heading=aim(gun,p);
    const clock=(t+i*40+d*15)%183;
    if(t>64&&clock===93)salvo(gun,2,.18,5,8,'quad');
  }
  if(t>68&&(t+25*i)%225===87)salvo(e,2,1.15,3.8,10,'rocket');
  if(e.role==='guard'&&z.point&&z.point.hp>0&&(t+85*i)%247===133)missile(z,e,true);
}

// A charge locks onto a fixed line. The firing aperture can be destroyed
// before ignition. The luminous core and collision test share these endpoints.
function beam(z,source,target,radius,delay,damage,kind='plasma',part=null){
  const dir=aim(source,target),l=hypot(s.canvas.width,s.canvas.height)*1.4;
  const arc=kind==='arc',reach=arc?dist(source,target):l;
  z.beams.push({source,origin:point(source),end:{x:source.x+reach*cos(dir),y:source.y+reach*sin(dir)},
    dir,age:0,delay,damage,radius,kind,part,span:arc?14:38});
  sfx('overdrive');
}
export function onRay(b,p){
  const x=p.x-b.origin.x,y=p.y-b.origin.y,d=dist(b.origin,b.end);
  const f=clamp((x*cos(b.dir)+y*sin(b.dir))/(d||1));
  return hypot(x-f*d*cos(b.dir),y-f*d*sin(b.dir))<b.radius+p.size*.5;
}
function hitPart(z,node,damage){
  if(!node||node!==z.point||node.hp<=0||z.outcome)return;
  const absorb=Math.min(node.shield,damage);node.shield-=absorb;
  node.hp=Math.max(0,node.hp-damage+absorb);node.hit=z.tick;
  createExplosion(node.x,node.y,absorb?'#49eaff':'#ff792a');
  if(!node.hp)sfx('rupture');
}
function weaponTurn(z,hurt){
  const p=s.player;
  z.beams=z.beams.filter(b=>{
    if(!alive(b.source)&&b.age<b.delay)return false;
    const age=++b.age-b.delay;
    if(age<0&&b.source.type==='emitter')b.source.charging=b.age/b.delay;
    if(age<0)return true;
    if(!age){
      sfx('cannon');
      if(b.kind==='arc'){
        const q=groundStrike(b.end);
        if(q){b.end=point(q);b.grounded=true;b.dir=aim(b.origin,q);}
      }
      if(b.part)hitPart(z,b.part,35);
    }
    if(!b.hit&&!b.grounded&&onRay(b,p)){
      hurt(b.damage,false,false,b.source,false,'energy');b.hit=true;
    }
    if(age<b.span)return true;
    if(b.source.type==='emitter')b.source.health=0;
    return false;
  });
  z.bombs=z.bombs.filter(q=>{
    if(++q.age<62){q.x+=q.dx;q.y+=q.dy;return true;}
    if(q.age===62){
      createExplosion(q.x,q.y,'#ffad37');sfx('blast');
      if(dist(q,p)<q.radius+p.size*.5)hurt(17,false,false,q,false,'kinetic');
    }
    return q.age<83;
  });
}
function missile(z,origin,light=false){
  const {width:w,height:h}=s.canvas,part=z.point;
  const i=z.attack++,side=i%2?1:-1;
  const o=origin||{x:w*(.5+side*(.21+.19*cos(i*4))),y:-50};
  const end=part||{x:clamp(s.player.x+sin(i*3)*w*.24,w*.08,w*.92),y:h+68};
  const a=aim(o,end);
  const e=spawn('warhead',o.x,o.y,light?31:54,light?23:51,{heading:a,paid:true,ordnance:true,
    part,light,rigid:true,rate:dist(o,end)/(part?light?144:178:130)});
  e.flightX=e.rate*cos(a);e.flightY=e.rate*sin(a);
  sfx('rocket');
}
function warhead(z,e,w,h,hurt){
  e.x+=e.flightX;e.y+=e.flightY;e.age++;
  if(dist(s.player,e)<e.size*.52+s.player.size*.5){
    hurt(e.light?12:22,false,false,e,false,'kinetic');e.health=0;
    createExplosion(e.x,e.y,'#ff8132');
  }else if(e.part&&dist(e,e.part)<20){
    hitPart(z,e.part,e.light?15:26);e.health=0;
  }else if(e.y>h+70||e.age>260)e.health=0;
}
function bombard(z,w,h){
  const t=z.age,node=z.point,exposed=z.parts.engines?.hp===0;
  if(node){node.x=w*.49;node.y=h*.71;}
  if(t>=z.nextMissile){
    if(!node||t+166<lengths[z.phase])missile(z);
    z.nextMissile=t+(exposed?103:155);
  }
  if(t>=z.nextBeam){
    const x=w*(.5+.314*sin(z.tick*1.41));
    if(!node||t+94<lengths[z.phase]){
      const source=spawn('emitter',x,Math.max(91,h*.17),46,57,{ordnance:true,rigid:true,paid:true,emplacement:true});
      beam(z,source,node||{x:s.player.x,y:Math.max(s.player.y,h*.5)},node?17:25,101,26,'siege',node);
    }
    z.nextBeam=t+(exposed?191:278);
  }
}
function bruce(z,e,w,h){
  const t=++e.age,beat=t%312;
  const p=s.player;
  if(!z.beams.some(b=>b.source===e)){
    const dash=beat>126&&beat<181;
    move(e,w*(.5+.34*cos(t*.015)),h*(.36+.16*sin(t*.028)+(dash?.24:0)),dash?12:5.3);
    e.heading=aim(e,p);
  }
  if(beat===79||beat===144)beam(z,e,p,29,35,18,'arc');
  if(beat===212)beam(z,e,p,14,51,26);
  if(beat===32||beat===189)salvo(e,3,.24,5,8,'laser');
}
function commander(z,e,w,h){
  const t=++e.age,p=s.player,beat=t%255;
  if(!z.beams.some(b=>b.source===e)){
    move(e,w*(.5+.292*sin(t*.013)),h*(.29+.093*sin(.031*t)),3.5);
    e.heading=aim(e,p);
  }
  if(beat===97){
    salvo(e,4,.59,3.8,12,'rocket');sfx('launch');
  }
  if(beat===166)beam(z,e,{x:p.x+9*p.vx,y:p.y+9*p.vy},23,49,32);
  if(t>60&&beat===33)salvo(e,5,.19,4.9,9,'quad');
}
function raptor(z,e,w,h){
  const t=++e.age,f=t%304,side=Math.floor(t/304)%2?1:-1;
  if(f<154){
    const u=f/154;
    move(e,w*(.5+side*(.57-1.14*u)),h*(.36+.22*sin(u*PI)),9);
    e.heading=side>0?PI:0;
    if(f===42||f===75||f===108)
      z.bombs.push({x:e.x,y:e.y,age:0,radius:62,dx:-side*.42,dy:.84});
  }else if(!z.beams.some(b=>b.source===e)){
    move(e,w*(.5-side*.39),h*.26,6.7);e.heading=aim(e,s.player);
    if(f===204)beam(z,e,s.player,10,34,16,'raptor');
  }
}
function standDown(z){
  // A missed weapon cannot follow the camera to a different section.
  for(const e of s.enemies)if(e.ordnance)e.health=0;
  z.beams=z.beams.filter(b=>!b.source.ordnance);
  z.point=null;
}
function verdict(z){
  if(z.outcome)return;
  const saved=z.parts.bridge.hp>0;
  z.outcome={saved,age:0};
  standDown(z);
  s.run.chapter={...s.run.chapter,end:saved?
    'Resolute rejoins the line. Her broadside opens a path through the guard.':
    'Resolute is gone. We follow the escape pods through the breach.'};
  say(saved?'CREW':'CAPTAIN',saved?'We made it! Three cheers for Cheetah Man!':'All hands, abandon ship! Get clear of the blast!',210);
  sfx(saved?'cheer':'megaton');
}
function advance(z,w,h){
  const t=z.age,p=z.phase;
  if(p==='launch'){
    if(t===1)say('CHEETAH MAN','I found Elias’s plans in Jackie’s hideout. He used the Moon as a slingshot.',194);
    if(t===201)say('GLITCH','Jackie was a distraction. They’ve ambushed the Earth Federation fleet!',189);
    if(t===397)say('CHEETAH MAN','Look up, Glitch. The battle’s already started. We’ll take his route.',195);
    if(t%205===44)squad(z);
    if(t<=470&&t%78===24){
      const i=Math.floor(t/78),type=['tank','launcher','dronePort'][i%3];
      spawn(type,w+20,h*.8,type==='dronePort'?72:50,type==='tank'?128:92,{emplacement:true,armored:type==='tank'});
    }
    if(t>=lengths[p])start(z,'skim');
  }else if(p==='skim'){
    if(t===244)say('GLITCH','No drag here. Skim low and hit Boost for an Oberth burn!',174);
    if(t===350||t===748)squad(z,2);
    if(t>=lengths[p])start(z,'orbit');
  }else if(p==='orbit'){
    if(t===181)cruiser(z,0,'orbital');
    if(t>=lengths[p])start(z,'bruce');
  }else if(p==='bruce'){
    if(!alive(z.bruce)){s.addScore(320);sfx('rupture');start(z,'fleet');}
  }else if(p==='fleet'){
    if(t===238){sfx('megaton');say('CHEETAH MAN','Direct hit! That destroyer just broke in half.');}
    if(t===320||t===620||t===900)squad(z);
    if(t===520)cruiser(z,1);
    if(t>=lengths[p]){start(z,'mayday');z.nextMissile=60;z.nextBeam=142;}
  }else if(p==='mayday'){
    if(t===213)say('CHEETAH MAN','Resolute, I’ll defend your ship.',145);
    if(t===365)say('CAPTAIN','What difference can you make?',157);
    if(t===531)say('CHEETAH MAN','I’m coming in hot!',152);
    if(t===695)say('GLITCH','Hold the engines or we’ll face heavier bombardment.',195);
    if(t%237===38)squad(z);
    bombard(z,w,h);
    if(t>=lengths[p]){standDown(z);start(z,'engines');}
  }else if(p==='engines'||p==='shields'){
    if(t===348||t===655)squad(z,2);
    bombard(z,w,h);
    if(z.point.hp<=0||t>=lengths[p]){
      const lost=!z.point.hp;
      say('GLITCH',p==='engines'?(lost?'Engines down. More missiles and beams incoming!':'Engines intact. Moving to the generators.'):
        (lost?'Generators lost. The bridge is exposed.':'Generators secure. Bridge shields online.'),210);
      standDown(z);start(z,p==='engines'?'forward':'conning');
    }
  }else if(p==='forward'&&t>=lengths[p])start(z,'shields');
  else if(p==='conning'&&t>=lengths[p])start(z,'ready');
  else if(p==='bridge'){
    if(!z.outcome){
      bombard(z,w,h);
      if(!z.point.hp||t>=lengths.bridge||!alive(z.goliath))verdict(z);
    }else{
      const f=++z.outcome.age;
      if(f===218&&z.outcome.saved){say('CAPTAIN','You made the difference. All batteries, fire!');sfx('cannon');}
      if(f===88&&!z.outcome.saved)sfx('rupture');
      if(f>417&&!alive(z.goliath)&&!alive(z.bird)&&!z.goliath.screen.some(alive)){
        z.finished=true;z.bombs=[];z.beams=[];
      }
    }
  }
}
export function nightTurn(z,hurt){
  const {width:w,height:h}=s.canvas;
  if(z.finished)return;
  z.tick++;z.age++;
  camera(z);
  s.run.progress=clamp((phases.indexOf(z.phase)+clamp(z.age/(lengths[z.phase]||720)))/(phases.length-1));
  for(const e of [...s.enemies]){
    if(!alive(e)||jammed(e)&&!e.ordnance)continue;
    if(e.sortie?.site===z.point&&z.point&&!e.entry&&++e.sortie.count===104)missile(z,e,true);
    if(!e.nightUnit)continue;
    const x=e.x,y=e.y;
    switch(e.type){
      case 'tank':case 'launcher':case 'dronePort':surface(z,e,w,h);break;
      case 'ace':case 'sentry':pilot(z,e,w,h);break;
      case 'aegis':case 'guardCruiser':case 'pursuer':battleship(z,e,w,h);break;
      case 'bruce':bruce(z,e,w,h);break;
      case 'warhead':warhead(z,e,w,h,hurt);break;
      case 'goliath':commander(z,e,w,h);break;
      case 'raptor':raptor(z,e,w,h);break;
    }
    e.flightX=e.x-x;e.flightY=e.y-y;
  }
  weaponTurn(z,hurt);
  advance(z,w,h);
}
