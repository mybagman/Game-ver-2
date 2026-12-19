import {touch} from './touch.js';
import {spawnAce,mountBatteries,armEncounter} from './command.js';
import {carrier,approach} from './drawing/armada.js';
import { launch, cleared } from './campaign.js';
import { scene, sfx } from './sound.js';
import * as state from './state.js';
import { waves } from './waves.js';
import * as spawns from './utils.js';

const spawnHandlers = {
  "red-square": (g) => spawns.spawnRedSquares(g.count || 1),
  "triangle": (g) => spawns.spawnTriangles(g.count || 1),
  "reflector": (g) => spawns.spawnReflectors(g.count || 1),
  "tank": (g) => spawns.spawnTank(g.count || 1),
  "walker": (g) => spawns.spawnWalker(g.count || 1),
  "mech": (g) => spawns.spawnMech(g.count || 1),
  "boss": (g) => {
    const c = g.count || 1;
    for (let i = 0; i < c; i++) spawns.spawnBoss();
  },
  "mini-boss": (g) => {
    const c = g.count || 1;
    for (let i = 0; i < c; i++) spawns.spawnMiniBoss();
  },
  "diamond": (g) => {
    const c = g.count || 1;
    for (let i = 0; i < c; i++) spawns.spawnDiamondEnemy();
  },
  "mother-core": (g) => {
    const c = g.count || 1;
    for (let i = 0; i < c; i++) spawns.spawnMotherCore();
  },
  // NEW: Centre of the Earth enemies
  "worm": (g) => spawns.spawnWorm(g.count || 1),
  "dinosaur": (g) => spawns.spawnDinosaur(g.count || 1),
  "dragon": (g) => spawns.spawnDragon(g.count || 1),
  "drill": (g) => spawns.spawnDrill(g.count || 1),
  "molten-diamond": (g) => {
    const c = g.count || 1;
    for (let i = 0; i < c; i++) spawns.spawnMoltenDiamond();
  }
};

const approachStages=['Home orbit','Upper atmosphere','Orbital relay','Debris belt','Outer pickets',
  'Vanguard','Escort screen','Mirror squadron','Command guard','Launch corridor','Vesper flagship'];
