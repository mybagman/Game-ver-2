import {shape} from './ronin.js';
import * as state from '../state.js';

let tunnelCollisions = [];

export function drawDebris() {
  state.debris.forEach(d => {
    const alpha = d.life / d.maxLife;
    state.ctx.save();
    state.ctx.translate(d.x, d.y);
    state.ctx.rotate(d.rotation);
    state.ctx.fillStyle = `rgba(150,150,150,${alpha})`;
    state.ctx.fillRect(-d.size/2, -d.size/2, d.size, d.size);
    state.ctx.restore();
  });
}

export function drawTunnels() { 
  state.tunnels.forEach(t => { 
    if (t.active) { 
      state.ctx.fillStyle = "rgba(0,255,255,0.5)"; 
      state.ctx.fillRect(t.x, t.y, t.width, t.height); 
    }
  }); 
}

function ordnance(c,l){
  c.save();c.translate(l.x,l.y);c.rotate(Math.atan2(l.dy,l.dx));
  if(l.art==='rocket'){
    shape(c,'#ff6328',-5,-3,-21-Math.sin(state.frameCount)*4,0,-5,3);
    shape(c,'#ffcf56',-7,-6,4,0,-7,6);
    shape(c,'#edfaff',-6,-2,4,-2,9,0,4,2,-6,2);
    c.fillStyle='#e53628';c.fillRect(2,-2,3,4);
  }else if(l.art==='ion'){
    shape(c,'#ff803599',-38,0,-1,-10,8,0,-1,10);
    for(const [r,color] of [[18,'#ff8d393b'],[11,'#ff7730'],[7,'#fffad6']]){
      c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
    }
    c.rotate(state.frameCount*.14);c.strokeStyle='#ffe598';c.lineWidth=2;
    c.beginPath();c.ellipse(0,0,13,5,0,0,Math.PI*2);c.stroke();
  }else if(l.art==='quad'){
    shape(c,'#ed4c27',-18,0,-3,-4,5,-3,9,0,5,3,-3,4);
    c.fillStyle='#fff3ac';c.fillRect(-6,-2,11,4);
  }else if(l.art==='laser'){
    c.fillStyle='#1ce8ff';c.fillRect(-14,-2,19,4);
    c.fillStyle='white';c.fillRect(-10,-1,15,2);
  }else{
    shape(c,'#fa2357',-21,-5,8,0,-21,5,-9,0);
    shape(c,'#fff6ce',-7,-2,7,0,-7,2);
  }
  c.restore();
}
export function drawLightning() { 
  state.lightning.forEach(l => {
    if(l.wait>0){
      // A short muzzle glow for delayed volleys, with no extra sight lines.
      if(l.wait<=24&&l.bondColor){
        const c=state.ctx,u=1-l.wait/24;
        c.save();c.fillStyle=l.bondColor;c.globalAlpha=.18+.42*u;
        c.beginPath();c.arc(l.x,l.y,5+8*u,0,Math.PI*2);c.fill();
        c.fillStyle='#fff8bd';c.fillRect(l.x-3,l.y-3,6,6);c.restore();
      }
      return;
    }
    if(state.isKinetic(l)){
      const c=state.ctx,r=Math.max(3,(l.size||6)/2);
      c.save();c.translate(l.x,l.y);c.rotate(Math.atan2(l.dy,l.dx));
      c.fillStyle='#ff7029aa';c.fillRect(-3*r,-r*.45,2.5*r,r*.9);
      c.beginPath();c.moveTo(1.6*r,0);c.lineTo(0,-r);c.lineTo(-r,-r);
      c.lineTo(-r,r);c.lineTo(0,r);c.closePath();
      c.fillStyle='#fff4b3';c.fill();c.strokeStyle='#ff721b';c.lineWidth=2;c.stroke();
      c.restore();return;
    }
    if(l.art)return ordnance(state.ctx,l);
    if(l.bondColor){
      const c=state.ctx;
      if(l.destination){
        const r=l.power?18:10;
        c.save();c.strokeStyle=l.bondColor;c.lineWidth=2;
        c.beginPath();c.arc(l.x,l.y,r,0,7);c.fillStyle='#fff0a2';c.fill();c.stroke();c.restore();
      }
      c.save();c.translate(l.x,l.y);
      if(l.seeking!=null){
        c.rotate(Math.atan2(l.dy,l.dx));
        c.fillStyle='#ff6435';c.fillRect(-17,-2,12,4);
        c.fillStyle='#fff3c5';c.fillRect(-11,-1,7,2);
        c.beginPath();c.moveTo(10,0);c.lineTo(-7,-5);c.lineTo(-4,0);c.lineTo(-7,5);
        c.closePath();c.fill();c.strokeStyle='#ff6435';c.stroke();
        c.restore();return;
      }
      if(l.plasma){
        c.rotate(Math.atan2(l.dy,l.dx));
        for(let j=3;j>=0;j--){
          c.beginPath();c.arc(-6*j,0,10-j*2,0,7);
          c.fillStyle=j?'#de50ff85':'#ffe2ff';c.fill();
          c.strokeStyle='#e764ff';c.lineWidth=2;c.stroke();
        }
        c.restore();return;
      }
      if(l.water){
        c.rotate(Math.atan2(l.dy,l.dx));
        for(let j=0;j<4;j++){
          c.beginPath();c.arc(-j*10,3*Math.sin(state.frameCount*.3+j),l.water*(1-.18*j),0,7);
          c.fillStyle=j?'#338dffa0':'#398cff';c.fill();
          c.strokeStyle='#a7faff';c.lineWidth=2;c.stroke();
        }
        c.restore();return;
      }
      if(l.scatter)c.scale(.7,.7);
      c.rotate(Math.atan2(l.dy,l.dx));
      c.beginPath();c.arc(0,0,5,0,7);c.fillStyle='#fffbd9';c.fill();
      c.lineWidth=2;c.strokeStyle=l.bondColor;c.stroke();
      c.fillStyle=l.bondColor;c.fillRect(-12,-2,8,4);
      c.restore();return;
    }
    state.ctx.fillStyle = "cyan"; 
    state.ctx.fillRect(l.x-(l.size||6)/2, l.y-(l.size||6)/2, l.size||6, l.size||6);
  });
}

