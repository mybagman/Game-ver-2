import * as s from '../state.js';
import {dialogue,scene,sfx} from '../sound.js';
import {portrait} from '../story.js';
import {drawSquad,destroySquad} from '../goody.js';
import {drawEnemies,drawDiamonds} from './Enemies.js';
import {createExplosion} from '../utils.js';
import {scroll} from './scroll.js';
import {fireball} from './loss.js';
import {heirloom} from './heirlooms.js';
import {shape} from './ronin.js';
import {carrier,ring} from './armada.js';

const finalLines=[
  'Pawn… what’s my next move?', 'I can get way stronger.',
  'I did nothing of the sort!', 'Get my crew out of here.',
  'Look under the console.', 'He lost her at Dock Nine.',
  'That voice… you were there.', 'Remember us like this.',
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
export function beginDefeat(watched,bossClock){
  const fallen=watched.filter(e=>e.health<=0);
  if(!fallen.length)return false;
  // Never freeze the other combatant or replace the arena with a portrait.
  if(s.wave===0&&s.run.deployed&&fallen.every(e=>e.page?.id===0||e.type==='heirloom')){
    for(const e of fallen){
      e.shownDefeat=true;
      createExplosion(e.x,e.y,e.page?'#ff9e54':'#74ffff');
      if(e.page)dialogue(e.page.name.toUpperCase(),finalLines[0]);
    }
    return false;
  }
  if(fallen.includes(s.run.squad?.chief))destroySquad(s.run.squad);
  const queue=fallen.map(e=>{
    e.shownDefeat=true;
    const ai=e.type==='heirloom',page=e.page||s.run.chapter;
    const face=e.operator||e.lam?e:e.rook?{id:14,color:'#ff7849'}:e.goody?{id:-1,color:'#ffc052'}:page;
    const line=e.operator||e.lam?e.last:e.rook?'My king… I held the line.':e.goody?'I’ll have my revenge!':
      e.page?finalLines[page.id]:null;
    const name=e.page?page.name:e.pilot||'Hollow';
    return {e,ai,page,face,line,name,tick:0,blast:ai?14:line?79:29};
  });
  s.run.defeat={queue,clock:s.run.pair?.clock??bossClock};
  scene('impact');
  return true;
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
export function defeatFrame(c,w,h){
  const event=s.run.defeat,shot=event.queue[0];
  const {e,face,ai,line}=shot,t=shot.tick++,b=t-shot.blast;
  if(t===0){shot.image=hull(shot);sfx('hit');}
  if(line&&t===11)dialogue(shot.name.toUpperCase(),line);
  if(b===-17)sfx('rupture');
  if(ai&&b===0)sfx('switch');
  const focus=ease(t/(ai?11:22)),fade=ease((b-30)/31);
  // The electrical storm ends on the killing blow. The relay remains
  // visible behind both partners, regardless of who falls first.
  scroll(c,w,h,s.wave,s.frameCount-(s.run.scrollStart??0),s.run.progress||0,0,event.clock,s.run.trio&&!s.run.trio.returned&&!s.run.trio.done?s.run.trio.tick:0);
  c.save();c.fillStyle='rgba(3,6,21,'+(.28+.49*focus-.5*fade)+')';c.fillRect(0,0,w,h);
  const k=Math.min(w/960,h/540);
  const x=e.x+(w/2-e.x)*focus,y=e.y+(h*(line ? .36 : .5)-e.y)*focus;
  const shake=b<0?0:9*(1-ease(b/21));
  c.translate(x+shake*k*Math.cos(t*12),y+shake*k*Math.sin(t*7));
  c.scale(k*(.32+.68*focus),k*(.32+.68*focus));
  if(b<0){
    c.rotate(.07*Math.sin(t*.13)+.003*t);
    c.drawImage(shot.image,-220,-220);
    for(let i=0;i<4;i++){
      const age=t-13-i*14;
      if(age>=0&&age<25){
        if(age===0)sfx('blast');
        c.save();c.translate(65*Math.cos(4*i),54*Math.sin(4*i));c.scale(.21,.21);
        fireball(c,age*2);c.restore();
      }
    }
    if(b>-15)shape(c,face.color,-610,26,0,b,610,-26,0,-b);
  }else{
    split(c,shot.image,b,face.color);
    if(ai){
      c.globalAlpha=1-ease(b/41);
      for(let i=0;i<3;i++)ring(c,0,0,28+b*(3+i),face.color,4);
      for(let j=0;j<26;j++)c.fillRect(-120+210*Math.sin(j*7),j*10-121,56,2);
    }else if(b<56)fireball(c,b);
  }
  c.restore();
  if(line&&b<24){
    c.save();c.translate(w/2,h/2);c.scale(k,k);c.translate(-480,-270);
    lastSignal(c,shot,t,b);c.restore();
  }
  if(b>=(ai?43:61)){
    event.queue.shift();
    if(!event.queue.length){
      s.run.defeat=null;
      scene(s.run.deployed?'boss':'battle');
    }
  }
}
