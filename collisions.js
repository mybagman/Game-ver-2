import {reach} from './energy.js';
import {divertArc,splitArc} from './conduits.js';
import {hitChaff} from './prism.js';
import {rockHit,guideRocket} from './asteroid.js';
import {damageType,drainShield,bypassesShield,shieldCost} from './shields.js';
import {railWake} from './classActions.js';
import {frontal,heavyDocked,cableHit} from './heavyGlitch.js';
import {capture} from './glitch.js';
import {denial} from './lunar.js';
import {landed,trackedDamage,breakStreak,energyStep} from './arsenal.js';
import {strikeStar} from './king.js';
import {field as specialField,defend,impact,absorb} from './specialty.js';
import {intercept} from './progression.js';
import {coverAt,hitWreck,splashWreck,leech} from './graveyard.js';
import {deflect} from './ranks.js';
import {interceptDroneShield,advanceShell} from './goody.js';
import {interceptLight,mirrorHit} from './chameleon.js';
import { sfx } from './sound.js';
import * as state from './state.js';
import { createExplosion } from './utils.js';

// Helper function to apply damage to player with shield absorption
function applyPlayerDamage(damage, guaranteed=false, canLeech=true, source=null, projectile=false, kind=null) {
  if (state.phased() || state.player.invulnerable || (!guaranteed && state.player.boosting)) return;
  if(!guaranteed&&state.player.ramMode)return;
  if(!guaranteed&&intercept())return;
  if(state.run.lastStand&&state.player.health<state.player.maxHealth*.35)damage*=1-.1*state.run.lastStand;
  damage *= (1-state.run.armour)*(1-(state.player.auraDamageReduction||0))*(state.player.voltronMode ? (state.run.path[0]?.lane===1 ? .1 : .25) : 1);
  const before=state.player.health;
  // Only a shield that can stop this hit counts toward lethal-hit checks or leech.
  const type=kind||damageType(source);
  const absorbedShield=!bypassesShield(type)&&state.player.shieldActive?state.player.shieldHealth/shieldCost(type):0;
  damage=defend(damage,guaranteed,absorbedShield);
  if(frontal(source,projectile))damage*=.9;
  if(!damage)return;
  if(state.run.kit?.id===2)state.run.kit.shieldAt=state.frameCount+180;
  breakStreak();
  sfx('hit');
  
  if (absorbedShield > 0) {
    const hit=drainShield(state.player,'shieldHealth',damage,type);
    absorb(hit.absorbed);
    state.player.health-=hit.remaining;
    if (hit.broken) {
      if(state.run.shield&&state.player.health>0&&!state.player.megatonneBombCooldown)state.player.fireMegatonneBomb=true;
      state.player.shieldActive = false;
      state.player.shieldHealth = 0;
      createExplosion(state.player.x, state.player.y, "cyan");
    }
  } else {
    state.player.health -= damage;
  }
  if(canLeech)leech(Math.min(damage,before+absorbedShield));
  const k=state.run.kit;
  if(k?.tank==='Sustain'&&state.player.health<before){
    k.hullHit=state.frameCount;
    if(state.player.health<=0){k.drain=k.refund=0;return;}
    if(k.mods[13]){
      if(!k.refund)k.refundAt=state.frameCount+120;
      k.refund+=(before-state.player.health)*.1*k.mods[13];
    }
  }
}

// Export for use in other modules
export { applyPlayerDamage };

