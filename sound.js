// "Afterburn" — original 32-bar arcade rock score, 156 BPM. All synthesis is local.
let ac, master, band, effects, noise;
let track = 0;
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
// "Blackout Signal" — original half-time hip-hop arrangement, 94 BPM.
// A clipped string answer sits over a syncopated sub and a swung backbeat.
const pocket = 60 / 94 / 4;
const bass = [30,30,26,28,30,33,26,25,30,28,26,28,33,28,26,25];
const answers = [
  [[1,73],[3,69],[7,68],[10,66],[14,61]],
  [[2,64],[5,66],[9,73],[11,76],[15,73]],
  [[0,69],[6,66],[9,62],[12,64]],
  [[2,68],[7,71],[10,64],[13,68],[15,69]]
];
function blackout(i,time) {
  const bar=Math.floor(i/16)%16,k=i%16,root=bass[bar];
  const t=time+(k%2 ? .016 : 0);
  const hit=(shape,start,end,duration,level,lag=0)=>voice(band,shape,start,end,t+lag,duration,level);
  const tone=(n,d,v,type='triangle',lag=0)=>hit(type,hz(n),hz(n),d,v,lag);
  if([0,3,8,11,14].includes(k) && (k!==14 || bar%2)){
    hit('sine',165,39,.29,.65);
    hit('triangle',110,43,.11,.22);
    const f=hz(root+(k===11?7:k===14?12:0));
    hit('sine',f*1.06,f,k===0 ? .65 : .43,.55,.026);
    tone(root+12,.31,.16,'triangle',.032);
  }
  if(k===4 || k===12){
    hit('triangle',215,137,.15,.23);
    for(const lag of [0,.013,.031])hit('noise',0,0,lag===0 ? .18 : .084,.14,lag);
  }
  if(k%2===0 || (bar%4===3 && k>9))hit('noise',0,0,k===6 ? .16 : .038,k%4===0 ? .04 : .079);
  if(k===0 || k===7){
    const minor=[30,25].includes(root);
    for(const n of [root+24,root+31,root+36+(minor?3:4)]){
      tone(n,.38,.105);
      tone(n+.07,.22,.046,'sawtooth',.008);
    }
  }
  if(bar%8!==7)for(const [at,n] of answers[bar%4])if(k===at){
    tone(n,.235,.19);tone(n+12,.085,.06,'sine');tone(n,.17,.045,'triangle',pocket*3);
  }
  if(bar>=8 && [2,10].includes(k)){
    const f=hz(root+43);
    hit('sine',f*.93,f,.54,.13);
  }
}
// Fate Engine. Original arcade arrangement of the public-domain opening
// of Beethoven's Symphony No. 5 in C minor. Durations are eighth notes.
const fate = [
  [[1,79,1],[2,79,1],[3,79,1],[4,75,4]],[],
  [[1,77,1],[2,77,1],[3,77,1],[4,74,4]],[],
  [[1,79,1],[2,79,1],[3,79,1],[4,75,3],[7,72,1]],
  [[0,80,2],[2,80,1],[3,80,1],[4,77,3],[7,74,1]],
  [[0,82,2],[2,82,1],[3,82,1],[4,79,3],[7,75,1]],
  [[0,84,2],[2,83,1],[3,80,1],[4,79,4]],
  [[1,72,1],[2,75,1],[3,79,1],[4,84,2],[6,82,2]],
  [[0,80,3],[3,75,1],[4,72,1],[5,75,1],[6,80,2]],
  [[0,77,1],[1,80,1],[2,84,1],[3,87,1],[4,86,2],[6,84,2]],
  [[0,83,4],[5,74,1],[6,77,1],[7,79,1]],
  [[0,75,4],[5,79,1],[6,79,1],[7,79,1]],
  [[0,80,4],[5,77,1],[6,77,1],[7,77,1]],
  [[0,74,2],[2,71,2],[4,67,1],[5,71,1],[6,74,1],[7,77,1]],
  [[0,72,7]]
];
// Swing the offbeats, lay the snare behind the beat and double the keys
// with a softly detuned sine. The second pass leaves room for the bass.
const eighth=30/80;
function symphony(i,t){
  const bar=Math.floor(i/8)%16,k=i%8;
  const root=[36,36,31,31,36,41,39,31,36,32,41,31,36,32,31,36][bar];
  const chord={36:[51,55,58,62],31:[53,56,59,62],41:[51,55,56,60],
    39:[50,55,58,65],32:[51,55,58,60]}[root];
  const at=t+(k%2 ? .044 : 0);
  function keys(n,d,v,delay=0){
    const f=hz(n);
    voice(band,'sine',f*1.003,f*.997,at+delay,d,v);
    voice(band,'triangle',f*1.007,f,at+delay,.48*d,v*.34);
  }
  if(k===0||k===5&&bar%2)chord.forEach((n,j)=>keys(n,k?1:2.3,k ? .044 : .075,j*.012));
  for(const [pos,n,len] of fate[bar])if(k===pos){
    keys(n-12,.32+len*.34,.23);
    if(i<128||bar%4===0)keys(n,len*.28,.066,.01);
    if(len>=3)keys(n-12,.48,.048,eighth*1.5);
  }
  if(i>=128&&bar===15&&k>3)return;
  if(k===0||k===4||k===7&&bar%2){
    const f=hz(root+(k===7?7:0));
    voice(band,'sine',f*1.04,f,at,k===7 ? .45 : 1.42,.39);
  }
  if(k===0||k===3||k===5&&bar%2===0||k===4&&bar%2){
    voice(band,'sine',125,36,at,.36,.57);
    voice(band,'noise',0,0,at,.032,.045);
  }
  if(k===2||k===6){
    voice(band,'triangle',197,128,at+.022,.17,.17);
    voice(band,'noise',0,0,at+.026,.19,.118);
  }
  voice(band,'noise',0,0,at,k===7 ? .105 : .054,k%2 ? .032 : .056);
  if(k===7&&bar%4===3)voice(band,'noise',0,0,at+.145,.05,.031);
}
// Sky Breaker. Original 168 BPM anime-rock opening with brass calls,
// muted rhythm guitar, octave bass and a harmonised final chorus.
const stride=60/168/4;
const skyChords=[38,33,35,31,38,33,31,33,35,30,31,38,28,35,31,33,
  31,33,30,35,28,31,33,33,38,33,35,31,38,33,31,38];
