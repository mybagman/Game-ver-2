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