export function updateLightning() {
  state.filterLightning(l => {
    if(l.wait>0){l.wait--;return true;}
    // Scale displacement only, so homing rounds keep their own velocity.
    const {run:r,goldStar:g,goldStarAura:a}=state;
    const slow=r.slow;
    const link=slow && a.active && g.alive && Math.hypot(l.x-g.x,l.y-g.y)<=a.radius*1.5 ? Math.max(.25,1-.12*slow) : 1;
    if(capture(l))return false;
    const factor=link*specialField(l);
    if(!factor)return false;
    if(l.destination)return advanceShell(l,factor);
    if(l.seeking>0)guideRocket(l);
    const x0=l.x,y0=l.y;
    l.x += l.dx*factor; l.y += l.dy*factor;
    if(state.run.belt&&rockHit(l))return false;
    if(state.run.yard&&coverAt(l))return false;
    if(mirrorHit(l,l.damage||15))return false;
    if(r.kit?.id===2&&cableHit(l,x0,y0))return false;

    if (!state.phased() && !l.hits?.has(state.player) && Math.hypot(l.x-state.player.x, l.y-state.player.y) < state.player.size/2+(l.water||0)) {
      l.hits?.add(state.player);
      if(!state.player.invulnerable&&!state.player.boosting&&!state.isKinetic(l)&&intercept(l))return false;
      if (state.player.reflectAvailable&&!state.isKinetic(l)) {
        state.pushLightning({x: l.x, y: l.y, dx: -l.dx, dy: -l.dy, size: l.size || 6, damage: l.damage || 15});
        state.pushReflectionEffect({x: l.x, y: l.y, dx: -l.dx, dy: -l.dy, life: 18, maxLife: 18});
        state.player.reflectAvailable = false;
        createExplosion(state.player.x, state.player.y, "cyan");
        return false;
      } else {
        const p=state.player,before=p.health+p.shieldHealth;
        // The breaker only adds damage against remaining shields.
        const extra=l.breaker&&!state.isKinetic(l)&&p.shieldActive?Math.min(12,Math.max(0,p.shieldHealth-l.damage)):0;
        applyPlayerDamage(l.damage+extra,false,true,l,true);
        if(l.surge&&p.health+p.shieldHealth<before&&!p.voltronMode&&
           !(r.empUntil>state.frameCount)&&!(r.surgeReady>state.frameCount)){
          r.empUntil=state.frameCount+54;
          r.surgeReady=state.frameCount+300;
          sfx('switch');
        }
        return false;
      }
    }

    if (!heavyDocked() && !l.hits?.has(state.goldStar) && state.goldStar.alive && !state.player.voltronMode && Math.hypot(l.x-state.goldStar.x, l.y-state.goldStar.y) < state.goldStar.size/2) {
      l.hits?.add(state.goldStar);
      if (state.goldStar.reflectAvailable) {
        state.pushLightning({x: l.x, y: l.y, dx: -l.dx, dy: -l.dy, size: l.size || 6, damage: l.damage || 15});
        state.pushReflectionEffect({x: l.x, y: l.y, dx: -l.dx, dy: -l.dy, life: 18, maxLife: 18});
        state.goldStar.reflectAvailable = false;
        createExplosion(state.goldStar.x, state.goldStar.y, "cyan");
        return false;
      } else {
        state.goldStar.health -= l.damage;
        if (state.goldStar.health <= 0) { state.goldStar.alive = false; state.goldStar.respawnTimer = 0; createExplosion(state.goldStar.x, state.goldStar.y, "gold"); }
        return false;
      }
    }
    return l.x >= -20 && l.x <= state.canvas.width+20 && l.y >= -20 && l.y <= state.canvas.height+20;
  });
  if(state.run.repulseAt===state.frameCount)state.filterLightning(l=>Math.hypot(l.x-state.player.x,l.y-state.player.y)>95);
}

// Helper function to get bullet damage
const weaponType=state.weaponType;
function getBulletDamage(bullet) {
  return bullet.damage || 10;
}

// Helper function to create spark effects when bullets hit
function createSparkEffect(x, y, count = 6) {
  const sparkColors = ["rgba(255, 200, 100, 0.9)", "rgba(255, 150, 50, 0.8)", "rgba(255, 255, 200, 0.9)"];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const speed = 2 + Math.random() * 3;
    state.pushExplosion({
      x: x,
      y: y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      radius: 2 + Math.random() * 3,
      color: sparkColors[i % sparkColors.length],
      life: 10 + Math.random() * 10
    });
  }
}

// Helper function to apply knockback from repulsor bullets
function applyKnockback(entity, bullet, force = 8) {
  if (!bullet.repulsor || entity.rigid || entity.moonUnit || entity.raider || entity.servo || entity.type==='heirloom' || entity.stage || entity.type === "molten-diamond") return;
  
  const dx = entity.x - bullet.x;
  const dy = entity.y - bullet.y;
  const dist = Math.hypot(dx, dy) || 1;
  
  entity.x += (dx / dist) * force;
  entity.y += (dy / dist) * force;
}

