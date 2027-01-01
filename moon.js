import {commandSite,commandTurn,placeCommand} from './owen.js';
// Stage six. Progress is tied to the convoy clock, motion to combat ticks.
// Holding a flight at Moon Command never queues a second set of defenders.
import * as s from './state.js';
import {jammed,lockTarget,lost} from './subterfuge.js';
import {sfx} from './sound.js';
import {spawnRedSquares,spawnTriangles} from './utils.js';
import {enterFlight} from './stages.js';
import {prismTurn,salvo} from './prism.js';

export const commandFlight=11;
export const sectors=['Shield generators','Logistics & ammunition','Space docks','Radar & communications','Owen  /  Headquarters'];
const instructions=[
  'Missiles above, heavy tanks below. Break both generators.',
  'Five aces guarding the depots. They turn as one.',
  'Close the hangars before they launch another wing.',
  'Cut both radar links. Jackie’s fleet is listening.',
  'This is Owen. Train both main guns on that ship!'
];
const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const bearing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
const alive=e=>e.health>0&&s.enemies.includes(e);

export function moonRoute(){
  return {tick:0,down:0,across:0,side:0,dark:0,high:0,zone:0,
    wells:[],nextWell:52,pull:0,ground:[],nextPost:0,post:0,
    base:null,crossing:null,cleared:false,battle:null};
}
export function lunarPatrol(e){
  e.health=Math.round(e.health*1.15);
  e.speed*=1.10;
}
export function terrain(p){
  const side=ease((p-.11)/.15)*(1-ease((p-.635)/.14));
  return {side,high:ease((p-.44)/.14),dark:ease((p-.76)/.22)};
}
export const floorAt=(z,h)=>h*(1.22-.385*z.side);
export const lunarTilt=z=>z.base?.command?1:z.crossing?.tilt||0;
function flightLimit(z,h){
  const tilt=lunarTilt(z);
  return Math.min(h,floorAt(z,h)+h*.18*tilt);
}
const regions=['Lunar orbit  /  Mascons','Mare  /  Low gravity','Impact basins','Lava tubes & rilles',
  'Lunar highlands','Ascent  /  Lunar orbit','The terminator','Far side orbit'];
function radio(name,text,frames=158){
  s.run.radio=name+'   /   '+text;s.run.radioUntil=s.frameCount+frames;
}
export function moonLabel(z){
  if(z.crossing){
    const next=z.crossing.to;
    return next?'INBOUND   /   '+sectors[next.index].toUpperCase():'BASE CLEAR   /   ASCEND';
  }
  const b=z.base;
  if(b?.command)return (alive(b.command.hq)?'OWEN  /  HQ  '+Math.ceil(100*b.command.hq.health/b.command.hq.maxHealth)+'%':'HQ DOWN')+'    /    '+b.units.filter(alive).length+' LEFT';
  if(b)return sectors[b.index].toUpperCase()+'   /   '+b.units.filter(alive).length+' LEFT';
  return z.pull>.12?'MASCON   /   THRUST UP':regions[z.zone].toUpperCase();
}

// The vertical speed of each well matches the luminous ripples on its basin.
// Thrust breaks the pull. The surface has a much shorter coast than orbit.
export function moonMotion(p,x,y){
  const {run:r,canvas:{width:w,height:h}}=s,z=r.moon;
  const burn=p.dashing||p.boosting||p.ramMode;
  const input=p.vx||p.vy;
  const axis=(v,u)=>burn?u:input?v+(u-v)*(v*u<0 ? .54 : .32):v*(.91-.065*z.side);
  r.glideX=axis(r.glideX||0,p.vx);r.glideY=axis(r.glideY||0,p.vy);
  let pull=0;
  for(const well of z.wells){
    const d=Math.hypot(x-well.x,(y-well.y)*.85);
    pull+=2.1*ease(1-d/well.radius);
  }
  z.pull=burn?0:Math.min(2.35,pull);
  p.vx=r.glideX;p.vy=r.glideY+z.pull;
  p.x=x+p.vx;p.y=y+p.vy;
  if(!input){
    if(z.battle)p.targetRotation=-Math.PI/2+(z.battle.lift||0)*Math.PI/3;
    else if(z.side>.01)p.targetRotation=(z.side-1)*Math.PI/2-lunarTilt(z)*Math.PI/6;
  }
  if(p.x<p.size/2||p.x>w-p.size/2)r.glideX=0;
  if(p.y<p.size/2||p.y>flightLimit(z,h)-p.size/2)r.glideY=0;
}
function orbit(z,p,w,h){
  z.wells=z.wells.filter(q=>(q.y+=h/255)<h+q.radius);
  if((p<.105||p>.73&&p<.94)&&z.tick>=z.nextWell){
    const x=w*(.5+.39*Math.sin(z.tick*.081));
    z.wells.push({x,y:-h*.25,radius:Math.min(h*.43,w*.265),born:z.tick});
    z.nextWell=z.tick+112;
  }
  if(z.side>.82||p>.985)z.wells.length=0;
}

