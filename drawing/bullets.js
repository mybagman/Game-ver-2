import {shape} from './ronin.js';
import * as state from '../state.js';

// Helper: draw a soft glowing trail for a bullet (if bullet has trail[]), otherwise just a subtle glow behind it.
function drawBulletTrail(ctx, b) {
  if (!b) return;
  const trail = b.trail || [];
  // draw older trail particles first (more transparent)
  for (let i = trail.length - 1; i >= 0; i--) {
    const t = trail[i];
    const alpha = (i + 1) / (trail.length + 1) * 0.35;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = (b.color || 'white');
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(t.x, t.y, Math.max(1, (b.size || 6) * (i+1) / (trail.length + 1)), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Draw boss-style bullet (big, glowing, possibly with an aura and pulse)
function drawBossBullet(ctx, b) {
  const x = b.x, y = b.y;
  const size = b.size || 10;
  const t = state.frameCount;
  // Outer glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = (Math.sin(t * 0.12 + (b.seed || 0)) * 0.15 + 0.85);
  const grad = ctx.createRadialGradient(x, y, 0, x, y, size * 3);
  grad.addColorStop(0, `rgba(255,200,80,${0.6 * pulse})`);
  grad.addColorStop(0.5, `rgba(255,120,20,${0.25 * pulse})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, size * 3, 0, Math.PI * 2);
  ctx.fill();

  // core
  // shadowBlur removed for performance
  ctx.fillStyle = b.color || "orange";
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  // shadowBlur removed for performance

  // rotating spikes to emphasize menace
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((t * 0.04) + (b.spin || 0));
  ctx.fillStyle = `rgba(255,160,60,${0.9 * pulse})`;
  for (let s = 0; s < 4; s++) {
    const angle = (s / 4) * Math.PI * 2;
    ctx.beginPath();
    const sx = Math.cos(angle) * (size + 6);
    const sy = Math.sin(angle) * (size + 6);
    ctx.moveTo(sx, sy);
    ctx.lineTo(Math.cos(angle) * (size + 14), Math.sin(angle) * (size + 14));
    ctx.lineTo(Math.cos(angle + 0.3) * (size + 6), Math.sin(angle + 0.3) * (size + 6));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();

  // subtle inner ring stroke
  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(255,220,150,${0.5 * pulse})`;
  ctx.arc(x, y, size + 6, 0, Math.PI * 2);
  ctx.stroke();
}

// Draw mini-boss-style bullet: sharper, cyan/blue, with electric accents
function drawMiniBossBullet(ctx, b) {
  const x = b.x, y = b.y;
  const size = b.size || 7;
  const t = state.frameCount;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // halo
  // shadowBlur removed for performance
  ctx.fillStyle = b.color || "cyan";
  ctx.beginPath();
  ctx.arc(x, y, size + 4 + Math.sin(t * 0.2) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // shadowBlur removed for performance

  // core diamond shape
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((t * 0.08 + (b.seed || 0)) % (Math.PI * 2));
  ctx.fillStyle = "#aaffff";
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // small electric sparks
  ctx.strokeStyle = `rgba(180,255,255,${0.6 + Math.sin(t * 0.3) * 0.2})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + (t * 0.05);
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (size + 6), y + Math.sin(a) * (size + 6));
    ctx.lineTo(x + Math.cos(a) * (size + 10 + Math.sin(t * 0.2 + i) * 2), y + Math.sin(a) * (size + 10 + Math.cos(t * 0.2 + i) * 2));
    ctx.stroke();
  }

  ctx.restore();
}

// NEW: drawBullets — support boss and mini-boss bullets with special effects/trails
const frontPoints=[]; // Reuse geometry across the glow and ripple passes.
// Adjacent rounds share one pressure front. An intercepted round leaves a
// break in the crest, and local slow fields bend it with the surviving shots.
function drawSonicFront(c,shots,first,last){
  const wave=shots[first].sonic;
  const age=state.frameCount-wave.born;
  const span=(last-first+1)*2;
  const width=Math.min(1,(age+1)/6);
  c.save();
  c.lineJoin='round';
  for(let i=0;i<=span;i++){
    const j=first+Math.min(last-first,i>>1);
    const b=shots[j];
    const a=wave.angle+(b.segment+(i-(j-first)*2-1)*.5)*wave.spread;
    const point=frontPoints[i]??={};
    point.x=Math.cos(a);point.y=Math.sin(a);
    point.r=Math.hypot(b.x-wave.x,b.y-wave.y);
    point.taper=Math.sin(Math.PI*i/span);
  }
  c.translate(wave.x,wave.y);
  function edge(reverse,offset,depth){
    for(let n=0;n<=span;n++){
      const p=frontPoints[reverse?span-n:n];
      const r=Math.max(0,p.r+width*(offset-depth*p.taper));
      if(!reverse&&!n)c.moveTo(p.x*r,p.y*r);else c.lineTo(p.x*r,p.y*r);
    }
  }
  function crest(offset,depth,ink){
    c.beginPath();edge(false,offset,0);edge(true,offset,depth);
    c.closePath();c.fillStyle=ink;c.fill();
  }
  function line(offset,size,ink){
    c.beginPath();edge(false,offset,0);c.lineWidth=size;c.strokeStyle=ink;c.stroke();
  }
  const ripple=2*Math.sin(age*.33);
  crest(2,28+ripple,'#16d5ff38');
  crest(2,13,'#20eacb99');
  line(1,10,'#46ecff35');
  line(1,5,'#47ffea');
  line(2,2,'#f3ffff');
  // Follow the live sonic segments so holes remain visible on impact.
  for(let i=1;i<=6;i++){
    const lag=i*8+6*(Math.sin(age*.36-i*.86)-Math.sin(age*.36));
    crest(-lag,3.5,'#9afff5ac');
  }
  c.restore();
}

export function drawSpring(c,length,radius,phase,color,steps=42,taper=.56){
  c.beginPath();
  for(let i=0;i<=steps;i++){
    const u=i/steps,theta=i*Math.PI/3;
    const along=u+.07*(Math.sin(phase-2*Math.PI*u)-Math.sin(phase));
    const r=radius*(1-taper*u);
    const x=-length*along+r*.62*Math.cos(theta),y=r*Math.sin(theta);
    if(i)c.lineTo(x,y);else c.moveTo(x,y);
  }
  c.strokeStyle=color;c.globalAlpha=.23;c.lineWidth=4;c.stroke();
  c.globalAlpha=.94;c.lineWidth=1.4;c.stroke();
}

// A travelling compression wave runs along the spring. The bright tip
// stays on the projectile's actual collision centre.
// Split ion darts use a forked green afterimage. Guided rounds carry a
// violet plasma lance or the rotating gold cage of a photon charge.
function ionShot(c,b){
  const phase=(state.frameCount-b.coilStart)*.43;
  c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.dy,b.dx));
  c.globalCompositeOperation='lighter';
  const bomb=b.emitter==='photonBomb',color=bomb?'#ffca52':b.guidedEnergy?'#e774ff':'#45ffb4';
  c.fillStyle=color+'49';c.beginPath();c.ellipse(-6,0,bomb?22:16,bomb?16:7,0,0,Math.PI*2);c.fill();
  c.strokeStyle=color;c.lineWidth=2;
  if(bomb){
    c.rotate(phase*.62);
    for(let i=0;i<3;i++){
      c.rotate(Math.PI/3);c.beginPath();c.ellipse(0,0,13,5,0,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#fff5d1';c.beginPath();c.arc(0,0,6+Math.sin(phase),0,Math.PI*2);c.fill();
  }else{
    const spread=b.guidedEnergy?8:4+1.5*Math.sin(phase);
    c.beginPath();
    for(const side of [-1,1]){
      c.moveTo(6,0);c.lineTo(-3,side*spread);c.lineTo(b.guidedEnergy?-14:-24,side*spread*.55);
    }
    c.stroke();c.fillStyle='#fff9ce';c.fillRect(-7,-1.6,14,3.2);
    if(b.guidedEnergy){c.fillStyle=color;c.fillRect(-26,-1.2,18,2.4);}
  }
  c.restore();
}
function coil(c,b){
  if(b.emitter==='ionLaser'||b.guidedEnergy){ionShot(c,b);return;}
  const age=state.frameCount-b.coilStart+1,phase=age*.39;
  const orb=b.plasma||b.megaCannon,arc=b.emitter==='arcPulse';
  const color=b.color==='#fff69b'?b.color:arc?'#d392ff':orb?'#59adff':
    b.emitter==='particleGun'?'#86ffbc':b.color==='#ed99ff'?b.color:'#59f6ff';
  const radius=b.dispersion!=null?b.size/2:orb?13:arc?7:5;
  const length=Math.min(age*Math.hypot(b.dx,b.dy), (orb?68:53)*(1+.22*Math.sin(phase)));
  c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.dy,b.dx));
  if(b.dispersion!=null){
    c.globalAlpha*=1-.8*b.dispersion;
    c.strokeStyle=color;c.lineWidth=2.5;
    c.beginPath();c.ellipse(0,0,radius*.68,radius*1.35,0,0,Math.PI*2);c.stroke();
  }
  drawSpring(c,length,radius,phase,color);
  c.fillStyle=color;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
  c.fillStyle='#efffff';c.beginPath();c.arc(1,0,radius*.61,0,Math.PI*2);c.fill();
  c.restore();
}

export function drawSlug(c,b,angle,heavy=false){
  const r=heavy?4:b.sticky?5:Math.max(2,Math.min(4,(b.size||5)*.4));
  const length=heavy?23:b.sticky?8:r*4;
  c.save();c.translate(b.x,b.y);c.rotate(angle);
  // Broken powder trail and a jacketed round with a copper driving band.
  c.fillStyle='#fc8b324a';c.fillRect(-length*1.85,-r*.6,length*1.4,r*1.2);
  c.fillStyle='#ffb43e';c.fillRect(-length*1.35,-1,length,2);
  c.fillStyle='#452515';c.fillRect(-length*.55,-r-1,length*.92,2*r+2);
  c.fillStyle=heavy?'#a1a5ae':'#de822c';c.fillRect(-length*.5,-r,length*.8,r*2);
  c.fillStyle='#ffe49a';c.fillRect(-length*.45,-r,length*.72,r*.72);
  c.fillStyle='#ffb43e';c.fillRect(-length*.38,-r,2,2*r);
  c.fillStyle=b.sticky?'#f54b1e':'#fff1bc';
  c.beginPath();c.moveTo(length*.25,-r);c.lineTo(length*.67,0);c.lineTo(length*.25,r);c.fill();
  c.restore();
}
function beacon(c,r,color){
  c.fillStyle=color;c.beginPath();c.arc(0,-15,r,0,Math.PI*2);c.fill();
}
export function drawBuoy(c,m){
  const friendly=m.owner==='player',tau=Math.PI*2;
  c.save();c.translate(m.x,m.y);
  if(friendly){
    c.scale(.72,.72);
    if(m.armed){
      c.save();c.rotate(Math.atan2(m.dy,m.dx));
      shape(c,'#33cdff94',-5,-5,-31,0,-5,5);
      shape(c,'#caffff',-6,-2,-23,0,-6,2);
      c.restore();
    }
  }else if(m.fuse){
    c.strokeStyle='#ff385f';c.lineWidth=2;c.beginPath();
    c.arc(0,0,68,-tau/4,tau*(m.fuse/18-.25));c.stroke();
  }
  // Keep the beacon upright, even while the mine drifts into position.
  c.rotate(.1*Math.sin(m.age*.065));
  const ink='#100f22',armed=friendly?m.armed:m.age>50;
  const paint=friendly?'#137dfa':m.fuse?'#ff2040':'#ff751b';
  const lamp=friendly?(armed?'#51ffff':'#38afff'):(armed?'#ff2648':'#ffca38');
  const pulse=.5+.5*Math.sin(m.age*(m.fuse ? .95 : .17));
  const r=(m.fuse?18:10)+6*pulse;
  const halo=c.createRadialGradient(0,-15,2,0,-15,r);
  halo.addColorStop(0,lamp+'ec');halo.addColorStop(1,lamp+'00');
  beacon(c,r,halo);
  // Reflective mast and painted shoulders above the charge.
  shape(c,ink,-9,-1,-5,-14,5,-14,9,-1);
  shape(c,friendly?'#6de5ff':'#ffcb54',-7,-2,-3,-13,3,-13,7,-2);
  shape(c,ink,-4,-3,0,-11,4,-3);
  if(m.conduit){
    const lit=m.flash>state.frameCount;
    shape(c,ink,-16,-2,16,-2,11,10,-11,10);
    for(const d of [-1,0,1]){
      c.save();c.translate(9*d,1);c.rotate(-d*.39);
      const h=d?22:30;
      c.fillStyle=ink;c.fillRect(-4,0,8,h);
      c.fillStyle=lit?'#fff':'#a1e8ff';c.fillRect(-2,1,4,h);
      for(let i=0;i<4;i++){
        c.fillStyle=i%2?'#fff':'#b47cff';c.fillRect(-5,4+3*i,10,2);
      }
      shape(c,lit?'#fff':'#55d9ff',-4,h,0,h+7,4,h,0,h-5);
      c.restore();
    }
    c.fillStyle=lit?'#fff':'#835bf4';c.fillRect(-14,-2,28,5);
    beacon(c,6,ink);beacon(c,4,lit?'#fff':'#b77cff');
    c.restore();return;
  }
  // Five steel contact spikes around the lower shell.
  c.save();c.translate(0,6);c.rotate(-Math.PI/2);
  for(let i=-2;i<=2;i++){
    const tip=18+Math.abs(i)*1.5;
    shape(c,ink,-6,7,0,tip+2,6,7);
    shape(c,'#8ba8ca',-4.5,9,0,tip,4.5,9);
    shape(c,'#efffff',-4.5,9,0,tip,0,9);
    c.rotate(Math.PI/4);
  }
  c.restore();
  shape(c,ink,-16,2,-9,-5,9,-5,16,2,12,13,6,18,-6,18,-12,13);
  shape(c,paint,-13,3,-8,-3,8,-3,13,3,10,12,5,16,-5,16,-10,12);
  shape(c,friendly?'#a6fcff':'#ffed99',-13,3,-8,-3,8,-3,10,-1,-6,-1,-9,3);
  shape(c,'#465779',-12,4,12,4,8,12,4,15,-4,15,-8,12);
  shape(c,'#ffffff',-14,3,14,3,13,5,-13,5);
  shape(c,ink,-7,5,-4,3,4,3,7,5,7,11,3,15,-3,15,-7,11);
  const core=3.5+pulse;
  c.fillStyle=armed?lamp:paint;c.beginPath();c.arc(0,8,core,0,tau);c.fill();
  shape(c,'#fffde5',0,5,2,8,0,11,-2,8);
  beacon(c,5.5,ink);beacon(c,4.3,lamp);
  beacon(c,m.fuse?3.8:1.4+1.5*pulse,friendly?'#eeffff':'#fffde5');
  c.restore();
}
export function drawBullets() {
  for (let i = 0; i < state.bullets.length; i++) {
    const b = state.bullets[i];
    if (!b) continue;

    if(b.seekerMine){drawBuoy(state.ctx,b);continue;}
    if(b.ballistic&&!b.missile){
      drawSlug(state.ctx,b,Math.atan2(b.dy,b.dx),b.heavy||b.megaCannon);
      continue;
    }
    if(b.sonic){
      const first=i;
      while(state.bullets[i+1]?.sonic===b.sonic&&state.bullets[i+1].segment===state.bullets[i].segment+1)i++;
      drawSonicFront(state.ctx,state.bullets,first,i);
      continue;
    }
    if(b.coilStart!=null){coil(state.ctx,b);continue;}
    if(b.beam){
      const c=state.ctx;c.save();c.strokeStyle=b.color;c.lineWidth=5;
      c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-b.dx*2,b.y-b.dy*2);c.stroke();c.restore();continue;
    }
    if(b.torpedo){
      const c=state.ctx;
      c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.dy,b.dx));
      c.fillStyle='#54eaff';c.beginPath();c.moveTo(-6,-3);c.lineTo(-20-state.frameCount%4,0);c.lineTo(-6,3);c.fill();
      c.fillStyle='#4673a4';c.fillRect(-9,-5,6,10);
      c.fillStyle='#e2f9ff';c.fillRect(-7,-3,13,6);
      c.fillStyle='#ff9f3e';c.beginPath();c.arc(6,0,3,0,Math.PI*2);c.fill();
      c.restore();continue;
    }
    if(b.missile){
      const c=state.ctx;
      c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.dy,b.dx));
      if(b.carrierShot){
        const zoom=1.25+.8*Math.max(0,1-b.age/18);
        c.scale(zoom,zoom);
        shape(c,'#b475ff9c',-4,-3,-37,0,-4,3);
        shape(c,'#faf1ff',-4,-1,-30,0,-4,1);
        shape(c,'#bb90ff',-8,-6,3,0,-8,6,-5,0);
      }
      if(b.heavyRocket)c.scale(1.55,1.55);
      c.fillStyle='#ff5e26';c.beginPath();c.moveTo(-4,-3);c.lineTo(-15-(state.frameCount%4),0);c.lineTo(-4,3);c.fill();
      c.fillStyle=b.sideLaunch?'#74ecff':'#ffcd4b';c.fillRect(-6,-4,4,8);
      c.fillStyle='#fffada';c.beginPath();c.moveTo(-4,-2);c.lineTo(3,-2);c.lineTo(7,0);c.lineTo(3,2);c.lineTo(-4,2);c.fill();
      c.restore();continue;
    }
    // Determine origin/type with multiple fallbacks to be robust
    const owner = b.ownerType || b.sourceType || b.owner || (b.from && b.from.type) || (b.team && b.team) || "";
    const isBoss = b.bossBullet || owner === 'boss' || owner === 'Boss' || owner === 'mother-core' || (b.from && b.from.type === 'boss');
    const isMiniBoss = b.miniBossBullet || owner === 'mini-boss' || owner === 'miniBoss' || (b.from && b.from.type === 'mini-boss');

    // Draw trails if present
    if (b.trail && b.trail.length) {
      drawBulletTrail(state.ctx, b);
    }

    if (b.kamehameha) {
      // Kamehameha beam style (Dragon Ball Z energy wave)
      state.ctx.save();
      state.ctx.globalCompositeOperation = 'lighter';
      
      const beamPulse = Math.sin(state.frameCount * 0.15) * 0.3 + 0.7;
      const beamSize = (b.size || 12) * beamPulse;
      
      // Outer energy glow (cyan/blue)
      const outerGrad = state.ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, beamSize * 2);
      outerGrad.addColorStop(0, `rgba(100, 200, 255, ${0.8 * beamPulse})`);
      outerGrad.addColorStop(0.5, `rgba(50, 150, 255, ${0.4 * beamPulse})`);
      outerGrad.addColorStop(1, 'rgba(0, 100, 200, 0)');
      state.ctx.fillStyle = outerGrad;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, beamSize * 2, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Middle energy layer (bright cyan)
      const midGrad = state.ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, beamSize * 1.2);
      midGrad.addColorStop(0, `rgba(150, 220, 255, ${0.9 * beamPulse})`);
      midGrad.addColorStop(0.7, `rgba(100, 180, 255, ${0.5 * beamPulse})`);
      midGrad.addColorStop(1, 'rgba(50, 140, 255, 0)');
      state.ctx.fillStyle = midGrad;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, beamSize * 1.2, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Core (bright white)
      state.ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * beamPulse})`;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, beamSize * 0.6, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Energy sparks around the beam
      if (state.frameCount % 3 === 0) {
        for (let s = 0; s < 3; s++) {
          const sparkAngle = Math.random() * Math.PI * 2;
          const sparkDist = beamSize * (1 + Math.random() * 0.5);
          const sparkX = b.x + Math.cos(sparkAngle) * sparkDist;
          const sparkY = b.y + Math.sin(sparkAngle) * sparkDist;
          state.ctx.fillStyle = `rgba(200, 240, 255, ${0.6 * beamPulse})`;
          state.ctx.fillRect(sparkX - 1, sparkY - 1, 2, 2);
        }
      }
      
      state.ctx.restore();
    } else if (b.plasma) {
      // Plasma Cannon bullets - bright, glowing plasma projectiles
      state.ctx.save();
      state.ctx.globalCompositeOperation = 'lighter';
      
      const plasmaPulse = Math.sin(state.frameCount * 0.2) * 0.3 + 0.7;
      const plasmaSize = b.size || 10;
      
      // Outer plasma glow (purple/pink)
      const plasmaGrad = state.ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, plasmaSize * 2);
      plasmaGrad.addColorStop(0, `rgba(255, 100, 255, ${0.9 * plasmaPulse})`);
      plasmaGrad.addColorStop(0.5, `rgba(200, 50, 255, ${0.5 * plasmaPulse})`);
      plasmaGrad.addColorStop(1, 'rgba(150, 0, 200, 0)');
      state.ctx.fillStyle = plasmaGrad;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, plasmaSize * 2, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Core (bright white/pink)
      state.ctx.fillStyle = `rgba(255, 200, 255, ${plasmaPulse})`;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, plasmaSize * 0.6, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Energy sparks
      if (state.frameCount % 2 === 0) {
        for (let s = 0; s < 3; s++) {
          const sparkAngle = Math.random() * Math.PI * 2;
          const sparkDist = plasmaSize * (1 + Math.random());
          const sparkX = b.x + Math.cos(sparkAngle) * sparkDist;
          const sparkY = b.y + Math.sin(sparkAngle) * sparkDist;
          state.ctx.fillStyle = `rgba(255, 150, 255, ${0.8 * plasmaPulse})`;
          state.ctx.fillRect(sparkX - 1.5, sparkY - 1.5, 3, 3);
        }
      }
      
      state.ctx.restore();
    } else if (b.color === "megashot") {
      // Mega Shot - large powerful shot with golden energy
      state.ctx.save();
      state.ctx.globalCompositeOperation = 'lighter';
      
      const megaPulse = Math.sin(state.frameCount * 0.25) * 0.3 + 0.7;
      const megaSize = b.size || 20;
      
      // Outer energy glow (orange/gold)
      const megaGrad = state.ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, megaSize * 1.5);
      megaGrad.addColorStop(0, `rgba(255, 200, 50, ${0.9 * megaPulse})`);
      megaGrad.addColorStop(0.5, `rgba(255, 150, 0, ${0.6 * megaPulse})`);
      megaGrad.addColorStop(1, 'rgba(200, 100, 0, 0)');
      state.ctx.fillStyle = megaGrad;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, megaSize * 1.5, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Core (bright white/yellow)
      state.ctx.fillStyle = `rgba(255, 255, 200, ${megaPulse})`;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, megaSize * 0.6, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Energy trails
      for (let t = 0; t < 4; t++) {
        const trailAngle = (t / 4) * Math.PI * 2 + state.frameCount * 0.1;
        const trailDist = megaSize * 0.8;
        const trailX = b.x + Math.cos(trailAngle) * trailDist;
        const trailY = b.y + Math.sin(trailAngle) * trailDist;
        state.ctx.fillStyle = `rgba(255, 180, 50, ${0.7 * megaPulse})`;
        state.ctx.beginPath();
        state.ctx.arc(trailX, trailY, 3, 0, Math.PI * 2);
        state.ctx.fill();
      }
      
      state.ctx.restore();
    } else if (b.repulsor) {
      // Repulsor Fire bullets - blue energy with knockback effect
      state.ctx.save();
      state.ctx.globalCompositeOperation = 'lighter';
      
      const repulsorPulse = Math.sin(state.frameCount * 0.18) * 0.3 + 0.7;
      const repulsorSize = b.size || 8;
      
      // Outer repulsor field (blue/cyan)
      const repulsorGrad = state.ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, repulsorSize * 1.8);
      repulsorGrad.addColorStop(0, `rgba(100, 200, 255, ${0.8 * repulsorPulse})`);
      repulsorGrad.addColorStop(0.5, `rgba(50, 150, 255, ${0.4 * repulsorPulse})`);
      repulsorGrad.addColorStop(1, 'rgba(0, 100, 200, 0)');
      state.ctx.fillStyle = repulsorGrad;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, repulsorSize * 1.8, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Core (bright cyan)
      state.ctx.fillStyle = `rgba(150, 220, 255, ${repulsorPulse})`;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, repulsorSize * 0.7, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Repulsion rings
      state.ctx.strokeStyle = `rgba(100, 200, 255, ${0.6 * repulsorPulse})`;
      state.ctx.lineWidth = 2;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, repulsorSize + 2 + Math.sin(state.frameCount * 0.15) * 2, 0, Math.PI * 2);
      state.ctx.stroke();
      
      state.ctx.restore();
    } else if (b.wave) {
      // Wave Fire bullets - oscillating wave pattern
      state.ctx.save();
      state.ctx.globalCompositeOperation = 'lighter';
      
      const wavePulse = Math.sin(state.frameCount * 0.15) * 0.3 + 0.7;
      const waveSize = b.size || 7;
      
      // Outer wave glow (orange/yellow)
      const waveGrad = state.ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, waveSize * 1.6);
      waveGrad.addColorStop(0, `rgba(255, 200, 100, ${0.8 * wavePulse})`);
      waveGrad.addColorStop(0.5, `rgba(255, 150, 50, ${0.4 * wavePulse})`);
      waveGrad.addColorStop(1, 'rgba(200, 100, 0, 0)');
      state.ctx.fillStyle = waveGrad;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, waveSize * 1.6, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Core (bright yellow)
      state.ctx.fillStyle = `rgba(255, 220, 150, ${wavePulse})`;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, waveSize * 0.6, 0, Math.PI * 2);
      state.ctx.fill();
      
      // Wave oscillation rings
      for (let w = 0; w < 2; w++) {
        state.ctx.strokeStyle = `rgba(255, 180, 100, ${(0.4 - w * 0.15) * wavePulse})`;
        state.ctx.lineWidth = 1.5;
        state.ctx.beginPath();
        state.ctx.arc(b.x, b.y, waveSize + 3 + w * 4 + Math.sin(state.frameCount * 0.12 + w) * 2, 0, Math.PI * 2);
        state.ctx.stroke();
      }
      
      state.ctx.restore();
    } else if (isBoss) {
      drawBossBullet(state.ctx, b);
    } else if (isMiniBoss) {
      drawMiniBossBullet(state.ctx, b);
    } else if (owner === 'player' && !b.color) {
      const ctx = state.ctx;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.dy, b.dx));
      ctx.fillStyle = '#117fff70';
      ctx.fillRect(-17, -2, 16, 4);
      ctx.fillStyle = '#38ddff';
      ctx.fillRect(-9, -3, 12, 6);
      ctx.fillStyle = '#f4ffff';
      ctx.fillRect(-6, -1, 10, 2);
      ctx.restore();
    } else {
      // Default regular bullet (backwards-compatible)
      state.ctx.save();
      state.ctx.fillStyle = b.color || "yellow";
      // small rotation/flash for variety
      if (b.shape === 'circle') {
        state.ctx.beginPath();
        state.ctx.arc(b.x, b.y, (b.size || 6) / 2, 0, Math.PI * 2);
        state.ctx.fill();
      } else {
        state.ctx.fillRect(b.x - (b.size || 6) / 2, b.y - (b.size || 6) / 2, b.size || 6, b.size || 6);
      }
      state.ctx.restore();
    }

    // Optional hit indicator (if bullet stores hitPulse)
    if (b.hitPulse && b.hitPulse > 0) {
      state.ctx.save();
      state.ctx.globalCompositeOperation = 'lighter';
      state.ctx.strokeStyle = `rgba(255,255,255,${Math.min(1, b.hitPulse)})`;
      state.ctx.lineWidth = 2;
      state.ctx.beginPath();
      state.ctx.arc(b.x, b.y, (b.size || 6) + 6 * b.hitPulse, 0, Math.PI * 2);
      state.ctx.stroke();
      state.ctx.restore();
    }
  }
}