// Helper function to apply plasma AOE damage and mega cannon effects
function applyPlasmaAOE(bullet,direct=null) {
  if ((!bullet.plasma && !bullet.megaCannon) || !bullet.aoeRadius) return;
  
  const aoeRadius = bullet.aoeRadius;
  const aoeDamage = bullet.megaCannon ? (bullet.damage || 50) * 0.5 : (bullet.damage || 25) * 0.6;
  const splash={fusionShot:bullet.fusionShot};
  
  splashWreck(bullet,aoeRadius,aoeDamage);
  // Create explosion visual
  const debrisColor=bullet.ballistic?'#ffac45':'purple';
  const explosionColor = bullet.ballistic?'#ff762a':bullet.megaCannon ? "megashot" : "plasma";
  createExplosion(bullet.x, bullet.y, explosionColor);
  
  // Mega cannon specific EMP effect
  const hasEMP = bullet.megaCannon && bullet.empDuration > 0;
  
  // Create shockwave particles
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    state.pushExplosion({
      x: bullet.x,
      y: bullet.y,
      dx: Math.cos(angle) * 3,
      dy: Math.sin(angle) * 3,
      radius: 8,
      color: bullet.ballistic?(i%2?"#ffd077":"#b44d24"):"rgba(255, 100, 255, 0.8)",
      life: 20
    });
  }
  
  // Damage all enemies in AOE radius (and apply EMP for mega cannon)
  state.enemies.forEach(e => {
    if (!e) return;
    const dist = Math.hypot(e.x - bullet.x, e.y - bullet.y);
    if (dist <= aoeRadius) {
      if(e!==direct)state.damageEnemy(e,aoeDamage,weaponType(bullet),splash);
      // Apply EMP slow effect from mega cannon
      if (hasEMP) {
        e.slowTimer = bullet.empDuration;
        e.slowedBy = bullet.empStrength;
      }
      createExplosion(e.x, e.y, debrisColor);
    }
  });
  
  state.tanks.forEach(tank => {
    const dist = Math.hypot(tank.x - bullet.x, tank.y - bullet.y);
    if (dist <= aoeRadius) {
      state.damageEnemy(tank,aoeDamage,weaponType(bullet));
      if (hasEMP) {
        tank.slowTimer = bullet.empDuration;
        tank.slowedBy = bullet.empStrength;
      }
      createExplosion(tank.x, tank.y, debrisColor);
    }
  });
  
  state.walkers.forEach(walker => {
    const dist = Math.hypot(walker.x - bullet.x, walker.y - bullet.y);
    if (dist <= aoeRadius) {
      state.damageEnemy(walker,aoeDamage,weaponType(bullet));
      if (hasEMP) {
        walker.slowTimer = bullet.empDuration;
        walker.slowedBy = bullet.empStrength;
      }
      createExplosion(walker.x, walker.y, debrisColor);
    }
  });
  
  state.mechs.forEach(mech => {
    const dist = Math.hypot(mech.x - bullet.x, mech.y - bullet.y);
    if (dist <= aoeRadius) {
      state.damageEnemy(mech,aoeDamage,weaponType(bullet));
      if (hasEMP) {
        mech.slowTimer = bullet.empDuration;
        mech.slowedBy = bullet.empStrength;
      }
      createExplosion(mech.x, mech.y, debrisColor);
    }
  });
  
  state.dropships.forEach(dropship => {
    const dist = Math.hypot(dropship.x - bullet.x, dropship.y - bullet.y);
    if (dist <= aoeRadius) {
      dropship.health -= aoeDamage;
      if (hasEMP) {
        dropship.slowTimer = bullet.empDuration;
        dropship.slowedBy = bullet.empStrength;
      }
      createExplosion(dropship.x, dropship.y, debrisColor);
    }
  });
}

// Only intercept gunfire. Return a single bolt per burst so a spread
// cannot wipe out a player at point-blank range.
function pawnMirror(b,damage){
  const pawn=state.run.pair?.ai,shield=pawn?.mirror;
  if(!shield?.active||pawn.health<=0||b.megaCannon||Math.hypot(b.x-pawn.x,b.y-pawn.y)>40)return false;
  if(pawn.ramming)return true;
  const {absorbed}=drainShield(shield,'charge',damage,weaponType(b));
  const speed=Math.hypot(b.dx,b.dy);
  if(!shield.echo&&speed){
    state.pushLightning({x:b.x,y:b.y,dx:-5*b.dx/speed,dy:-5*b.dy/speed,
      size:7,damage:6,bondColor:'#64faff',wait:8});
    shield.echo=12;
  }
  if(!shield.charge){
    shield.active=false;
    createSparkEffect(b.x,b.y,10);
    if(damage>absorbed)state.damageEnemy(pawn,damage-absorbed,weaponType(b),b);
  }
  return true;
}

// Test the fuse after interceptors so a reflected missile cannot hit through a shield.
function hits(b,e,r){
  if(b.struck?.has(e))return false;
  if(b.heavy)r+=b.size*.45;
  const x=e.x-b.x,y=e.y-b.y,d=x*x+y*y;
  if(!b.missile||b.proximity===false)return d<r*r;
  const direct=d<r*r;
  if(!direct){
    if(!(d<=(r+32)**2)||x*b.dx+y*b.dy>0||e.health<=0)return false;
    b.damage*=.65;
  }
  sfx('airburst');
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    state.pushExplosion({x:b.x,y:b.y,dx:4*Math.cos(a),dy:4*Math.sin(a),
      radius:i%2?3:5,color:i%2?'#fffbd0':'#ff8727',life:10});
  }
  return true;
}