const specs={
  tank:[50,114],cannon:[44,87],launcher:[46,80],outpost:[80,155],
  generator:[78,340],supply:[84,236],magazine:[78,245],dock:[102,380],radar:[74,300],
  hq:[134,1350],mega:[80,335],ace:[43,215],fighter:[32,54]
};
function unit(type,x,y,slot=0){
  const [size,hp]=specs[type],boss=['generator','supply','magazine','radar','dock','hq','mega','ace'].includes(type);
  const e={x,y,size,type,moonUnit:true,boss,slot,level:1,age:0,health:hp,maxHealth:hp,
    heading:-Math.PI*.75,emplacement:!['ace','fighter'].includes(type)};
  if(type==='hq')e.pilot='Owen';
  if(type==='generator')Object.assign(e,{shieldActive:true,shieldHealth:120});
  if(type==='tank'||type==='mega')e.armored=true;
  return e;
}
function make(type,x,y,slot=0){
  const e=unit(type,x,y,slot);
  s.pushEnemy(e);
  return e;
}
function fireGround(e){
  if(jammed(e)||e.x<0||e.x>s.canvas.width||lost(e))return;
  const t=++e.age+e.slot*23,p=lockTarget(e);
  if(!e.charging)e.heading=bearing(e,p);
  switch(e.type){
    case 'tank': if(t%128===66)salvo(e,2,.16,4.5,10);break;
    case 'cannon': if(t%109===82)salvo(e,3,.2,4.2,8);break;
    case 'outpost': if(t%145===52)salvo(e,5,.22,4.5,9,'laser');break;
    case 'launcher': if([62,80].includes(t%188))salvo(e,1,0,4,11,'rocket',-Math.PI/2);break;
  }
}

// Patrol installations are optional, while every unit at the stronghold
// belongs to its current sector. Retiring a passing post awards no salvage.
function posts(z,p,w,h){
  if(p>=.255&&p<.55&&z.across>=z.nextPost&&z.post<16){
    const types=['tank','launcher','outpost','cannon','tank','cannon','launcher','outpost'];
    const e=make(types[z.post++%types.length],w+48,0);
    e.start=z.across;e.offset=e.type==='tank'?1.25:1;
    z.ground.push(e);z.nextPost=z.across+w*.315;
  }
  z.ground=z.ground.filter(e=>{
    if(!alive(e))return false;
    const x=w+48-(z.across-e.start)*e.offset;
    const y=floorAt(z,h)-e.size*.34;
    e.flightX=x-e.x;e.flightY=e.y?y-e.y:0;e.x=x;e.y=y;
    if(x< -e.size){e.paid=true;e.health=0;return false;}
    fireGround(e);return true;
  });
}

