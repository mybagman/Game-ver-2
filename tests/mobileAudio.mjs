import assert from 'node:assert/strict';
import {beginTitle,unlock,toggleSound,waitingForAudio,testSound,soundButton} from '../sound.js';

const handlers={},contexts=[];
let timers=0,allowed=false,notes=0;
function node(){
  return {gain:{setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},
    frequency:{setValueAtTime(){},exponentialRampToValueAtTime(){}},
    connect(n){return n;},disconnect(){},start(){if(this.type==='sine')notes++;},stop(){}};
}
class MobileContext{
  constructor(){this.sampleRate=44100;this.state='interrupted';this.currentTime=0;contexts.push(this);}
  createBuffer(){return {getChannelData:()=>new Float32Array(44100)};}
  createBufferSource(){return node();}
  createGain(){return node();}
  createDynamicsCompressor(){return node();}
  createOscillator(){return node();}
  async resume(){if(!allowed)throw Error('Gesture needed');this.state='running';}
  async suspend(){this.state='suspended';}
  async close(){this.state='closed';}
}
globalThis.setInterval=()=>timers++;
const addEventListener=(key,fn)=>handlers[key]=fn;
globalThis.document={hidden:false,addEventListener};
globalThis.window={webkitAudioContext:MobileContext,addEventListener};
Object.defineProperty(globalThis,'navigator',{value:{maxTouchPoints:5,audioSession:{type:'auto'}}});
beginTitle();
assert.equal(contexts.length,0);
unlock();assert(waitingForAudio());
allowed=true;unlock();
const first=contexts[0];
assert.equal(navigator.audioSession.type,'playback');
assert.equal(first.state,'running');
first.state='interrupted';handlers.focus();assert.equal(first.state,'running');
document.hidden=true;handlers.visibilitychange();assert.equal(first.state,'suspended');
document.hidden=false;handlers.visibilitychange();assert.equal(first.state,'running');
toggleSound();first.state='interrupted';handlers.pageshow();unlock();
assert.equal(first.state,'interrupted');assert.equal(soundButton(),'Unmute sound');
toggleSound();assert.equal(first.state,'running');
testSound();assert.equal(first.state,'closed');assert.equal(notes,3);
assert.equal(contexts.length,2);assert.equal(timers,1);assert(!waitingForAudio());
console.log('PASS gesture retry, Safari interruption, background, mute, resume and audio restart');

// Mobile speech must be cancellable without taking over system audio.
const {readFileSync}=await import('node:fs');
const bytes=readFileSync(new URL('../voices.bin',import.meta.url));
const bank=JSON.parse(bytes.subarray(4,4+bytes.readUInt32LE(0)));
for(const line of ['We are entering a ship graveyard. Watch out for floating debris.','We’re entering an area of high solar winds.','We can take this clown!',
    'M seems to be the key to their survival. Take her down and we can defeat the rest.',
    'Cheetah! Cheetahhhhhh!','It’s not over yet!','What is this sorcery?',
    'It seems she can change the course of time.']){
  assert(bank[line]?.[1]>500,line);
}
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});
const {dialogue,toggleChannel,sfx}=await import('../sound.js');
const current=contexts.at(-1);
let started=0,stopped=0,nativeCalls=0;
globalThis.speechSynthesis={getVoices:()=>[],speak(){nativeCalls++;}};
globalThis.SpeechSynthesisUtterance=class{};
current.decodeAudioData=async data=>{assert(data.byteLength>500);return {duration:2};};
let gunshots=0;
current.createBufferSource=()=>({...node(),start(){if(this.buffer?.duration)started++;else if(this.buffer)gunshots++;},stop(){if(this.buffer?.duration)stopped++;}});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
await flush();
dialogue('H','Who invades my fortress!');
await flush();assert.equal(started,1);assert.equal(nativeCalls,0);
sfx('shot');assert.equal(gunshots,1);
toggleChannel('voices');assert.equal(stopped,1);
toggleChannel('voices');dialogue('H','I’ll undo the thread of fate!');
toggleChannel('voices');await flush();assert.equal(started,1);
current.state='interrupted';current.onstatechange();assert.equal(current.state,'running');
const crew=readFileSync(new URL('../kharn.mp3',import.meta.url));
globalThis.fetch=async url=>{
  assert(url.pathname.endsWith('/kharn.mp3'));
  return {ok:true,arrayBuffer:async()=>crew.buffer.slice(crew.byteOffset,crew.byteOffset+crew.byteLength)};
};
toggleChannel('voices');dialogue('Kharn','This is for, my crew!');
await flush();assert.equal(started,2);assert.equal(nativeCalls,0);
console.log('PASS mobile voice bank, concurrent effects, cancellation and audio route recovery');