export function checkBulletCollisions() {
  for (let bi = state.bullets.length-1; bi >= 0; bi--) {
    const b = state.bullets[bi];
    if(!b.arc){checkStep(b,bi);continue;}
    traceArc(b,bi,divertArc(b));
  }
  function traceArc(b,bi,relay){
    // Trace short segments in one simulation tick. Each segment uses the
    // ordinary hit order, including mirrors, cover, wards and pierced targets.
    const {width,height}=state.canvas;
    const steps=Math.ceil(b.maxRange/9)+1;
    for(let j=0;j<steps&&state.bullets[bi]===b;j++){
      const step=energyStep(b,1);
      if(!step)break;
      if(relay&&Math.hypot(b.x-relay.q.x,b.y-relay.q.y)<=9*step+1e-7){
        b.arc.x=relay.q.x;b.arc.y=relay.q.y;
        state.bullets.splice(bi,1);
        for(const branch of splitArc(b,relay)){
          const index=state.bullets.push(branch)-1;
          traceArc(branch,index,null);
        }
        return;
      }
      b.x+=b.dx*step;b.y+=b.dy*step;
      if(b.x<0||b.x>width||b.y<0||b.y>height||!denial(b))break;
      checkStep(b,bi);
    }
    b.arc.x=b.x;b.arc.y=b.y;
    if(state.bullets[bi]===b)state.bullets.splice(bi,1);
  }
  function checkStep(b,bi){
    const damage = getBulletDamage(b);
    if(state.run.moon?.battle&&hitChaff(b)){
      state.bullets.splice(bi,1);return;
    }
    if(rockHit(b)||strikeStar(b)||hitWreck(b,b.heavy?damage*3:damage)){
      applyPlasmaAOE(b);
      state.bullets.splice(bi,1);return;
    }
    const weapon=weaponType(b);
    const stopped=!bypassesShield(weapon)&&(mirrorHit(b,damage)||interceptDroneShield(b,getBulletDamage(b))||
      interceptLight(b,getBulletDamage(b),weapon)||pawnMirror(b,getBulletDamage(b)));
    if(stopped||deflect(b,getBulletDamage(b))){
      state.bullets.splice(bi,1);
      return;
    }

    if(b.gun===5)railWake(b);
    for (let ti = state.tanks.length - 1; ti >= 0; ti--) {
      const tank = state.tanks[ti];
      if (hits(b,tank,30)) {
        const before=tank.health;
        state.damageEnemy(tank,getBulletDamage(b)*trackedDamage(b,tank),weaponType(b),b);
        landed(b,tank,before);
        createSparkEffect(b.x, b.y, 8); // Add spark effects on impact
        // Add smoke particles on damage
        for (let i = 0; i < 3; i++) {
          state.pushExplosion({
            x: tank.x + (Math.random() - 0.5) * 20,
            y: tank.y + (Math.random() - 0.5) * 20,
            dx: (Math.random() - 0.5) * 2,
            dy: -Math.random() * 3 - 1,
            radius: 6 + Math.random() * 4,
            color: "rgba(80, 80, 80, 0.6)",
            life: 30 + Math.random() * 20
          });
        }
        applyKnockback(tank, b, 5);
        applyPlasmaAOE(b); // Apply AOE before removing bullet
        if(!impact(b,tank))state.bullets.splice(bi, 1);
        createExplosion(tank.x, tank.y, "orange");
        break;
      }
    }

    if(state.bullets[bi]!==b)return;
    for (let wi = state.walkers.length - 1; wi >= 0; wi--) {
      const walker = state.walkers[wi];
      if (hits(b,walker,25)) {
        const before=walker.health;
        state.damageEnemy(walker,getBulletDamage(b)*trackedDamage(b,walker),weaponType(b),b);
        landed(b,walker,before);
        createSparkEffect(b.x, b.y, 8); // Add spark effects on impact
        // Add smoke particles on damage
        for (let i = 0; i < 3; i++) {
          state.pushExplosion({
            x: walker.x + (Math.random() - 0.5) * 20,
            y: walker.y + (Math.random() - 0.5) * 20,
            dx: (Math.random() - 0.5) * 2,
            dy: -Math.random() * 3 - 1,
            radius: 6 + Math.random() * 4,
            color: "rgba(80, 80, 80, 0.6)",
            life: 30 + Math.random() * 20
          });
        }
        applyKnockback(walker, b, 6);
        applyPlasmaAOE(b); // Apply AOE before removing bullet
        if(!impact(b,walker))state.bullets.splice(bi, 1);
        createExplosion(walker.x, walker.y, "cyan");
        break;
      }
    }

    if(state.bullets[bi]!==b)return;
    for (let mi = state.mechs.length - 1; mi >= 0; mi--) {
      const mech = state.mechs[mi];
      if (hits(b,mech,45)) {
        const before=mech.health;
        state.damageEnemy(mech,getBulletDamage(b)*trackedDamage(b,mech),weaponType(b),b);
        landed(b,mech,before);
        createSparkEffect(b.x, b.y, 10); // Add spark effects on impact
        // Add smoke particles on damage
        for (let i = 0; i < 4; i++) {
          state.pushExplosion({
            x: mech.x + (Math.random() - 0.5) * 40,
            y: mech.y + (Math.random() - 0.5) * 40,
            dx: (Math.random() - 0.5) * 2,
            dy: -Math.random() * 3 - 1,
            radius: 7 + Math.random() * 5,
            color: "rgba(80, 80, 80, 0.6)",
            life: 30 + Math.random() * 20
          });
        }
        applyKnockback(mech, b, 4);
        applyPlasmaAOE(b); // Apply AOE before removing bullet
        if(!impact(b,mech))state.bullets.splice(bi, 1);
        createExplosion(mech.x, mech.y, "yellow");
        break;
      }
    }

    if(state.bullets[bi]!==b)return;
    for (let di = state.dropships.length - 1; di >= 0; di--) {
      const dropship = state.dropships[di];
      if (hits(b,dropship,35)) {
        const before=dropship.health;
        state.damageEnemy(dropship,getBulletDamage(b)*trackedDamage(b,dropship),weaponType(b),b);
        landed(b,dropship,before);
        createSparkEffect(b.x, b.y, 8); // Add spark effects on impact
        // Add smoke particles on damage
        for (let i = 0; i < 3; i++) {
          state.pushExplosion({
            x: dropship.x + (Math.random() - 0.5) * 30,
            y: dropship.y + (Math.random() - 0.5) * 30,
            dx: (Math.random() - 0.5) * 2,
            dy: -Math.random() * 3 - 1,
            radius: 6 + Math.random() * 4,
            color: "rgba(80, 80, 80, 0.6)",
            life: 30 + Math.random() * 20
          });
        }
        applyKnockback(dropship, b, 3);
        applyPlasmaAOE(b); // Apply AOE before removing bullet
        if(!impact(b,dropship))state.bullets.splice(bi, 1);
        createExplosion(dropship.x, dropship.y, "orange");
        break;
      }
    }

    if(state.bullets[bi]!==b)return;
    for (let ei = state.enemies.length-1; ei >= 0; ei--) {
      const e = state.enemies[ei]; if (!e||state.protectedLang(e)||b.struck?.has(e)) continue;

      if (e.type === "mother-core") {
        for (let ci = e.cores.length - 1; ci >= 0; ci--) {
          const core = e.cores[ci];
          if (hits(b,core,25)) {
            core.health -= getBulletDamage(b)*trackedDamage(b,core);
            state.bullets.splice(bi, 1);
            createExplosion(core.x, core.y, "cyan");
            if (core.health <= 0) {
              e.cores.splice(ci, 1);
              state.addScore(50);
            }
            break;
          }
        }

        if(state.bullets[bi]!==b)break;
        if (e.cores.length === 0 && hits(b,e,e.size / 2)) {
          state.damageEnemy(e,getBulletDamage(b)*1.5*trackedDamage(b,e),weaponType(b),b); // Mother core takes 1.5x damage
          state.bullets.splice(bi, 1);
          createExplosion(e.x, e.y, "red");
          if (e.health <= 0) {
            createExplosion(e.x, e.y, "white");
            state.enemies.splice(ei, 1);
            state.addScore(500);
          }
          break;
        }
        continue;
      }

      if (e.type === "reflector") {
        if(bypassesShield(weapon))continue;
        if (hits(b,e,Math.max(e.width,e.height)*.6)) {
          state.bullets.splice(bi,1);
          state.damageEnemy(e,getBulletDamage(b)*trackedDamage(b,e),weapon,b);
          applyPlasmaAOE(b,e);
          if (e.health <= 0) { 
            createExplosion(e.x, e.y, "purple"); 
            state.enemies.splice(ei,1); 
            if (!e.fromBoss) { 
              state.addScore(20);
            } 
          }
          break;
        }
      } else {
        if (hits(b,e,(e.size||20)/2)) {
          const bulletDamage = getBulletDamage(b);
          const armour=e.ace?.item==='gauntlet'&&!e.braking ? .16:1;
          const before=e.health;
          state.damageEnemy(e,(b.owner === "player" ? bulletDamage*trackedDamage(b,e) : 6)*armour,weaponType(b),b);
          landed(b,e,before);
          applyPlasmaAOE(b,e);
          
          createSparkEffect(b.x, b.y, 6); // Add spark effects on impact
          
          // Add smoke particles on damage
          for (let i = 0; i < 2; i++) {
            state.pushExplosion({
              x: e.x + (Math.random() - 0.5) * 15,
              y: e.y + (Math.random() - 0.5) * 15,
              dx: (Math.random() - 0.5) * 2,
              dy: -Math.random() * 2 - 1,
              radius: 5 + Math.random() * 3,
              color: "rgba(80, 80, 80, 0.6)",
              life: 25 + Math.random() * 15
            });
          }
          
          // Track damage for blue triangle enemies to reduce speed
          if (e.type === "triangle") {
            e.damageTaken = (e.damageTaken || 0) + (b.owner === "player" ? bulletDamage : 6);
          }
          
          // Apply knockback from repulsor bullets
          applyKnockback(e, b, 8);
          if(!impact(b,e))state.bullets.splice(bi,1);
          if (e.health <= 0) {
            createExplosion(e.x, e.y, e.type === "triangle" ? "cyan" : e.type === "boss" ? "yellow" : e.type === "mini-boss" ? "orange" : e.type === "worm" ? "brown" : e.type === "dinosaur" ? "green" : "red");
            state.enemies.splice(ei,1);
            
            if (!e.fromBoss) {
              if(e.escort)state.addScore(3);
              else if (e.type === "boss") state.addScore(100);
              else if (e.type === "mini-boss") state.addScore(50);
              else if (e.type === "triangle") { state.addScore(10); }
              else if (e.type === "red-square") { state.addScore(10); }
              else if (e.type === "worm") { state.addScore(15); }
              else if (e.type === "dinosaur") { state.addScore(25); }
            }
          }
          break;
        }
      }
    }

    for (let di = state.diamonds.length-1; di >= 0; di--) {
      const d = state.diamonds[di];
      // Escorts already have real hitboxes in the normal enemy pass.
      if (state.bullets[bi]!==b) break;
      if (hits(b,d,d.size/2)) {
        if(d.type==='diamond'&&!d.vulnerable){
          createSparkEffect(b.x,b.y,4);state.bullets.splice(bi,1);break;
        }
        const exposed = d.partType === 'core' && d.parts.every(part => part.health <= 0);
        const damageMultiplier = d.vulnerable || exposed ? 1 : 0.3;
        const bulletDamage = getBulletDamage(state.bullets[bi]);
        let totalDamage = (state.bullets[bi].owner === "player" ? bulletDamage * 1.2 : 6) * damageMultiplier;
        
        // Apply damage reduction for molten-diamond boss parts
        if (d.damageReduction) {
          totalDamage *= (1 - d.damageReduction);
        }
        
        const before=d.health;
        state.damageEnemy(d,totalDamage*trackedDamage(b,d),weaponType(b),b);
        landed(b,d,before);
        applyPlasmaAOE(b,d);
        applyKnockback(d,b,3);
        if(!impact(b,d))state.bullets.splice(bi,1);
        if (d.health <= 0) { 
          createExplosion(d.x, d.y, "white"); 
          for (const a of d.attachments) {
            a.attachedTo = null;
            if (!state.enemies.includes(a) && a.health > 0) state.pushEnemy(a);
          } 
          state.diamonds.splice(di,1); 
          state.addScore(100); 
        }
        break;
      }
    }
  }
}

