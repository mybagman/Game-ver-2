// Run from repo root with Node and FFmpeg (flite + libmp3lame).
// Each entry is an independent MP3 so phones only decode the current line.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pages} from '../story.js';
const read=p=>readFileSync(p+'.js','utf8');
const lines=new Map();
const add=(who,text)=>lines.set(text,who);
for(const [,actor,line] of read('openingCinematic').matchAll(/\[\d+,'([^']*)','([^']+)',\d+\]/g))add(actor,line);
const defeat=read('drawing/defeat');
const final=defeat.split('const finalLines=[')[1].split('];')[0].match(/'[^']+'/g);
if(final.length!==pages.length)throw Error('Check defeat dialogue');
for(const page of pages){
  add(page.name,page.line);add(page.name,final[page.id].slice(1,-1));
}
add('GLITCH',pages[3].opening);
const moon=read('lunar')+read('drawing/lunar');
for(const [,actor,line,last] of moon.matchAll(/\['([LAM])',\d+,'#[^']+','([^']+)','([^']+)'/g)){
  add(actor,line);add(actor,last);
}
for(const [,actor,line] of moon.matchAll(/(?:(?:radio|dialogue)\(|comms\(g,)'([^']+)','([^']+)'\)/g))add(actor,line);
add('H',moon.match(/fateLine='([^']+)'/)[1]);
for(const pilot of ['L','A'])add('M','Cover me. I can rebuild '+pilot+'!');
for(const [actor,...script] of [
  ['Julius','So you think you can escape? Face my squad!','noooo! I can’t think without you……','Ragggghhh!'],
  ['Brock','So you have defeated Julius.','I can feel it!','You are to defeat this insect, Goody!'],
  ['Kharn','Crew, strip that fighter for parts.','Cut the chain!','My saw is jammed!','Core overload!'],
  ['Goody','Attack, my children!','I’ll have my revenge!'],
  ['Rook','My king… I held the line.'],
  ['CHEETAH MAN','What is this sorcery?'],
  ['GLITCH','We’re entering an area of high solar winds.','It seems she can change the course of time.',
    'M seems to be the key to their survival. Take her down and we can defeat the rest.',
    'Cheetah! Cheetahhhhhh!','It’s not over yet!','Cheetah? Answer me.','Stay with me, Cheetah!']
])for(const line of script)add(actor,line);

const dir=mkdtempSync(join(tmpdir(),'circuit-'));
const index={},clips=[];
let offset=0;
try{
  for(const [line,actor] of lines){
    const tech=actor==='GLITCH';
    const [voice,rate]=tech?['slt',1.12]:actor.startsWith('ADMIRAL')?['awb',.92]:
      actor.startsWith('Julius')?['rms',.91]:actor.startsWith('Brock')?['awb',1.06]:
      actor==='H'?['slt',1.06]:actor==='L'?['slt',.94]:actor==='M'?['slt',1]:
      actor==='Kharn'?['awb',.86]:actor==='A'?['rms',1.11]:actor==='Goody'?['kal16',.95]:['rms',1];
    const text=line.replace('Cheetahhhhhh!', 'Cheetah!').replaceAll('’',"'").replaceAll('…',', ').replace(/no{3,}/i,'No')
      .replace(/Rag+hh+h|Naaargghh/i,'Aaargh').replace(/\bL\b/g,'Ell').replace(/\bM\b/g,'Em')
      .replace(/rebuild A!/,'rebuild Ay!').replace(/^A, Em/,'Ay, Em');
    writeFileSync(join(dir,'line.txt'),text);
    const filter=['silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.025',
      'aresample=16000','asetrate='+Math.round(16000*rate),'aresample=16000',
      'highpass=f=115','acompressor=threshold=0.09:ratio=3:makeup=2.2',
      ...(line.includes('Cheetahhh')?['atempo=0.76']:[]),
      ...(tech?['aecho=0.86:0.85:38:0.26']:[]),'alimiter=limit=0.88:level=0'];
    const clip=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','flite=textfile=line.txt:voice='+voice,
      '-af',filter.join(','),'-c:a','libmp3lame','-b:a','32k','-f','mp3','pipe:1'],{cwd:dir});
    index[line]=[offset,clip.length];clips.push(clip);offset+=clip.length;
  }
  // Match the four pilots' vowel timing while retaining separate pitches.
  const line='You can’t stop all of us!';
  writeFileSync(join(dir,'line.txt'),"You can't stop all of us!");
  const layers=[['slt',1.06],['slt',.94],['slt',1],['rms',1.11]];
  const inputs=layers.map(([voice,rate],i)=>
    'flite=textfile=line.txt:voice='+voice+',aresample=16000,asetrate='+Math.round(16000*rate)+
    ',aresample=16000,atempo='+(1/rate)+',adelay='+(i*13)+'[v'+i+']');
  const mix='[v0][v1][v2][v3]amix=inputs=4:normalize=0,highpass=f=115,acompressor=threshold=0.16:ratio=3:makeup=1.8,alimiter=limit=0.88:level=0';
  const chorus=execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',[...inputs,mix].join(';'),
    '-c:a','libmp3lame','-b:a','48k','-f','mp3','pipe:1'],{cwd:dir});
  index[line]=[offset,chorus.length];clips.push(chorus);offset+=chorus.length;
  const meta=Buffer.from(JSON.stringify(index)),size=Buffer.alloc(4);size.writeUInt32LE(meta.length);
  writeFileSync('voices.bin',Buffer.concat([size,meta,...clips]));
  console.log(clips.length+' dialogue clips, '+offset+' bytes');
}finally{rmSync(dir,{recursive:true});}
