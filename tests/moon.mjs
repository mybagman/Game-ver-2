// node tests/moon.mjs. Exercise the real convoy scheduler, cinematic, combat
// and stage refit. Advance the patrol fights with scheduled damage.
import '../game.js';
import assert from 'node:assert/strict';
import * as s from '../state.js';
import {specialtyItems} from '../specialty.js';
import {wingman} from '../glitch.js';
import {spawnWave,tryAdvanceWave,renderCinematic} from '../waveManager.js';
import {flyIn} from '../encounter.js';
import {updatePlayerMovement,updateBullets} from '../updates.js';
import {updateEnemies} from '../enemies.js';
import {checkBulletCollisions,updateLightning} from '../collisions.js';
import {updateHomingMissiles} from '../homingMissiles.js';
import {moonRoute,moonMotion,terrain,sectorSpacing,lunarTilt} from '../moon.js';
import {insideBeam} from '../owen.js';
import {camera} from '../drawing/flyover.js';
import {deployJackie,prismTurn,toothLock,hitChaff,routeName,hideout} from '../prism.js';
import {aim} from '../touch.js';

const canvas={width:1000,height:440};
const surface=new Proxy({},{get:(obj,k)=>obj[k]??(()=>surface)});
const p=s.player;
s.setCanvas(canvas);
s.resetGame();s.setWave(5);s.setWaveTransition(false);s.cinematic.playing=false;
const r=s.run;
Object.assign(r,{page:null,guard:true,preflight:false});
specialtyItems()[1].install();wingman();
spawnWave(5);
const z=r.moon;
assert.equal(r.chapter.name,'Jackie');assert.equal(r.chapter.item,'Tooth');
assert(!r.belt&&!r.pair&&!s.tunnels.length);
assert.deepEqual([0,.4,.61,.9,1].map(p=>terrain(p).side),[0,1,1,0,0]);
assert.equal(terrain(1).dark,1);
Object.assign(p,{x:452,y:230,vx:0,vy:0,invulnerable:true,invulnerableTimer:50000});
z.wells=[{x:p.x,y:p.y,radius:180}];
moonMotion(p,p.x,p.y);assert(p.y>231);
p.vy=0;p.boosting=true;moonMotion(p,p.x,p.y);assert.equal(z.pull,0);
p.boosting=false;z.wells=[];
s.keys.d=true;updatePlayerMovement();s.keys.d=false;const stop=p.x;
updatePlayerMovement();assert(p.x>stop,'coast on release');

// The camera starts at the original combat coordinates, rises into true
// isometric projection, then lands at the next set of combat coordinates.
for(const h of [440,746]){
  const floor=h*.835;
  const flat=camera(1000,h,floor,0),air=camera(1000,h,floor,1);
  assert.deepEqual(flat.xy(-250,70,49),[250,floor-49]);
  const [x,y]=air.xy(0,0);
  const vectors=[[100,0,0],[0,100,0],[0,0,100]].map(v=>{
    const [a,b]=air.xy(...v);return [a-x,b-y];
  });
  for(const v of vectors)assert(Math.abs(Math.hypot(...v)-Math.hypot(...vectors[0]))<1e-6);
  assert(Math.abs(Math.atan2(vectors[0][1],vectors[0][0])+Math.PI/6)<1e-6);
}

