// Mock Web Audio to check which clip starts, including asynchronous decode.
import * as audio from '../sound.js';
import assert from 'node:assert/strict';
let playing;
const node=()=>({
  gain:{setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}},
  connect(x){return x;},disconnect(){},start(){playing=this;},
  stop(){if(playing===this)playing=null;}
});
globalThis.window={AudioContext:class{
  state='running';currentTime=1;sampleRate=48000;
  createGain=node;createDynamicsCompressor=node;createBufferSource=node;
  createBuffer(){return {getChannelData:()=>[]};}
  async decodeAudioData(name){return {name,duration:100};}
}};
globalThis.document={addEventListener(){}};
globalThis.setInterval=()=>{};
globalThis.fetch=async url=>({ok:true,arrayBuffer:()=>url.pathname.split('/').pop()});
const settle=()=>new Promise(resolve=>setImmediate(resolve));
audio.beginTitle();await settle();
assert.equal(playing.buffer.name,'rain-circuit.mp3');
audio.beginPrologue();audio.endPrologue();
audio.scene('battle',4);await settle();
assert.equal(playing.buffer.name,'afterburn.mp3');
audio.scene('boss',4);await settle();
assert.equal(playing.buffer.name,'unrelenting.mp3');
assert(playing.loop&&playing.loopStart===8&&playing.loopEnd===88);
audio.scene('travel');await settle();
assert(playing.loop&&playing.buffer.name==='rain-circuit.mp3');
assert.equal(audio.trackName(),'RAIN CIRCUIT');
audio.toggleChannel('music');assert(!playing);
audio.toggleChannel('music');assert.equal(playing.buffer.name,'rain-circuit.mp3');
audio.nextTrack();await settle();assert.equal(playing.buffer.name,'afterburn.mp3');
audio.scene('battle',5);audio.scene('boss',5);await settle();
assert.equal(playing.buffer.name,'ascent.mp3');
console.log('Menu, Lang, intermission, music toggle, next track and next boss passed');
