import * as s from '../state.js';
import {dialogue,sfx} from '../sound.js';
import {drawSquad,destroySquad} from '../goody.js';
import {drawEnemies,drawDiamonds} from './Enemies.js';
import {createExplosion} from '../utils.js';
import {heirloom} from './heirlooms.js';
import {shape} from './ronin.js';
import {carrier,ring} from './armada.js';
import {portrait} from '../story.js';
import {fireball} from './loss.js';

const finalLines=[
  'Pawn… what’s my next move?', 'I can get way stronger.',
  'I did nothing of the sort!', 'Get my crew out of here.',
  'Look under the console.', 'Tooth… send them the recording.',
  'Elias… the fleet is still flying.', 'Remember us like this.',
  'Please. Spare my sister.', 'It’s a loop. Take the code.',
  'Abandon Vesper! All hands eject!', 'Watch the last pod!',
  'Follow those lights.', 'The convoy is under the sand.',
  'Keep that turbine turning.', 'You need to hear this.',
  'I wore that uniform too.', 'Let the medics through!',
  'Take the key. Free them.', 'Read the missing page.',
  'Get the trucks through!', 'Cut us loose, sis!',
  'I sold the fuel.', 'She’s still counting.',
  'Follow the chalk marks.', 'Play the ninth note.',
  'There’s a capsule down there!', 'Where’s your pilot?',
  'Bring them inside!', 'She gave up her seat.',
  'Those are life signs!', 'The vents are open!',
  'Play it to the end.', 'Let me hear her again.'
];
const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
const tau=Math.PI*2;
const ships=new Set(['mini-boss','boss','mother-core','diamond','molten-diamond','heirloom']);

// Keep references across the whole damage pass. A direct hit may remove
// a ship immediately, while area damage can leave it in the next update.
export function watchCommand(){
  return [...s.enemies,...s.diamonds].filter(e=>!e.shownDefeat&&e.partType!=='satellite'&&
    (e.operator||e.lam||e.rook||e.goody||e.page||ships.has(e.type))&&!e.flyby);
}
export function beginDefeat(watched){
  const r=s.run;
  for(const e of watched){
    if(!(e.health<=0)||e.shownDefeat)continue;
    e.shownDefeat=true;
    if(e===r.squad?.chief)destroySquad(r.squad);
    const ai=e.type==='heirloom',page=e.page||r.chapter;
    const line=e.operator||e.lam?e.last:e.rook?'My king… I held the line.':e.goody?'I’ll have my revenge!':
      e.page?finalLines[page.id]:null;
    const name=e.page?page.name:e.goody?'GOODY':e.pilot||'Hollow';
    const face=e.operator||e.lam?e:e.rook?{id:14,color:'#ff7849'}:e.goody?{id:-1,color:'#ffc052'}:page;
    const color=ai?'#74ffff':face?.color||'#ff9e54';
    const effects=r.breakups??=[];
    const blast=ai?14:line?79:29;
    const rate=ai?.65:line?.6:.7;
    const end=s.frameCount+Math.ceil((blast+61)/rate);
    if(line)dialogue(name.toUpperCase(),line,page?.id>=4&&page.id<=6);
    createExplosion(e.x,e.y,color);sfx('hit');
    // Keep simultaneous partner deaths separate, with the pilot in front.
    const shot={x:e.x,y:e.y,start:s.frameCount,color,image:hull({e,ai,page}),
      name,face,ai,line,blast,rate,end,side:s.player.x<s.canvas.width/2?1:-1,
      scale:ai?.24:e.flagship?.85:Math.min(.6,(e.size||80)/235)};
    if(ai)effects.unshift(shot);else effects.push(shot);
    if(effects.length>4)effects.shift();
  }
  if(r.moon?.battle&&!r.moon.battle.finished||r.night&&!r.night.finished)return;
  if(r.deployed&&!r.clearAt&&!s.enemies.some(e=>e.health>0)&&!s.diamonds.some(e=>e.health>0)&&
     !s.tanks.length&&!s.walkers.length&&!s.mechs.length&&!s.tunnels.length){
    // Let the last ship finish breaking up before showing the mission menu.
    s.clearLightning();
    r.radioUntil=s.frameCount;
    for(const shot of r.breakups||[])shot.cleared=s.frameCount;
    r.clearAt=Math.max(s.frameCount+76,...(r.breakups||[]).map(f=>f.end));
    s.player.invulnerable=true;
    s.player.invulnerableTimer=Math.max(r.clearAt-s.frameCount+2,s.player.invulnerableTimer);
  }
}

