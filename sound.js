// "Afterburn" — original 32-bar arcade rock score, 156 BPM. Local fallback if the playlist cannot load.
let ac, master, band, effects, noise;
let beat = 0, next = 0, mode = "intro", muted = false;
const last = new Map();
const step = 60 / 156 / 4;
const hz = n => 440 * 2 ** ((n - 69) / 12);
const roots = [40,36,38,35,40,43,36,38,40,36,38,35,33,36,38,35,
  36,38,40,43,36,38,35,35,40,36,38,35,33,36,38,35];
// [sixteenth, pitch, sustain]. The second chorus adds a harmony.
const riffs = [
  [[0,76,3],[3,71,1],[4,74,2],[7,76,2],[10,79,2],[12,78,2],[14,74,2]],
  [[0,76,5],[6,72,2],[8,67,2],[10,71,2],[12,72,3]],
  [[0,69,2],[2,74,2],[5,78,2],[7,81,4],[12,79,2],[14,78,2]],
  [[0,75,4],[5,71,2],[8,66,2],[10,71,2],[13,75,2]],
  [[0,83,5],[6,81,1],[7,79,3],[10,76,2],[12,79,3]],
  [[0,74,3],[4,71,2],[6,74,2],[8,79,5],[14,78,2]],
  [[0,76,3],[4,79,3],[7,84,3],[10,83,2],[12,79,3]],
  [[0,81,5],[6,78,2],[8,74,3],[11,78,1],[12,76,2],[14,74,2]],
  [[0,72,6],[7,76,3],[10,79,5]], [[0,74,6],[7,78,3],[10,81,5]],
  [[0,83,7],[8,79,4],[12,76,3]], [[0,79,4],[4,74,3],[8,71,7]],
  [[0,69,3],[3,72,2],[6,76,3],[10,81,5]], [[0,79,4],[4,76,3],[8,72,3],[12,76,3]],
  [[0,78,5],[6,81,3],[10,86,4]], [[0,83,3],[4,78,3],[8,75,3],[12,71,1],[14,75,2]]
];
const order = [0,1,2,3,4,5,6,7,0,1,2,3,12,13,14,15,8,9,10,11,8,9,3,15,0,1,2,3,12,6,14,15];
function voice(bus, shape, start, end, time, duration, level) {
  const n = shape === 'noise' ? ac.createBufferSource() : ac.createOscillator();
  if (shape === 'noise') n.buffer = noise;
  else {
    n.type = shape;
    n.frequency.setValueAtTime(start,time);
    n.frequency.exponentialRampToValueAtTime(end,time+duration);
  }
  const env = ac.createGain(), g = env.gain;
  g.setValueAtTime(0,time);
  g.linearRampToValueAtTime(level,time+.005);
  g.exponentialRampToValueAtTime(.0001,time+duration);
  n.connect(env).connect(bus);
  n.start(time); n.stop(time+duration+.01);
}
function playStep(i,t) {
  const bar = Math.floor(i/16)%32, k=i%16, root=roots[bar];
  const note=(pitch,len,vol,type='triangle',delay=0)=>{
    const f=hz(pitch);
    voice(band,type,f,f,t+delay,len*step,vol);
  };
  const drum=(type,a,b,d,v)=>voice(band,type,a,b,t,d,v);
  if (k%2===0) drum('noise',0,0,k===14 ? .115 : .045,k%4 ? .062 : .036);
  if (k===0 || k===6 || k===8 || k===11 || (mode==='boss' && k%4===2)) drum('sine',155,36,.23,.55);
  if (k===4 || k===12 || (bar%4===3 && k>=14)) {
    drum('noise',0,0,.17,.22); drum('triangle',245,110,.12,.23);
  }
  if (k%2===0) note(root+(k===6||k===14?12:0),2.7,.38);
  if ([0,3,6,10,12].includes(k)) {
    note(root+12,2.1,.105,'sawtooth'); note(root+19,2.1,.077,'sawtooth');
  }
  for (const [at,pitch,len] of riffs[order[bar]]) if (k===at) {
    note(pitch,len*1.65,.135,'square');
    note(pitch+.08,len*1.8,.105,'sawtooth');
    note(pitch,len,.05,'triangle',step*3);
    if (bar>=24 || mode==='boss') note(pitch-12,len*1.7,.12,'triangle');
  }
}
const ascent={file:'ascent.mp3',name:'ASCENT',offset:0};
const clipFor=name=>({name,file:name.toLowerCase().replace(/ /g,'-')+'.mp3',offset:0});
const bossThemes=['CROWN OF IRON','BREAK THE LIMIT','THREADBARE SKY','SALVAGE HEART','UNRELENTING',
  'LUNAR REDLINE','LAST LIGHT SQUADRON'].map(clipFor);
