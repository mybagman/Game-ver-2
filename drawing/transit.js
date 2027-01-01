import {loadout,spec} from '../progression.js';
import * as s from '../state.js';
import {shape,mask,ronin} from './ronin.js';
import {scroll} from './scroll.js';
import {interceptor,leaderScale} from '../pilots.js';
import {portrait} from '../story.js';
import {heirloom} from './heirlooms.js';

import {sfx,trackName} from '../sound.js';

function box(c,x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h);}
function text(c,str,x,y,size,color,max){
  c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='left';c.fillText(str,x,y,max);
}
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));

// Derive a consistent portrait for every named wing pilot. Commanders keep
// their actual manga panel, even when the pilot has already left the field.
export function transmission(c,w,h,age,pad=false){
  const r=s.run,chapter=r.chapter;
  if(!r.radio||!chapter)return;
  const parts=r.radio.split(/\s+\/\s+/);
  const name=parts.length>1?parts.shift():'GLITCH',line=parts.join(' / ');
  const machine=name===r.pair?.ai.pilot;
  const leader=name===chapter.name||name==='JULIUS';
  const angry=leader&&r.pair?.pilot.rage;
  const ink=angry?'#ff6047':name==='GLITCH'?'#79ffec':chapter.color;
  const k=pad?w/521:Math.min(w/1290,h/555),width=518*k;
  // Hold the panel on one flank. Only swap when the pilot gets close.
  if(r.lastTransmission!==r.radio)r.radioRight=s.player.x<w/2;
  if(s.player.x<w*.38)r.radioRight=true;
  if(s.player.x>w*.62)r.radioRight=false;
  const x=pad?(w-width)/2:r.radioRight?w-width-10:10;
  // Keep lunar battle orders clear of the left status display on phones.
  const y=pad?(h-84*k)/2:r.moon?.battle?.wreck?h*.745:
    r.moon&&!r.radioRight?Math.max(236,h*.39):h*.39;
  if(r.lastTransmission!==r.radio){
    r.lastTransmission=r.radio;r.openFrame=s.frameCount;
  }
  const t=age??(s.frameCount-r.openFrame);
  c.save();c.translate(x,y+(1-smooth(t/10))*16);
  c.scale(k,k);
  box(c,0,0,518,84,'#030918e0');box(c,0,0,518,2,ink);
  box(c,0,0,94,84,angry?'#7e1629':'#24365a');
  c.save();c.beginPath();c.rect(0,-15,94,99);c.clip();
  c.translate(46,44+75*(1-smooth(t/10)));
  if(name==='GLITCH')mask(c,0,0,88,true);
  else if(machine){c.scale(.31,.31);heirloom(c,chapter,t);}
  else if(name==='CHEETAH MAN')ronin(c,0,0,.35,t,true,1,true);
  else{
    const id=name==='GOODY'?-1:name==='Rook'||name==='ROOK'?14:1+[...name].reduce((n,ch)=>n*3%1024+ch.charCodeAt(0),0)%32;
    const friend=name==='Ranger'?r.trio?.army:r.trio?.ships.find(e=>e.pilot===name)||r.yard?.crew?.find(e=>e.pilot===name);
    c.scale(.32,.32);portrait(c,friend||(leader?chapter:{id,color:ink}),t,angry?r.pair.reaction:null);
  }
  c.restore();
  box(c,94,0,3,84,ink);
  text(c,name.toUpperCase(),109,22,17,ink,350);
  for(let i=0;i<7;i++)box(c,469+6*i,22,3,-4-Math.abs(Math.sin(t*.24+i))*10,ink);
  const lines=[line];
  if(line.length>37){
    const mid=Math.floor(line.length/2),a=line.lastIndexOf(' ',mid),b=line.indexOf(' ',mid);
    const split=b<0||mid-a<b-mid?a:b;
    if(split>0)lines.splice(0,1,line.slice(0,split),line.slice(split+1));
  }
  lines.forEach((str,i)=>text(c,str,109,(lines.length===1?58:48)+22*i,18,'#fff7de',396));
  c.restore();
}