// Lightning Strike Weapon System
export function updateLightningStrikes() {
  // Create new lightning strikes if triggered
  if (state.fireLightningStrike) {
    createLightningStrike(state.consumeLightningStrike());
  }
  
  // Update existing lightning strikes
  state.filterLightningStrikes(strike => {
    strike.life--;
    if(Number.isFinite(strike.maxRange)){
      const i=strike.targets.findIndex((e,j)=>
        Math.hypot(e.x-strike.x,e.y-strike.y)>strike.maxRange||
        j&&Math.hypot(e.x-strike.targets[j-1].x,e.y-strike.targets[j-1].y)>strike.maxRange);
      if(i!==-1)strike.targets.length=i;
      if(!strike.targets.length)return false;
    }
    
    // Apply damage to chained enemies
    if (strike.life > 0) {
      strike.targets.forEach(target => {
        if(state.enemies.includes(target)||state.diamonds.includes(target)||state.tanks.includes(target)||
           state.walkers.includes(target)||state.mechs.includes(target)||state.dropships.includes(target)){
          // Apply continuous damage
          const damagePerFrame = state.run.kit?.id===1 ? .35 : 1;
          state.damageEnemy(target,damagePerFrame,strike.ballistic?'ballistic':'energy');
          
          // Visual feedback
          if (state.frameCount % 5 === 0) {
            createSparkEffect(target.x,target.y,4);
          }
        }
      });
    }
    
    return strike.life > 0;
  });
}