export function drawRedPunchEffects() {
  state.ctx.save();
  state.ctx.globalCompositeOperation = 'lighter';
  state.redPunchEffects.forEach(e => {
    const lifeFactor = Math.max(0, e.life / e.maxLife);
    if (e.fill) {
      state.ctx.beginPath();
      state.ctx.fillStyle = e.color;
      state.ctx.globalAlpha = lifeFactor * 0.9;
      state.ctx.arc(e.x, e.y, Math.max(2, e.r), 0, Math.PI*2);
      state.ctx.fill();
      state.ctx.globalAlpha = 1;
    } else {
      state.ctx.beginPath();
      state.ctx.strokeStyle = e.color;
      state.ctx.lineWidth = 6 * lifeFactor;
      state.ctx.arc(e.x, e.y, Math.max(2, e.r), 0, Math.PI*2);
      state.ctx.stroke();
    }
  });
  state.ctx.restore();
}

export function drawReentryEffects() {
  const ctx = state.ctx;
  const { wave, frameCount } = state;
  const width = state.canvas.width;
  const height = state.canvas.height;
  if (wave < 12) return;

  // Add validation to prevent non-finite values
  if (!isFinite(width) || !isFinite(height) || width <= 0 || height <= 0) {
    console.warn('[drawReentryEffects] Invalid canvas dimensions:', { width, height });
    return;
  }

  const intensity = Math.min((wave - 11) / 2, 1);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, `rgba(255, 100, 0, ${0.1 * intensity})`);
  gradient.addColorStop(1, `rgba(0, 0, 0, 0.7)`);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Reduced from 40*intensity to 15*intensity particles
  const particleCount = Math.floor(15 * intensity);
  for (let i = 0; i < particleCount; i++) {
    // Use deterministic positions based on particle index and frameCount
    const x = ((i * 127 + frameCount * 2) % width);
    const y = ((i * 83 + frameCount * 3) % height);
    const colorVar = ((i * 53) % 80);
    const alphaVar = ((i * 17) % 60) / 100;
    ctx.strokeStyle = `rgba(255,${120 + colorVar},0,${alphaVar})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const endX = x + ((i % 2 === 0 ? 1 : -1) * 3);
    const endY = y + 20 + ((i * 7) % 30);
    ctx.lineTo(endX, endY);
    ctx.stroke();
  }
}

export function drawExplosions(){ 
  state.explosions.forEach(ex => { 
    state.ctx.fillStyle = ex.color; 
    state.ctx.beginPath(); 
    state.ctx.arc(ex.x, ex.y, ex.radius, 0, Math.PI*2); 
    state.ctx.fill();
  }); 
}

export function updateAndDrawReflectionEffects() {
  for (let i = state.reflectionEffects.length - 1; i >= 0; i--) {
    const r = state.reflectionEffects[i];
    r.life--;
    state.ctx.save();
    state.ctx.globalCompositeOperation = 'lighter';
    state.ctx.fillStyle = "rgba(180,240,255," + (r.life / (r.maxLife || 20)) + ")";
    state.ctx.beginPath();
    state.ctx.arc(r.x, r.y, Math.max(1, r.life / 3), 0, Math.PI*2);
    state.ctx.fill();
    state.ctx.restore();
    if (r.life <= 0) state.reflectionEffects.splice(i, 1);
  }
}

export function triggerTunnelCollision(x, y) {
  // push a new collision with full life
  tunnelCollisions.push({ x, y, life: 20, maxLife: 20 });
}

export function drawTunnelCollisions() {
  const ctx = state.ctx;

  // iterate backwards to handle splice safely
  for (let i = tunnelCollisions.length - 1; i >= 0; i--) {
    const c = tunnelCollisions[i];
    // draw using current life
    const alpha = (c.life / c.maxLife);
    ctx.strokeStyle = `rgba(255,255,200,${alpha})`;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 10 + (c.maxLife - c.life), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(255,100,0,${alpha * 0.5})`;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fill();

    // decrement life and remove if expired
    c.life--;
    if (c.life <= 0) tunnelCollisions.splice(i, 1);
  }
}