const zones=new Set(),seen=new Set(),steps=[],traces=[],passes=[];
let start,previous,arriving;
const count=(group,type)=>group.filter(e=>e.type===type).length;
for(let i=0;i<12000&&!s.cinematic.playing;i++){
  s.incrementFrameCount();updateEnemies();updateLightning();
  if(z.wells.length)seen.add('well');
  zones.add(z.zone);
  const a=aim();if(a)assert(Number.isFinite(a.x+a.y),'finite aim at '+i);
  for(const e of s.enemies){
    seen.add(e.type);
    if(e.entry?.across)seen.add('horizontal');
    if(e.patrol&&e.entry&&!e.entry.across&&z.cleared)seen.add('ascent');
    if(e.patrol&&e.type==='triangle')assert(e.speed>1.5);
    if(e.escort)assert(e.maxHealth>=20);
    if(e.emplacement&&e.flightX!=null)assert(Number.isFinite(e.flightY));
    if(!e.moonUnit&&!z.crossing&&!z.base&&i%113===100)s.damageEnemy(e,1e6);
  }
  if(z.crossing){
    const q=z.crossing;
    assert(!z.base&&r.pending[0].group.flight===11);
    if(q.tick===1){
      passes.push([q.from?.index??null,q.to?.index??null]);
      start=previous=z.across;
      if(q.from)assert(q.from.rubble.length>0&&q.from.units.every(e=>e.health<=0));
    }
    assert(z.across>=previous&&q.tilt>=0&&q.tilt<=1);
    previous=z.across;
    if(q.tick===q.duration/2){
      assert.equal(q.tilt,1);
      assert(Math.abs(z.across-start-canvas.width*sectorSpacing/2)<1e-6);
    }
    if(q.to){
      assert(!q.to.units.some(e=>e.emplacement&&s.enemies.includes(e)),'no premature targets');
      arriving=q.to;
    }
    if(q.tick===q.duration){
      assert.equal(q.tilt,q.to?.command?1:0);
      assert(Math.abs(z.across-start-canvas.width*sectorSpacing)<1e-6);
    }
  }
  if(z.base){
    const b=z.base,t=b.age;
    assert(z.high===1&&z.side===1);
    assert.equal(r.pending[0].group.flight,11);
    if(t===1){
      assert.equal(b,arriving);
      steps.push(b.index);
      const n=type=>count(b.units,type);
      for(const type of ['red-square','triangle']){
        const e=b.units.find(u=>u.type===type);
        assert(e&&s.enemies.includes(e)&&e.entry?.across&&!e.boss&&!e.moonUnit);
        assert(e.speed>1.5&&e.health>30);
      }
      for(const e of b.units.filter(e=>e.emplacement)){
        assert(s.enemies.includes(e)&&e.x>0&&e.x<canvas.width&&!e.shift);
        if(e.type!=='tank')assert.equal(e.flightX,0);
      }
      switch(b.index){
        case 0: assert(n('generator')===2&&n('launcher')&&n('tank'));break;
        case 1: assert(n('supply')&&n('magazine')&&n('ace')===5);break;
        case 2: assert(n('dock')&&n('cannon')&&n('launcher'));break;
        case 3: assert(n('radar')&&n('fighter')&&n('cannon')&&n('launcher'));break;
        case 4: assert(b.units.find(e=>e.type==='hq').pilot==='Owen'&&n('mega')===2&&n('cannon')>2&&n('launcher')>1);break;
      }
    }
    if(t===60)assert(b.units.filter(e=>!e.moonUnit).every(e=>!e.entry));
    if(b.index===1&&t===108)assert(s.lightning.filter(e=>e.art==='laser').length>=5);
    if(b.index===2&&t===96)assert(b.launches===1&&count(b.units,'fighter')===1);
    if(b.index===4){
      assert.equal(lunarTilt(z),1);
      if(t===110){
        const ray=b.command.guns[0].beam;
        assert(ray.radius>15&&ray.length>canvas.width);
        const x=ray.x+120*ray.dx,y=ray.y+120*ray.dy;
        assert(insideBeam(ray,{x,y,size:12}));
        assert(!insideBeam(ray,{x:x-55*ray.dy,y:y+55*ray.dx,size:12}));
        seen.add('heavy shot');
      }
      if(t===180){
        const reserve=b.units.filter(e=>e.deployed);
        assert.deepEqual(reserve.map(e=>e.type),['fighter','fighter','tank','launcher']);
        assert(reserve.every(e=>e.drive>33&&s.enemies.includes(e)));
      }
      if(t===250){
        const [a,b2]=b.command.posts.filter(e=>e.type==='cannon');
        s.damageEnemy(a,1e6);s.damageEnemy(b2,1e6);
      }
      if(t===275){
        const roof=b.command.roof;
        assert.deepEqual(roof.map(e=>e.type),['cannon','launcher']);
        assert(roof.every(e=>e.rise>0&&e.rise<1&&s.enemies.includes(e)));
      }
      if(t===409){
        assert(b.command.roof.every(e=>e.rise===1&&e.flash>0&&b.units.includes(e)));
        assert.equal(b.command.posts.filter(e=>e.roof).length,2);
      }
      if(t===230){
        assert(!b.command.guns[0].beam&&b.command.guns[1].beam);
        s.damageEnemy(b.units.find(e=>e.deployed&&e.type==='fighter'),1e6);
      }
      if(t===475){
        assert.equal(b.launches,5,'only replace the missing fighter');
        assert.equal(b.units.filter(e=>e.deployed).length,4);
        s.damageEnemy(b.command.hq,1e6);
        for(const e of b.units)if(e.deployed)s.damageEnemy(e,1e6);
      }
      if(t===810){
        assert.equal(b.launches,5,'destroyed HQ must not launch another wave');
        assert(!b.units.some(e=>e.deployed));
      }
    }
    const end=b.command?810:216;
    if(t===end){
      const last=b.command?b.command.guns[0]:b.index===0?b.units.find(e=>e.type==='triangle'):b.units[0];
      for(const e of b.units)if(e!==last)s.damageEnemy(e,1e6);
      traces.push(last);
    }
    if(t===end+29){
      assert(!z.crossing&&traces.at(-1).health>0,'last target still holds the route');
      s.damageEnemy(traces.at(-1),1e6);
    }
  }
  tryAdvanceWave();
}
assert.deepEqual([...zones],[0,1,2,3,4,5,6,7]);
assert.deepEqual(steps,[0,1,2,3,4]);assert(traces.every(e=>e.health<=0));
assert.deepEqual(passes,[[null,0],[0,1],[1,2],[2,3],[3,4],[4,null]]);
for(const k of ['well','horizontal','ascent','heavy shot','tank','cannon','outpost','launcher','reflector','triangle','red-square'])assert(seen.has(k),k);
assert(s.cinematic.playing&&z.cleared&&z.dark===1);
for(let i=1;i<=352;i++){
  assert(!z.battle);
  assert.equal(renderCinematic(surface,1000,440),i<352);
}
assert(s.enteringBattle()&&r.deployed&&r.pair===null);
const b=z.battle,{tooth,carrier,cruisers}=b;
assert.equal(cruisers.length,2);assert.equal(toothLock(),tooth);
assert.equal(tooth.maxHealth,3000);
let fired=0;
const hurt=amount=>{assert(amount>=30);fired++};
for(let i=1;i<=590;i++){
  s.incrementFrameCount();flyIn();prismTurn(b,hurt);
  assert(b.wing.length<=5);
  if(i===104){
    assert(cruisers.every(q=>q.y>carrier.y&&q.y<p.y));
    const q=cruisers.find(e=>e.cover&&e.shieldActive);
    const hp=carrier.health,screen=q.shieldHealth;
    s.damageEnemy(carrier,10,'ballistic');assert.equal(carrier.health,hp);
    assert.equal(q.shieldHealth,screen-20);
    s.damageEnemy(carrier,10,'kinetic');assert.equal(carrier.health,hp-10);
    const cloud=b.chaff[0],at={x:cloud.x,y:cloud.y};
    s.pushBullet({...at,dx:0,dy:3,owner:'player',damage:10,size:9,missile:true});
    checkBulletCollisions();
    assert(!s.bullets.length&&s.explosions.length>0);
    for(let n=0;n<4;n++)assert(hitChaff(at));
    assert.equal(cloud.left,0);
  }
  if(i===141){
    const clouds=b.chaff.filter(c=>c.smoke);
    assert.equal(clouds.length,2);
    const distance=e=>Math.hypot(e.x-p.x,e.y-p.y);
    assert(cruisers.every((e,j)=>distance(clouds[j])<distance(e)));
    assert(distance(tooth)<Math.max(...cruisers.map(distance)));
    assert(hitChaff(clouds[0]));
  }
  if(i===245)assert.equal(b.beacons.length,3);
  if(i===273)assert.equal(b.prism.beams.length,6);
  if(i===352)assert(!b.prism&&!b.beacons.length&&fired===1);
}
assert.equal(b.wing.length,5);assert.equal(b.launched,5);
assert(s.lightning.some(l=>l.art==='rocket')&&s.lightning.some(l=>l.art==='quad'));
b.wing[0].health=0;
for(let i=0;i<230;i++)prismTurn(b,hurt);
assert.equal(b.wing.length,5);assert.equal(b.launched,6);