// Play the reveal once. Loop the action between matching phrases.
bossThemes.forEach((theme,i)=>{
  if(i>=5){
    // Matched transients in the two live arrangements.
    [theme.loopStart,theme.loopEnd]=i===5?[14.75,91.89258]:[8,101.62117];
    return;
  }
  const beats=[256,256,248,240,224][i],bpm=[170,172,166,162,168][i];
  theme.loopStart=8;
  theme.loopEnd=8+60*beats/bpm;
});
let bossTheme=ascent;
const tracks=[
  'AFTERBURN','REDLINE ORBIT','PACIFIC AFTERGLOW','BLACKOUT SIGNAL',
  'FATE ENGINE','SKY BREAKER','LOW TIDE AT DOCK NINE','QUIET ORBIT','MIDNIGHT VECTOR',
  'HEARTS IN OVERDRIVE','ASHES OF THE RONIN','ECHOES OF HOME','NEON SIAM',
  'FATAL ATTRACTION','THE LAST CONTENDER'
].map(clipFor);
const shuffleKey='soul-circuit-shuffle';
let shuffle=true;
try{shuffle=localStorage.getItem(shuffleKey)!=='off';}catch{/* Storage may be unavailable. */}
function trackOrder(previous){
  const order=tracks.slice();
  if(!shuffle)return order;
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  if(order[0]===previous){
    const j=1+Math.floor(Math.random()*(order.length-1));
    [order[0],order[j]]=[order[j],order[0]];
  }
  return order;
}
// Keep the current song and its successor stable through asynchronous decoding.
let queue=trackOrder();
function advanceSong(){
  queue.shift();
  if(queue.length===1)queue.push(...trackOrder(queue[0]));
}
function resetPlaylist(){
  for(const clip of tracks){clip.offset=0;clip.failed=false;}
  queue=trackOrder();
}
export function toggleShuffle(){
  shuffle=!shuffle;
  try{localStorage.setItem(shuffleKey,shuffle?'on':'off');}catch{/* Keep the session choice. */}
  resetPlaylist();
}
let title=false;
const channels={music:true,effects:true,voices:true};
export function audioSettings(){return {...channels,shuffle};}
export function toggleChannel(name){
  channels[name]=!channels[name];
  if(name==='voices'&&!channels.voices)hush();
  if(ac)mix();
}
const touchAudio=()=>!!(globalThis.navigator?.maxTouchPoints||globalThis.matchMedia?.('(pointer: coarse)').matches);
export function beginTitle(){
  title=true;prologue=false;beat=0;next=0;scene('title');
  // On touch devices create Web Audio inside the first real gesture.
  if(touchAudio())loadVoices();
  else if(typeof window!=='undefined')unlock();
}
const defeatTheme=clipFor('SECOND WIND');
const menuTheme=clipFor("RAIN CIRCUIT");
let prologue=false, speaking=false;
export function beginPrologue(){
  title=false;prologue=true;beat=0;next=0;
  scene('intro');
  if(typeof window!=='undefined')unlock();
}
export function waitingForAudio(){
  return !muted && !!(globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext) && ac?.state!=='running';
}
// On phones speech must share the game's AudioContext. Native speech can
// take audio focus away from Web Audio even while the game is foregrounded.
export const crewLine='This is for, my crew!';
const banks=new Map();
let musicBus,radioBus,radioSource,cueId=0;
function loadVoices(late=false){
  const file=late?'./radio.bin':'./voices.bin';
  if(!banks.has(file))banks.set(file,fetch(new URL(file,import.meta.url)).then(async response=>{
    if(!response.ok)throw Error('Voice bank unavailable');
    const bytes=await response.arrayBuffer();
    const start=4+new DataView(bytes).getUint32(0,true);
    const clips=JSON.parse(new TextDecoder().decode(bytes.slice(4,start)));
    return {bytes,start,clips};
  }).catch(()=>{banks.delete(file);return null;}));
  return banks.get(file);
}
async function playRadio(line,id,late){
  const context=ac;
  try{
    let bytes;
    if(line===crewLine){
      const response=await fetch(new URL('./kharn.mp3',import.meta.url));
      if(!response.ok)return;
      bytes=await response.arrayBuffer();
    }else{
      const pack=await loadVoices(late);
      const entry=pack?.clips[line];
      if(!entry)return;
      const [offset,length]=entry,from=pack.start+offset;
      bytes=pack.bytes.slice(from,from+length);
    }
    if(id!==cueId||context!==ac)return;
    const decoded=await context.decodeAudioData(bytes);
    if(id!==cueId||context!==ac||document.hidden||muted||!channels.voices)return;
    const source=context.createBufferSource();
    if(late)musicBus.gain.setTargetAtTime(.5,context.currentTime,.035);
    source.buffer=decoded;source.connect(radioBus);
    source.onended=()=>{source.disconnect();if(radioSource===source){
      radioSource=null;musicBus.gain.setTargetAtTime(1,context.currentTime,.14);
    }};
    radioSource=source;source.start();
  }catch{/* Captions remain available if this device cannot decode a line. */}
}
function hush(){
  cueId++;
  if(radioSource){radioSource.stop();radioSource=null;musicBus.gain.setTargetAtTime(1,ac.currentTime,.1);}
  if(speaking)globalThis.speechSynthesis?.cancel();
  speaking=false;
}
export function endPrologue(){
  title=false;hush();prologue=false;beat=0;next=ac?ac.currentTime+.05:0;
}
export function dialogue(actor,line,late=false){
  hush();
  if(!channels.voices||!line||muted||!ac||document.hidden)return;
  if(late||touchAudio()||line===crewLine||actor==='H + L + M + A'){
    resume();
    if(actor.startsWith('GLITCH'))sfx('comms');
    playRadio(line,cueId,late);return;
  }
  const synth=globalThis.speechSynthesis;
  if(!synth||!globalThis.SpeechSynthesisUtterance||ac.state!=='running')return;
  try{
    const msg=new SpeechSynthesisUtterance(line);
    const voices=synth.getVoices().filter(v=>v.lang.startsWith('en'));
    const ai=actor.startsWith('GLITCH'),villain=actor.startsWith('ADMIRAL');
    const preferred=ai?/Sonia|Ava|Aria|Samantha|Hazel|Zira/i:
      villain?/George|Daniel|Ryan|James|David/i:/Guy|Aaron|Alex|Mark|Christopher/i;
    const score=v=>(preferred.test(v.name)?12:0)+(/Natural|Enhanced|Premium/i.test(v.name)?4:0)
      +(v.localService?2:0)+(v.lang===(villain?'en-GB':ai?'en-AU':'en-US')?3:0);
    const pick=voices.sort((a,b)=>score(b)-score(a))[0];
    if(pick)msg.voice=pick;
    msg.lang=pick?.lang||'en-US';
    msg.pitch=villain ? .74 : ai ? 1.12 : .85;
    msg.rate=villain ? 1.04 : ai ? 1.15 : line==='This is for you.' ? .89 : 1.02;
    if(ai)sfx('comms');
    msg.volume=.92;
    speaking=true;synth.speak(msg);
  }catch{speaking=false;} // Captions also work with no installed voice.
}
function overture(i,t){
  const k=i%8,bar=Math.floor(i/8),lift=bar>=7;
  const root=[38,34,31,33,38,36,34,31,34,36,38,41,34,36,33,38][bar%16];
  const play=(n,d,v,type='triangle')=>voice(band,type,hz(n),hz(n),t,d,v);
  if(!k){
    play(root,2.8,.54);play(root+7,2.45,.24,'sawtooth');
    play(root+12,2.9,.27);
  }
  if(k===0||k===3||k===6||lift&&k===4){
    voice(band,'sine',126,32,t,.45,.67);
    voice(band,'noise',0,0,t,.23,.12);
  }
  if(lift){
    play(root+[12,19,24,26,31,26,24,19][k],.32,.22);
    if(k%2===0)play(root+12,.3,.17,'sawtooth');
    if(k===2||k===6)voice(band,'noise',0,0,t,.21,.21);
  }
  if(k===0||k===5){
    const melody=[69,65,62,61,69,67,65,67,70,72,74,81,77,76,73,74];
    const n=melody[bar%16]+(k===5?7:0);
    play(n,k===0?1.95:.8,.24);play(n-12,1.3,.11,'sawtooth');
  }
}
// A voiced, descending laugh. Each breath opens into a resonant vowel.
function cackle(t){
  [113,128,105,89].forEach((f,j)=>{
    const start=t+[0,.19,.38,.59,.82,1.07][j],duration=j===3 ? .42 : .28;
    voice(effects,'noise',0,0,start,.105,.17);
    for(let h=1;h<=18;h++){
      const hz=f*h,formant=(center,width)=>Math.exp(-(((hz-center)/width)**2));
      const gain=.11/h+.085*formant(680,155)+.054*formant(1130,175);
      voice(effects,'sine',hz*1.11,hz*.74,start+.028,duration,gain);
      if(h<=4)voice(effects,'sine',hz,hz*.7,start+.16,duration*1.4,gain*.38);
    }
  });
}
const menuPlaying=()=>title||mode==='travel';
export function trackName(){return menuPlaying()?menuTheme.name:queue[0].name;}
export function nextTrack() {
  if(title||prologue)return;
  // An explicit Next Track switches the intermission back to the playlist.
  if(mode==='travel'){mode='dock';if(ac)mix();return;}
  if(recording?.clip===queue[0])stopRecording();
  queue[0].offset=0;
  advanceSong();beat=0;
  // Manual advance can retry a track after connectivity returns.
  queue[0].failed=false;
  if(ac){next=ac.currentTime+.15;mix();}
}
function schedule() {
  if (paused || recording || ac?.state!=='running' || muted || document.hidden) return;
  if (next<ac.currentTime) next=ac.currentTime+.02;
  while (next<ac.currentTime+.14) {
    if(menuPlaying())return;
    if(prologue){
      overture(beat++,next);next+=.25;
      continue;
    }
    if(mode==='defeat' ? !defeatTheme.failed : mode!=='end'&&!queue[0].failed)return;
    playStep(beat,next);next+=step;beat=(beat+1)%512;
  }
}
let installed=false;
function session(type){
  if(!touchAudio())return;
  try{
    const audio=globalThis.navigator?.audioSession;
    if(audio&&audio.type!==type)audio.type=type;
  }catch{/* Older browsers use their default audio route. */}
}
function resume(){
  if(!ac||muted||document.hidden)return;
  session('playback');
  if(ac.state==='running')return;
  if(ac.state==='suspended'||ac.state==='interrupted'){
    try{ac.resume().catch(()=>{});}catch{/* Retry on the next user gesture. */}
  }
}
function visibility(){
  if(!ac)return;
  if(document.hidden){
    hush();
    ac.suspend().catch(()=>{});
    session('auto');
  }else resume();
}
export function unlock(){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context||muted||document.hidden)return;
  if(!ac||ac.state==='closed'){
    session('playback');
    try{ac=new Context();}catch{return;}
    recording=outgoing=null;
    master=ac.createGain();master.gain.value=.5;
    master.connect(ac.createDynamicsCompressor()).connect(ac.destination);
    band=ac.createGain();band.connect(master);
    musicBus=ac.createGain();musicBus.connect(master);
    radioBus=ac.createGain();radioBus.gain.value=.88;radioBus.connect(master);
    const context=ac;
    context.onstatechange=()=>{
      if(context===ac&&context.state==='interrupted')resume();
    };
    effects=ac.createGain();effects.gain.value=.52;effects.connect(master);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    next=0;last.clear();mix();
    // Warm one sound per idle period. Gameplay can still request it first.
    if(window.requestIdleCallback){
      const pending=Object.keys(weapons);
      function warm(){
        if(ac!==context||ac.state==='closed')return;
        weaponSound(pending.shift());
        if(pending.length)window.requestIdleCallback(warm);
      }
      window.requestIdleCallback(warm);
    }
    if(!installed){
      installed=true;
      setInterval(schedule,25);
      document.addEventListener('visibilitychange',visibility);
      window.addEventListener?.('pageshow',resume);
      window.addEventListener?.('focus',resume);
    }
  }
  resume();
  // Start a buffer synchronously on the gesture, before fullscreen or speech.
  if(touchAudio()&&(ac.state!=='running'||!ac.currentTime)){
    const pulse=ac.createBufferSource();
    pulse.buffer=ac.createBuffer(1,1,ac.sampleRate);
    pulse.connect(master);pulse.start(0);
  }
}
export function soundButton(){
  return muted?'Unmute sound':waitingForAudio()?'Enable sound':'Mute sound';
}
export function testSound(){
  // A new output graph also recovers from a stalled device route. Retain
  // music position, effects settings and the single scheduling timer.
  muted=false;
  if(ac){
    hush();
    const previous=ac;
    master.disconnect();
    if(previous.state!=='closed')previous.close().catch(()=>{});
    ac=null;
  }
  unlock();
  if(!ac)return;
  const now=ac.currentTime;
  for(const [i,hz] of [523,659,784].entries()){
    voice(master,'sine',hz,hz,now+.04+.14*i,.24,.32);
  }
}
// An impact scene inherits the current encounter. This keeps the score running
// even after the last boss is removed from the combat roster.
let boss=false,paused=false,recording=null,outgoing=null;
const entrance=3.2;
function clearTail(){
  if(!outgoing)return;
  const {source,gain}=outgoing;
  outgoing=null;
  source.onended=null;source.stop();source.disconnect();gain.disconnect();
}
// Approximate equal-power curves on the audio clock. They run through
// frame drops and scene changes without scheduling timers on the main thread.
function fade(param,volume,incoming,seconds){
  const now=ac.currentTime;
  param.cancelScheduledValues?.(now);
  param.setValueAtTime(incoming?0:volume,now);
  for(let i=1;i<=16;i++){
    const u=i/16;
    const weight=incoming?Math.sin(u*Math.PI/2):Math.cos(u*Math.PI/2);
    param.linearRampToValueAtTime(volume*weight,now+u*seconds);
  }
}
function loadClip(clip){
  if(clip.loading||clip.buffer||clip.failed)return;
  const context=ac;
  clip.loading=fetch(new URL('./'+clip.file,import.meta.url))
    .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
    .then(data=>context.decodeAudioData(data))
    .then(buffer=>{
      // A quick skip may finish decoding after the user has moved on.
      if(clip===defeatTheme&&mode==='defeat'||clip===menuTheme&&menuPlaying()||clip===bossTheme||clip===ascent&&bossTheme.failed||clip===queue[0]||clip===queue[1])clip.buffer=buffer;
      mix();
    })
    .catch(()=>{
      clip.failed=true;
      mix();
    }).finally(()=>{clip.loading=null;});
}
function stopRecording(seconds=0){
  clearTail();
  if(!recording)return;
  const {source,gain,started,clip}=recording;
  const elapsed=clip.offset+Math.max(0,ac.currentTime-started);
  const start=source.loopStart||0,end=source.loopEnd||clip.buffer.duration;
  clip.offset=elapsed<end?elapsed:start+(elapsed-start)%(end-start);
  if(seconds){
    outgoing=recording;
    fade(gain.gain,gain.gain.value,false,seconds);
    source.onended=()=>{
      source.disconnect();gain.disconnect();
      if(outgoing?.source===source)outgoing=null;
    };
    source.stop(ac.currentTime+seconds);
  }else{
    source.onended=null;source.stop();source.disconnect();gain.disconnect();
  }
  recording=null;
}
function mixScore(){
  const theme=bossTheme.failed?ascent:bossTheme;
  if(channels.music&&(mode==='battle'||boss))loadClip(theme);
  const defeated=mode==='defeat';
  const playlist=!menuPlaying()&&!prologue&&!defeated&&mode!=='end';
  // Skip unavailable recordings without recursing when the device is offline.
  if(playlist&&!boss&&queue[0].failed&&tracks.some(song=>!song.failed)){
    while(queue[0].failed)advanceSong();
  }
  const clip=defeated?defeatTheme:menuPlaying()?menuTheme:boss&&!theme.failed?theme:playlist?queue[0]:null;
  if(paused||muted||!channels.music||!clip){stopRecording();return;}
  // If a boss arrives before decoding finishes, let the level keep playing.
  if(clip===theme&&!clip.buffer){loadClip(clip);return;}
  let blend=0;
  if(recording&&recording.clip!==clip){
    if(clip===theme){
      const old=recording;
      const remaining=old.clip.buffer.duration-old.clip.offset-(ac.currentTime-old.started);
      blend=Math.max(0,Math.min(entrance,remaining));
    }
    stopRecording(blend);
  }
  // Only retain two decoded level songs on mobile, even after a full rotation.
  for(const song of tracks)if(song!==queue[0]&&song!==queue[1])song.buffer=null;
  if(!menuPlaying())menuTheme.buffer=null;
  if(clip.failed)return;
  if(!clip.buffer){loadClip(clip);return;}
  const volume=clip===theme?1:mode==='impact' ? .12 : mode==='dock' ? .38 : 1;
  if(recording){
    // The intro may transition between boss and impact several times.
    if(ac.currentTime>=recording.fadeEnd)recording.gain.gain.setTargetAtTime(volume,ac.currentTime,.07);
    return;
  }
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=clip.buffer;source.loop=clip===theme||clip===menuTheme||clip===defeatTheme;
  if(source.loop&&clip.loopStart&&clip.buffer.duration>clip.loopStart){
    source.loopStart=clip.loopStart;
    source.loopEnd=Math.min(clip.loopEnd,clip.buffer.duration);
  }
  if(blend)fade(gain.gain,volume,true,blend);
  else gain.gain.value=volume;
  source.connect(gain).connect(musicBus);
  source.onended=()=>{
    if(recording?.source!==source)return;
    recording=null;source.disconnect();gain.disconnect();
    clip.offset=0;nextTrack();
  };
  recording={source,gain,clip,started:ac.currentTime,fadeEnd:ac.currentTime+blend};
  source.start(ac.currentTime,clip.offset);
  if(!source.loop)loadClip(queue[1]);
}
export function pauseScore(on){
  if(on===paused)return;
  paused=on;mix();
}
function mix() {
  if (!ac) return;
  mixScore();
  band.gain.setTargetAtTime(channels.music&&!paused&&!recording?({impact:.043,dock:.12,intro:.24,boss:.38,end:.06,title:.32}[mode] ?? .3):0,ac.currentTime,.1);
  effects.gain.setTargetAtTime(channels.effects ? .52 : 0,ac.currentTime,.04);
  master.gain.setTargetAtTime(muted?0:.5,ac.currentTime,.015);
}
export function toggleSound() {
  muted=!muted;
  if(muted){hush();session('auto');}else unlock();
  mix();
}
export function soundLabel() { return muted?'M   UNMUTE':recording?.source.loop?recording.clip.name+'   /   M MUTE':menuPlaying()?'RAIN CIRCUIT   /   M MUTE':prologue?'ASHES OF EARTH   /   M MUTE':ac?queue[0].name+'   /   N NEXT   M MUTE':'KEY / CLICK FOR SOUND'; }
export function scene(name,stage) {
  // Only a new mission changes the score. Respawns and the impact scene
  // keep the current theme and playback position.
  const selected=stage==null?bossTheme:bossThemes[stage]??ascent;
  if(mode===name&&selected===bossTheme)return;
  const inBattle=name==='boss'||(name==='impact'&&boss);
  if((boss&&!inBattle)||selected!==bossTheme){
    if(recording?.source.loop)stopRecording();
    bossTheme.offset=ascent.offset=0;
    bossTheme.failed=ascent.failed=false;
  }
  if(selected!==bossTheme){
    // Keep only one decoded boss score on mobile.
    bossTheme.buffer=null;
    ascent.buffer=null;
    bossTheme=selected;
  }
  boss=inBattle;
  const leavingDefeat=mode==='defeat'&&name!=='defeat';
  // Restart returns to ship selection. Continue goes straight back to battle.
  if(name==='dock'&&(mode==='defeat'||mode==='end'))resetPlaylist();
  mode=name;mix();engine(false);
  if(leavingDefeat){
    defeatTheme.buffer=null;defeatTheme.offset=0;defeatTheme.failed=false;
  }
}
// Thrust is an ignition transient with a falling air tail. No sustained oscillator.
let thrust=0, heading=null, lastBank=0;
export function engine(moving,fast=false,angle=0) {
  if(!ac)return;
  const power=fast?2:moving?1:0;
  if(power>thrust) sfx(fast?'boost':'thrust');
  if(power===0 && thrust>0)sfx('coast');
  if(power && heading!==null && Math.cos(angle-heading)<.65 && ac.currentTime-lastBank>.3){
    sfx('turn');lastBank=ac.currentTime;
  }
  heading=power?angle:null;
  thrust=power;
}
// Render each weapon once. One buffer source per volley, including the echoes.
// Layers: onset, duration, initial/final Hz (zero for noise), gain, damping.
// For noise the fourth value sets the low-pass coefficient.
const crack=[0,.036,0,.91,.44,8],bolt=[.028,.043,0,.47,.19,6];
const report=[0,.16,245,72,.32,7],tail=[.008,.22,0,.13,.33,6];
const weapons={
  rookGun:[[0,.26,132,47,.32,6],[.035,.15,0,.3,.44,6],bolt],
  // Energy emitters use harmonic sweeps, detuned pairs and delayed tails.
  ionLaser:[[0,.024,0,.65,.11,5],[0,.062,460,1320,.15,2.8],[.018,.093,890,162,.155,4],[.02,.065,1780,324,.052,5]],
  plasmaMissile:[[0,.21,345,923,.21,3],[.026,.33,0,.26,.23,4],[.055,.21,698,190,.16,3]],
  photonBomb:[[0,.3,173,49,.34,3],[.025,.31,496,231,.13,3],[.075,.25,742,360,.09,4]],
  fluxOrb:[[0,.14,203,486,.18,2],[.01,.21,210,492,.14,3],[.075,.36,485,80,.235,4],[.1,.29,952,166,.08,4]],
  arcPulse:[[0,.043,3200,710,.13,4],[.019,.081,890,2490,.08,4],[.056,.12,1870,265,.16,5],[.01,.105,0,.92,.11,6]],
  sonicPulse:[[0,.27,397,54,.27,3],[.004,.28,407,55,.21,3],[.035,.23,803,124,.095,4],[.014,.19,0,.23,.18,4]],
  auraPulse:[[0,.34,234,934,.125,3],[0,.32,351,1401,.08,4],[.05,.3,232,912,.105,3],[.095,.36,178,62,.21,4]],
  particleGun:[[0,.094,810,1540,.086,3],[0,.1,827,1564,.08,3],[.015,.085,1640,430,.065,3]],
  tetherHum:[[0,.23,196,232,.095,1.9],[0,.23,200,224,.08,2],[.016,.213,591,658,.045,3]],
  backupPulse:[[0,.089,565,195,.13,4],[.012,.078,1130,390,.07,4]],
  // Short reports, propellant noise and cycling metal. No high synth sweeps.
  rifle:[crack,[0,.095,176,81,.36,6],[.003,.125,0,.23,.46,6],bolt],
  rotary:[[0,.024,0,.95,.46,8],[0,.076,158,65,.28,6],[.019,.032,0,.56,.23,7]],
  buckshot:[crack,[0,.23,142,46,.43,7],[.004,.21,0,.48,.72,5],[.09,.042,0,.66,.24,6]],
  autocannon:[crack,[0,.23,124,49,.44,6],[0,.16,0,.29,.62,6],[.061,.045,0,.82,.32,7]],
  shellGun:[crack,[0,.28,106,41,.46,6],[.012,.27,0,.21,.69,5],bolt],
  siegeGun:[crack,[.004,.36,138,36,.57,6],[.006,.33,0,.31,.76,5],[.1,.18,0,.12,.36,6]],
  parry:[[0,.065,0,.82,.37,5],[0,.095,1590,730,.15,6],[.01,.12,3120,1590,.06,7]],
  magazine:[[0,.05,0,.6,.35,6],[.065,.058,0,.9,.44,7],[.094,.066,0,.33,.38,5]],
  shot:[crack,report,tail,bolt],
  twin:[crack,report,[.023,.05,0,.7,.42,7],[.023,.15,205,67,.31,7],tail],
  triple:[crack,report,[.014,.048,0,.8,.39,7],[.032,.06,0,.53,.38,7],[.032,.16,312,96,.25,7]],
  quad:[crack,[0,.24,152,48,.4,6],[.018,.13,0,.29,.57,4],[.045,.072,0,.76,.36,7],bolt],
  glitchGun:[[0,.026,0,.8,.25,6],[0,.115,1860,760,.14,5],[.018,.15,930,380,.19,6],[.055,.13,2790,1140,.065,6]],
  auraGun:[[0,.16,680,1280,.13,6],[.008,.18,1020,1920,.095,6],[0,.12,0,.36,.16,6]],
  seeker:[[0,.08,0,.58,.4,6],[0,.19,1350,220,.21,6],bolt],
  rocket:[crack,[0,.22,168,44,.36,7],[.025,.51,0,.21,.68,3.8],[.062,.42,0,.62,.22,4],[.04,.38,415,115,.103,4]],
  airburst:[[0,.067,0,.81,.64,7],[0,.26,208,52,.37,6],[.01,.3,0,.12,.46,6]],
  plasmaGun:[[0,.28,420,63,.32,5],[0,.21,428,74,.18,5],[.012,.27,0,.23,.34,6]],
  arcGun:[[0,.074,0,.97,.55,9],[.026,.09,0,.86,.42,8],[.071,.12,0,.75,.33,8],[0,.19,3260,227,.13,6],tail],
  repulseGun:[[0,.2,86,450,.24,5],[0,.23,0,.18,.39,6]],
  droneGun:[[0,.07,870,235,.12,6],[0,.035,0,.77,.21,7]],
  rail:[[0,.04,0,.92,.6,7],[0,.24,2850,122,.23,6],report,tail],
  fusionGun:[crack,tail,[0,.22,395,61,.35,6],[.012,.21,790,122,.16,6]],
  empGun:[[0,.38,1480,70,.23,5],[0,.38,1495,75,.13,5],[.05,.39,0,.19,.39,5]],
  megaton:[crack,[0,.82,139,31,.56,5],[.01,.84,0,.15,.94,5],[.096,.45,0,.56,.45,7]],
  firestorm:[[0,.12,110,770,.38,2],[.084,.12,0,.95,.86,7],[.09,1.18,168,29,.68,6],
    [.09,1.34,0,.14,1.1,4.6],[.18,.74,0,.5,.53,6],[.34,.85,86,33,.36,6],[.36,.98,0,.08,.74,6]]
};
const samples=new Map();
function weaponSound(id,time){
  let buffer=samples.get(id);
  if(!buffer){
    const rate=22050,layers=weapons[id];
    buffer=ac.createBuffer(1,Math.ceil(rate*Math.max(...layers.map(a=>a[0]+a[1]))),rate);
    const pcm=buffer.getChannelData(0);
    for(const [start,len,hz,end,level,damping] of layers){
      const offset=Math.floor(start*rate),count=Math.floor(len*rate);
      let phase=0,low=0,amp=level,freq=hz;
      const decay=Math.exp(-damping/count),slide=hz?(end/hz)**(1/count):1;
      for(let i=0;i<count;i++){
        let signal;
        if(hz){phase+=freq*(2*Math.PI/rate);freq*=slide;signal=Math.sin(phase);}
        else{low+=end*(Math.random()*2-1-low);signal=low;}
        pcm[offset+i]+=signal*amp*Math.min(1,i/12,(count-i)/180);
        amp*=decay;
      }
    }
    samples.set(id,buffer);
  }
  if(time===undefined)return;
  const source=ac.createBufferSource();
  source.buffer=buffer;
  if(source.playbackRate)source.playbackRate.value=.97+.06*Math.random();
  // Stacked guns can discharge on one frame. Leave headroom for the impact.
  if(['rifle','rotary','buckshot','autocannon','shellGun','siegeGun'].includes(id)){
    const trim=ac.createGain();trim.gain.value=.68;source.connect(trim).connect(effects);
  }else source.connect(effects);
  source.start(time);
}

