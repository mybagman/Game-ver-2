// node tests/night.mjs — exercise both branches using real, interruptible
// missiles and emitters, with controlled interceptions instead of a bot.
import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {nightRun,nightTurn,nightLabel,onRay,deckView} from '../night.js';
import {spawnWave,renderCinematic,tryAdvanceWave} from '../waveManager.js';
import {specialtyItems} from '../specialty.js';
import {wingman} from '../glitch.js';
import {flyIn} from '../encounter.js';
const c=new Proxy({},{get:(o,k)=>o[k]??(()=>c)});
s.setCanvas({width:1000,height:520});
function mission(intercept,burn,early=false){
  s.resetGame();s.setWave(6);s.setWaveTransition(false);s.cinematic.playing=false;
  const p=s.player,r=s.run;
  Object.assign(r,{page:null,preflight:false,guard:true});
  specialtyItems()[1].install();wingman();spawnWave(6);
  const z=r.night;
  Object.assign(p,{x:360,y:398,boostMeter:15});
  const seen=new Set(),visited=[],attacks={engines:0,shields:0,bridge:0};
  assert.equal(r.chapter.title,'Fire in the Night Sky');
  const decks=new Map(),relief=new Set();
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
    if(z.point){
      const {x,y,yaw}=deckView(z,1000,520);
      assert.equal(z.point.x,x);assert.equal(z.point.y,y);
      const samples=decks.get(z.phase)||[];
      samples.push(yaw);decks.set(z.phase,samples);
    }
    if(z.crash&&z.crash.age<z.crash.impact)assert.equal(z.crash.units.length,0);
    if(z.crash?.age-z.crash?.impact===25)assert(z.crash.units.every(e=>e.relief&&e.age>0&&e.flightX));
    if(z.crash?.age-z.crash?.impact===107)assert.equal(z.crash.units.length,7);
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
      if(e.relief)relief.add(e.type);
      if(e.type==='diver'&&e.health>0){
        assert.equal(e.part,z.point);
        if(e.age>0)assert(Math.abs(Math.sin(e.heading-Math.atan2(e.part.y-e.y,e.part.x-e.x)))<.001);
      }
      if(e.ordnance){
        if(!e.counted&&z.point&&!e.light){attacks[z.phase]++;e.counted=true;}
        if(intercept&&z.point)s.damageEnemy(e,1000,'kinetic');
      }else if(e.type==='bruce'){
        if(e.age>347)e.health=0;
      }else if(e.boss){
        if(z.outcome?.age>283||early&&z.phase==='bridge'&&z.age>=680)e.health=0;
      }else if(!e.nightUnit||z.phase==='ready'||e.age>270)e.health=0;
    }
    tryAdvanceWave();
    if(z.outcome?.age<400)assert(!r.page);
  }
  assert.deepEqual(visited,['launch','skim','orbit','bruce','fleet','mayday','engines','forward','shields','conning','ready','bridge']);
  for(const key of ['tank','launcher','dronePort','sentry','triangle','red-square','ace','pursuer','bruce','guardCruiser','emitter','warhead','aegis','raptor','goliath','bomb','arc','plasma','siege','isometric'])assert(seen.has(key),key);
  for(const phase of ['engines','shields','bridge']){
    const view=decks.get(phase);assert(Math.max(...view)-Math.min(...view)>.2);
  }
  assert(seen.has('diver')&&z.crash?.last);
  if(early)assert(z.crash.impact>300);
  assert.deepEqual([...relief],['tank','launcher','fighter']);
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
mission(true,false,true);
assert(win.peak>loss.peak);
assert(loss.bridgeCadence<win.bridgeCadence);
// A diving drone hits the rotating station once. If intercepted it does
// no damage. A live bridge shield takes the first hit.
function diveTest(shield,intercept){
  s.resetGame();s.setWave(6);s.setWaveTransition(false);s.cinematic.playing=false;
  specialtyItems()[1].install();
  const z=s.run.night=nightRun();
  const point={hp:200,max:200,shield,x:490,y:369,name:'bridge'};
  Object.assign(z,{phase:'bridge',point,age:350,parts:{bridge:point,engines:{hp:50}},
    nextBeam:1000,nextMissile:1000,nextDive:1000,goliath:{type:'goliath',health:100,age:0,x:800,y:50}});
  const drone={type:'diver',health:24,nightUnit:true,age:1,rate:4,part:point,
    x:488,y:338,ordnance:true,rigid:true};
  s.pushEnemy(z.goliath);s.pushEnemy(drone);
  if(intercept)s.damageEnemy(drone,1000,'ballistic');
  for(let i=0;i<16;i++)nightTurn(z,assert.fail);
  assert(drone.health<=0);
  return [point.hp,point.shield];
}
assert.deepEqual(diveTest(0,false),[181,0]);
assert.deepEqual(diveTest(26,false),[200,7]);
assert.deepEqual(diveTest(0,true),[200,0]);
console.log('Stage 7 slingshot, Bruce, fleet, Goliath, both bridge outcomes and Stage 8 handoff passed');
