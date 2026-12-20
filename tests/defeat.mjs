import assert from 'node:assert/strict';
import * as s from '../state.js';
import {pages} from '../story.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';

const c=new Proxy(()=>c,{get:(_,k)=>k===Symbol.toPrimitive?()=>1:c});
s.setCanvas({width:960,height:540});s.setCtx(c);
function start(id){
  s.resetGame();s.setWave(id);spawnWave(id);
  for(const group of [s.run.pending,s.enemies,s.tanks,s.walkers,s.mechs,s.tunnels])group.length=0;
  tryAdvanceWave();s.run.panel=352;renderCinematic(c,960,540);
  Object.assign(s.player,{x:480,y:375,health:100000});
  return s.run.pair;
}
import {watchCommand,beginDefeat,defeatFrame} from '../drawing/defeat.js';
globalThis.document={createElement:()=>({getContext:()=>c})};
const lines=new Set();
function check(killed){
  const watched=watchCommand(),time=s.frameCount;
  for(const e of killed)e.health=0;
  assert(beginDefeat(watched));
  assert.equal(s.run.defeat.queue.length,killed.length);
  const queue=[...s.run.defeat.queue];
  for(const shot of queue){
    if(shot.e.page||shot.e.goody||shot.e.rook){
      assert(shot.line);lines.add(shot.line);
    }
    for(const t of [0,11,40,shot.blast+6,shot.blast+61]){
      shot.tick=t;
      defeatFrame(c,960,540);
      assert.equal(s.ctx,c);
    }
  }
  assert(!s.run.defeat);
  assert.equal(s.frameCount,time);
  assert(!beginDefeat(watchCommand()));
}
for(const page of pages){
  const {ai,pilot}=start(page.id);
  check([pilot,ai]);
}
start(1);
const mid=[{rook:true,type:'triangle',size:64,pilot:'Rook',relic:'lens'},
  {goody:true,type:'command-ship',size:86,pilot:'Goody',heading:1}];
s.enemies.push(...mid);
check(mid);
assert.equal(lines.size,pages.length+2);
console.log('PASS all commander, partner, Rook and Goody defeats, simultaneous kills and clock freeze');