// Freeze the simulation while the foreground fighter blocks the playfield.
export function flyover(c,w,h,pass){
  const t=pass.closeup++,u=smooth((t-47)/55),scale=w/51;
  const y=(-scale*38+(h*.50+scale*38)*smooth(t/48))*(1-u)+h*.41*u;
  if(t===14)sfx('boost');
  if(t===46)sfx('cannon');
  c.save();
  box(c,0,0,w,h,'rgba(6,7,24,'+(.54*(1-u))+')');
  for(let i=0;i<53;i++)box(c,(i*217)%w,(i*79+t*24)%(h+170)-170,2,50+i%7*15,'#defaff42');
  c.save();c.translate(w*.5,y);c.rotate(Math.PI/2+.11*Math.sin(t*.077)*(1-u));
  const z=scale*(1-u)+leaderScale*u;c.scale(z,z);interceptor(c,t);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    shape(c,'#202c4d',-18,18,-12,21,-14,24,-19,25);
    box(c,-12,9,12,.6,'#fff4b2');
    for(let j=0;j<5;j++)box(c,-16+j*1.4,11,.7,2,'#233451');
    c.restore();
  }
  c.restore();
  box(c,0,0,w,39,'#060918');box(c,0,h-14,w,14,'#060918');
  text(c,'HOLLOW    /    ROYAL INTERCEPTOR',22,26,18,'#ffcc57',w*.7);
  if(t>24)transmission(c,w,h,t-24);
  c.restore();
  if(t>=102)pass.closeup=0;
}