export function spawnWave(waveIndex) {
  console.log('[spawnWave] called with waveIndex:', waveIndex);
  if (waveIndex < 0 || waveIndex >= waves.length) {
    console.warn('[spawnWave] invalid waveIndex:', waveIndex, 'waves.length:', waves.length);
    return;
  }

  const waveData = waves[waveIndex];
  console.log('[spawnWave] spawning wave', waveIndex, waveData);

  // Don't spawn clouds for waves 15-21 (Taking Back Earth Arc)
  if ((waveData.theme === "cloud-combat" || waveData.clouds) && (waveIndex < 15 || waveIndex > 21)) {
    spawns.spawnCloudParticles(50);
  }

  if (waveData.tunnel) spawns.spawnTunnel();
  
  // Ground object spawning removed - city themes no longer used

  const r=state.run;
  r.pending=[];
  r.objective=null;
  launch();
  const boss=waveData.enemies.some(g=>/boss|core|diamond/.test(g.type));
  scene(boss?'boss':'battle');
  if (r.hard) {
    spawns.spawnTriangles(1);
    const elite=state.enemies.at(-1);
    Object.assign(elite,{elite:true,health:180,speed:2.25,size:45});
  }
  const queue=(delay,group)=>r.pending.push({at:state.frameCount+delay,group});
  if(waveData.theme==='siege-defense'){
    r.objective={hp:100};
    for(let i=0;i<5;i++)queue(i*300,{type:i%2?'triangle':'red-square',count:5});
  }
  const duel=[5,7,8].includes(waveIndex);
  if(duel)spawnAce(waveIndex);
  for (const group of waveData.enemies) {
    if(duel && group.type.includes('boss'))continue;
    // Split larger formations across several arrivals. Never queue a boss.
    const units=group.count || 1;
    const count=waveIndex<2 || boss || units<3 ? 1 : Math.min(units, waveIndex<8?2:3);
    for(let i=0;i<count;i++){
      queue(i*(waveIndex<8?240:330),{type:group.type,count:Math.floor(units/count)+(i<units%count?1:0)});
    }
  }
  r.pending.sort((a,b)=>a.at-b.at);
  sendFormations();
  if(waveIndex===10)mountBatteries(state.diamonds.at(-1));
  if(boss)armEncounter();
  r.notice=r.objective?'DEFEND THE RELAY   /   +80 SALVAGE':waveData.theme==='molten-core'?
    'DESTROY FOUR SATELLITES TO EXPOSE THE CORE':r.hard?'INTERCEPT   /   ELITE INBOUND':
    waveIndex===0?(touch.enabled?'LEFT MOVE   RIGHT FIRE   DOUBLE TAP DASH':'WASD MOVE    ARROWS FIRE    E DASH'):'WAVE '+(waveIndex+1)+'   /   '+(approachStages[waveIndex]||waveData.theme||'orbital patrol').replaceAll('-',' ').toUpperCase();
  r.until=state.frameCount+180;
  const transmissions={
    0:'GLITCH   /   Elias’s signal is aboard Vesper. Watch the red spurs.',
    2:'GLITCH   /   Every child receives an AI heirloom at birth. I was yours.',
    4:'CHEETAH MAN   /   Those pilots grew up with their AIs, just like us.',
    7:'ASHA NOOR   /   Mum put this prism in my crib. It remembers her.',
    9:'GLITCH   /   Vesper ahead. His signal keeps repeating.',
    10:'IONA VALE   /   All decks, defend the reactor. Let the shuttles go!',
    1:'GLITCH   /   Blue pilots use targeting lenses. Sidestep the line.',
    3:'GLITCH   /   Aegis shields stay up. Flank the purple ship or use Cannon.',
    5:'HOLLOW COMMAND   /   Earth sealed Dock Nine. My daughter was inside.',
    8:'CHEETAH MAN   /   I was at Dock Nine, Elias. I tried to open it.',
    11:'GLITCH   /   The Hollow pilots survived the colony blockade.',
    16:'HOLLOW PILOT   /   They told us we were rescuing families.',
    22:'CHEETAH MAN   /   You taught me to protect civilians. Remember?',
    28:'HOLLOW PILOT   /   Those are homes down there. I won’t fire.',
    [waves.length-1]:'KESTREL   /   I still hear her knocking on that door.'
  };
  r.radio=transmissions[waveIndex];r.radioUntil=r.radio?state.frameCount+242:-200;
}

function sendFormations(){
  const r=state.run;
  while(r.pending.length && r.pending[0].at<=state.frameCount){
    const {group}=r.pending.shift();
    spawnHandlers[group.type](group);
  }
}

function missionTick(){
  const r=state.run;
  if(r.objective?.hp>0){
    for (const e of state.enemies){
      const dx=state.canvas.width/2-e.x, dy=state.canvas.height/2-e.y;
      const dist=Math.hypot(dx,dy);
      if(dist<34){
        r.objective.hp=Math.max(0,r.objective.hp-10);
        spawns.createExplosion(e.x,e.y,'orange');
        e.health=0;
      }else{
        e.x+=dx/dist*2.6;e.y+=dy/dist*2.6;
      }
    }
    state.filterEnemies(e=>e.health>0);
  }
  if(!r.pending.length)return false;
  const remaining=r.pending[0].at-state.frameCount;
  if(remaining<=0){
    sendFormations();
    sfx('alarm');
  }else if(remaining<=150 || !state.enemies.length && !state.tanks.length && !state.walkers.length && !state.mechs.length){
    r.notice='REINFORCEMENTS   /   '+Math.ceil(remaining/60)+'s';
    r.until=state.frameCount+2;
  }
  return r.pending.length>0;
}

