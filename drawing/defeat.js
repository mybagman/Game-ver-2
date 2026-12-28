import * as s from '../state.js';
import {dialogue,sfx} from '../sound.js';
import {drawSquad,destroySquad} from '../goody.js';
import {drawEnemies,drawDiamonds} from './Enemies.js';
import {createExplosion} from '../utils.js';
import {heirloom} from './heirlooms.js';
import {shape} from './ronin.js';
import {carrier} from './armada.js';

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
export function beginDefeat(watched){
  const r=s.run;
  for(const e of watched){
    if(!(e.health<=0)||e.shownDefeat)continue;
    e.shownDefeat=true;
    if(e===r.squad?.chief)destroySquad(r.squad);
    const ai=e.type==='heirloom',page=e.page||r.chapter;
    const line=e.operator||e.lam?e.last:e.rook?'My king… I held the line.':e.goody?'I’ll have my revenge!':
      e.page?finalLines[page.id]:null;
    if(line){
      const name=e.page?page.name:e.goody?'GOODY':e.pilot||'Hollow';
      r.radio=name+'   /   '+line;r.radioUntil=s.frameCount+125;
      dialogue(name.toUpperCase(),line);
    }
    const color=ai?'#74ffff':e.color||page?.color||'#ff9e54';
    createExplosion(e.x,e.y,color);sfx(ai?'switch':'rupture');
    const effects=r.breakups??=[];
    if(effects.length>=4)effects.shift();
    effects.push({x:e.x,y:e.y,start:s.frameCount,color,image:hull({e,ai,page}),
      scale:ai?.24:e.flagship?.85:Math.min(.6,(e.size||80)/235)});
  }
  if(r.deployed&&!r.clearAt&&!s.enemies.some(e=>e.health>0)&&!s.diamonds.some(e=>e.health>0)&&
     !s.tanks.length&&!s.walkers.length&&!s.mechs.length&&!s.tunnels.length){
    // Keep steering during the final breakup, free of the last volley.
    s.clearLightning();
    r.clearAt=s.frameCount+76;
    s.player.invulnerable=true;
    s.player.invulnerableTimer=Math.max(80,s.player.invulnerableTimer);
  }
}

export function drawBreakups(c){
  const fx=s.run.breakups;
  if(!fx?.length)return;
  for(let i=fx.length-1;i>=0;i--){
    const b=fx[i],age=s.frameCount-b.start;
    if(age>=59){fx.splice(i,1);continue;}
    c.save();c.translate(b.x,b.y);c.scale(b.scale,b.scale);
    split(c,b.image,age,b.color);c.restore();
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
