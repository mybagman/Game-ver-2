import {hitChaff} from './prism.js';
import {railWake} from './classActions.js';
import {armed,wingman} from './glitch.js';
import {strikeStar} from './king.js';
import {hitWreck} from './graveyard.js';
import {mirrorHit,interceptLight} from './chameleon.js';
// railgun.js - Rail gun weapon system for Gold Star (replaces homing missiles)
import {drawSlug} from './drawing/bullets.js';
import * as state from './state.js';
import { createExplosion } from './utils.js';

const RAILGUN_FIRE_INTERVAL = 90; // 1.5 seconds at 60fps
const RAILGUN_PROJECTILE_SPEED = 25; // Very fast projectile
const RAILGUN_LIFETIME = 30; // frames (~0.5 seconds)
// Designed for lined-up patrols. Secondary hits lose energy.
export const piercingRanks=[
  null,{damage:24,pierceCount:2},{damage:32,pierceCount:3},{damage:40,pierceCount:4}
];

export function updateRailGunSystem() {
  // Update cooldown for gold star rail gun
  if (state.goldStar.railGunCooldown > 0) {
    state.goldStar.railGunCooldown--;
  }
  
  // Fire rail gun from gold star based on railGunLevel
  if (!state.run.kit?.fusionBay && armed() && state.goldStar.alive && state.goldStar.railGunLevel > 0 && state.goldStar.railGunCooldown === 0) {
    // Ballistics can target the projector directly.
    const validTargets = state.enemies.filter(e => e.health>0 && (state.run.kit?.id===0||e.type !== "reflector") && !e.shift && !e.guard && !state.protectedLang(e));
    
    if (validTargets.length > 0) {
      // Find nearest enemy to aim at
      const target = findNearestEnemy(state.goldStar.x, state.goldStar.y, validTargets);
      
      if (target) {
        if(state.run.kit?.id===0)wingman().ammo--;
        // Calculate direction towards target
        const dx = target.x - state.goldStar.x;
        const dy = target.y - state.goldStar.y;
        const angle = Math.atan2(dy, dx);
        
        // Rail gun damage and pierce count scale with level
        const {damage,pierceCount}=piercingRanks[state.goldStar.railGunLevel];
        state.pushRailGunShot({
          x: state.goldStar.x,
          y: state.goldStar.y,
          vx: Math.cos(angle) * RAILGUN_PROJECTILE_SPEED,
          vy: Math.sin(angle) * RAILGUN_PROJECTILE_SPEED,
          angle: angle,
          life: RAILGUN_LIFETIME,
          damage: damage,
          pierceCount: pierceCount,
          hitEnemies: [], // Track which enemies have been hit to prevent multi-hits
          size: 8,
          charging: false, // Visual effect for charging animation
          chargeTime: 0
        });
      }
      
      state.goldStar.railGunCooldown = RAILGUN_FIRE_INTERVAL;
    }
  }
}

