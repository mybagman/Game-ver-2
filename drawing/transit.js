import {loadout,spec} from '../progression.js';
import * as s from '../state.js';
import {shape,mask,ronin} from './ronin.js';
import {scroll} from './scroll.js';
import {interceptor,leaderScale} from '../pilots.js';
import {portrait} from '../story.js';
import {heirloom} from './heirlooms.js';
import {flightSeat,prow} from '../openingCinematic.js';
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
  const y=pad?(h-84*k)/2:h*.39;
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

export const controls=['NEXT MISSION','UPGRADES','REPAIRS & LIVES','NEXT TRACK'];
export function transit(c,w,h,portraitMode=false){
  const r=s.run,v=r.travel,t=v.tick++,j=v.next.id;
  c.save();c.scale(w/960,h/540);
  if(t<96){
    const u=t/96,k=smooth(u*2);
    scroll(c,960,540,s.wave,v.start+t,1);
    if(t===1)sfx('launch');
    if(t===71)sfx('boost');
    prow(c,480+(v.x-480)*(1-k),261+(v.y-261)*(1-k),.088+u*.4+u**7*8,t,true);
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
  flightSeat(c,t);
  // Gauntlet on the control column and the mask projected above the dash.
  shape(c,'#080f20',199,343,302,283,400,372,502,312,541,345,425,451,230,432);
  shape(c,'#942841',225,342,309,301,395,395,474,336,494,374,408,430,254,405);
  shape(c,'#ffb246',254,329,286,313,361,402,333,399);
  shape(c,'#202238',497,425,517,308,539,309,529,421);
  shape(c,'#4c546a',513,315,521,300,548,306,538,319);
  shape(c,'#191527',468,346,494,310,533,312,546,346,507,359,491,381);
  for(let i=0;i<3;i++)box(c,505,318+i*10,26,4,'#914056');
  mask(c,727,214+Math.sin(t*.05)*6,113,true);
  for(let i=0;i<3;i++)box(c,655+i*18,292+i*4,145-i*36,2,'#76faffaa');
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
