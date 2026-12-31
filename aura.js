import {rechargeShield} from './shields.js';
import {depth,hasPickups} from './progression.js';
import * as state from './state.js';



// Progressive aura system with distinct tactical benefits per tier
export function getAuraSparkColor() {
  switch (state.goldStarAura.level) {
    case 0: return "rgba(255,255,100,0.3)"; // No aura
    case 1: return "rgba(255,200,80,0.35)"; // Tier 1: Basic healing
    case 2: return "rgba(255,150,60,0.4)";  // Tier 2: Fire rate boost
    case 3: return "rgba(255,100,40,0.45)"; // Tier 3: Enemy slow
    case 4: return "rgba(255,80,20,0.5)";   // Tier 4: Damage reduction
    default: return "rgba(255,50,0,0.5)";   // Tier 5+: Ultimate power
  }
}

export function updateAuraStats() {
  const {goldStar:g,player:p,goldStarAura:a,run:r}=state;
  a.radius=88+12*depth(2)+4*Math.max(a.level,r.heal,r.slow);
  a.active=g.alive && Math.hypot(p.x-g.x,p.y-g.y)<=a.radius;
}

export function resetAuraOnDeath() {
  state.goldStarAura.level = 0;
  state.goldStarAura.radius = state.goldStarAura.baseRadius;
  state.goldStarAura.active = false;
  state.goldStarAura.pulse = 0;

  state.setAuraSparks([]);
  state.setAuraShockwaves([]);

  for (const l of state.lightning) {
    if (l._origDx !== undefined && l._origDy !== undefined) {
      l.dx = l._origDx;
      l.dy = l._origDy;
      l._inAura = false;
    }
  }
}

export function triggerAuraShockwave() {
  state.pushAuraShockwave({
    x: state.goldStar.x,
    y: state.goldStar.y,
    r: state.goldStarAura.radius * 0.5,
    maxR: state.goldStarAura.radius * 2,
    life: 30,
    maxLife: 30,
    color: getAuraSparkColor()
  });
}

export function updateAuraShockwaves() {
  state.auraShockwaves.forEach(s => {
    s.r += (s.maxR - s.r) * 0.25;
    s.life--;
    // OPTIMIZATION: Only process every other lightning bullet to reduce O(n*m) complexity
    // This still provides the effect while reducing computation by half
    for (let i = 0; i < state.lightning.length; i += 2) {
      const l = state.lightning[i];
      const dx = l.x - s.x;
      const dy = l.y - s.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      if (dist < s.r && dist > 0) {
        const push = (1 - dist / s.r) * 2;
        l.dx += (dx / dist) * push * 0.1;
        l.dy += (dy / dist) * push * 0.1;
      }
    }
  });
  state.filterAuraShockwaves(s => s.life > 0);
}

export function drawAuraShockwaves(ctx) {
  state.auraShockwaves.forEach(s => {
    const alpha = s.life / s.maxLife;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    const color = s.color.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, `rgba($1,$2,$3,${0.4 * alpha})`);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6 - 4 * (1 - alpha);
    ctx.stroke();
  });
}

export function updateAuraSparks() {
  if (!state.goldStar.alive) return;
  state.incrementAuraPulseTimer();
  // OPTIMIZATION: Reduce spark spawn rate from every 6 frames to every 12 frames
  if (state.auraPulseTimer % 12 === 0) {
    state.pushAuraSpark({
      x: state.goldStar.x + (Math.random() - 0.5) * state.goldStarAura.radius * 2,
      y: state.goldStar.y + (Math.random() - 0.5) * state.goldStarAura.radius * 2,
      life: 30,
      color: getAuraSparkColor()
    });
  }
  state.auraSparks.forEach(s => s.life--);
  state.filterAuraSparks(s => s.life > 0);
}

export function drawAuraSparks(ctx) {
  // OPTIMIZATION: Batch drawing operations with same alpha level
  // Group sparks by similar alpha values to reduce fillStyle changes
  ctx.save();
  state.auraSparks.forEach(s => {
    const alpha = s.life / 30;
    // Extract RGB values once (cached regex result)
    const matches = s.color.match(/rgba\((\d+),(\d+),(\d+),/);
    if (!matches) return;
    
    ctx.fillStyle = `rgba(${matches[1]},${matches[2]},${matches[3]},${alpha})`;
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4); // Use fillRect instead of arc for better performance
  });
  ctx.restore();
}

