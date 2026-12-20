import { apex } from '../voltron.js';
import { shape } from './ronin.js';
import * as state from '../state.js';

// Cheetah Man fighter
export function drawPlayer8Bit(ctx, player, zoom=1) {
  // Draw in local coordinates
  const size = player.size || 28;
  
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  
  // Apply rotation transformation
  ctx.translate(player.x, player.y);
  ctx.rotate(player.rotation + Math.PI / 2);
  if(zoom>1){
    ctx.scale(zoom,zoom);
    // One continuous rim reads against both the sunrise and deep space.
    ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(0,-19);
    for(const [x,y] of [[6,-6],[17,7],[15,13],[6,9],[2,15],[0,10],[-2,15],[-6,9],[-15,13],[-17,7],[-6,-6]])ctx.lineTo(x,y);
    ctx.closePath();
    ctx.strokeStyle='#04132c';ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle='#62ffdc';ctx.lineWidth=2.4;ctx.stroke();
  }
  
  // Stepped twin exhaust, aligned with the moving fighter.
  if (zoom>1 || player.vx || player.vy) {
    const boost = player.dashing || player.boosting || player.ramMode;
    const length = (boost ? 18 : 8) + 2 * (state.frameCount % 3);
    if(zoom>1){
      const end=14+(boost?16:player.vx||player.vy?9:4)+1.3*Math.sin(state.frameCount*.46);
      for(const x of [-4,4]){
        shape(ctx,boost?'#ff6925':'#00e9c0',x-3,11,x+3,11,x,end+3);
        shape(ctx,'#ffffff',x-1.6,11,x+1.6,11,x,end);
      }
    }else{
      for (const x of [-4, 4]) {
        ctx.fillStyle = boost ? '#ff6535' : '#117eff';
        ctx.fillRect(x - 2, size * .29, 4, length);
        ctx.fillStyle = boost ? '#fff5a3' : '#82ffff';
        ctx.fillRect(x - 1, size * .29, 2, length * .72);
      }
    }
  }
  // Swept vermilion plates, gold leading edges and a bright split canopy.
  ctx.scale(size/28,size/28);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    shape(ctx,'#100e23',0,-19,6,-6,17,7,15,13,6,9,2,15,0,10);
    shape(ctx,'#ffc43e',1,-15,5,-5,16,7,5,3);
    shape(ctx,'#d6273c',2,-6,15,7,14,10,5,7,2,11);
    shape(ctx,'#fff4ca',2,-3,12,4,16,7,6,4);
    shape(ctx,'#891936',4,1,9,10,4,8,1,12);
    shape(ctx,'#ffe8b6',0,-17,4,-4,2,9,0,11);
    shape(ctx,'#2d2745',0,-10,3,-3,0,6);
    shape(ctx,'#63ffff',0,-7,2,-3,0,3);
    ctx.restore();
  }


  if(zoom>1){
    // Keep a stable white centre even as the nose turns.
    ctx.fillStyle='#071021';ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,2.55,0,Math.PI*2);ctx.fill();
  }
  // invulnerability flicker overlay
  if (player.invulnerable) {
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(-size/2, -size/2, size, size);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// Draw thruster particles
function drawThrusterParticles(ctx, player) {
  if (!player.thrusterParticles || player.thrusterParticles.length === 0) return;
  
  ctx.save();
  ctx.globalCompositeOperation = 'lighter'; // Additive blending for glow effect
  
  for (const p of player.thrusterParticles) {
    const alpha = p.life / p.maxLife;
    const size = p.size * (0.5 + alpha * 0.5); // Shrink as they fade
    
    // Draw particle with gradient for better effect
    const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size);
    gradient.addColorStop(0, `hsla(${p.hue}, 100%, 70%, ${alpha * 0.9})`);
    gradient.addColorStop(0.5, `hsla(${p.hue}, 100%, 50%, ${alpha * 0.6})`);
    gradient.addColorStop(1, `hsla(${p.hue}, 100%, 30%, 0)`);
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  
  ctx.restore();
}

// replace drawPlayer rectangle with an 8-bit craft
export function drawPlayer(zoom=1) {
  // ensure any lingering canvas state is reset before drawing player
  state.ctx.save();
  state.ctx.filter = 'none';
  state.ctx.globalAlpha = 1;
  state.ctx.globalCompositeOperation = 'source-over';

  // determine some colors from player / environment for a more interesting craft
  state.player.hullColor = state.player.hullColor || (state.inAtmosphere ? "#c0e0ff" : "#88ff88");
  state.player.accentColor = state.player.accentColor || (state.inAtmosphere ? "#ffcc66" : "#00e0ff");
  state.player.cockpitColor = state.player.cockpitColor || "#222222";
  state.player.exhaustColor = state.player.exhaustColor || (state.inAtmosphere ? "rgba(255,200,100,0.85)" : "rgba(255,90,90,0.9)");

  // Draw thruster particles BEFORE the ship so they appear behind
  drawThrusterParticles(state.ctx, state.player);

  // draw 8-bit sprite centered on player.x, player.y
  if(state.player.voltronMode){
    state.ctx.save();
    state.ctx.translate(state.player.x,state.player.y);
    state.ctx.rotate(state.player.rotation+Math.PI/2);
    apex(state.ctx,0,0,.9,state.frameCount);
    state.ctx.restore();
  } else drawPlayer8Bit(state.ctx, state.player,zoom);
  
  // Ram Mode visual effect - energy aura around player
  if (state.player.ramMode) {
    const ramPulse = Math.sin(state.frameCount * 0.3) * 0.3 + 0.7;
    const ramRadius = state.player.size + 10;
    
    state.ctx.save();
    state.ctx.globalCompositeOperation = 'lighter';
    state.ctx.translate(state.player.x, state.player.y);
    
    // Outer energy ring (yellow/orange)
    const ramGrad = state.ctx.createRadialGradient(0, 0, 0, 0, 0, ramRadius);
    ramGrad.addColorStop(0, 'rgba(255, 200, 0, 0)');
    ramGrad.addColorStop(0.7, `rgba(255, 150, 0, ${0.4 * ramPulse})`);
    ramGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
    state.ctx.fillStyle = ramGrad;
    state.ctx.beginPath();
    state.ctx.arc(0, 0, ramRadius, 0, Math.PI * 2);
    state.ctx.fill();
    
    // Energy sparks around player
    for (let i = 0; i < 8; i++) {
      const sparkAngle = (i / 8) * Math.PI * 2 + state.frameCount * 0.1;
      const sparkDist = ramRadius * 0.8;
      const sparkX = Math.cos(sparkAngle) * sparkDist;
      const sparkY = Math.sin(sparkAngle) * sparkDist;
      state.ctx.fillStyle = `rgba(255, 200, 50, ${0.8 * ramPulse})`;
      state.ctx.beginPath();
      state.ctx.arc(sparkX, sparkY, 2, 0, Math.PI * 2);
      state.ctx.fill();
    }
    
    state.ctx.restore();
  }

  // firing indicator (small dot) when gold star aura active and either shooting or moving
  if (state.goldStarAura.active && (state.shootCooldown > 0 || (state.keys["arrowup"] || state.keys["arrowdown"] || state.keys["arrowleft"] || state.keys["arrowright"]))) {
    const indicatorDistance = (state.player.size / 2 + 8)*zoom;
    const dotX = state.player.x + Math.cos(state.firingIndicatorAngle) * indicatorDistance;
    const dotY = state.player.y + Math.sin(state.firingIndicatorAngle) * indicatorDistance;

    state.ctx.save();
    // No blur for performance
    state.ctx.fillStyle = "yellow";
    state.ctx.beginPath();
    state.ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
    state.ctx.fill();
    state.ctx.restore();

    state.setFireIndicatorAngle(state.firingIndicatorAngle + 0.15);
  }

  // Shield system rendering
  if (state.player.shieldActive && state.player.shieldHealth > 0) {
    const shieldRotation = state.frameCount * 0.03;
    const shieldHealthRatio = state.player.shieldHealth / state.player.maxShieldHealth;
    const shieldRadius = Math.max(state.player.size/2 + 18,24*zoom);
    
    state.ctx.save();
    state.ctx.translate(state.player.x, state.player.y);
    state.ctx.rotate(shieldRotation);
    
    // Hexagonal shield pattern (8-bit style)
    state.ctx.strokeStyle = `rgba(100, 200, 255, ${0.4 + shieldHealthRatio * 0.4})`;
    state.ctx.lineWidth = 2;
    
    // Draw hexagon shield
    state.ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x = Math.cos(angle) * shieldRadius;
      const y = Math.sin(angle) * shieldRadius;
      if (i === 0) state.ctx.moveTo(x, y);
      else state.ctx.lineTo(x, y);
    }
    state.ctx.closePath();
    state.ctx.stroke();
    
    // Shield glow
    state.ctx.fillStyle = `rgba(100, 200, 255, ${0.1 * shieldHealthRatio})`;
    state.ctx.fill();
    
    // Shield segments (decorative)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const x1 = Math.cos(angle) * shieldRadius;
      const y1 = Math.sin(angle) * shieldRadius;
      
      state.ctx.strokeStyle = `rgba(150, 220, 255, ${0.3 * shieldHealthRatio})`;
      state.ctx.lineWidth = 1;
      state.ctx.beginPath();
      state.ctx.moveTo(0, 0);
      state.ctx.lineTo(x1, y1);
      state.ctx.stroke();
    }
    
    state.ctx.restore();
  }

  // reflect aura ring (now deprecated, using shield system instead)
  if (state.player.reflectAvailable && !state.player.shieldActive) {
    state.ctx.save();
    state.ctx.strokeStyle = "cyan";
    state.ctx.lineWidth = 2;
    state.ctx.beginPath(); 
    state.ctx.arc(state.player.x, state.player.y, Math.max(state.player.size/2 + 14,23*zoom), 0, Math.PI*2); 
    state.ctx.stroke();
    state.ctx.restore();
  }

  state.ctx.restore();
}
