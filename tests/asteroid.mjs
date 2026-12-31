// Run with node tests/asteroid.mjs. Clear patrols on a schedule to test the full route.
import '../game.js';
import * as s from '../state.js';
import {specialtyItems} from '../specialty.js';
import {wingman} from '../glitch.js';
import {spawnWave,tryAdvanceWave} from '../waveManager.js';
import {updateEnemies} from '../enemies.js';
import {updateLightning} from '../collisions.js';
import {rockHit} from '../asteroid.js';
import assert from 'node:assert/strict';
s.setCanvas({width:960,height:540});
s.resetGame();s.setWave(4);s.setWaveTransition(false);s.cinematic.playing=false;
const r=s.run,p=s.player;
Object.assign(r,{page:null,preflight:false,guard:true});
specialtyItems()[0].install();wingman();
Object.assign(p,{x:480,y:410,invulnerable:true,invulnerableTimer:30000});
spawnWave(4);
const z=r.belt,seen=new Set();
assert.equal(s.tunnels.length,0);
for(let i=0;i<9000&&!r.page;i++){
  s.incrementFrameCount();updateEnemies();updateLightning();
  for(const e of s.enemies){
    seen.add(e.type);
    if(!e.raider&&i%125===124)e.health=0;
    if(e.type==='disciple'){
      if(e.clock===1){
        assert.equal(e.pilot,'Sax');assert(e.maxHealth>=3000);
        assert(r.radio.includes('We have pushed past our limits!'));
      }
      if(e.clock===51){
        assert(s.lightning.some(l=>l.art==='photon'));
        for(let i=0;i<3;i++)s.bullets.push({owner:'player',x:e.x,y:e.y+90,dx:0,dy:-12});
      }
      if(e.clock===52){assert.equal(s.bullets.length,1);s.clearBullets();}
      if(e.clock===120){p.invulnerable=false;p.boostMeter=80;}
      if(e.clock===121){assert(p.boostMeter<80&&e.power>0);p.invulnerable=true;}
      if(e.clock===144)assert(s.lightning.some(l=>l.art==='laser'&&l.damage>5));
      if(e.clock===210){
        seen.add('drain');
        assert(!z.inside);s.damageEnemy(e,5000);
      }
    }
    if(e.emplacement&&e.y>300){
      const rock=z.rocks.find(b=>b.gun===e);
      s.damageEnemy(e,500);assert(e.health<=0&&rockHit(rock));
    }
  }
  if(s.lightning.some(l=>l.seeking>0))seen.add('missile');
  if(z.mines.length)seen.add('mine');
  const e=z.lang;
  if(e&&e.health>0){
    assert(!r.pair&&!s.cinematic.playing);
    if(e.clock===1)assert(r.radio.includes('I am unrelenting.'));
    if(e.clock===98){
      assert.equal(z.copies.length,2);
      assert(s.lightning.some(l=>l.damage===7)&&s.lightning.some(l=>l.damage===14));
      s.damageEnemy(e,2000);assert(!e.shieldActive&&e.health<e.maxHealth);
    }
    assert(z.squad.length<=5&&!(z.squad.length&&z.rocks.length));
    if(z.squad.length===5&&z.smoke.length)seen.add('ambush');
    if(z.rocks.length===2){
      assert.deepEqual(z.rocks.map(b=>b.gun.type).sort(),['rack','sentry']);
      seen.add('battery');
    }
    if(e.clock===119)assert(s.lightning.some(l=>l.art==='rocket'&&l.seeking>0));
    if(e.clock===130){
      assert(z.copies[0].x<p.x&&z.copies[1].x>p.x);
      s.damageEnemy(z.copies[0],1000);
    }
    if(e.clock>130&&e.clock<879)assert.equal(z.copies.length,1);
    if(e.clock===880){assert.equal(z.copies.length,2);seen.add('respawn');}
    if(e.clock===280){
      assert(e.shift&&z.smoke.length&&e.repairing);
      const hp=e.health;s.damageEnemy(e,500);assert.equal(e.health,hp);
    }
    if(e.clock===380){s.damageEnemy(e,50000);assert(e.health>0);}
    if(e.clock>=1124&&z.escape>=330&&!e.shift)s.damageEnemy(e,50000);
  }
  tryAdvanceWave();
}
for(const type of ['ambush','battery','drain','respawn','disciple','sentry','rack','missile','mine','lang','projection','reflector'])assert(seen.has(type),type);
assert(z.finished&&z.escape>=330);assert.equal(r.page,'travel');assert.equal(r.travel.next.id,5);
console.log('Stage 5 cleared',s.frameCount);
r.page=null;r.travel.advance();
assert.equal(s.wave,5);
assert.equal(r.belt,null);
assert.equal(r.chapter.name,'Rin Okada');