export function drawBreakups(c){
  const {run:r,canvas:{width:w,height:h},frameCount:now}=s;
  const fx=r.breakups;
  if(!fx?.length)return;
  for(let i=fx.length-1;i>=0;i--)if(now>=fx[i].end)fx.splice(i,1);
  const k=Math.min(w/960,h/540);
  let caption;
  for(const shot of fx){
    const {line,ai,color}=shot,t=(now-shot.start)*shot.rate,b=t-shot.blast;
    const focus=ease(t/(ai?11:22)),shake=b<0?0:7*(1-ease(b/21));
    const finale=r.clearAt>now&&shot===fx.at(-1);
    const zoom=finale?ease((now-shot.cleared)/28):0;
    const x=shot.x+(w*(.5+shot.side*.245*(1-zoom))-shot.x)*focus;
    const y=shot.y+(h*(line?.37:.48)-shot.y)*focus;
    const base=ai?.52:.73;
    const size=shot.scale+(k*(base+(1-base)*zoom)-shot.scale)*focus;
    c.save();c.translate(x+shake*k*Math.cos(t*12),y+shake*k*Math.sin(t*7));
    c.scale(size,size);
    // Each sound fires once even if two simulation ticks share one render.
    const prev=shot.last??-1;
    if(prev<shot.blast-17&&b>=-17)sfx('rupture');
    if(b<0){
      c.rotate(.07*Math.sin(t*.13)+.003*t);
      c.drawImage(shot.image,-220,-220);
      for(let i=0;i<4;i++){
        const at=13+i*14,age=t-at;
        if(age>=0&&age<25){
          if(prev<at)sfx('blast');
          c.save();c.translate(65*Math.cos(4*i),54*Math.sin(4*i));c.scale(.21,.21);
          fireball(c,age*2);c.restore();
        }
      }
      if(b>-15)shape(c,color,-270,15,0,b,270,-15,0,-b);
    }else{
      if(prev<shot.blast)sfx(ai?'switch':'blast');
      split(c,shot.image,b,color);
      if(ai){
        c.globalAlpha=1-ease(b/41);
        for(let i=0;i<3;i++)ring(c,0,0,28+b*(3+i),color,4);
        c.fillStyle=color;
        for(let j=0;j<26;j++)c.fillRect(-120+210*Math.sin(j*7),j*10-121,56,2);
      }else if(b<56)fireball(c,b);
    }
    shot.last=t;c.restore();
    if(line&&b<24)caption={shot,t,b,zoom};
  }
  if(caption){
    const {shot,t,b,zoom}=caption;
    // Keep the portrait between the radar and ability panels, above the weapon bar.
    const scale=k*(.49+.075*zoom);
    const x=(w-960*scale)/2+shot.side*.033*w*(1-zoom);
    c.save();c.translate(x,h-540*scale-78*k);c.scale(scale,scale);
    c.beginPath();c.rect(0,320,960,220);c.clip();
    lastSignal(c,shot,t,b);c.restore();
  }
}

// Cache one isolated hull for the break-up. Reuse the combat artists so
// armour, heading and the remaining flagship sections match the last hit.
function hull(shot){
  const {e,ai,page}=shot;
  const image=document.createElement('canvas');
  image.width=image.height=440;
  const ctx=image.getContext('2d'),live=s.ctx;
  ctx.translate(220,220);
  if(ai){ctx.scale(.85,.85);heirloom(ctx,page,s.frameCount);}
  else if(e.flagship)carrier(ctx,0,0,409,s.frameCount,e.wreck);
  else{
    const scale=235/Math.max(65,e.goody?135:e.rook?109:e.size||92);
    ctx.scale(scale,scale);
    const unit={...e,x:0,y:0,health:0,echoes:[],telegraph:false};
    if(e.goody)drawSquad(ctx,{chief:unit,start:s.frameCount-260,drones:[]},true);
    else{
      try{
        s.setCtx(ctx);
        if(e.type.includes('diamond'))drawDiamonds([unit]);
        else drawEnemies([unit]);
      }finally{s.setCtx(live);}
    }
  }
  return image;
}
function split(c,image,b,colour){
  const u=1-Math.exp(-b/32);
  c.save();c.globalAlpha=1-ease((b-15)/44);
  for(let i=0;i<9;i++){
    const a=i*tau/9,angle=a+tau/18,d=(113+37*(i%4))*u;
    c.save();c.translate(Math.cos(angle)*d,Math.sin(angle)*d+u*u*83);
    c.rotate((i%2?-1:1)*u*(1+i*.37));
    c.beginPath();c.moveTo(0,0);c.arc(0,0,235,a,a+tau/9);c.closePath();c.clip();
    c.drawImage(image,-220,-220);
    c.rotate(a);shape(c,colour,0,0,103,0,21,4);
    c.restore();
  }
  c.restore();
}
function lastSignal(c,shot,t,b){
  const {face,name,line}=shot;
  const ink=face.color;
  c.save();c.translate(0,(1-ease((t-7)/12))*202+ease((b-4)/19)*206);
  shape(c,'#05091bf5',0,385,960,352,960,540,0,540);
  shape(c,ink,0,381,960,348,960,353,0,386);
  c.save();c.beginPath();c.moveTo(0,343);c.lineTo(300,333);c.lineTo(221,540);c.lineTo(0,540);c.clip();
  c.translate(124,458);c.scale(.88,.88);portrait(c,face,t,'grief');c.restore();
  shape(c,ink,295,371,300,371,235,540,230,540);
  c.fillStyle=ink;c.textAlign='left';c.font='italic 900 24px sans-serif';
  c.fillText(name.toUpperCase(),316,414,619);
  c.fillStyle='#fff6dd';c.font='bold 36px sans-serif';c.fillText(line,300,475,630);
  for(let j=0;j<4;j++){
    c.fillStyle=ink+'47';c.fillRect(0,367+(t*6+j*43)%173,260,2);
  }
  c.restore();
}