// Cinematic state tracking
let cinematicState = {
  active: false,
  type: null,
  frame: 0,
  totalFrames: 0
};

// Flagship breakup (post Wave 11)
function playFlagshipBreakupCinematic() {
  cinematicState.active = true;
  cinematicState.type = 'flagshipBreakup';
  cinematicState.frame = 0;
  cinematicState.totalFrames = 240; // 4 seconds at 60fps
  state.cinematic.playing = true;
}

// Planetfall cinematic (end of Wave 13)
function playPlanetfallCinematic() {
  cinematicState.active = true;
  cinematicState.type = 'planetfall';
  cinematicState.frame = 0;
  cinematicState.totalFrames = 180; // 3 seconds at 60fps
  state.cinematic.playing = true;
}

// Render cinematic based on type
export function renderCinematic(ctx, width, height) {
  if (!cinematicState.active) return false;
  
  cinematicState.frame++;
  
  if (cinematicState.type === 'flagshipBreakup') {
    renderFlagshipBreakup(ctx, width, height);
  } else if (cinematicState.type === 'planetfall') {
    renderPlanetfall(ctx, width, height);
  }
  
  // Check if cinematic is complete
  if (cinematicState.frame >= cinematicState.totalFrames) {
    // Clean up cinematic-specific data
    if (cinematicState.explosions) {
      cinematicState.explosions = [];
    }
    if (cinematicState.enemies) {
      cinematicState.enemies = [];
    }
    
    cinematicState.active = false;
    cinematicState.type = null;
    cinematicState.frame = 0;
    state.cinematic.playing = false;
    
    // Advance to next wave immediately after cinematic completes
    state.incrementWave();
    if (state.wave < waves.length) {
      spawnWave(state.wave);
    }
    
    return false;
  }
  
  return true; // Still playing
}

function renderFlagshipBreakup(c,w,h){
  const t=cinematicState.frame;
  approach(c,w,h,10,t);
  c.save();c.translate(w/2,h*(.38+t*.00054));c.rotate(t*.0012);
  carrier(c,0,0,Math.min(w*.88,h*1.5),t,[-1,1]);
  for(let j=0;j<22;j++){
    const age=t-j*6;
    if(age<0)continue;
    if(!age&&j%4===0)sfx('blast');
    const x=w*.32*Math.cos(j*2.4),y=h*.097*Math.sin(j*5);
    c.fillStyle=age>60?'#261e32':age>25?'#f45026':'#fff495';
    c.beginPath();c.arc(x,y,Math.min(age*.86,54),0,Math.PI*2);c.fill();
  }
  c.restore();c.fillStyle='#060918ed';c.fillRect(0,h*.74,w,h*.26);
  c.fillStyle='#ffdc85';c.textAlign='center';c.font='bold 20px monospace';
  c.fillText(t<95?'VESPER   /   REACTOR OFFLINE':'GLITCH   /   The bridge is empty. That signal was a recording.',w/2,h*.84,w*.9);
  if(t>=95){c.fillStyle='#9afffc';c.fillText('His shuttle is heading back to Earth. Follow it!',w/2,h*.92,w*.9);}
}