// Draw EMP projectiles
export function drawEmpProjectiles() {
  for (let i = 0; i < state.empProjectiles.length; i++) {
    const emp = state.empProjectiles[i];
    if (!emp) continue;
    if(emp.ballistic){drawSlug(state.ctx,emp,Math.atan2(emp.dy,emp.dx));continue;}
    
    const x = emp.x, y = emp.y;
    const size = emp.size || 12;
    const t = state.frameCount;
    
    // Color scheme based on owner (player = green, gold = blue)
    const isPlayerEMP = emp.owner === "player";
    const color1 = isPlayerEMP ? [150, 255, 100] : [100, 200, 255]; // RGB
    const color2 = isPlayerEMP ? [100, 200, 50] : [50, 150, 255];
    const color3 = isPlayerEMP ? [50, 150, 0] : [0, 100, 200];
    const color4 = isPlayerEMP ? [180, 255, 120] : [150, 220, 255];
    const color5 = isPlayerEMP ? [220, 255, 180] : [200, 240, 255];
    const color6 = isPlayerEMP ? [200, 255, 150] : [180, 230, 255];
    const trailColor = isPlayerEMP ? "rgba(150, 255, 100, 0.6)" : "rgba(100, 200, 255, 0.6)";
    
    // EMP outer glow
    state.ctx.save();
    state.ctx.globalCompositeOperation = 'lighter';
    const pulse = Math.sin(t * 0.2) * 0.3 + 0.7;
    
    // Outer electric aura
    const grad = state.ctx.createRadialGradient(x, y, 0, x, y, size * 2.5);
    grad.addColorStop(0, `rgba(${color1[0]}, ${color1[1]}, ${color1[2]}, ${0.8 * pulse})`);
    grad.addColorStop(0.5, `rgba(${color2[0]}, ${color2[1]}, ${color2[2]}, ${0.4 * pulse})`);
    grad.addColorStop(1, `rgba(${color3[0]}, ${color3[1]}, ${color3[2]}, 0)`);
    state.ctx.fillStyle = grad;
    state.ctx.beginPath();
    state.ctx.arc(x, y, size * 2.5, 0, Math.PI * 2);
    state.ctx.fill();
    
    // Core sphere
    state.ctx.fillStyle = `rgba(${color4[0]}, ${color4[1]}, ${color4[2]}, ${pulse})`;
    state.ctx.beginPath();
    state.ctx.arc(x, y, size, 0, Math.PI * 2);
    state.ctx.fill();
    
    // Electric arcs rotating around core
    state.ctx.save();
    state.ctx.translate(x, y);
    state.ctx.rotate(t * 0.05);
    state.ctx.strokeStyle = `rgba(${color5[0]}, ${color5[1]}, ${color5[2]}, ${0.8 * pulse})`;
    state.ctx.lineWidth = 2;
    
    for (let a = 0; a < 4; a++) {
      const angle = (a / 4) * Math.PI * 2;
      const arcSize = size + 5;
      state.ctx.beginPath();
      state.ctx.moveTo(Math.cos(angle) * arcSize, Math.sin(angle) * arcSize);
      state.ctx.lineTo(
        Math.cos(angle + 0.5) * (arcSize + 4 + Math.sin(t * 0.3 + a) * 3),
        Math.sin(angle + 0.5) * (arcSize + 4 + Math.cos(t * 0.3 + a) * 3)
      );
      state.ctx.stroke();
    }
    state.ctx.restore();
    
    // Inner ring pulse
    state.ctx.beginPath();
    state.ctx.strokeStyle = `rgba(${color6[0]}, ${color6[1]}, ${color6[2]}, ${0.6 * pulse})`;
    state.ctx.lineWidth = 1.5;
    state.ctx.arc(x, y, size + 3 + Math.sin(t * 0.15) * 2, 0, Math.PI * 2);
    state.ctx.stroke();
    
    state.ctx.restore();
    
    // Trail particles
    if (Math.random() > 0.5) {
      state.pushExplosion({
        x: x - emp.dx * 0.5,
        y: y - emp.dy * 0.5,
        dx: (Math.random() - 0.5) * 0.5,
        dy: (Math.random() - 0.5) * 0.5,
        radius: 3,
        color: trailColor,
        life: 10
      });
    }
  }
}