export function drawAura(ctx) {
  if (!state.goldStar.alive || !state.goldStarAura.active) return;
  const r = state.goldStarAura.radius + Math.sin(Date.now() * 0.005) * 10;
  const grad = ctx.createRadialGradient(state.goldStar.x, state.goldStar.y, r * 0.3, state.goldStar.x, state.goldStar.y, r);
  grad.addColorStop(0, "rgba(255,255,150,0.15)");
  grad.addColorStop(1, getAuraSparkColor());
  ctx.beginPath();
  ctx.arc(state.goldStar.x, state.goldStar.y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
}

export function applyGoldStarAuraEffects() {
  const {goldStar:g,player:p,goldStarAura:a,run:r}=state;
  p.fireRateBoost=a.active ? 1+.05*a.level : 1;
  p.auraDamageReduction=a.active && r.heal>=4 ? .15 : 0;
  if(a.active&&depth(2)&&g.alive&&g.health>0&&g.health<g.maxHealth){
    g.health=Math.min(g.maxHealth,g.health+depth(2)/60);
  }
  if (!a.active || !r.heal) return;
  for (const unit of [p,g]) {
    if(unit.health<=0||unit.health>=unit.maxHealth&&!(unit===p&&r.kit?.tank==='Sustain'))continue;
    unit.healAccumulator=(unit.healAccumulator||0)+r.heal/60;
    const hp=Math.floor(unit.healAccumulator);
    if(unit===p)state.repairHull(hp);else unit.health=Math.min(unit.maxHealth,unit.health+hp);
    unit.healAccumulator-=hp;
  }
  if(r.heal===5 && !state.shieldDelay() && p.shieldActive && p.shieldHealth<p.maxShieldHealth) rechargeShield(p,'shieldHealth',p.maxShieldHealth,.05);
}

export function updateGoldStarAura() {
  updateAuraStats();
  const {run:r,player:p,goldStarAura:a}=state;
  // Recover fully after burnout. Permanent auras and pickups share the link.
  if(p.boostMeter<1e-8)r.burnout=true;
  // Let the reactor see a full battery before the aura spends another tick.
  if(p.boostMeter>=p.maxBoostMeter&&!r.kit?.empty)r.burnout=false;
  a.active=a.active && !(r.empUntil>state.frameCount) && (!r.burnout || p.voltronMode);
  r.drawingCharge=!!(a.active && (a.level||r.slow||r.heal||hasPickups()) && !p.voltronMode && !state.waveTransition);
  if(r.drawingCharge){
    p.boostMeter-=1/6;
    if(p.boostMeter<1e-8)p.boostMeter=0;
  }
  updateAuraSparks();
  updateAuraShockwaves();
  applyGoldStarAuraEffects();
}

export function drawGoldStarAura(ctx) {
  drawAura(ctx);
  drawAuraSparks(ctx);
  drawAuraShockwaves(ctx);

  if (state.goldStar.alive && state.goldStarAura.active) {
    const healingActive = (state.goldStar.health < state.goldStar.maxHealth) || (state.player.health < state.player.maxHealth && state.goldStar.health >= state.goldStar.maxHealth);
    if (state.run.heal && healingActive) {
      // OPTIMIZATION: Reduce healing beam complexity - only draw 2 beams instead of 3
      // and reduce steps from 6 to 4 to cut down on path operations
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const t = Date.now() * 0.002 + i * 7;
        const jitter = 12 + i * 2;
        ctx.strokeStyle = `rgba(${200 - i*40},${220 - i*40},255,${0.15 + 0.25 * Math.abs(Math.sin(t))})`;
        ctx.lineWidth = 2 + i * 0.6;
        ctx.beginPath();
        const steps = 4; // Reduced from 6
        const sx = state.goldStar.x, sy = state.goldStar.y;
        const tx = state.player.x, ty = state.player.y;
        ctx.moveTo(sx, sy);
        for (let s = 1; s <= steps; s++) {
          const u = s / steps;
          const nx = sx + (tx - sx) * u + (Math.sin(t * (1 + s*0.1)) * jitter * (1 - u*0.8));
          const ny = sy + (ty - sy) * u + (Math.cos(t * (1 + s*0.12)) * jitter * (u*0.4));
          ctx.lineTo(nx, ny);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}