const layouts=[
  [['generator',.31,1],['generator',.73,1],['launcher',.12,0],['launcher',.89,0],['tank',.43,0],['tank',.61,0]],
  [['supply',.23,0],['magazine',.5,1],['magazine',.77,0]],
  [['dock',.3,1],['dock',.7,1],['cannon',.1,0],['launcher',.44,0],['launcher',.56,0],['cannon',.9,0]],
  [['radar',.32,1],['radar',.68,1],['launcher',.11,0],['cannon',.45,0],['cannon',.55,0],['launcher',.89,0]],
];
const callsigns=['Falcon','Pike','Finch','Merlin','Kite'];
// Draw the destination from a distance, outside targeting and collision
// lists. The same emplacements become live on arrival.
function sector(index){
  if(index===4){
    const command=commandSite(unit);
    return {index,command,age:0,units:command.posts.slice(),launches:0};
  }
  const units=layouts[index].map(([type,u,tier],slot)=>
    Object.assign(unit(type,0,0,slot),{u,tier}));
  return {index,age:0,units,rubble:[],nextLaunch:95,launches:0};
}
function place(e,w,h,t){
  e.x=e.u*w+(e.type==='tank'?Math.sin(t*.022+e.slot*3)*w*.045:0);
  e.y=floorAt(s.run.moon,h)-e.size*.42-e.tier*h*.106;
}
function openSector(z,b){
  const {index}=b;
  z.base=b;
  const {width:w,height:h}=s.canvas;
  if(b.command)placeCommand(b.command,w,h);
  for(const e of b.units)if(e.emplacement){
    if(!b.command)place(e,w,h,0);
    s.pushEnemy(e);
  }
  if(index===1||index===3){
    for(let i=0;i<(index===1?5:3);i++){
      const e=make(index===1?'ace':'fighter',w+34+i*37,h*.26,i);
      if(index===1)e.pilot=callsigns[i];
      b.units.push(e);
    }
  }
  s.run.until=0;
  sfx(index===4?'intercept':'launch');
}

// An ordinary rammer and gunship fly in over every site. They retain
// the same attack patterns and stats as their counterparts in orbit.
function scramble(b){
  const {width:w,height:h}=s.canvas;
  for(const [slot,spawn] of [spawnRedSquares,spawnTriangles].entries()){
    spawn(1);
    const e=s.enemies.at(-1);
    lunarPatrol(e);
    e.mentor=s.run.chapter;
    enterFlight(e,{shape:b.index%2?1:0,slot,total:2,sidePass:true},w,h,5);
    b.units.push(e);
  }
}

export const sectorSpacing=1.82; // sector centres in screen widths
function depart(z,from,to){
  z.base=null;
  z.crossing={from,to,tick:0,duration:from&&to?186:154,tilt:from?.command?1:0,travel:0};
  s.run.until=0;
}
function cross(z,w,h){
  const q=z.crossing,f=++q.tick/q.duration;
  q.tilt=(q.from?.command?1:ease(f/.34))*(q.to?.command?1:ease((1-f)/.34));
  const travel=ease((f-.07)/.86);
  z.across+=w*sectorSpacing*(travel-q.travel);
  q.travel=travel;
  if(q.to){
    if(q.tick===20){
      const i=q.to.index;
      radio(i===4?'Owen':'GLITCH',instructions[i],q.duration-32);
    }
    if(q.to.command)placeCommand(q.to.command,w,h);
    else for(const e of q.to.units)if(e.emplacement)place(e,w,h,0);
    if(q.tick===q.duration-25)scramble(q.to);
  }
}

