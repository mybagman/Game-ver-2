// Run from the repo root with @napi-rs/canvas and ffmpeg installed.
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {sortie} from '../drawing/sortie.js';
for(let i=0;i<5;i++){
  const canvas=createCanvas(480,270),c=canvas.getContext('2d');
  const encoder=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','480x270','-r','24','-i','-','-an','-vcodec','libx264','-threads','2','-pix_fmt','yuv420p','-crf','24','-movflags','+faststart','clips/'+i+'.mp4'],{stdio:['pipe','ignore','inherit']});
  for(let frame=0;frame<144;frame++){
    sortie(c,i,frame/24);
    if(!encoder.stdin.write(canvas.data()))await once(encoder.stdin,'drain');
  }
  encoder.stdin.end();
  if((await once(encoder,'exit'))[0])throw Error('Encoding failed');
}