export function updateRailGunShots() {
  state.filterRailGunShots(shot => {
    // Update lifetime
    shot.life--;
    if (shot.life <= 0) {
      createExplosion(shot.x, shot.y, "cyan");
      return false;
    }
    
    // Update position
    const drag=state.coreDrag(shot);
    shot.x += shot.vx*drag;
    shot.y += shot.vy*drag;
    if(hitChaff(shot))return false;
    if(mirrorHit(shot,shot.damage)||interceptLight(shot,shot.damage,shot.damageType))return false;
    const wreck=hitWreck(shot,shot.damage);
    if(strikeStar(shot)&&--shot.pierceCount<=0)return false;
    if(wreck){shot.hitEnemies.push(wreck);shot.damage*=.75;
      if(--shot.pierceCount<=0)return false;
    }
    
    // Check bounds
    if (shot.x < -50 || shot.x > state.canvas.width + 50 ||
        shot.y < -50 || shot.y > state.canvas.height + 50) {
      return false;
    }
    
    if(shot.ballistic&&!wreck)railWake(shot);
    // Check collision with enemies (piercing damage)
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const enemy = state.enemies[i];
      
      // Skip if already hit this enemy
      if (enemy.health<=0 || state.protectedLang(enemy) || shot.hitEnemies.includes(enemy)) continue;
      
      const enemySize = enemy.size || 30;
      const dist = Math.hypot(enemy.x - shot.x, enemy.y - shot.y);
      
      if (dist < enemySize / 2 + shot.size / 2) {
        // Hit! Apply damage
        const elite=enemy.stage||enemy.page||enemy.rook||enemy.goody||enemy.lam||enemy.type==='heirloom';
        state.damageEnemy(enemy,shot.damage*(elite ? .6 : 1),shot.ballistic?'ballistic':'energy',{fusionShot:shot.fusionShot});
        shot.damage*=.75;
        shot.hitEnemies.push(enemy);
        
        // Create impact effect
        createExplosion(enemy.x, enemy.y, "yellow");
        
        // Create electric sparks
        for (let j = 0; j < 8; j++) {
          const sparkAngle = Math.random() * Math.PI * 2;
          state.pushExplosion({
            x: enemy.x,
            y: enemy.y,
            dx: Math.cos(sparkAngle) * 3,
            dy: Math.sin(sparkAngle) * 3,
            radius: 3 + Math.random() * 2,
            color: "rgba(100, 200, 255, 0.9)",
            life: 15
          });
        }
        
        // Check if piercing is exhausted
        shot.pierceCount--;
        if (shot.pierceCount <= 0) {
          // Create final explosion
          createExplosion(shot.x, shot.y, "orange");
          return false; // Remove shot
        }
      }
    }
    
    return true;
  });
}

function findNearestEnemy(x, y, enemies) {
  let nearest = null;
  let minDist = Infinity;
  
  for (const enemy of enemies) {
    const dist = Math.hypot(enemy.x - x, enemy.y - y);
    if (dist < minDist) {
      minDist = dist;
      nearest = enemy;
    }
  }
  
  return nearest;
}

export function drawRailGunShots(ctx) {
  for (const shot of state.railGunShots) {
    ctx.save();
    
    if(shot.ballistic){drawSlug(ctx,shot,shot.angle,true);ctx.restore();continue;}
    // Draw energy trail behind the shot
    const trailLength = 40;
    const trailX = shot.x - Math.cos(shot.angle) * trailLength;
    const trailY = shot.y - Math.sin(shot.angle) * trailLength;
    
    const gradient = ctx.createLinearGradient(trailX, trailY, shot.x, shot.y);
    gradient.addColorStop(0, "rgba(100, 200, 255, 0)");
    gradient.addColorStop(0.5, "rgba(100, 200, 255, 0.4)");
    gradient.addColorStop(1, "rgba(100, 200, 255, 0.8)");
    
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(trailX, trailY);
    ctx.lineTo(shot.x, shot.y);
    ctx.stroke();
    
    // Draw projectile core (bright elongated shape)
    ctx.translate(shot.x, shot.y);
    ctx.rotate(shot.angle);
    
    // Outer glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = "cyan";
    
    // Main projectile body (elongated rectangle)
    ctx.fillStyle = "rgba(150, 220, 255, 0.9)";
    ctx.fillRect(-shot.size * 1.5, -shot.size / 3, shot.size * 3, shot.size * 2 / 3);
    
    // Inner bright core
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    ctx.fillRect(-shot.size, -shot.size / 4, shot.size * 2, shot.size / 2);
    
    // Electric arcs around the shot
    const arcCount = 4;
    for (let i = 0; i < arcCount; i++) {
      const arcAngle = (i / arcCount) * Math.PI * 2 + (state.frameCount * 0.1);
      const arcRadius = shot.size * 1.2;
      const arcX = Math.cos(arcAngle) * arcRadius;
      const arcY = Math.sin(arcAngle) * arcRadius;
      
      ctx.strokeStyle = `rgba(100, 200, 255, ${0.6 + Math.sin(state.frameCount * 0.2 + i) * 0.3})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(arcX, arcY);
      ctx.stroke();
    }
    
    ctx.restore();
  }
}