function renderPlanetfall(ctx, width, height) {
  const progress = cinematicState.frame / cinematicState.totalFrames;
  
  // Desert sky gradient (getting closer to ground)
  const skyGradient = ctx.createLinearGradient(0, 0, 0, height);
  skyGradient.addColorStop(0, "#d4a574");
  skyGradient.addColorStop(0.5, "#e8d4a0");
  skyGradient.addColorStop(1, "#f5e6d3");
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, width, height);
  
  // Ground approaching (rises up as we descend)
  const groundY = height * (0.7 + progress * 0.3);
  ctx.fillStyle = "#c9984a";
  ctx.fillRect(0, groundY, width, height - groundY);
  
  // Player and gold star moving diagonally from top-left to bottom-right
  const startX = width * 0.1;
  const startY = height * 0.1;
  const endX = width * 0.9;
  const endY = height * 0.9;
  
  const currentX = startX + (endX - startX) * progress;
  const currentY = startY + (endY - startY) * progress;
  
  const playerX = currentX - 50;
  const playerY = currentY - 30;
  const goldStarX = currentX + 50;
  const goldStarY = currentY + 30;
  
  // Spawn enemies along the path
  if (cinematicState.frame % 20 === 0 && progress < 0.8) {
    if (!cinematicState.enemies) {
      cinematicState.enemies = [];
    }
    
    // Add enemy ahead on the path
    const enemyProgress = progress + 0.15;
    if (enemyProgress < 1) {
      cinematicState.enemies.push({
        x: startX + (endX - startX) * enemyProgress,
        y: startY + (endY - startY) * enemyProgress + (Math.random() - 0.5) * 100,
        frame: 0,
        destroyed: false
      });
    }
  }
  
  // Update and draw enemies
  if (cinematicState.enemies) {
    for (let i = cinematicState.enemies.length - 1; i >= 0; i--) {
      const enemy = cinematicState.enemies[i];
      
      // Check if player/goldstar have reached enemy (shooting range)
      const distToPlayer = Math.hypot(playerX - enemy.x, playerY - enemy.y);
      const distToGoldStar = Math.hypot(goldStarX - enemy.x, goldStarY - enemy.y);
      
      if (!enemy.destroyed && (distToPlayer < 100 || distToGoldStar < 100)) {
        enemy.destroyed = true;
        enemy.destroyFrame = 0;
      }
      
      if (!enemy.destroyed) {
        // Draw enemy
        ctx.fillStyle = "rgba(255, 50, 50, 0.8)";
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Enemy triangle shape
        ctx.fillStyle = "rgba(200, 0, 0, 0.9)";
        ctx.save();
        ctx.translate(enemy.x, enemy.y);
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(-8, 8);
        ctx.lineTo(8, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Draw destruction effect
        enemy.destroyFrame++;
        const destroyProgress = enemy.destroyFrame / 20;
        const radius = 10 + destroyProgress * 30;
        const alpha = 1 - destroyProgress;
        
        // Explosion
        ctx.fillStyle = `rgba(255, 150, 50, ${alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = `rgba(255, 255, 200, ${alpha})`;
        ctx.beginPath();
        ctx.arc(enemy.x, enemy.y, radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
        
        // Remove completed explosions
        if (enemy.destroyFrame >= 20) {
          cinematicState.enemies.splice(i, 1);
        }
      }
    }
  }
  
  // Draw gun fire effects
  if (cinematicState.frame % 8 < 4 && progress < 0.85) {
    // Player shooting
    const shootAngle = Math.atan2(endY - startY, endX - startX);
    for (let b = 0; b < 3; b++) {
      const bulletDist = b * 20 + 20;
      const bulletX = playerX + Math.cos(shootAngle) * bulletDist;
      const bulletY = playerY + Math.sin(shootAngle) * bulletDist;
      
      ctx.fillStyle = "rgba(100, 200, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(bulletX, bulletY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Gold star shooting
    for (let b = 0; b < 3; b++) {
      const bulletDist = b * 20 + 20;
      const bulletX = goldStarX + Math.cos(shootAngle) * bulletDist;
      const bulletY = goldStarY + Math.sin(shootAngle) * bulletDist;
      
      ctx.fillStyle = "rgba(255, 200, 50, 0.9)";
      ctx.beginPath();
      ctx.arc(bulletX, bulletY, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  
  // Draw player ship
  ctx.fillStyle = "rgba(100, 200, 255, 0.9)";
  ctx.save();
  ctx.translate(playerX, playerY);
  const angle = Math.atan2(endY - startY, endX - startX);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  
  // Draw gold star
  ctx.fillStyle = "rgba(255, 200, 50, 0.9)";
  ctx.save();
  ctx.translate(goldStarX, goldStarY);
  ctx.rotate(cinematicState.frame * 0.1);
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const starAngle = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const outerRadius = 14;
    const innerRadius = 7;
    ctx.lineTo(Math.cos(starAngle) * outerRadius, Math.sin(starAngle) * outerRadius);
    ctx.lineTo(Math.cos(starAngle + Math.PI / 5) * innerRadius, Math.sin(starAngle + Math.PI / 5) * innerRadius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  
  // Dust clouds from landing
  if (progress > 0.7) {
    const dustProgress = (progress - 0.7) / 0.3;
    for (let i = 0; i < 10; i++) {
      const x = endX + (i - 5) * 40;
      const y = endY + 30;
      const size = 30 + dustProgress * 40;
      const alpha = 0.3 - (dustProgress * 0.2);
      
      ctx.fillStyle = `rgba(220, 180, 130, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  
  // Impact effect when landing
  if (progress > 0.85) {
    const impactProgress = (progress - 0.85) / 0.15;
    ctx.fillStyle = `rgba(255, 255, 255, ${(1 - impactProgress) * 0.3})`;
    ctx.fillRect(0, 0, width, height);
  }
  
  // Text overlay
  if (progress > 0.85) {
    const textAlpha = (progress - 0.85) / 0.15;
    ctx.fillStyle = `rgba(255, 255, 255, ${textAlpha})`;
    ctx.font = "bold 28px Orbitron, monospace";
    ctx.textAlign = "center";
    ctx.fillText("NEW ZEALAND   /   HOMECOMING", width / 2, height / 2);
    ctx.font = "18px Orbitron, monospace";
    ctx.fillText("Intercept Admiral Kestrel before the next salvo.", width / 2, height / 2 + 35);
  }
}

export function tryAdvanceWave() {
  // Don't advance if a cinematic is playing
  if (cinematicState.active || state.cinematic.playing) {
    return;
  }
  
  if (state.run.page || missionTick()) return;
  const allEnemiesClear = state.enemies.length === 0 && state.diamonds.length === 0 && state.tunnels.length === 0 && 
                          state.tanks.length === 0 && state.walkers.length === 0 && state.mechs.length === 0;

  if (allEnemiesClear && !state.waveTransition) {
    if (state.player.health<=0) return;
    if (state.run.objective?.hp>0) state.run.cash+=80;
    state.run.objective=null;
    cleared();
    state.clearBullets();
    state.clearLightning();
    // Clear ground objects from previous wave
    state.groundObjects.length = 0;

    // Check for special cinematic triggers
    if (state.wave === 10) {
      // Post Wave 11 (index 10): Flagship destruction
      playFlagshipBreakupCinematic();
      return;
    } else if (state.wave === 12) {
      // End of Wave 13 (index 12): Planetfall
      playPlanetfallCinematic();
      return;
    }

    // Signal victory instead of repeatedly advancing past the last wave.
    if (state.wave === waves.length - 1) return true;
    state.setWaveTransition(true);
    state.setWaveTransitionTimer(0);
  }

  if (state.waveTransition) {
    state.incrementWaveTransitionTimer();
    if (state.waveTransitionTimer >= state.WAVE_BREAK_MS / (1000/60)) {
      state.incrementWave();
      if (state.wave < waves.length) {
        spawnWave(state.wave);

        if (state.wave <= 10) {
          const earthY = state.canvas.height * 0.85;
          state.player.y += (earthY - state.player.y) * 0.15;
          state.player.x += (state.canvas.width/2 - state.player.x) * 0.06;
        }
        
        // A single supply drop complements the player's chosen build.
        if ((state.wave+1)%2===0) spawns.spawnRandomPowerUp(state.canvas.width/2,state.canvas.height/2);
      }
      state.setWaveTransition(false);
      state.setWaveTransitionTimer(0);
    }
  }
}