// Hold the flight scheduler throughout the approach, combat and departure.
export function commandPass(){
  const z=s.run.moon;
  if(z.cleared)return false;
  if(z.crossing){
    const q=z.crossing;
    if(q.tick<q.duration)return true;
    z.crossing=null;
    if(q.to){openSector(z,q.to);return true;}
    z.cleared=true;
    radio('GLITCH','Owen’s guns are down. Climb back to orbit.');
    return false;
  }
  if(!z.base){
    if(s.enemies.some(e=>e.health>0))return true;
    depart(z,null,sector(0));return true;
  }
  const b=z.base;
  if(b.units.some(alive))return true;
  const last=b.index===sectors.length-1;
  b.rubble=b.units.filter(e=>e.emplacement);
  s.addScore(last?300:100);
  sfx('rupture');s.clearLightning();
  if(last)radio('Owen','Jackie, we’ve lost Moon Command.',108);
  depart(z,b,last?null:sector(b.index+1));
  return true;
}
function move(e,x,y,max=4.6){
  const dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);
  const k=Math.min(.082,max/(d||1));
  e.x+=dx*k;e.y+=dy*k;
}
function wing(b,e,w,h){
  const p=lockTarget(e),t=b.age;
  if(jammed(e))return;
  if(e.type==='ace'){
    // Close V, then split around the pilot and cross on one shared beat.
    // Survivors close the gaps if the formation leader falls.
    const line=b.units.filter(q=>q.type==='ace'&&alive(q)),i=line.indexOf(e);
    const row=Math.ceil(i/2),sign=i%2?-1:1;
    const beat=t%365,split=ease((beat-134)/65)*ease((341-beat)/74);
    const centre=w*.5+w*.16*Math.sin(t*.022);
    const vx=centre+sign*row*w*.109,vy=h*(.44-row*.073+.047*Math.sin(t*.04));
    const x=clamp(p.x+sign*w*(.18+.09*row)*Math.cos((beat-199)*.025),w*.09,w*.91);
    move(e,vx+(x-vx)*split,vy+split*(clamp(p.y-h*.14,h*.25,h*.52)-vy),5.2);
    e.heading=bearing(e,p);
    if(beat===108||beat===300)salvo(e,1,0,5.5,8,'laser');
    if(beat===163+i*16)salvo(e,2,.27,5,9,i===0?'rocket':'quad');
  }else{
    const a=t*.017+e.slot*2.1;
    move(e,w*(.51+.34*Math.sin(a)),h*(.365+.114*Math.cos(1.6*a)),4.3);
    e.heading=bearing(e,p);
    if(!lost(e)&&++e.age%128===61)salvo(e,2,.2,5.4,7,'laser');
  }
}
function baseTurn(b,w,h,hurt){
  const t=++b.age;
  if(b.command){commandTurn(b,w,h,hurt,make);return;}
  for(const e of b.units){
    if(!e.moonUnit)continue; // Ordinary pilots are steered by fleet.fly.
    const x=e.x,y=e.y;
    if(!alive(e)){
      if(!e.ruin){
        e.ruin=true;
        if(e.emplacement)b.rubble.push(e);
        sfx('blast');
      }
      continue;
    }
    if(!e.emplacement)wing(b,e,w,h);
    else{
      place(e,w,h,t);
      if(t>32)fireGround(e);
    }
    e.flightX=e.x-x;e.flightY=e.y-y;
  }
  if(b.index===2&&t>=b.nextLaunch&&b.launches<8){
    const docks=b.units.filter(e=>e.type==='dock'&&alive(e));
    if(!docks.length||b.units.filter(e=>e.type==='fighter'&&alive(e)).length>=3)return;
    const dock=docks[b.launches%docks.length];
    const f=make('fighter',dock.x,dock.y-10,b.launches++);
    b.units.push(f);dock.flash=s.frameCount+17;b.nextLaunch=t+113;sfx('launch');
  }
}

export function moonTurn(hurt){
  const {run:r,canvas:{width:w,height:h}}=s,z=r.moon,p=r.progress;
  z.tick++;
  Object.assign(z,terrain(p));
  z.down+=1.65*(1-z.side);
  if(!z.crossing&&!z.base?.command)z.across+=z.side*(z.base ? .08 : 1.7);
  const zone=[.21,.31,.405,.505,.66,.78,.93].filter(v=>p>=v).length;
  if(zone!==z.zone){
    z.zone=zone;
    if(!z.base&&!z.crossing){r.notice=regions[zone].toUpperCase();r.until=s.frameCount+100;}
  }
  if(z.battle){prismTurn(z.battle,hurt);return;}
  orbit(z,p,w,h);
  if(z.crossing)cross(z,w,h);
  else if(!z.base)posts(z,p,w,h);
  else baseTurn(z.base,w,h,hurt);
  // Keep the flight plane and incoming patrols above solid terrain.
  if(z.side>.50){
    const floor=flightLimit(z,h);
    for(const e of [s.player,...s.enemies]){
      if(!e.emplacement&&!e.entry)e.y=Math.min(e.y,floor-(e.size||30)/2);
    }
  }
}