// Draw Megatonne Bombs
export function drawMegatonneBombs() {
  for (let i = 0; i < state.megatonneBombs.length; i++) {
    const bomb = state.megatonneBombs[i];
    if (!bomb) continue;
    
    const x = bomb.x, y = bomb.y;
    const size = (bomb.size || 20) * 1.5; // Increased size by 50% (from 20 to 30)
    const t = bomb.frame || 0;
    
    // Massive outer glow (orange/red) - MORE INTENSE
    state.ctx.save();
    state.ctx.globalCompositeOperation = 'lighter';
    const pulse = Math.sin(t * 0.15) * 0.3 + 0.7;
    
    // Outer explosive aura - LARGER RADIUS
    const outerGrad = state.ctx.createRadialGradient(x, y, 0, x, y, size * 4.5); // Increased from 3 to 4.5
    outerGrad.addColorStop(0, `rgba(255, 180, 0, ${1.0 * pulse})`); // Brighter
    outerGrad.addColorStop(0.4, `rgba(255, 130, 0, ${0.7 * pulse})`);
    outerGrad.addColorStop(1, 'rgba(200, 50, 0, 0)');
    state.ctx.fillStyle = outerGrad;
    state.ctx.beginPath();
    state.ctx.arc(x, y, size * 4.5, 0, Math.PI * 2);
    state.ctx.fill();
    
    // Middle layer (bright orange) - ENHANCED
    const midGrad = state.ctx.createRadialGradient(x, y, 0, x, y, size * 2.5); // Increased from 1.8 to 2.5
    midGrad.addColorStop(0, `rgba(255, 220, 80, ${1.0 * pulse})`); // Brighter
    midGrad.addColorStop(0.5, `rgba(255, 180, 0, ${0.8 * pulse})`);
    midGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
    state.ctx.fillStyle = midGrad;
    state.ctx.beginPath();
    state.ctx.arc(x, y, size * 2.5, 0, Math.PI * 2);
    state.ctx.fill();
    
    // Core (bright yellow-white) - LARGER
    state.ctx.fillStyle = `rgba(255, 255, 220, ${1.0 * pulse})`;
    state.ctx.beginPath();
    state.ctx.arc(x, y, size * 1.2, 0, Math.PI * 2); // Slightly larger core
    state.ctx.fill();
    
    // Rotating danger symbol
    state.ctx.save();
    state.ctx.translate(x, y);
    state.ctx.rotate(t * 0.08);
    
    // Draw radiation/hazard symbol
    state.ctx.fillStyle = `rgba(50, 50, 50, ${0.8 * pulse})`;
    for (let s = 0; s < 3; s++) {
      const angle = (s / 3) * Math.PI * 2;
      state.ctx.beginPath();
      state.ctx.moveTo(0, 0);
      state.ctx.arc(0, 0, size * 0.7, angle - 0.3, angle + 0.3);
      state.ctx.closePath();
      state.ctx.fill();
    }
    state.ctx.restore();
    
    // Energy sparks - MORE FREQUENT AND LARGER
    if (t % 2 === 0) { // More frequent (changed from % 3 to % 2)
      for (let s = 0; s < 10; s++) { // More sparks (increased from 5 to 10)
        const sparkAngle = (Math.random() * Math.PI * 2);
        const sparkDist = size * (1.5 + Math.random() * 1.2); // Further out
        const sparkX = x + Math.cos(sparkAngle) * sparkDist;
        const sparkY = y + Math.sin(sparkAngle) * sparkDist;
        state.ctx.fillStyle = `rgba(255, 220, 120, ${0.9 * pulse})`;
        state.ctx.fillRect(sparkX - 3, sparkY - 3, 6, 6); // Larger sparks
      }
    }
    
    // Outer ring pulse - MORE PROMINENT
    state.ctx.beginPath();
    state.ctx.strokeStyle = `rgba(255, 180, 0, ${1.0 * pulse})`;
    state.ctx.lineWidth = 4; // Thicker (increased from 3)
    state.ctx.arc(x, y, size + 12 + Math.sin(t * 0.2) * 5, 0, Math.PI * 2); // Larger pulse
    state.ctx.stroke();
    
    // Additional outer ring for more intensity
    state.ctx.beginPath();
    state.ctx.strokeStyle = `rgba(255, 150, 0, ${0.6 * pulse})`;
    state.ctx.lineWidth = 2;
    state.ctx.arc(x, y, size + 20 + Math.sin(t * 0.15) * 7, 0, Math.PI * 2);
    state.ctx.stroke();
    
    state.ctx.restore();
    
    // Trail particles (fire trail) - MORE PROMINENT
    if (Math.random() > 0.2) { // More frequent trails (changed from 0.3 to 0.2)
      state.pushExplosion({
        x: x - bomb.dx * 0.8,
        y: y - bomb.dy * 0.8,
        dx: (Math.random() - 0.5) * 2,
        dy: (Math.random() - 0.5) * 2,
        radius: 12, // Larger trail particles (increased from 8)
        color: "rgba(255, 180, 80, 0.85)", // Brighter trails
        life: 25 // Longer lasting (increased from 15)
      });
    }
  }
}

