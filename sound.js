// "Afterburn" — original 32-bar arcade rock score, 156 BPM. All synthesis is local.
let ac, master, band, effects, noise, motor, throttle;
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
function schedule() {
  if (ac.state!=='running' || muted || document.hidden) return;
  if (next<ac.currentTime) next=ac.currentTime+.02;
  while (next<ac.currentTime+.14) { playStep(beat++,next); next+=step; }
}
export function unlock() {
  if (!window.AudioContext || muted) return;
  if (!ac) {
    try { ac=new window.AudioContext(); } catch { return; }
    master=ac.createGain(); master.gain.value=.5;
    master.connect(ac.createDynamicsCompressor()).connect(ac.destination);
    band=ac.createGain(); band.connect(master);
    effects=ac.createGain(); effects.gain.value=.52; effects.connect(master);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1;
    motor=ac.createOscillator(); motor.type='triangle'; motor.frequency.value=52;
    throttle=ac.createGain(); throttle.gain.value=0; motor.connect(throttle).connect(effects); motor.start();
    mix(); setInterval(schedule,25);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden) ac.suspend();
      else if(!muted) ac.resume();
    });
  }
  if(ac.state==='suspended') ac.resume().catch(()=>{});
}
function mix() {
  if (!ac) return;
  band.gain.setTargetAtTime(({dock:.12,intro:.24,boss:.38,end:.06})[mode] ?? .3,ac.currentTime,.1);
  master.gain.setTargetAtTime(muted?0:.5,ac.currentTime,.015);
}
export function toggleSound() {
  muted=!muted;
  if(!muted) unlock();
  mix();
}
export function soundLabel() { return muted?'M SOUND OFF':ac?'M MUTE':'KEY / CLICK FOR SOUND'; }
export function scene(name) {
  if (mode===name) return;
  mode=name; mix(); engine(false);
}
let thrust=-1;
export function engine(moving,fast=false) {
  if (!ac) return;
  const value=fast?2:moving?1:0;
  if(value===thrust)return;
  thrust=value;
  motor.frequency.setTargetAtTime([48,78,143][value],ac.currentTime,.09);
  throttle.gain.setTargetAtTime([0,.105,.19][value],ac.currentTime,.06);
}
export function sfx(id) {
  if(!ac || muted || ac.state!=='running') return;
  const t=ac.currentTime;
  if(t-(last.get(id)??-1)<(id==='blast' ? .11 : .065))return;
  last.set(id,t);
  const fx=(type,a,b,d,v,delay=0)=>voice(effects,type,a,b,t+delay,d,v);
  switch(id){
    case 'shot': fx('square',1040,180,.105,.145);fx('triangle',510,85,.13,.2);break;
    case 'cannon': fx('sawtooth',580,32,.48,.34);fx('noise',0,0,.25,.27);break;
    case 'boost': fx('triangle',85,780,.29,.35);fx('noise',0,0,.22,.23);break;
    case 'hit': fx('square',160,46,.16,.25);break;
    case 'blast': fx('noise',0,0,.37,.36);fx('sine',130,28,.46,.56);break;
    case 'launch': fx('sawtooth',60,580,.85,.22);fx('noise',0,0,.82,.45);break;
    case 'alarm': fx('square',630,440,.23,.15);break;
    case 'loss': [67,63,59,52].forEach((n,i)=>fx('triangle',hz(n),hz(n),.65,.55,i*.17));break;
    default: (id==='win'?[64,67,71,76,83,88]:[76,83,88]).forEach((n,i)=>fx('triangle',hz(n),hz(n),.42,.45,i*.09));
  }
}