function createLightningStrike(level) {
  // The separate chain-lightning upgrade shares the Energy arc's reach.
  const limit=state.run.kit?.id===1?reach.arcPulse:Infinity;
  const allTargets = [
    ...state.enemies.filter(e => e.type !== "reflector" && e.health>0),
    ...state.diamonds.filter(d=>d.health>0&&d.vulnerable),
    ...state.tanks,
    ...state.walkers,
    ...state.mechs,
    ...state.dropships
  ].filter(e=>limit===Infinity||Math.hypot(e.x-state.player.x,e.y-state.player.y)<=limit);
  
  if (allTargets.length === 0) return;
  
  // Find closest target to player
  const sorted = allTargets
    .map(t => ({
      target: t,
      dist: Math.hypot(t.x - state.player.x, t.y - state.player.y)
    }))
    .sort((a, b) => a.dist - b.dist);
  
  if (sorted.length === 0) return;
  
  // Start with the nearest enemy
  const firstTarget = sorted[0].target;
  const targets = [firstTarget];
  
  // Chain to another nearby enemy if one exists
  if (sorted.length > 1) {
    // Find nearest enemy to the first target (for chaining)
    const chainTargets = allTargets
      .filter(t => t !== firstTarget)
      .map(t => ({
        target: t,
        dist: Math.hypot(t.x - firstTarget.x, t.y - firstTarget.y)
      }))
      .sort((a, b) => a.dist - b.dist);
    
    if (chainTargets.length > 0 && chainTargets[0].dist < 200 && chainTargets[0].dist<=limit) {
      targets.push(chainTargets[0].target);
    }
  }
  
  if (targets.length > 0) {
    // Create single lightning strike bolt (short duration for performance)
    const ballistic=state.run.kit?.id===0;
    sfx(ballistic?'buckshot':state.run.kit?.id===1?'arcPulse':'arcGun');
    state.pushLightningStrike({
      ballistic,x:state.player.x,y:state.player.y,targets,maxRange:limit,
      life: 12, // Shorter duration for better performance
      maxLife: 12,
      color: "rgba(100, 180, 255, 0.8)"
    });
    
    // Minimal visual feedback (reduced for performance)
    targets.forEach(target => {
      createSparkEffect(target.x,target.y,4);
    });
  }
}