const decks=[
  ['#ffa447','BALLISTICS','AUTOLOADER'],
  ['#55eeff','ENERGY','FLUX COILS'],
  ['#71f6bd','HEAVY ARMOUR','BOW SHIELD'],
  ['#ff78ce','EVASION','PHASE ARRAY'],
  ['#bc99ff','DRONE COMMANDER','FLEET LINK']
];
function ring(c,x,y,r,color,width=2){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
// The two nacelles also appear outside the cockpit windows.
function equipment(c,id,t,ink){
  const pulse=.5+.5*Math.sin(t*.12);
  const dark='#0a1123',steel='#5a6986',light='#bdcee2';
  const plate=(color,...pts)=>shape(c,color,...pts);
  const bar=(x,y,w,h,color)=>box(c,x,y,w,h,color);
  if(id===0){
    for(const x of [65,95]){
      bar(x,-146,20,154,dark);bar(x+4,-139,9,110,steel);
      bar(x-3,-150,26,30,dark);bar(x,-144,20,5,ink);
    }
    plate(steel,45,-58,121,-58,144,-29,144,81,45,99);
    bar(60,-41,69,110,dark);
    for(let j=0;j<6;j++)bar(68,-36+(j*16+t*.6)%96,51,9,'#ffc263');
    bar(131,-20,6,73,light);
  }else if(id===1){
    plate(steel,50,80,93,-137,120,-93,102,60);
    plate(dark,72,55,95,-108,105,-81,99,59);
    bar(87,-76,9,136,'#e6ffff');
    for(let j=0;j<6;j++){
      const radius=24+5*Math.sin(j-t*.13);
      c.beginPath();c.ellipse(92,49-j*20,radius,9,0,0,Math.PI*2);
      c.strokeStyle=ink;c.lineWidth=5;c.stroke();
    }
  }else if(id===2){
    for(let j=0;j<4;j++){
      const y=-122+j*53,x=44+Math.min(j,2)*14;
      plate(dark,x,y,x+68,y,x+88,y+40,x+65,y+76,x,y+76);
      plate(steel,x+6,y+6,x+62,y+6,x+78,y+37,x+6,y+60);
      plate(light,x+6,y+6,x+62,y+6,x+10,y+17);
      bar(x+15,y+27,38,6,ink);
    }
    c.beginPath();c.arc(0,50,205+pulse*9,-Math.PI/2,-.65);
    c.strokeStyle=ink;c.lineWidth=4;c.stroke();
  }else if(id===3){
    for(let j=2;j>=0;j--){
      const x=j*(14+10*pulse);
      plate(j?ink+'44':steel,20,-47,180+x,123,83+x,76,49,114);
      plate(j?ink+'77':ink,44,-11,175+x,119,109+x,76);
    }
  }else{
    plate(steel,46,-74,124,-112,149,-69,149,94,51,106);
    for(let j=0;j<3;j++){
      const y=-63+50*j;
      bar(68,y,72,42,dark);bar(71,y+4,6,34,ink);
      bar(83,y+5,49,5,light);
      const x=105+69*smooth((t%100-j*9)/42);
      plate(ink,x,y+12,x+20,y+35,x,y+29,x-20,y+35);
      bar(x-4,y+17,8,9,'#ffcf63');
    }
  }
}
function departure(c,id,t,x,y,k){
  const [ink]=decks[id];
  c.save();c.translate(x,y);c.scale(k,k);c.rotate(.22*Math.sin(t*.065));
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'#121d37',0,-110,58,-37,113,91,42,78,0,119);
    shape(c,'#657699',0,-95,61,-20,85,61,0,75);
    const length=75+15*Math.sin(t*.62)+smooth((t-53)/18)*185;
    shape(c,ink+'88',22,72,70,72,45,95+length);
    shape(c,'#edffff',31,73,59,73,45,85+length*.65);
    equipment(c,id,t,ink);
    box(c,20,51,49,42,'#11192f');
    for(let j=0;j<3;j++)box(c,25,59+j*11,39,5,ink);
    c.restore();
  }
  shape(c,'#d9e5ee',0,-158,45,-23,25,96,-25,96,-45,-23);
  shape(c,'#263453',0,-135,33,-16,19,85,-19,85,-33,-16);
  shape(c,ink,0,-88,25,-17,16,13,-16,13,-25,-17);
  shape(c,'#113150',0,-73,20,-16,12,7,-11,7);
  mask(c,0,44,37,true);
  c.restore();
}
function bridge(c,id,t){
  const [ink,name,system]=decks[id],dark='#091124';
  const frame=[196,155,223,112,212][id];
  for(const side of [-1,1]){
    c.save();c.translate(480,0);c.scale(side,1);
    c.save();c.translate(id===3?223:258,id===3?167:219);c.scale(.72,.72);equipment(c,id,t,ink);c.restore();
    shape(c,dark,0,60,480,60,480,101,frame+42,88,384,350,325,350,frame,80,0,80);
    shape(c,ink,frame,80,frame+9,80,341,340);
    shape(c,dark,0,309,113,309,184,273,480,239,480,420,0,420);
    shape(c,'#354461',123,320,191,281,480,249,480,384,151,384);
    shape(c,ink,132,320,193,286,469,254,202,294);
    for(let i=0;i<8;i++)box(c,207+i*26,310-i*3,18,6,i<6+Math.sin(t*.07)*2?ink:dark);
    c.restore();
  }
  // Project the active system around Glitch, above the navigation console.
  const y=208+4*Math.sin(t*.06);
  ring(c,480,y,73,ink+'66');
  for(let j=0;j<12;j++){
    const a=t*.009+j*Math.PI/6;
    box(c,478+73*Math.cos(a),y-2+73*Math.sin(a),5,5,ink);
  }
  mask(c,480,y,108,true);
  shape(c,'#17233c',283,380,345,302,615,302,677,380);
  box(c,347,312,266,60,dark);
  c.save();c.textAlign='center';c.font='bold 20px monospace';c.fillStyle=ink;
  c.fillText(name,480,337);c.font='bold 15px monospace';c.fillStyle='#e6faff';
  c.fillText(system+'  /  ONLINE',480,360);c.restore();
}