// A closer target and an existing long-range lock both yield to Tooth.
b.chaff=[];
Object.assign(tooth,{x:910,y:70});
const near=b.wing[2];Object.assign(near,{x:150,y:350});
const missile={x:80,y:270,owner:'player',missile:true,carrierShot:true,age:0,dx:8,dy:0,lock:near,homing:true,size:8,damage:16};
s.pushBullet(missile);updateBullets();
assert.equal(missile.lock,tooth);assert(missile.dy<0);
const gold={x:80,y:265,vx:8,vy:0,life:80,size:8,targetId:near};
s.pushHomingMissile(gold);updateHomingMissiles();assert.equal(gold.targetId,tooth);
assert(gold.vy<0);
for(const q of cruisers)q.shieldActive=false;
for(const e of [tooth,carrier,...cruisers]){
  const before=e.health;
  for(let i=0;i<40;i++)s.damageEnemy(e,1e6,'ballistic',{fusionShot:true});
  assert(Math.abs(e.health-before+.04*e.maxHealth)<1e-6);
}
s.damageEnemy(tooth,1e6);
prismTurn(b,hurt);updateBullets();updateHomingMissiles();
assert(!toothLock()&&missile.lock!==tooth&&gold.targetId!==tooth);
assert(!b.prism&&!b.beacons.length&&!b.chaff.length);
s.damageEnemy(carrier,1e6);
for(const q of cruisers)s.damageEnemy(q,1e6);
for(const e of b.wing)s.damageEnemy(e,1e6);
// The interval with no live targets must not count as a mission clear.
updateEnemies();tryAdvanceWave();
assert(b.crash&&!r.page&&!s.enemies.length);
for(let i=0;i<340&&!b.wreck;i++){
  s.incrementFrameCount();updateEnemies();tryAdvanceWave();assert(!r.page);
}
assert(b.wreck&&b.wreck!==carrier&&!b.crash&&!b.finished);
assert.equal(b.wreck.health,b.wreck.maxHealth);
assert.equal(b.distance,hideout);assert.equal(b.lift,1);
s.clearLightning();
for(let i=0;i<220;i++){
  s.incrementFrameCount();updateEnemies();tryAdvanceWave();assert(!r.page);
}
assert(b.wing.length>0&&b.wing.length<=5);
for(const art of ['quad','rocket','ion'])assert(s.lightning.some(l=>l.art===art),art);
s.damageEnemy(b.wreck,1e6,'ballistic',{fusionShot:true});
assert(Math.abs(b.wreck.health-.96*b.wreck.maxHealth)<1e-6);
s.damageEnemy(b.wreck,1e6);
updateEnemies();tryAdvanceWave();
assert(b.finished&&!b.wing.length);
assert.equal(r.page,'travel');assert.equal(r.travel.next.id,6);
r.page=null;r.travel.advance();
assert.equal(s.wave,6);assert.equal(r.moon,null);assert.equal(r.chapter.name,'Goliath');

// Even a first-frame kill has to fly the entire route. Tooth fights on
// without a prism. Surviving escorts need to be dealt with after the wreck.
s.enemies.length=0;r.moon=moonRoute();deployJackie();
const second=r.moon.battle;second.carrier.health=0;
const route=new Set();
for(let i=0;i<1000;i++){
  prismTurn(second,assert.fail);
  route.add(routeName({...second,crash:null,wreck:null}));
  assert(second.wing.length<=5&&!second.finished);
}
assert.deepEqual([...route],['FAR SIDE','DESCENT','MARIA','HIGHLANDS','BASINS','RILLES','REGOLITH','HIDEOUT']);
assert(!second.beacons.length&&!second.prism&&second.launched===5);
assert.equal(toothLock(),second.tooth);
second.wreck.health=0;prismTurn(second,assert.fail);
assert(!second.finished);
for(const e of [second.tooth,...second.cruisers])e.health=0;
prismTurn(second,assert.fail);
assert(second.finished&&!second.wing.length);
console.log('Lunar route, six flyovers, HQ siege, prism, far-side crash, last stand and handoff passed');