// Ram mode collision system - player rams through enemies with shockwave
export function checkRamModeCollisions() {
  if (!state.player.ramMode) return;
  
  const ramLevel = state.player.ramLevel || 1;
  const baseDamage = 40;
  const damagePerLevel = 20; // 40, 60, 80 damage for levels 1-3
  const soak=state.run.kit?.tank==='Soak';
  const hullBonus=soak?Math.round(state.player.maxHealth*.2):0;
  const ramDamage = hullBonus+(baseDamage + (ramLevel - 1) * damagePerLevel)*(state.run.kit?.id===2?2+(state.run.kit.mods[8]||0)*.5:1);
  
  // Base shockwave radius scales with level
  const baseShockwaveRadius = 40;
  const shockwavePerLevel = 20; // 40, 60, 80 radius for levels 1-3
  const reach=state.run.kit?.tank==='Soak'?(state.run.kit.mods[16]||0)*20:0;
  const shockwaveRadius = baseShockwaveRadius + (ramLevel - 1) * shockwavePerLevel + reach;
  
  // Soak strikes each target once, even if knockback puts it in the blast.
  const struck=state.run.kit?.ramHits;
  const hitEnemies = [];
  
  // Check collision with regular enemies
  for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
    const enemy = state.enemies[ei];
    if(enemy.ramming)continue;
    if(struck?.has(enemy))continue;
    const dist = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
    
    if (dist < state.player.size + (enemy.size || 30) / 2) {
      state.damageEnemy(enemy,ramDamage,'kinetic');
      hitEnemies.push(enemy);
      
      // Knockback
      const dx = enemy.x - state.player.x;
      const dy = enemy.y - state.player.y;
      const mag = dist || 1;
      if(!enemy.emplacement&&!enemy.turret&&!enemy.servo){
        enemy.x += (dx / mag) * 30;
        enemy.y += (dy / mag) * 30;
      }
      
      if (enemy.health <= 0) {
        if (!enemy.fromBoss) {
          if (enemy.type === "triangle") { state.addScore(10); }
          else if (enemy.type === "red-square") { state.addScore(10); }
        }
        state.enemies.splice(ei, 1);
      }
    }
  }
  
  if(soak)for(const d of state.diamonds){
    if(struck?.has(d)||d.health<=0||d.type==='diamond'&&!d.vulnerable)continue;
    if(Math.hypot(d.x-state.player.x,d.y-state.player.y)<state.player.size+d.size/2){
      state.damageEnemy(d,ramDamage,'kinetic');hitEnemies.push(d);
    }
  }
  // Check collision with tanks
  for (let ti = state.tanks.length - 1; ti >= 0; ti--) {
    const tank = state.tanks[ti];
    if(struck?.has(tank))continue;
    const dist = Math.hypot(tank.x - state.player.x, tank.y - state.player.y);
    
    if (dist < state.player.size + 30) {
      tank.health -= ramDamage;
      hitEnemies.push(tank);
      
      // Knockback
      const dx = tank.x - state.player.x;
      const dy = tank.y - state.player.y;
      const mag = dist || 1;
      tank.x += (dx / mag) * 25;
      tank.y += (dy / mag) * 25;
    }
  }
  
  // Check collision with walkers
  for (let wi = state.walkers.length - 1; wi >= 0; wi--) {
    const walker = state.walkers[wi];
    if(struck?.has(walker))continue;
    const dist = Math.hypot(walker.x - state.player.x, walker.y - state.player.y);
    
    if (dist < state.player.size + 25) {
      walker.health -= ramDamage;
      hitEnemies.push(walker);
      
      // Knockback
      const dx = walker.x - state.player.x;
      const dy = walker.y - state.player.y;
      const mag = dist || 1;
      walker.x += (dx / mag) * 28;
      walker.y += (dy / mag) * 28;
    }
  }
  
  // Check collision with mechs
  for (let mi = state.mechs.length - 1; mi >= 0; mi--) {
    const mech = state.mechs[mi];
    if(struck?.has(mech))continue;
    const dist = Math.hypot(mech.x - state.player.x, mech.y - state.player.y);
    
    if (dist < state.player.size + 40) {
      state.damageEnemy(mech,ramDamage,'kinetic');
      hitEnemies.push(mech);
      
      // Knockback
      const dx = mech.x - state.player.x;
      const dy = mech.y - state.player.y;
      const mag = dist || 1;
      mech.x += (dx / mag) * 20;
      mech.y += (dy / mag) * 20;
    }
  }
  
  // If we hit anything, create shockwave effect with level-based radius
  if (hitEnemies.length > 0 && (struck || state.frameCount % 3 === 0)) {
    for(const target of hitEnemies)struck?.add(target);
    if(soak)for(const target of hitEnemies){
      if(target.health>0&&!target.shift&&!target.releasing)target.breachEnd=state.frameCount+120;
    }
    // Visual shockwave ring
    state.pushRedPunchEffect({
      x: state.player.x,
      y: state.player.y,
      maxR: shockwaveRadius,
      r: 0,
      life: 12,
      maxLife: 12,
      color: ramLevel === 3 ? "rgba(255, 100, 255, 0.9)" : ramLevel === 2 ? "rgba(255, 150, 100, 0.8)" : "rgba(255, 200, 100, 0.7)",
      fill: false,
      ring: true
    });
    
    // Shockwave particles
    const particleCount = 6 + ramLevel * 4; // More particles at higher levels
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      state.pushExplosion({
        x: state.player.x,
        y: state.player.y,
        dx: Math.cos(angle) * 5,
        dy: Math.sin(angle) * 5,
        radius: 4 + ramLevel,
        color: ramLevel === 3 ? "rgba(255, 100, 255, 0.9)" : ramLevel === 2 ? "rgba(255, 150, 100, 0.8)" : "rgba(255, 200, 100, 0.7)",
        life: 15
      });
    }
    
    // Apply shockwave AOE damage to nearby enemies
    const shockwaveAOEDamage = ramDamage * 0.4; // 40% of direct hit damage
    
    // AOE damage to enemies
    for (const enemy of state.enemies) {
      if(struck?.has(enemy))continue;
      const dist = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
      if (dist < shockwaveRadius && dist > state.player.size + (enemy.size || 30) / 2) {
        state.damageEnemy(enemy,shockwaveAOEDamage,'kinetic');
        struck?.add(enemy);
        createExplosion(enemy.x, enemy.y, "orange");
      }
    }
    
    // AOE damage to tanks
    for (const tank of state.tanks) {
      if(struck?.has(tank))continue;
      const dist = Math.hypot(tank.x - state.player.x, tank.y - state.player.y);
      if (dist < shockwaveRadius && dist > state.player.size + 30) {
        tank.health -= shockwaveAOEDamage;
        struck?.add(tank);
        createExplosion(tank.x, tank.y, "orange");
      }
    }
    
    // AOE damage to walkers
    for (const walker of state.walkers) {
      if(struck?.has(walker))continue;
      const dist = Math.hypot(walker.x - state.player.x, walker.y - state.player.y);
      if (dist < shockwaveRadius && dist > state.player.size + 25) {
        walker.health -= shockwaveAOEDamage;
        struck?.add(walker);
        createExplosion(walker.x, walker.y, "orange");
      }
    }
    
    // AOE damage to mechs
    for (const mech of state.mechs) {
      if(struck?.has(mech))continue;
      const dist = Math.hypot(mech.x - state.player.x, mech.y - state.player.y);
      if (dist < shockwaveRadius && dist > state.player.size + 40) {
        state.damageEnemy(mech,shockwaveAOEDamage,'kinetic');
        struck?.add(mech);
        createExplosion(mech.x, mech.y, "orange");
      }
    }
  }
}
