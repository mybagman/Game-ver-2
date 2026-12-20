// Run with node tests/sound.mjs. Inspect Web Audio events without an audio device.
import assert from 'node:assert/strict';
import * as audio from '../sound.js';
import * as s from '../state.js';
import {updateGoldStar} from '../goldstar.js';
import {spawnPowerUp,createExplosion} from '../utils.js';

let schedule,clock;
const events=[];
function finite(...args){assert(args.every(Number.isFinite));}
function node(){
  return {
    gain:{setValueAtTime:finite,linearRampToValueAtTime:finite,exponentialRampToValueAtTime:finite,setTargetAtTime:finite},
    frequency:{setValueAtTime:finite,exponentialRampToValueAtTime:finite},
    connect(next){return next;},
    start(t){finite(t);events.push(this.type||'noise');},
    stop(t){finite(t);}
  };
}
globalThis.document={hidden:false,getElementById:()=>null,addEventListener(){}};
globalThis.setInterval=f=>schedule=f;
globalThis.window={AudioContext:class {
  constructor(){clock=this;this.currentTime=0;this.state='running';this.sampleRate=44100;}
  createBuffer(){return {getChannelData:()=>new Float32Array(44100)};}
  createOscillator(){return node();}
  createBufferSource(){return node();}
  createGain(){return node();}
  createDynamicsCompressor(){return node();}
}};
audio.unlock();
assert.equal(events.length,0);
s.setCanvas({width:800,height:600});
s.goldStar.x=230;s.goldStar.y=230;
spawnPowerUp(230,230,'salvage');
for(let i=0;i<=s.GOLD_STAR_PICKUP_FRAMES;i++)updateGoldStar();
assert(events.includes('sine') && !events.includes('noise'));
events.length=0;
createExplosion(230,230);
assert(events.includes('noise'));
audio.engine(true);
const start=events.length;
for(let i=0;i<100;i++)audio.engine(true);
assert.equal(events.length,start);
audio.engine(true,true);assert(events.length>start);
for(let i=0;i<4000;i++){
  clock.currentTime+=.025;
  schedule();
  if(i===2100)assert(audio.soundLabel().includes('BLACKOUT SIGNAL'));
}
assert(audio.soundLabel().includes('FATE ENGINE'));
audio.nextTrack();assert(audio.soundLabel().includes('SKY BREAKER'));
const fourth=events.length;
for(let i=0;i<1840;i++){clock.currentTime+=.025;schedule();}
assert(events.length>fourth+1000);
assert(audio.soundLabel().includes('PACIFIC AFTERGLOW'));
const city=events.length;
for(let i=0;i<2890;i++){clock.currentTime+=.025;schedule();}
assert(events.length>city+1000);
assert(audio.soundLabel().includes('AFTERBURN'));
audio.nextTrack();assert(audio.soundLabel().includes('BLACKOUT SIGNAL'));
audio.toggleSound();
const count=events.length;
clock.currentTime+=1;schedule();audio.sfx('shot');
assert.equal(events.length,count);
audio.toggleSound();schedule();assert(events.length>count);
console.log('PASS pickup versus explosion, thrust, playlist, track skip and mute');

// Simulate an autoplay block, user input, all spoken cues and the gameplay handoff.
const intro=await import('../openingCinematic.js');
const {setupInputHandlers}=await import('../input.js');
const handlers={};
window.addEventListener=(name,fn)=>handlers[name]=fn;
globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
const spoken=[];
globalThis.speechSynthesis={getVoices:()=>[],speak:msg=>spoken.push(msg.text),cancel(){}};
const ctx=new Proxy(()=>ctx,{get:(_,key)=>key===Symbol.toPrimitive?()=>1:ctx});
const frame=()=>intro.renderOpeningCinematic(ctx,960,540);
s.cinematic.openingPlayed=false;s.cinematic.playing=true;
clock.state='suspended';
let allowed=false;
clock.resume=async()=>{if(allowed)clock.state='running';};
intro.startOpeningCinematic();setupInputHandlers();
assert(audio.soundLabel().includes('NEON DAWN'));
clock.state='running';
const musicStart=events.length;
for(let i=0;i<560;i++){clock.currentTime+=.025;schedule();}
assert(events.length>musicStart+100);
assert(audio.soundLabel().includes('NEON DAWN'));
clock.state='suspended';
frame();assert.equal(intro.openingCinematicState.sceneFrame,0);
allowed=true;handlers.keydown({key:'Enter',preventDefault(){}});
assert(!intro.isOpeningCinematicComplete());
assert(audio.soundLabel().includes('ASHES OF EARTH'));
let frames=0;
while(!intro.isOpeningCinematicComplete() && frames++<2700){
  clock.currentTime+=1/60;schedule();frame();
}
assert.equal(frames,2400);
assert.equal(spoken.length,6);
assert(spoken[0].includes('Dock Nine'));assert(spoken[2].includes('Glitch'));
assert(spoken[4].includes('ring'));assert.equal(spoken[5],'This is for you.');
assert(audio.soundLabel().includes('AFTERBURN'));
intro.startOpeningCinematic();intro.titleKey('enter');handlers.keydown({key:'Escape',preventDefault(){}});
assert.equal(frame(),false);assert(audio.soundLabel().includes('AFTERBURN'));
console.log('PASS autoplay gate, first key, six dialogue cues, prologue score, skip and combat soundtrack');
