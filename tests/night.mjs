// node tests/night.mjs — exercise both branches using real, interruptible
// missiles and emitters, with controlled interceptions instead of a bot.
import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {nightTurn,nightLabel,onRay} from '../night.js';
import {spawnWave,renderCinematic,tryAdvanceWave} from '../waveManager.js';
import {specialtyItems} from '../specialty.js';
import {wingman} from '../glitch.js';
import {flyIn} from '../encounter.js';
const c=new Proxy({},{get:(o,k)=>o[k]??(()=>c)});
s.setCanvas({width:1000,height:520});
function mission(intercept,burn){
  s.resetGame();s.setWave(6);s.setWaveTransition(false);s.cinematic.playing=false;
  const p=s.player,r=s.run;
  Object.assign(r,{page:null,preflight:false,guard:true});
  specialtyItems()[1].install();wingman();spawnWave(6);
  const z=r.night;
  Object.assign(p,{x:360,y:398,boostMeter:15});
  const seen=new Set(),visited=[],attacks={engines:0,shields:0,bridge:0};
  assert.equal(r.chapter.title,'Fire in the Night Sky');
  let peak=0,wasShielded,quad=false,bridgeCadence;
  for(let i=0;i<17000&&!r.page;i++){
    if(s.cinematic.playing){
      assert.equal(z.phase,'ready');if(visited.at(-1)!=='ready')visited.push('ready');
      for(let j=1;j<=352;j++)assert.equal(renderCinematic(c,1000,520),j<352);
      assert.equal(z.goliath.screen.length,2);
      const hp=z.goliath.health,guard=z.goliath.screen[0];
      s.damageEnemy(z.goliath,33,'ballistic');
      assert.equal(guard.shieldHealth,184);assert.equal(z.goliath.health,hp);
      wasShielded=z.point.shield>0;
    }
    if(visited.at(-1)!==z.phase)visited.push(z.phase);
    assert(nightLabel(z));
    s.incrementFrameCount();flyIn();
    if(!intercept&&z.phase==='bridge'&&!r.ingress){p.x=60;p.y=230;} // leave the bridge unguarded
    p.boosting=burn&&z.phase==='skim'&&z.age===420;
    if(p.boosting)p.y=403;
    s.filterEnemies(e=>e.health>0);
    nightTurn(z,()=>{});
    if(z.tilt===1)seen.add('isometric');
    if(z.phase==='skim')peak=Math.max(peak,z.assist);
    if(z.phase==='bridge'&&z.age===135)bridgeCadence=z.nextMissile-z.age;
    if(z.bombs.length)seen.add('bomb');
    for(const b of z.beams){
      if(b.age>=b.delay)seen.add(b.kind);
      assert(onRay(b,{x:(b.origin.x+b.end.x)/2,y:(b.origin.y+b.end.y)/2,size:20}));
    }
    if(z.phase==='bridge'&&s.lightning.filter(b=>b.art==='rocket').length>=4)quad=true;
    s.clearLightning();s.explosions.length=0;
    for(const e of s.enemies){
      seen.add(e.type);
      if(e.ordnance){
        if(!e.counted&&z.point&&!e.light){attacks[z.phase]++;e.counted=true;}
        if(intercept&&z.point)s.damageEnemy(e,1000,'kinetic');
      }else if(e.type==='bruce'){
        if(e.age>347)e.health=0;
      }else if(e.boss){
        if(z.outcome?.age>283)e.health=0;
      }else if(!e.nightUnit||z.phase==='ready'||e.age>270)e.health=0;
    }
    tryAdvanceWave();
    if(z.outcome?.age<400)assert(!r.page);
  }
  assert.deepEqual(visited,['launch','skim','orbit','bruce','fleet','mayday','engines','forward','shields','conning','ready','bridge']);
  for(const key of ['tank','launcher','dronePort','sentry','triangle','red-square','ace','pursuer','bruce','guardCruiser','emitter','warhead','aegis','raptor','goliath','bomb','arc','plasma','siege','isometric'])assert(seen.has(key),key);
  assert(quad&&z.finished&&z.outcome&&r.page==='travel');
  assert.equal(z.burn,burn);
  assert.equal(z.parts.engines.hp>0,intercept);
  assert.equal(z.parts.shields.hp>0,intercept);
  assert.equal(wasShielded,intercept);
  assert.equal(z.outcome.saved,intercept);
  assert.equal(z.parts.bridge.hp>0,intercept);
  assert.equal(r.travel.next.id,7);
  r.page=null;r.travel.advance();assert(!r.night&&s.wave===7);
  assert(Object.values(attacks).every(n=>n>1));
  return {peak,bridgeCadence};
}
const win=mission(true,true),loss=mission(false,false);
assert(win.peak>loss.peak);
assert(loss.bridgeCadence<win.bridgeCadence);
console.log('Stage 7 slingshot, Bruce, fleet, Goliath, both bridge outcomes and Stage 8 handoff passed');
