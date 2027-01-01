// Stage six. Progress is tied to the convoy clock, motion to combat ticks.
// Holding a flight at Moon Command never queues a second set of defenders.
import * as s from './state.js';
import {jammed,lockTarget,lost} from './subterfuge.js';
import {sfx} from './sound.js';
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
    base:null,cleared:false,battle:null};
}
export function terrain(p){
  const side=ease((p-.11)/.15)*(1-ease((p-.635)/.14));
  return {side,high:ease((p-.44)/.14),dark:ease((p-.76)/.22)};
}
export const floorAt=(z,h)=>h*(1.22-.385*z.side);
const regions=['Lunar orbit  /  Mascons','Mare  /  Low gravity','Impact basins','Lava tubes & rilles',
  'Lunar highlands','Ascent  /  Lunar orbit','The terminator','Far side orbit'];
function radio(name,text,frames=158){
  s.run.radio=name+'   /   '+text;s.run.radioUntil=s.frameCount+frames;
}
export function moonLabel(z){
  const b=z.base;
  if(b)return sectors[b.index].toUpperCase()+'   /   '+(b.breach?'CLEAR':b.units.filter(alive).length+' LEFT');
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
  if(z.side>.01&&!input)p.targetRotation=(z.side-1)*Math.PI/2;
  if(p.x<p.size/2||p.x>w-p.size/2)r.glideX=0;
  if(p.y<p.size/2||p.y>Math.min(h,floorAt(z,h))-p.size/2)r.glideY=0;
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
function make(type,x,y,slot=0){
  const [size,hp]=specs[type],boss=['generator','supply','magazine','radar','dock','hq','mega','ace'].includes(type);
  const e={x,y,size,type,moonUnit:true,boss,slot,level:1,age:0,health:hp,maxHealth:hp,
    heading:-Math.PI*.75,emplacement:!['ace','fighter'].includes(type)};
  if(type==='hq')e.pilot='Owen';
  if(type==='generator')Object.assign(e,{shieldActive:true,shieldHealth:120});
  if(type==='tank'||type==='mega')e.armored=true;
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
    case 'hq': if(t%152===105)salvo(e,5,.31,4.9,11,'laser');break;
    case 'mega':{
      const beat=t%195;
      if(beat===100)e.charging=true;
      if(beat===152){
        salvo(e,1,0,8.3,32,'ion');
        e.charging=false;sfx('cannon');
      }
      if(e.charging)e.charge=(beat-99)/53;
      break;
    }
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
  [['hq',.5,2],['mega',.27,1],['mega',.73,1],['cannon',.09,0],['cannon',.4,0],
   ['cannon',.6,0],['cannon',.91,0],['launcher',.18,0],['launcher',.82,0]]
];
const callsigns=['Falcon','Pike','Finch','Merlin','Kite'];
function openSector(z,index){
  const b=z.base={index,age:0,units:[],rubble:[],offset:1,nextLaunch:95,launches:0};
  const {width:w,height:h}=s.canvas;
  for(const [slot,[type,u,tier]] of layouts[index].entries()){
    const e=make(type,(u+1)*w,h*.8,slot);
    Object.assign(e,{u,tier,shift:1});b.units.push(e);
  }
  if(index===1||index===3){
    for(let i=0;i<(index===1?5:3);i++){
      const e=make(index===1?'ace':'fighter',w+34+i*37,h*.26,i);
      if(index===1)e.pilot=callsigns[i];
      e.shift=1;b.units.push(e);
    }
  }
  s.run.until=0;
  radio(index===4?'Owen':'GLITCH',instructions[index],148);
  sfx(index===4?'intercept':'launch');
}

// Called by the flight scheduler until all five sections are rubble.
export function commandPass(){
  const z=s.run.moon;
  if(z.cleared)return false;
  if(!z.base){
    if(s.enemies.some(e=>e.health>0))return true;
    openSector(z,0);return true;
  }
  const b=z.base;
  if(b.units.some(alive))return true;
  if(!b.breach){
    b.breach=b.age;s.addScore(b.index===4?300:100);
    sfx('rupture');s.clearLightning();
    if(b.index===4)radio('Owen','Jackie, we’ve lost Moon Command.',74);
  }
  if(b.age-b.breach<74)return true;
  if(b.index<4){openSector(z,b.index+1);return true;}
  z.cleared=true;z.base=null;
  radio('GLITCH','Owen’s guns are down. Climb back to orbit.');
  return false;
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
function baseTurn(z,b,w,h){
  const t=++b.age;
  b.offset=1-ease(t/66)-(b.breach?ease((t-b.breach-14)/60):0);
  for(const e of b.units){
    const x=e.x,y=e.y;
    if(e.emplacement){
      e.x=(e.u+b.offset)*w+(e.type==='tank'?Math.sin(t*.022+e.slot*3)*w*.045:0);
      e.y=floorAt(z,h)-e.size*.42-e.tier*h*.106;
    }
    if(!alive(e)){
      if(!e.ruin){
        e.ruin=true;
        if(e.emplacement)b.rubble.push(e);
        sfx('blast');
      }
      continue;
    }
    e.shift=t<60?1:0;
    if(!e.emplacement)wing(b,e,w,h);
    else if(!e.shift)fireGround(e);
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
  z.across+=z.side*(z.base&&!z.base.breach ? .08 : 1.7);
  const zone=[.21,.31,.405,.505,.66,.78,.93].filter(v=>p>=v).length;
  if(zone!==z.zone){
    z.zone=zone;
    if(!z.base){r.notice=regions[zone].toUpperCase();r.until=s.frameCount+100;}
  }
  if(z.battle){prismTurn(z.battle,hurt);return;}
  orbit(z,p,w,h);
  if(!z.base)posts(z,p,w,h);
  else baseTurn(z,z.base,w,h);
  // Keep the flight plane and incoming patrols above solid terrain.
  if(z.side>.50){
    const floor=floorAt(z,h);
    for(const e of [s.player,...s.enemies]){
      if(!e.emplacement&&!e.entry)e.y=Math.min(e.y,floor-(e.size||30)/2);
    }
  }
}