// Draw Lightning Strike arcs
export function drawLightningStrikes() {
  for (let i = 0; i < state.lightningStrikes.length; i++) {
    const strike = state.lightningStrikes[i];
    if (!strike || !strike.targets || strike.targets.length === 0) continue;
    
    const alpha = strike.life / strike.maxLife;
    const ctx = state.ctx;
    
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    
    if(strike.ballistic){
      // The same two-hit payload appears as staggered pinpoint volleys.
      for(const [j,q] of strike.targets.entries()){
        const u=Math.min(1,(strike.maxLife-strike.life+1-j*2)/5);
        if(u<=0||u>=1)continue;
        const x=q.x-strike.x,y=q.y-strike.y;
        drawSlug(ctx,{x:strike.x+x*u,y:strike.y+y*u},Math.atan2(y,x));
      }
      ctx.restore();continue;
    }
    // Draw thin electric blue arcs
    let sourceX = state.player.x;
    let sourceY = state.player.y;
    
    for (let t = 0; t < strike.targets.length; t++) {
      const target = strike.targets[t];
      if (!target) continue;
      
      // Thin outer glow
      ctx.strokeStyle = `rgba(100, 180, 255, ${0.2 * alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sourceX, sourceY);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      
      // Main thin lightning arc (electric blue)
      ctx.strokeStyle = `rgba(100, 200, 255, ${0.9 * alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sourceX, sourceY);
      
      // Create jagged lightning effect with fewer segments for performance
      const segments = 5;
      const dx = target.x - sourceX;
      const dy = target.y - sourceY;
      
      for (let s = 1; s <= segments; s++) {
        const segT = s / segments;
        const x = sourceX + dx * segT;
        const y = sourceY + dy * segT;
        
        // Add smaller random offset perpendicular to the line
        const perpX = -dy;
        const perpY = dx;
        const perpLen = Math.sqrt(perpX * perpX + perpY * perpY) || 1;
        const offset = (Math.random() - 0.5) * 15 * (1 - segT * 0.5);
        
        ctx.lineTo(
          x + (perpX / perpLen) * offset,
          y + (perpY / perpLen) * offset
        );
      }
      
      ctx.stroke();
      
      // Update source for next target (forking effect)
      sourceX = target.x;
      sourceY = target.y;
      
      // Chain arcs between targets if multiple targets
      if (t > 0 && strike.targets[t - 1]) {
        const prevTarget = strike.targets[t - 1];
        ctx.strokeStyle = `rgba(120, 200, 255, ${0.6 * alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(prevTarget.x, prevTarget.y);
        
        // Jagged chain arc
        const chainSegments = 6;
        const cdx = target.x - prevTarget.x;
        const cdy = target.y - prevTarget.y;
        
        for (let cs = 1; cs <= chainSegments; cs++) {
          const ct = cs / chainSegments;
          const cx = prevTarget.x + cdx * ct;
          const cy = prevTarget.y + cdy * ct;
          
          const cperpX = -cdy;
          const cperpY = cdx;
          const cperpLen = Math.sqrt(cperpX * cperpX + cperpY * cperpY) || 1;
          const coffset = (Math.random() - 0.5) * 15;
          
          ctx.lineTo(
            cx + (cperpX / cperpLen) * coffset,
            cy + (cperpY / cperpLen) * coffset
          );
        }
        
        ctx.stroke();
      }
    }
    
    ctx.restore();
  }
}