const skyLead=[
  [[0,74,3],[3,76,1],[4,78,5],[10,81,2],[12,86,4]],
  [[0,85,6],[7,81,1],[8,76,3],[12,73,2],[14,76,2]],
  [[0,78,3],[4,74,2],[6,71,2],[8,78,3],[11,81,1],[12,83,4]],
  [[0,79,6],[6,78,2],[8,76,4],[12,74,3]],
  [[2,71,2],[4,74,3],[8,78,2],[10,76,1],[12,74,3]],
  [[0,73,4],[6,69,2],[8,73,3],[12,76,3]],
  [[0,67,3],[3,69,1],[4,71,4],[10,74,2],[12,79,3]],
  [[0,76,5],[6,73,2],[8,69,3],[12,73,2],[14,76,2]],
  [[0,79,7],[8,83,4],[12,81,4]],
  [[0,81,6],[6,85,2],[8,88,6]],
  [[0,85,4],[4,81,3],[8,78,5],[14,81,2]],
  [[0,83,8],[8,78,2],[10,81,2],[12,83,4]],
  [[0,76,3],[4,79,3],[8,83,3],[12,86,3]],
  [[0,86,6],[6,83,2],[8,79,5],[14,76,2]],
  [[0,81,4],[4,85,4],[8,88,7]],
  [[0,86,12]]
];
const skyOrder=[0,1,2,3,0,1,6,7,4,5,6,0,4,2,6,7,8,9,10,11,12,13,14,7,0,1,2,3,0,1,13,15];
function skyBreaker(i,t){
  const bar=Math.floor(i/16),k=i%16,root=skyChords[bar],chorus=bar>=16;
  const note=(n,len,gain,wave='triangle',bend=0,delay=0)=>
    voice(band,wave,hz(n+bend),hz(n),t+delay,stride*len,gain);
  for(const [at,n,len] of skyLead[skyOrder[bar]])if(k===at){
    note(n,len*1.9,.155,'sawtooth',-.14);
    note(n-12,len*2,.29);
    note(n+.07,len*1.45,.086,'square',0,.012);
    if(chorus)note(n+7,len*1.65,.074,'sawtooth',.09);
  }
  if(k%2===0)note(root+(k%4===2?12:0),2.65,.39);
  if([0,3,6,8,11,14].includes(k)){
    const sustain=(k===0||k===8)?3.5:1.4;
    note(root+12,sustain,.14,'sawtooth',.1);
    note(root+19,sustain,.095,'square');
  }
  if(k===0||k===6||k===8||k===11)voice(band,'sine',158,37,t,.205,.57);
  if(k===4||k===12||(bar%8===7&&k>12)){
    voice(band,'noise',0,0,t,.185,.25);
    voice(band,'triangle',230,115,t,.13,.18);
  }
  if(k%2===0)voice(band,'noise',0,0,t,k===0&&bar%4===0 ? .56 : .055,.078);
}
// "Pacific Afterglow" — 108 BPM, 32 bars of electric piano, syncopated
// octave bass, muted guitar upstrokes and a two-part brass hook.
const cityStep=60/108/4;
const changes=[
  [38,54,57,61,64],[37,52,56,59,63],[35,50,54,57,61],[33,49,52,55,59],
  [31,47,50,54,57],[30,46,49,52,56],[35,50,54,57,61],[40,56,59,62,66]
];
const hook=[
  [69,0,0,73,76,0,78,0,0,76,0,73,0,69,0,0],
  [68,0,71,0,0,75,0,76,0,0,73,0,71,0,0,0],
  [66,0,0,69,73,0,76,0,0,78,0,81,0,78,0,0],
  [76,0,0,0,0,73,0,71,0,67,0,64,0,0,0,0]
];
function cityPop(i,t){
  const bar=i>>4,k=i%16,[bass,...chord]=changes[bar%8];
  const note=(m,d,v,type='triangle',delay=0)=>voice(band,type,hz(m),hz(m),t+delay,d,v);
  if([0,3,6,10,12,15].includes(k)){
    const m=k===15?changes[(bar+1)%8][0]-1:bass+(k===3||k===10?12:k===6?7:0);
    note(m,.22,.38);voice(band,'sine',hz(m)*1.08,hz(m),t,.19,.27);
  }
  if([0,6,11].includes(k))chord.forEach((m,n)=>{
    note(m,.56,.105,'sine',n*.007);note(m+12,.16,.033,'triangle',n*.007);
  });
  if([2,7,10,14].includes(k))for(const m of chord.slice(1))note(m+12,.065,.027,'sawtooth');
  if(bar%8>=4){
    const m=hook[bar%4][k];
    if(m){
      note(m,.31,.15);note(m+.08,.24,.065,'sawtooth');
      note(m,.22,.05,'triangle',cityStep*3);
      if(bar>=16)note(m-7,.19,.052);
    }
  }else if([3,9,13].includes(k)){
    const m=chord[(bar+k)%4]+12;
    note(m,.5,.14,'sine');note(m+12,.34,.044,'sine');
  }
  if(k%4===0||k===11)voice(band,'sine',148,39,t,.23,.48);
  if(k===4||k===12){voice(band,'noise',0,0,t,.18,.18);voice(band,'triangle',240,150,t,.12,.19);}
  if(k%2===0||bar%4===3)voice(band,'noise',0,0,t,k===14?.17:.04,.06);
}
// "Low Tide at Dock Nine" — two choruses of a minor blues in D, 12/8.
// Each row leaves space for the organ to answer the bent guitar notes.
const bluesStep=60/72/3;
const bluesChords={
  D:[38,53,57,60,64],G:[31,53,58,62,69],
  B:[34,53,57,62,65],A:[33,55,58,61,64]
};
const bluesChanges='DDDDGGDDBADA';
const licks=[
  [[2,69,1],[3,72,2],[5,73,5,74]],
  [[6,77,1],[8,76,1],[9,74,3]],
  [[0,65,2,66],[2,62,3],[8,60,1],[9,62,3]],
  [[7,69,1],[8,72,1],[9,74,2],[11,77,1]],
  [[0,79,5,81],[6,79,2],[8,77,1],[9,74,2]],
  [[3,70,3],[8,65,1],[9,67,3]],
  [[2,68,1],[3,69,4],[8,65,1],[9,62,3]],
  [[6,74,1],[7,77,1],[8,79,1],[9,80,3,81]],
  [[0,81,4],[5,77,1],[6,74,3]],
  [[2,73,3],[6,70,2],[8,69,1],[9,67,2]],
  [[0,65,2],[2,64,1],[3,62,6]],
  [[6,57,2],[8,60,1],[9,61,3]]
];
function lowTide(i,t){
  const bar=Math.floor(i/12)%12,k=i%12,late=i>=144;
  const [root,...keys]=bluesChords[bluesChanges[bar]];
  const note=(n,len,gain,delay=0,type='sine',end=n)=>
    voice(band,type,hz(n),hz(end),t+delay,len*bluesStep,gain);
  if(k===0||k===6||k===11){
    const n=k===11?bluesChords[bluesChanges[(bar+1)%12]][0]-1:root+(k===6?7:0);
    note(n,k===11?1.4:6,.42);note(n+12,1.6,.115,0,'triangle');
  }
  if(k===0||k===8||late&&k===5){
    keys.forEach((n,j)=>{
      note(n,k===0?10:3,k===0 ? .10 : .071,.011*j);
      note(n+12,2,.028,.011*j,'triangle');
    });
  }
  if(k===0||k===6||late&&k===11)voice(band,'sine',145,35,t,.35,.52);
  if(k===3||k===9){
    voice(band,'noise',0,0,t+.024,.24,.135);
    voice(band,'triangle',192,122,t+.024,.13,.15);
  }
  if(k%3!==1)voice(band,'noise',0,0,t,k===0 ? .21 : .07,k%3 ? .032 : .052);
  for(const [at,n,len,end=n] of licks[bar])if(k===at){
    const bend=late&&len>=3&&end===n ? .65 : 0;
    note(n-bend,len*1.34,.204,0,'triangle',end);
    note(n+12-bend,len*.81,.071,.007,'sine',end+12);
    note(end,len*.82,.059,bluesStep*1.5);
    if(late&&len>=3)note(end-12,len,.12,.035,'triangle');
  }
  if(late&&k===3&&bar%2===1){
    for(const n of keys.slice(1)){
      note(n+12,3,.077,.04);note(n+19,2,.032,.055);
    }
  }
}
// "Quiet Orbit" — 32 bars at 80 BPM. Rootless electric piano voicings,
// a brushed backbeat and a flugelhorn answer drifting bell echoes.
const orbitStep=30/80;
const jazzChanges=[
  [38,53,60,64,69],[31,53,59,64,69],[36,52,59,62,67],[33,55,61,65,70],
  [38,53,57,60,64],[31,53,59,63,68],[36,52,57,62,67],[36,52,58,62,69],
  [41,52,57,60,67],[34,50,56,60,65],[40,55,59,62,66],[33,55,61,65,70],
  [38,53,60,64,69],[31,53,59,64,69],[36,52,59,62,69],[33,55,61,65,70]
];
const orbitMelody=[
  [[2,69,2],[4,72,1],[5,76,3]],[[1,74,3],[6,71,1],[7,69,1]],
  [[0,67,5],[6,64,1]],[[3,67,1],[4,70,2],[7,73,1]],
  [[0,72,2],[2,69,1],[5,65,3]],[[3,68,1],[4,71,2],[7,68,1]],
  [[0,67,4],[5,62,1],[6,64,2]],[],
  [[1,72,1],[2,76,3],[6,79,2]],[[1,77,2],[4,74,1],[5,72,3]],
  [[0,71,4],[6,66,1],[7,67,1]],[[2,70,2],[5,73,1],[6,77,2]],
  [[1,76,2],[3,72,1],[4,69,3]],[[0,67,2],[3,71,1],[4,74,2],[7,71,1]],
  [[0,72,6]],[[4,64,1],[5,67,1],[6,70,1],[7,73,1]]
];
function quietOrbit(i,t){
  const bar=(i>>3)%16,k=i%8,second=i>=128;
  const [bass,...keys]=jazzChanges[bar],at=t+(k%2 ? .052 : 0);
  function tone(n,d,g,delay=0,shape='sine',slide=0){
    voice(band,shape,hz(n+slide),hz(n),at+delay,d,g);
  }
  if(k===0||k===5&&bar%2===0||k===3&&bar%2){
    keys.forEach((n,j)=>{
      tone(n,k ? .98 : 2.9,k ? .063 : .095,.012*j,'sine',-.065);
      tone(n+12,.25,.024,.012*j,'triangle');
    });
  }
  if(k===0||k===4||k===7&&bar%2){
    const n=k===7?jazzChanges[(bar+1)%16][0]-1:bass+(k===4?7:0);
    tone(n,k===7 ? .55 : 1.58,.36,0,'sine',.6);
    tone(n+12,.48,.072,0,'triangle');
  }
  if(k===0||k===5||second&&k===3&&bar%2===0)voice(band,'sine',115,34,at,.34,.48);
  if(k===2||k===6){
    voice(band,'noise',0,0,at+.027,.25,.09);
    tone(53,.14,.11,.03,'triangle',1);
  }
  voice(band,'noise',0,0,at,k===7 ? .13 : .056,k%2 ? .019 : .039);
  for(const [beat,n,d] of orbitMelody[bar])if(k===beat){
    const pitch=n-(second?12:0);
    tone(pitch,d*.54,.185,.015,second?'triangle':'sine',second?-.35:.03);
    tone(pitch+12,d*.28,.048,.02);
    tone(n,d*.33,.054,orbitStep*1.5);
    tone(n+12,d*.32,.025,orbitStep*3);
  }
  if(k===1&&bar%2===1){
    const bell=keys[3]+12;
    tone(bell,2.7,.074);tone(bell+.09,2.3,.044);
    tone(bell+7,1.9,.039,.54);tone(bell+12,1.4,.025,1.08);
  }
}
const ascent={file:'ascent.mp3',name:'ASCENT',offset:0};
const redline={file:'redline-orbit.mp3',name:'REDLINE ORBIT',offset:0};
const tracks=[
  ['AFTERBURN',playStep,step,512],
  [redline.name,redline],
  ['PACIFIC AFTERGLOW',cityPop,cityStep,512],
  ['BLACKOUT SIGNAL',blackout,pocket,256],
  ['FATE ENGINE (LO-FI)',symphony,eighth,256],
  ['SKY BREAKER',skyBreaker,stride,512],
  ['LOW TIDE AT DOCK NINE',lowTide,bluesStep,288],
  ['QUIET ORBIT',quietOrbit,orbitStep,256]
];
// The prologue has its own score and leaves track one ready for combat.
// "Neon Dawn" — a bright, syncopated attract loop in A major.
let title=false;
const channels={music:true,effects:true,voices:true};
export function audioSettings(){return {...channels};}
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
const fanfare=[
  [76,0,73,76,81,0,80,76],[78,0,76,73,76,0,0,73],
  [74,78,81,0,83,81,78,76],[80,0,76,0,71,73,74,76],
  [81,0,85,0,88,85,83,81],[80,0,76,73,76,80,81,0],
  [78,0,81,83,86,0,85,81],[83,0,80,76,0,71,73,76]
];
function neon(i,t){
  const bar=Math.floor(i/8)%8,k=i%8,n=fanfare[bar][k];
  const root=[45,42,38,40,45,37,38,40][bar];
  const play=(m,d,v,w='triangle',delay=0)=>voice(band,w,hz(m),hz(m),t+delay,d,v);
  if(n){
    play(n,.39,.17,'square');play(n-12,.48,.26);
    play(n,.28,.058,'triangle',.27);
    if(i%128>=64)play(n+7,.28,.08,'sawtooth');
  }
  play(root+(k%2?12:0),.3,.32);
  if([0,3,6].includes(k)){play(root+19,.24,.12,'sawtooth');play(root+24,.32,.12);}
  if(k%4===0||k===5)voice(band,'sine',150,30,t,.23,.55);
  if(k%4===2)voice(band,'noise',0,0,t,.18,.2);
  voice(band,'noise',0,0,t+.09,.045,.064);
}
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
let bank,radioBus,radioSource,cueId=0;
function loadVoices(){
  if(!bank)bank=fetch(new URL('./voices.bin',import.meta.url)).then(async response=>{
    if(!response.ok)throw Error('Voice bank unavailable');
    const bytes=await response.arrayBuffer();
    const start=4+new DataView(bytes).getUint32(0,true);
    const clips=JSON.parse(new TextDecoder().decode(bytes.slice(4,start)));
    return {bytes,start,clips};
  }).catch(()=>{bank=null;return null;});
  return bank;
}
async function playRadio(line,id){
  const context=ac;
  try{
    let bytes;
    if(line===crewLine){
      const response=await fetch(new URL('./kharn.mp3',import.meta.url));
      if(!response.ok)return;
      bytes=await response.arrayBuffer();
    }else{
      const pack=await loadVoices();
      const entry=pack?.clips[line];
      if(!entry)return;
      const [offset,length]=entry,from=pack.start+offset;
      bytes=pack.bytes.slice(from,from+length);
    }
    if(id!==cueId||context!==ac)return;
    const decoded=await context.decodeAudioData(bytes);
    if(id!==cueId||context!==ac||document.hidden||muted||!channels.voices)return;
    const source=context.createBufferSource();
    source.buffer=decoded;source.connect(radioBus);
    source.onended=()=>{source.disconnect();if(radioSource===source)radioSource=null;};
    radioSource=source;source.start();
  }catch{/* Captions remain available if this device cannot decode a line. */}
}
function hush(){
  cueId++;
  if(radioSource){radioSource.stop();radioSource=null;}
  if(speaking)globalThis.speechSynthesis?.cancel();
  speaking=false;
}
export function endPrologue(){
  title=false;hush();prologue=false;beat=0;track=0;next=ac?ac.currentTime+.05:0;
}
export function dialogue(actor,line){
  hush();
  if(!channels.voices||!line||muted||!ac||document.hidden)return;
  if(touchAudio()||line===crewLine||actor==='H + L + M + A'){
    resume();
    if(actor.startsWith('GLITCH'))sfx('comms');
    playRadio(line,cueId);return;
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
export function trackName(){return tracks[track][0];}
export function nextTrack() {
  if(title||prologue)return;
  if(recording?.clip===redline)stopRecording();
  redline.offset=0;
  track=(track+1)%tracks.length;beat=0;
  if(ac){next=ac.currentTime+.15;mix();}
}
function schedule() {
  if (paused || recording || ac?.state!=='running' || muted || document.hidden) return;
  if (next<ac.currentTime) next=ac.currentTime+.02;
  while (next<ac.currentTime+.14) {
    if(title){neon(beat++,next);next+=30/148;continue;}
    if(prologue){
      overture(beat++,next);next+=.25;
      continue;
    }
    const [,play,interval,length]=tracks[track];
    if(play===redline)return; // mixScore owns playback until the clip ends.
    play(beat,next);
    next+=interval;
    if(++beat===length){beat=0;track=(track+1)%tracks.length;mix();return;}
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
    recording=null;
    master=ac.createGain();master.gain.value=.5;
    master.connect(ac.createDynamicsCompressor()).connect(ac.destination);
    band=ac.createGain();band.connect(master);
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
// An impact scene inherits the current encounter. This keeps Ascent running
// even after the last boss is removed from the combat roster.
let boss=false,paused=false,recording=null;
function loadClip(clip){
  if(clip.loading||clip.buffer||clip.failed)return;
  const context=ac;
  clip.loading=fetch(new URL('./'+clip.file,import.meta.url))
    .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();})
    .then(data=>context.decodeAudioData(data))
    .then(buffer=>{clip.buffer=buffer;mix();})
    .catch(()=>{
      clip.failed=true;
      if(clip===redline&&tracks[track][1]===redline)nextTrack();
      else mix();
    }).finally(()=>{clip.loading=null;});
}
function stopRecording(){
  if(!recording)return;
  const {source,gain,started,clip}=recording;
  clip.offset=(clip.offset+Math.max(0,ac.currentTime-started))%clip.buffer.duration;
  source.onended=null;source.stop();source.disconnect();gain.disconnect();
  recording=null;
}
function mixScore(){
  if(channels.music&&(mode==='battle'||boss))loadClip(ascent);
  const playlist=!title&&!prologue&&mode!=='end';
  const clip=boss&&!ascent.failed?ascent:playlist&&tracks[track][1]===redline?redline:null;
  if(recording&&(recording.clip!==clip||paused||muted||!channels.music))stopRecording();
  if(!clip||paused||muted||!channels.music)return;
  if(clip.failed){nextTrack();return;}
  if(!clip.buffer){loadClip(clip);return;}
  const volume=clip===ascent?1:mode==='impact' ? .12 : mode==='dock' ? .38 : 1;
  if(recording){
    recording.gain.gain.setTargetAtTime(volume,ac.currentTime,.07);
    return;
  }
  const source=ac.createBufferSource(),gain=ac.createGain();
  source.buffer=clip.buffer;source.loop=clip===ascent;
  gain.gain.value=volume;
  source.connect(gain).connect(master);
  source.onended=()=>{
    if(recording?.source!==source)return;
    recording=null;source.disconnect();gain.disconnect();
    clip.offset=0;nextTrack();
  };
  recording={source,gain,clip,started:ac.currentTime};
  source.start(ac.currentTime,clip.offset);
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
export function soundLabel() { return muted?'M   UNMUTE':recording?.clip===ascent?'ASCENT   /   M MUTE':title?'NEON DAWN   /   M MUTE':prologue?'ASHES OF EARTH   /   M MUTE':ac?tracks[track][0]+'   /   N NEXT   M MUTE':'KEY / CLICK FOR SOUND'; }
export function scene(name) {
  if (mode===name) return;
  const inBattle=name==='boss'||(name==='impact'&&boss);
  if(boss&&!inBattle){
    stopRecording();ascent.offset=0;
    if(ascent.failed)ascent.failed=false;
  }
  boss=inBattle;
  mode=name;mix();engine(false);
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
  source.connect(effects);source.start(time);
}

export function sfx(id,index=0) {
  if(!channels.effects||!ac||muted||document.hidden)return;
  if(ac.state!=='running'){resume();if(ac.state!=='running')return;}
  const t=ac.currentTime;
  if(t-(last.get(id)??-1)<(id==='blast' ? .11 : .065))return;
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
