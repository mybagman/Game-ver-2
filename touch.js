import {canActivateVoltron,activateVoltron} from './voltron.js';
import {actionLabel,canOvercharge} from './classActions.js';
import {orderName,orders,recallReady} from './glitch.js';
import {jumpStars} from './king.js';
import {active} from './progression.js';
import * as s from './state.js';
import {soundButton,testSound,unlock, nextTrack, toggleSound, engine} from './sound.js';

export const touch={enabled:false,paused:false,move:null,size:1,opacity:.72,haptic:true};
const held=new Map();
let playButtons=[],root, panel, lastTap=-Infinity, down, up, mode='', hp;
const el=id=>document.getElementById(id);
function bounds(){
  const v=window.visualViewport;
  return {w:v?.width||innerWidth,h:v?.height||innerHeight,x:v?.offsetLeft||0,y:v?.offsetTop||0};
}
function fit(){
  const {w,h,x,y}=bounds(),style=el('screen').style;
  for(const [key,value] of Object.entries({width:w,height:h,left:x,top:y}))
    style.setProperty(key,value+'px');
  style.setProperty('--unit',Math.min(w,h)/100+'px');
  document.body.classList.toggle('portrait',h>w);
  style.setProperty('--arena',Math.min(h*.69,w/1.34)+'px');
}
function full(){
  return !!(document.fullscreenElement||document.webkitFullscreenElement);
}
function installed(){
  return navigator.standalone||window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)').matches;
}
function supported(){
  const d=document,html=d.documentElement;
  if(html?.requestFullscreen)return d.fullscreenEnabled!==false;
  return !!html?.webkitRequestFullscreen&&d.webkitFullscreenEnabled!==false;
}
function displayState(){
  fit();
  const active=full(),available=supported()&&!installed();
  for(const id of ['wide','expand']){
    const btn=el(id);
    btn.hidden=!available||active&&id!=='wide';
    btn.textContent=active?'Exit fullscreen':'Fullscreen';
  }
  el('fitHelp').hidden=available||!!installed();
}
async function landscape(){
  try{await window.screen?.orientation?.lock?.('landscape');}catch{/* Manual rotation is still available. */}
}
export async function enterFullscreen(){
  if(!touch.enabled||full()||installed()||!supported())return;
  const html=document.documentElement;
  try{
    // Run directly in the tap handler before the browser expires user activation.
    if(html.requestFullscreen)await html.requestFullscreen({navigationUI:'hide'});
    else await html.webkitRequestFullscreen();
    if(full())await landscape();
  }catch{
    el('fitHelp').hidden=false;
  }finally{fit();}
}
function setupDisplay(){
  el('wide').onclick=async()=>{
    if(!full())return enterFullscreen();
    try{await (document.exitFullscreen||document.webkitExitFullscreen).call(document);}catch{fit();}
  };
  el('expand').onclick=enterFullscreen;
  for(const name of ['fullscreenchange','webkitfullscreenchange'])
    document.addEventListener(name,()=>{stop();displayState();});
  window.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('resize',fit);
  window.visualViewport?.addEventListener('scroll',fit);
  displayState();
}
export function viewport(){
  if(!touch.enabled)return [innerWidth,innerHeight];
  // Keep the arena and collision geometry stable when browser bars appear.
  const {w,h}=bounds();
  const ratio=w<h?w/Math.min(h*.69,w/1.34):w/h;
  const width=Math.max(1000,Math.round(440*ratio));
  return [width,Math.round(width/ratio)];
}
export function aim(limit=Infinity){
  const limit2=limit*limit;
  if(s.waveTransition)return null;
  const focus=s.lunarFocus();
  if(focus&&Math.hypot(focus.x-s.player.x,focus.y-s.player.y)<=limit){
    const x=focus.x-s.player.x,y=focus.y-s.player.y;
    // Lead the orbit, leaving dodges and sharp turns for the pilot to handle.
    const speed=s.run.kit?.id===1?18:10+2*s.run.velocity;
    const lead=Math.min(28,Math.hypot(x,y)/speed);
    return {x:x+Math.max(-6,Math.min(6,focus.orbitX||0))*lead,
      y:y+Math.max(-6,Math.min(6,focus.orbitY||0))*lead,distance:Math.hypot(x,y)};
  }
  const visible=e=>e.x>=0&&e.x<=s.canvas.width&&e.y>=0&&e.y<=s.canvas.height;
  let enemyOnScreen=false;
  const protectedShips=new Set(s.enemies.filter(e=>e.shieldActive&&e.ward&&e.health>0).map(e=>e.ward));
  let best=null,dist=Infinity;
  for(const group of [s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships]){
    for(const e of group){
      if(s.run.yard){
        if(!visible(e))continue;
        if(e.health>0&&!e.flyby)enemyOnScreen=true;
      }
      // Spectacles can be shot through its own moving shield. Only redirect
      // fire away from the protected pilot, never from the projector itself.
      const pair=s.run.pair;
      if(e===pair?.pilot&&e.barrier>0&&pair.ai.health>0&&!pair.ai.guard&&s.enemies.includes(pair.ai))continue;
      // Keep tracking solo Spectacles through its brief awakening immunity.
      const soloSpectacles=pair?.page.id===1&&e===pair.ai&&pair.pilot.health<=0;
      // A renewable escort should not consume every auto-fire lock.
      if(e.sawDrone&&pair?.pilot.turret&&pair.pilot.health>0)continue;
      if(e===pair?.ai&&pair.pilot.turret&&pair.pilot.health>0&&s.enemies.includes(pair.pilot))continue;
      if(e.turret&&pair?.servos?.some(u=>u.health>0))continue;
      if(e.health<=0||e.collecting||protectedShips.has(e)||(e.guard&&!soloSpectacles)||e.shift||s.protectedLang(e)||e.type==='diamond'&&!e.vulnerable)continue;
      if(e.cores?.length){
        for(const core of e.cores){
          const x=core.x-s.player.x,y=core.y-s.player.y,d=x*x+y*y;
          if(d<=limit2&&d<dist){best={x,y};dist=d;}
        }
        continue;
      }
      if(e.partType==='core'&&e.parts.some(part=>part.health>0))continue;
      let x=e.x-s.player.x,y=e.y-s.player.y;
      const d=x*x+y*y;
      if(d>limit2||e.emplacement&&!visible(e))continue;
      if((s.run.belt||s.run.moon)&&e.escort&&e.broken){
        const lead=Math.min(16,Math.sqrt(d)/(s.run.kit?.id===1?18:10+2*s.run.velocity));
        x+=(e.flockX||0)*lead;y+=(e.flockY||0)*lead;
      }
      if((e.raider||e.moonUnit||e.nightUnit)&&e.flightX!=null){
        const lead=Math.min(24,Math.sqrt(d)/(s.run.kit?.id===1?18:10+2*s.run.velocity));
        x+=lead*Math.max(-5,Math.min(5,e.flightX));
        y+=lead*Math.max(-5,Math.min(5,e.flightY));
      }
      if(e.servo&&!e.arm){
        // Lead the rotating wrist through the slow field.
        const a=pair.clock*.012+e.side*Math.PI/2+.012*(Math.sqrt(d)/10+6);
        x=pair.pilot.x+130*Math.cos(a)-s.player.x;
        y=pair.pilot.y+130*Math.sin(a)-s.player.y;
      }
      // Break off to handle a close fighter, but don't let a stream of
      // distant replacements pull every shot off Jackie and the cruisers.
      const priority=e.ordnance&&s.run.night?.point?d*.26:(e.carrierGroup&&!e.boss||e.deployed&&e.moonUnit)&&d>150**2?d*3:d;
      if(priority<dist){best={x,y,distance:Math.sqrt(d)};dist=priority;}
    }
  }
  // Steering near a beacon lets auto-fire cut off that route.
  const stars=jumpStars();
  if(stars)for(const star of stars){
    if(!star.health)continue;
    const x=star.x-s.player.x,y=star.y-s.player.y,d=x*x+y*y;
    if(d<=limit2&&d<dist){best={x,y};dist=d;}
  }
  // Never leave a visible enemy to shoot scrap. In a lull, give
  // approaching hazards first priority, then clear the nearest wreck.
  const yard=s.run.yard;
  if(yard&&!best&&!enemyOnScreen){
    let soonest=Infinity;
    for(const b of [...yard.scrap,...(yard.gate?.plates||[])]){
      if(!(b.hp>0)||!visible(b))continue;
      const x=b.x-s.player.x,y=b.y-s.player.y,dx=b.dx??0,dy=b.dy??6;
      const time=-(x*dx+y*dy)/(dx*dx+dy*dy||1);
      const radius=b.r??b.width/2;
      const threat=time>=0&&Math.hypot(x+dx*time,y+dy*time)<=radius+19;
      const eta=threat?time:Infinity,d=Math.hypot(x,y);
      if(d>limit||eta>soonest||eta===soonest&&d>=dist)continue;
      const lead=Math.min(eta,d/(10+Math.hypot(dx,dy)));
      soonest=eta;dist=d;best={x:x+dx*lead,y:y+dy*lead,distance:d};
    }
  }
  return best;
}
function buzz(ms){if(touch.haptic)navigator.vibrate?.(ms);}
function stop(){
  for(const h of held.values())if(h.stick)h.button.classList.toggle('dragging',false);
  held.clear();touch.move=null;lastTap=-Infinity;
  for(const k in s.keys)s.keys[k]=false;
  Object.assign(s.player,{boosting:false,boostTimer:0,megaCannonCharging:false,megaCannonChargeTime:0});
  root.querySelectorAll('i').forEach(n=>n.style.transform='');
}
function pause(on){
  stop();touch.paused=on;panel.hidden=!on;
  if(on)el('sound').textContent=soundButton();
  if(on)engine(false);
}
function settings(){
  root.style.setProperty('--stick','calc(var(--unit) * '+(touch.size*29)+')');
  root.style.setProperty('--alpha',touch.opacity);
  el('rumble').textContent='Haptics '+(touch.haptic?'ON':'OFF');
  try{const {haptic,size,opacity}=touch;localStorage.setItem('soul-controls',JSON.stringify({haptic,size,opacity}));}catch{}
}
function drag(e){
  const h=held.get(e.pointerId);
  if(!h?.stick)return;
  // Keep the neutral point within one short stroke of the thumb, even
  // when the finger slides past the original ring.
  const x=e.clientX-h.x,y=e.clientY-h.y,d=Math.hypot(x,y);
  const range=Math.min(34,h.r*.62),dead=3,k=Math.min(1,range/(d||1));
  h.x+=x*(1-k);h.y+=y*(1-k);
  h.button.style.setProperty('--dx',(h.x-h.cx)+'px');
  h.button.style.setProperty('--dy',(h.y-h.cy)+'px');
  h.node.style.transform='translate('+x*k+'px,'+y*k+'px)';
  const speed=Math.min(1,(d-dead)/(range-dead));
  touch.move=d>dead?{x:x/d,y:y/d,speed}:null;
  if(h.dash&&touch.move){down('e');up('e');h.dash=false;}
}
function press(e,button){
  const b=button||e.target.closest('[data-action]');
  if(!b||touch.paused)return;
  if(!button){e.preventDefault();e.stopPropagation();}
  unlock();
  const key=b.dataset.action;
  if(key==='pause'){pause(true);return;}
  if([...held.values()].some(h=>h.key===key))return;
  if(!button)b.setPointerCapture?.(e.pointerId);
  const h={key};held.set(e.pointerId,h);
  if(key==='move'){
    const r=b.getBoundingClientRect(),now=performance.now();
    const cx=r.left+r.width/2,cy=r.top+r.height/2;
    const outside=Math.hypot(e.clientX-cx,e.clientY-cy)>r.width/2;
    Object.assign(h,{stick:key,button:b,node:b.querySelector('i'),cx,cy,
      x:outside?e.clientX:cx,y:outside?e.clientY:cy,r:r.width/2,
      dash:now-lastTap<300,start:now,px:e.clientX,py:e.clientY});
    b.classList.toggle('dragging',true);
    lastTap=-Infinity;
    drag(e);return;
  }
  buzz(12);
  down(key);up(key);
}
function release(e){
  const h=held.get(e.pointerId);if(!h)return;
  held.delete(e.pointerId);
  if(h.stick){
    h.button.classList.toggle('dragging',false);
    if((e.type==='pointerup'||e.type==='touchend')&&performance.now()-h.start<200&&Math.hypot(e.clientX-h.px,e.clientY-h.py)<9)lastTap=performance.now();
    touch[h.stick]=null;h.node.style.transform='';

  }
}
export function installTouch(pressKey,releaseKey){
  if(!navigator.maxTouchPoints&&!globalThis.matchMedia?.('(pointer: coarse)').matches)return;
  down=pressKey;up=releaseKey;touch.enabled=true;
  document.body.classList.add('mobile');
  root=el('controls');panel=el('settings');
  playButtons=Array.from(root.querySelectorAll('.play button'));
  try{
    const saved=JSON.parse(localStorage.getItem('soul-controls'));
    if(saved){touch.haptic=!!saved.haptic;
      touch.size=Math.max(.8,Math.min(1.2,+saved.size||1));
      touch.opacity=Math.max(.35,Math.min(1,+saved.opacity||.72));}
  }catch{}
  for(const key of ['size','opacity']){
    el(key).value=touch[key];
    el(key).oninput=e=>{touch[key]=+e.target.value;settings();};
  }
  el('rumble').onclick=()=>{touch.haptic=!touch.haptic;settings();buzz(18);};
  setupDisplay();
  function refreshAudio(){
    el('sound').textContent=soundButton();
    setTimeout(()=>{el('sound').textContent=soundButton();},350);
  }
  el('sound').onclick=()=>{
    if(el('sound').textContent==='Enable sound')unlock();
    else toggleSound();
    refreshAudio();
  };
  el('testSound').onclick=()=>{testSound();refreshAudio();};
  el('track').onclick=nextTrack;
  el('resume').onclick=()=>{unlock();pause(false);};
  el('config').onclick=()=>pause(true);
  settings();
  // Give each finger its own control for its full lifetime. A second
  // finger may start on Glitch even while the stick has slid over it.
  const nativeTouch='ontouchstart' in window;
  if(nativeTouch){
    function fingers(event){
      for(const point of event.changedTouches){
        const {clientX,clientY}=point;
        const e={type:event.type,pointerId:'finger'+point.identifier,clientX,clientY};
        if(event.type==='touchstart'){
          const target=document.elementFromPoint(clientX,clientY)||point.target;
          const button=target?.closest('[data-action]');
          if(!button||!root.contains(button))continue;
          press(e,button);
        }else if(!held.has(e.pointerId))continue;
        else if(event.type==='touchmove')drag(e);
        else release(e);
        if(event.cancelable)event.preventDefault();
      }
    }
    for(const type of ['touchstart','touchmove','touchend','touchcancel'])
      root.addEventListener(type,fingers,{passive:false});
  }
  // Ignore duplicate touch pointers, retaining mouse, pen and pointer-only phones.
  const pointer=fn=>e=>{if(!nativeTouch||e.pointerType!=='touch')fn(e);};
  root.addEventListener('pointerdown',pointer(press));
  root.addEventListener('pointermove',pointer(drag));
  for(const name of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(name,pointer(release));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!s.gameOver)pause(true);});
  window.addEventListener('blur',()=>{if(!s.gameOver)pause(true);});
}
// Map the arena to CSS pixels, including the shorter portrait canvas.
// Read all bounds before changing opacity so the buttons never move under a thumb.
export function playerVisibility(){
  const canvas=s.canvas,rect=canvas.getBoundingClientRect();
  const scale=rect.width/canvas.width||1;
  const zoom=Math.max(1.25,Math.min(2.1,36/(34*scale)));
  const x=rect.left+s.player.x*scale,y=rect.top+s.player.y*rect.height/canvas.height;
  const pad=(s.player.voltronMode?48:27*zoom)*scale;
  const overlap=playButtons.map(button=>{
    if(button.hidden)return false;
    const b=button.getBoundingClientRect();
    return x+pad>b.left&&x-pad<b.left+b.width&&y+pad>b.top&&y-pad<b.top+b.height;
  });
  playButtons.forEach((button,i)=>button.classList.toggle('over-ship',overlap[i]));
  return zoom;
}
function setHidden(id,value){
  const node=el(id);
  if(node.hidden!==value)node.hidden=value;
}
export function touchFrame(){
  if(!touch.enabled){
    const button=el('desktopFusion'),r=s.run;
    if(button){
      button.hidden=!r.fusion||!!(r.page||s.waveTransition||s.cinematic.playing||s.gameOver||r.loss||r.defeat||r.arrival||s.player.voltronMode);
      if(!button.hidden){
        button.onclick=activateVoltron;
        button.classList.toggle('ready',canActivateVoltron());
      }
    }
    return false;
  }
  if(touch.paused)return true;
  const r=s.run;
  setHidden('radioPad',!!(r.page||s.cinematic.playing||s.gameOver||r.transform||r.loss||r.defeat||r.arrival||!(r.radioUntil>s.frameCount)));
  setHidden('travelPad',r.page!=='travel'||r.travel.tick<96);
  const next=s.gameOver?'end':s.run.page||s.run.transform||r.loss||r.defeat||r.arrival||r.squad?.reveal||r.trio?.intro||r.flyby?.closeup?'off':s.cinematic.playing?
    (s.cinematic.openingPlayed?'off':s.cinematic.menuOpen?'menu':'intro'):'play';
  if(next!==mode){
    stop();mode=next;root.dataset.mode=mode;hp=s.player.health;
  }
  if(mode!=='play')return false;
  const p=s.player;
  if(hp>p.health)buzz(38);hp=p.health;
  setHidden('ultimate',!r.fusion||s.waveTransition||p.voltronMode);
  el('ultimate').classList.toggle('ready',!!r.fusion&&canActivateVoltron());
  setHidden('shop',!s.waveTransition);
  const action=el('specialAction'),specialText=actionLabel(r.kit,s.frameCount);
  setHidden('specialAction',!specialText||s.waveTransition);
  if(action.textContent!==specialText)action.textContent=specialText;
  action.disabled=r.kit?.id===1&&!canOvercharge(r.kit,s.frameCount);
  action.classList.toggle('ready',!!specialText&&!action.disabled);
  action.classList.toggle('cool',action.disabled&&!s.overcharging());
  setHidden('boost',!p.speedLevel&&s.run.night?.phase!=='skim');
  el('boost').classList.toggle('cool',p.boostCooldown>0||p.boostMeter<12||p.ramMode||p.dashing||p.voltronMode||s.waveTransition);
  setHidden('firestorm',!s.run.boosts?.[4]);
  const storm=el('firestorm'),disabled=!active(4);
  if(storm.disabled!==disabled)storm.disabled=disabled;
  storm.classList.toggle('cool',disabled);
  const guard=el('guard'),w=r.kit?.wingman;
  const sub=r.kit?.id===3;
  setHidden('swapDecoy',!sub||r.guard||s.waveTransition);
  const label=r.guard&&r.kit?.id===2&&!r.kit.rope?'NO ROPE':sub&&!r.guard?'RETURN':sub&&!(w?.cooldown>s.frameCount)?'DECOY':!r.kit?orderName():r.guard?(w?.cooldown>s.frameCount?
    Math.ceil((w.cooldown-s.frameCount)/60)+'s':orders[r.kit.id].name.toUpperCase()):'RECALL';
  el('mask').classList.toggle('ready',recallReady());
  if(guard.textContent!==label)guard.textContent=label;
  return false;
}