export function sfx(id,index=0) {
  if(!channels.effects||!ac||muted||document.hidden)return;
  if(ac.state!=='running'){resume();if(ac.state!=='running')return;}
  const t=ac.currentTime;
  if(t-(last.get(id)??-1)<(id==='blast' ? .11 : id==='rotary'||id==='rifle'||id==='particleGun'||id==='ionLaser' ? .04 : .065))return;
  last.set(id,t);
  if(Object.hasOwn(weapons,id))return weaponSound(id,t);
  const fx=(type,a,b,d,v,delay=0)=>voice(effects,type,a,b,t+delay,d,v);
  switch(id){
    case 'dronePass':{
      const pitch=hz([57,60,64,67,69,72,76,79,81][index]);
      fx('triangle',pitch*.5,pitch,.11,.21);
      fx('sine',pitch,pitch*.35,.23,.19,.085);
      fx('noise',0,0,.18,.105,.05);
      break;
    }
    case 'cheer':{
      // Overlapping crowd shouts on the destroyer's narrow-band radio.
      for(let i=0;i<24;i++){
        const start=t+.47*(i%3)+.063*Math.sin(i*2.2),f=195+(97*i)%284;
        voice(effects,'triangle',f,f*(1.35+.27*Math.cos(i)),Math.max(t,start),.48+(i%5)*.074,.04);
        voice(effects,'noise',0,0,Math.max(t,start)+.02,.23,.023);
      }
      break;
    }
    case 'comms':fx('noise',0,0,.13,.12);fx('sine',690,1370,.09,.17);break;
    case 'laugh':cackle(t);break;
    case 'missile':fx('noise',0,0,.52,.23);fx('triangle',1200,85,.63,.23);break;
    case 'switch':fx('noise',0,0,.046,.25);fx('sine',845,1260,.13,.25,.025);break;
    case 'step':fx('sine',137,51,.14,.32);fx('noise',0,0,.08,.1);break;
    case 'pickup':
      [81,88,93].forEach((note,i)=>{
        fx('sine',hz(note),hz(note),.29,.32,i*.052);
        fx('triangle',hz(note)*2,hz(note)*2,.074,.048,i*.052);
      });break;
    case 'cannon':
      fx('sine',95,440,.065,.38);fx('sawtooth',630,58,.285,.16,.045);
      fx('triangle',225,34,.56,.43,.047);fx('noise',0,0,.24,.15,.053);break;
    case 'thrust':
      fx('triangle',58,310,.34,.23);fx('sine',128,645,.27,.095,.045);
      fx('noise',0,0,.39,.083,.018);break;
    case 'coast':fx('sine',192,54,.19,.11);break;
    case 'turn':fx('noise',0,0,.17,.073);fx('sine',391,145,.2,.082);break;
    case 'boost':
      fx('sawtooth',78,465,.29,.14);fx('triangle',149,890,.4,.22,.035);
      fx('noise',0,0,.46,.18,.045);fx('sine',242,52,.39,.25,.14);break;
    case 'rupture':
      fx('triangle',1420,85,.33,.29);
      fx('noise',0,0,.11,.26);
      fx('sine',150,26,1.45,.86,.29);
      fx('noise',0,0,1.3,.54,.3);
      fx('triangle',204,34,.9,.45,.37);
      for(let i=0;i<5;i++)fx('sine',1880-239*i,93,.34,.075,.35+i*.063);
      break;
    case 'hit':fx('triangle',273,48,.145,.28);fx('noise',0,0,.05,.14);break;
    case 'blast':
      fx('noise',0,0,.135,.34);fx('sine',150,30,.49,.62);
      fx('triangle',94,24,.52,.29,.032);fx('noise',0,0,.44,.135,.064);break;
    case 'launch': fx('sawtooth',60,580,.85,.22);fx('noise',0,0,.82,.45);break;
    case 'overdrive':
    case 'lastStand': {
      const final=id==='lastStand';
      fx('noise',0,0,.38,.19);
      fx('sine',142,35,.64,.51);
      for(const [i,n] of (final?[50,57,62,65,69]:[45,52,57,60]).entries()){
        fx('triangle',hz(n),hz(n),.38,.32,i*.095);
        fx('square',hz(n+12),hz(n+12),.14,.065,i*.095);
      }
      break;
    }
    case 'intercept':
      for(const delay of [0,.48,.96]){
        fx('sawtooth',170,335,.38,.14,delay);
        fx('square',410,680,.27,.09,delay);
      }
      fx('triangle',105,32,1.6,.42);fx('noise',0,0,1.3,.09);break;
    case 'alarm': fx('square',630,440,.23,.15);break;
    case 'loss': [67,63,59,52].forEach((n,i)=>fx('triangle',hz(n),hz(n),.65,.55,i*.17));break;
    default: (id==='win'?[64,67,71,76,83,88]:[76,83,88]).forEach((n,i)=>fx('triangle',hz(n),hz(n),.42,.45,i*.09));
  }
}
