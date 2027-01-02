// Mock Web Audio to check which clip starts, including asynchronous decode.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const preferences=new Map();
globalThis.localStorage={getItem:k=>preferences.get(k),setItem:(k,v)=>preferences.set(k,v)};
// Deterministic shuffle. The next rotation would start with the last song
// of the first one if the boundary guard were removed.
const random=Math.random;
Math.random=()=>0;
const audio=await import('../sound.js');
Math.random=()=>.999;
const tracks=['afterburn','redline-orbit','pacific-afterglow','blackout-signal',
  'fate-engine','sky-breaker','low-tide-at-dock-nine','quiet-orbit','midnight-vector',
  'hearts-in-overdrive','ashes-of-the-ronin','echoes-of-home','neon-siam',
  'fatal-attraction','the-last-contender'].map(name=>name+'.mp3');
const cache=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
for(const file of tracks)assert(cache.includes("'./"+file+"'"),file+' must be cached');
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
const fetched=[],unavailable=new Set();
globalThis.fetch=async url=>{
  const name=url.pathname.split('/').pop();
  fetched.push(name);
  if(name==='radio.bin')return {ok:true,arrayBuffer:()=>radio.buffer.slice(radio.byteOffset,radio.byteOffset+radio.length)};
  return {ok:!unavailable.has(name),arrayBuffer:()=>name};
};
const settle=()=>new Promise(resolve=>setImmediate(resolve));
assert.equal(audio.audioSettings().shuffle,true);
audio.beginTitle();await settle();
assert.equal(playing.buffer.name,'rain-circuit.mp3');
audio.beginPrologue();audio.endPrologue();
audio.scene('battle',4);await settle();
const first=playing.buffer.name;
assert.equal(first,'redline-orbit.mp3');
assert.deepEqual(fetched.filter(f=>tracks.includes(f)),tracks.slice(1,3));
audio.scene('boss',4);await settle();
assert.equal(playing.buffer.name,'unrelenting.mp3');
assert(playing.loop&&playing.loopStart===8&&playing.loopEnd===88);
audio.scene('travel');await settle();
assert(playing.loop&&playing.buffer.name==='rain-circuit.mp3');
assert.equal(audio.trackName(),'RAIN CIRCUIT');
audio.toggleChannel('music');assert(!playing);
audio.toggleChannel('music');assert.equal(playing.buffer.name,'rain-circuit.mp3');
audio.nextTrack();await settle();assert.equal(playing.buffer.name,first);
audio.scene('battle',5);audio.scene('boss',5);await settle();
assert.equal(playing.buffer.name,'lunar-redline.mp3');assert(playing.loop&&playing.loopStart===14.75&&playing.loopEnd===91.89258);
audio.scene('battle',6);audio.scene('boss');await settle();
assert.equal(playing.buffer.name,'last-light-squadron.mp3');assert(playing.loop&&playing.loopStart===8);
audio.scene('battle',7);audio.scene('boss');await settle();
assert.equal(playing.buffer.name,'ascent.mp3');
audio.scene('battle',5);await settle();
assert.equal(playing.buffer.name,first);
let previous;
for(let pass=0;pass<3;pass++){
  const order=[];
  for(let i=0;i<tracks.length;i++){
    const name=playing.buffer.name;
    assert.notEqual(name,previous,'no back-to-back repeats');
    assert.equal(audio.trackName(),name.slice(0,-4).replaceAll('-',' ').toUpperCase());
    order.push(previous=name);
    if(i%2)audio.nextTrack();
    else playing.onended();
    await settle();
  }
  assert.deepEqual(order.slice().sort(),tracks.slice().sort());
  if(pass===0)Math.random=random;
}
audio.scene('defeat');await settle();
assert.equal(playing.buffer.name,'second-wind.mp3');
audio.scene('dock');await settle();
assert(tracks.includes(playing.buffer.name));
audio.beginTitle();await settle();
audio.toggleShuffle();
assert(!audio.audioSettings().shuffle);
assert.equal(playing.buffer.name,'rain-circuit.mp3');
const ordered=await import('../sound.js?reload');
assert(!ordered.audioSettings().shuffle,'choice survives reload');
ordered.beginTitle();await settle();
ordered.endPrologue();ordered.scene('battle',0);await settle();
for(const file of [...tracks,tracks[0]]){
  assert.equal(playing.buffer.name,file);
  ordered.nextTrack();await settle();
}
// Pause and resume keep the same song. A missing file cannot stall advance.
ordered.pauseScore(true);assert(!playing);
ordered.pauseScore(false);assert.equal(playing.buffer.name,tracks[1]);
unavailable.add(tracks[3]);
ordered.nextTrack();await settle();
ordered.nextTrack();await settle();
assert.equal(playing.buffer.name,tracks[4]);
ordered.beginTitle();await settle();
ordered.toggleShuffle();
assert.equal((await import('../sound.js?enabled')).audioSettings().shuffle,true);
for(const file of tracks)unavailable.add(file);
const offline=await import('../sound.js?offline');
offline.beginTitle();await settle();
const start=fetched.length;
offline.endPrologue();offline.scene('battle',1);await settle();
assert.equal(fetched.slice(start).filter(name=>tracks.includes(name)).length,tracks.length);
assert(!playing,'no recording when all songs fail');
unavailable.clear();offline.nextTrack();await settle();
assert(tracks.includes(playing.buffer.name));
// Play a real byte range from each stage through the late voice bank.
const radio=readFileSync(new URL('../radio.bin',import.meta.url));
const dataStart=4+radio.readUInt32LE(0);
const clips=JSON.parse(radio.subarray(4,dataStart));
assert(Object.keys(clips).length>=51);
let cursor=0;
for(const [start,length] of Object.values(clips)){
  assert.equal(cursor,start);cursor+=length;
  assert.equal(radio.toString('ascii',dataStart+start,dataStart+start+3),'ID3');
}
assert.equal(cursor+dataStart,radio.length);
for(const [actor,line] of [['Lang','I am unrelenting.'],['Owen','Raise the roof battery! Launch missiles!'],['Goliath','Armour, move up! Fighters, cover the wreck!']]){
  const [offset,length]=clips[line];
  audio.dialogue(actor,line,true);await settle();
  assert.deepEqual(Buffer.from(playing.buffer.name),radio.subarray(dataStart+offset,dataStart+offset+length));
}
assert.equal(fetched.filter(name=>name==='radio.bin').length,1);
audio.toggleChannel('voices');assert(!playing);
audio.dialogue('Lang','I am unrelenting.',true);await settle();assert(!playing);
console.log('Shuffle, two-song preload, ordered playback, menu, bosses, intermission, defeat and offline recovery passed');