export const controls=['NEXT MISSION','UPGRADES','REPAIRS & LIVES','NEXT TRACK'];
export function transit(c,w,h,portraitMode=false){
  const r=s.run,v=r.travel,t=v.tick++,j=v.next.id,id=r.kit?.id??0;
  c.save();c.scale(w/960,h/540);
  if(t<96){
    const u=t/96,k=smooth(u*2);
    scroll(c,960,540,s.wave,v.start+t,1);
    if(t===1)sfx('launch');
    if(t===71)sfx('boost');
    departure(c,id,t,480+(v.x-480)*(1-k),261+(v.y-261)*(1-k),.11+u*1.1+u**9*6);
    box(c,0,0,960,540,'rgba(226,250,255,'+smooth((t-79)/17)+')');
    c.restore();return;
  }
  // The canopy faces the next destination. Distant terrain drifts across
  // the window while the cockpit stays fixed.
  c.save();c.beginPath();c.rect(0,0,960,540);c.clip();
  const drift=Math.sin(t*.004+j);
  c.translate(-78+drift*65,-28);c.scale(1.19,1.15);
  scroll(c,960,540,j,t*.48+j*249,.18+.06*(j%7));c.restore();
  for(let i=0;i<34;i++){
    const x=1060-((t*(1+i%4)+i*233)%1160);
    box(c,x,65+(i*87)%275,5+3*(i%6),1.5,'#b6edff85');
  }
  bridge(c,id,t);
  box(c,0,0,960,61,'#060d20');
  text(c,'MISSION '+String(s.wave+1).padStart(2,'0')+' CLEAR',24,38,23,'#ffcd62',224);
  text(c,'NEXT   '+v.next.title.toUpperCase(),260,38,21,'#e8ffff',420);
  text(c,r.cash+' SALVAGE',742,38,20,'#82ffdd',200);
  box(c,20,76,362,69,'#060d20ed');
  text(c,loadout()+'    /    '+(r.marks||0)+'/4 PULSES',34,102,18,spec()?.color||'#ffdf91',330);
  text(c,'GLITCH  '+(s.goldStar.alive?Math.ceil(s.goldStar.health)+' / '+s.goldStar.maxHealth:'OFFLINE'),34,130,17,'#93f8eb',330);
  if(r.mastery&&!portraitMode){
    box(c,20,151,362,39,'#060d20ed');
    text(c,r.mastery,34,177,18,'#ffcf76',334);
  }
  if(portraitMode){
    box(c,0,380,960,160,'#070d20f7');
    text(c,'HULL  '+Math.ceil(s.player.health)+' / '+s.player.maxHealth+'     LIVES  '+s.player.lives,30,455,33,'#94edfa',810);
    text(c,'GLITCH   '+(s.goldStar.alive?Math.ceil(s.goldStar.health)+' / '+s.goldStar.maxHealth:'OFFLINE'),30,506,26,'#ffe2aa',810);
    c.restore();return;
  }
  box(c,0,380,960,160,'#070d20f7');
  text(c,r.chapter.end,22,411,20,'#ffe2aa',916);
  text(c,'HULL  '+Math.ceil(s.player.health)+'/'+s.player.maxHealth+'     LIVES  '+s.player.lives,22,440,16,'#94c8ef',455);
  text(c,'♫   '+trackName(),552,440,16,'#8bffdd',382);
  controls.forEach((label,i)=>{
    const x=18+i*233,on=i===r.cursor;
    box(c,x,455,222,70,on?'#ffcb63':'#203350');
    box(c,x,455,222,3,on?'#fff7c3':'#67d9fa');
    const color=on?'#111428':'#fff';
    text(c,(on?'▸ ':'')+label,x+12,486,21,color,198);
    const hint=['Launch mission '+(j+1),'Improve your ship','Fix ship or Glitch','Change music'][i];
    text(c,hint,x+13,510,15,on?'#33334b':'#addeff',196);
  });
  if(t<112)box(c,0,0,960,540,'rgba(226,250,255,'+(112-t)/16+')');
  c.restore();
}
