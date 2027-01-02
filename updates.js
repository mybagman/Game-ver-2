import {reach,autoReach} from './energy.js';
import {nightMotion} from './night.js';
import {moonMotion} from './moon.js';
import {toothLock,hitChaff} from './prism.js';
import {steerMine} from './ordnance.js';
import {barrage} from './ultimate.js';
import {bypassesShield} from './shields.js';
import {recoveryRate} from './tesla.js';
import {towStep} from './glitch.js';
import {flight} from './ballistics.js';
import {fireRate,breakStreak,energyStep,powerOffline,laserDrawing} from './arsenal.js';
import {primary,mobility,reactorVolley} from './specialty.js';
import {linkedRank as pickup,depth,firestorm} from './progression.js';
import {fusionLane} from './voltron.js';
import {servoField} from './graveyard.js';
import {drift,denial} from './lunar.js';
import {royalField,jumpStars} from './king.js';
import {touch,aim} from './touch.js';
import { sfx } from './sound.js';
import * as state from './state.js';
import { getDashSpeedMultiplier, BOOST_SPEED_MULTIPLIER, BOOST_REGENERATION_RATE } from './input.js';
import { triggerTunnelCollision } from './drawing/Effects.js';

export function updatePlayerMovement() {
  if(state.run.pair?.freeze?.held||state.run.pair?.grab?.held||state.run.pair?.stunUntil>state.frameCount){
    state.run.glideX=state.run.glideY=state.player.vx=state.player.vy=0;return;
  }
  // Update dash timers
  if (state.player.dashing) {
    state.player.dashTimer--;
    if (state.player.dashTimer <= 0) {
      state.player.dashing = false;
    }
  }
  if (state.player.dashCooldown > 0) {
    state.player.dashCooldown--;
  }
  
  // Update Ram Mode timers
  if (state.player.ramMode) {
    state.player.ramModeTimer--;
    if(state.player.ramModeTimer<=0){
      state.player.ramMode=false;
      const kit=state.run.kit;
      state.player.ramModeCooldown=180-(kit?.tank==='Soak'?30*(kit.mods[15]||0):0);
    }
  }
  if (state.player.ramModeCooldown > 0) {
    state.player.ramModeCooldown--;
  }
  
  // Update Mega Shot cooldown
  if (state.player.megaShotCooldown > 0) {
    state.player.megaShotCooldown--;
  }
  
  // Clear mega shot sequence if too old
  if (state.player.megaShotSequence.length > 0) {
    const now = Date.now();
    const lastTime = state.player.megaShotSequence[state.player.megaShotSequence.length - 1].time;
    if (now - lastTime > 500) {
      state.player.megaShotSequence = [];
    }
  }

  // Fixed-cost, steerable burst. Holding a direction costs nothing.
  const pilot=state.player;
  if(pilot.boostCooldown>0)pilot.boostCooldown--;
  if(pilot.boosting){
    if(pilot.boostTimer>0)pilot.boostTimer--;
    else pilot.boosting=false;
  }
  powerOffline(); // Catch an empty battery before passive regeneration.
  if (!pilot.boosting && !pilot.ramMode && !pilot.voltronMode) {
    // Regenerate boost meter when not boosting or in ram mode
    if (!(state.run.empUntil>state.frameCount) && !state.run.drawingCharge && !laserDrawing() && state.player.boostMeter < state.player.maxBoostMeter) {
      state.player.boostMeter = Math.min(state.player.maxBoostMeter, state.player.boostMeter + BOOST_REGENERATION_RATE * recoveryRate() * (state.run.kit?.id===1&&state.run.kit.empty?1.5:1));
    }
  }

  // Handle slow effect from EMP
  let slowMultiplier = 1.0;
  if (state.player.slowTimer && state.player.slowTimer > 0) {
    state.player.slowTimer--;
    slowMultiplier = 1.0 - (state.player.slowedBy || 0);
  }

  const startX=pilot.x,startY=pilot.y;
  // Read input and apply movement.
  // NOTE: Movement is restricted to WASD to avoid arrow-key shooting also moving the player.
  let dirX = 0, dirY = 0;
  // use only WASD for movement so arrow keys can be reserved for shooting
  if (state.keys["w"]) dirY = -1;
  if (state.keys["s"]) dirY = 1;
  if (state.keys["a"]) dirX = -1;
  if (state.keys["d"]) dirX = 1;
  if(touch.move)({x:dirX,y:dirY}=touch.move);

  // Track if player is moving
  const towing=state.run.kit?.wingman?.tow;
  const isMoving = !towing&&(dirX !== 0 || dirY !== 0);
  
  if (isMoving) {
    const mag = Math.hypot(dirX, dirY) || 1;
    // Normalize so diagonal movement isn't faster, then scale by player speed.
    const normalizedDirX = dirX / mag;
    const normalizedDirY = dirY / mag;
    
    // Apply dash/boost/ram speed multiplier, and slow multiplier from EMP
    let speedMultiplier = 1;
    if (state.player.dashing) {
      speedMultiplier = getDashSpeedMultiplier(state.player.dashLevel || 1);
    } else if (state.player.boosting) {
      speedMultiplier = BOOST_SPEED_MULTIPLIER + .25*Math.max(0,state.player.speedLevel-1);
    }
    
    if(state.player.voltronMode){
      const k=state.run.kit,n=k?.ultimate?.n||1;
      speedMultiplier*=k?.id===0?[1,.72,1.4,1][n]:k?.id===4?[1,.75,1,1.25][n]:k?.id===2?1.55:1.25;
    }
    speedMultiplier *= slowMultiplier*mobility()*(state.run.kit?.id===2&&pilot.dashing?.85:1);
    
    if(state.run.night)speedMultiplier*=1+.47*state.run.night.assist;
    const effectiveSpeed = state.player.speed * speedMultiplier * (touch.move?.speed ?? 1);
    
    state.player.x += normalizedDirX * effectiveSpeed;
    state.player.y += normalizedDirY * effectiveSpeed;
    
    // Update velocity for effects
    state.player.vx = normalizedDirX * effectiveSpeed;
    state.player.vy = normalizedDirY * effectiveSpeed;
    
    // Calculate target rotation based on movement direction
    state.player.targetRotation = Math.atan2(normalizedDirY, normalizedDirX);
    
    // Add thruster particles when moving (more when boosting)
    addThrusterParticles();
    if (state.player.boosting) {
      // Add extra thruster particles when boosting
      addThrusterParticles();
    }
  } else {
    state.player.vx = 0;
    state.player.vy = 0;
  }
  
  if(state.run.yard?.mistSlow>0){
    pilot.vx*=.45;pilot.vy*=.45;
    state.run.glideX*=.82;state.run.glideY*=.82;
  }
  if(towing)towStep();
  else if(state.run.night)nightMotion(state.run.night,pilot);
  else if(state.run.moon)moonMotion(pilot,startX,startY);
  else if(state.wave===2||state.wave===3)drift(pilot,startX,startY);
  // Smoothly interpolate rotation towards target
  const rotationSpeed = 0.15; // How fast the ship rotates
  let rotationDiff = state.player.targetRotation - state.player.rotation;
  
  // Normalize rotation difference to [-PI, PI] for shortest path
  while (rotationDiff > Math.PI) rotationDiff -= 2 * Math.PI;
  while (rotationDiff < -Math.PI) rotationDiff += 2 * Math.PI;
  
  state.player.rotation += rotationDiff * rotationSpeed;
  
  // Update thruster particles
  updateThrusterParticles();

  // keep player within canvas
  state.player.x = Math.max(state.player.size/2, Math.min(state.canvas.width - state.player.size/2, state.player.x));
  state.player.y = Math.max(state.player.size/2, Math.min(state.canvas.height - state.player.size/2, state.player.y));

  // TUNNEL COLLISION: Make tunnels impassable and damaging
  // configurable damage per second
  const TUNNEL_DAMAGE_PER_SECOND = 20; // adjust this value to tune how harmful tunnels are
  const damagePerFrame = TUNNEL_DAMAGE_PER_SECOND / 60; // assuming ~60 FPS

  for (let ti = 0; ti < state.tunnels.length; ti++) {
    const t = state.tunnels[ti];
    if (!t || !t.active) continue;

    // Check overlap between the player's circle and the tunnel rectangle.
    // We'll treat the player's hit area as a circle with radius = player.size/2.
    const radius = state.player.size / 2;
    const nearestX = Math.max(t.x, Math.min(state.player.x, t.x + t.width));
    const nearestY = Math.max(t.y, Math.min(state.player.y, t.y + t.height));
    const dx = state.player.x - nearestX;
    const dy = state.player.y - nearestY;
    const distSq = dx*dx + dy*dy;

    if (distSq < radius * radius) {
      // Player is overlapping the tunnel - make it impassable by pushing player out
      const dist = Math.sqrt(distSq);
      const pushDist = radius - dist;
      
      if (dist > 0) {
        // Push player away from nearest point on tunnel
        const pushX = (dx / dist) * pushDist;
        const pushY = (dy / dist) * pushDist;
        state.player.x += pushX;
        state.player.y += pushY;
      }
      
      // Apply damage unless invulnerable
      if (!state.player.invulnerable && !state.player.boosting) {
        breakStreak();
        state.player.health -= damagePerFrame * (1 - state.run.armour) * (state.player.voltronMode ? .25 : 1);
        
        // Trigger visual damage effect every 10 frames
        if (state.frameCount % 10 === 0) {
          triggerTunnelCollision(nearestX, nearestY);
        }
      }
    }
  }

  // any other player movement end-of-frame logic...
}

// Follow the ship between launches, even while the main gun is cooling down.
function launchNext(p,r){
  const salvo=r.salvo;
  if(!pickup(1)||p.voltronMode){r.salvo=null;return;}
  if(state.frameCount<salvo.next)return;
  const a=salvo.angle,side=salvo.twin?(salvo.left%2?1:-1):0;
  state.pushBullet({x:p.x-side*10*Math.sin(a),y:p.y+side*10*Math.cos(a),
    owner:'player',dx:9*Math.cos(a),dy:9*Math.sin(a),size:7,damage:6+r.seeker,
    homing:salvo.rank>=3,homingStrength:.095+.012*r.seeker,missile:true,
    proximity:salvo.rank===5,plasma:salvo.rank===5,aoeRadius:salvo.rank===5?65:0,color:'#ffd862'});
  salvo.next=state.frameCount+9;
  if(!--salvo.left)r.salvo=null;
}

export function handleShooting() {
  if(state.run.pair?.freeze?.held||state.run.pair?.grab?.held||state.run.pair?.stunUntil>state.frameCount)return;
  const offline=powerOffline(),carrier=!!state.run.kit?.fusionBay;
  if(offline||carrier)state.run.fireStorm=false;
  else if(state.run.fireStorm)firestorm();
  const p=state.player,r=state.run;
  if(p.health<=0||state.waveTransition||r.page||r.transform)return;
  if(!offline&&r.salvo)launchNext(p,r);
  // A contact guard never changes steering speed or drains movement charge.
  if((p.ramLevel||r.kit?.tank==='Soak')&&!p.ramMode&&!p.ramModeCooldown&&!p.invulnerable&&!p.voltronMode&&!p.boosting&&
    (state.enemies.some(e=>e.health>0&&!e.flyby&&!e.ramming&&Math.hypot(e.x-p.x,e.y-p.y)<(e.size||30)/2+26)||
      r.kit?.tank==='Soak'&&[state.diamonds,state.tanks,state.walkers,state.mechs].some(group=>
        group.some(e=>e.health>0&&(e.type!=='diamond'||e.vulnerable)&&Math.hypot(e.x-p.x,e.y-p.y)<(e.size||50)/2+26)))){
    p.ramMode=true;p.ramModeTimer=12;
    if(r.kit?.tank==='Soak')r.kit.ramHits=new WeakSet();
  }
  if (state.shootCooldown > 0) state.decrementShootCooldown();
  
  // Handle Megatonne Bomb cooldown
  if (state.player.megatonneBombCooldown > 0) {
    state.player.megatonneBombCooldown--;
  }
  
  // Handle Player EMP cooldown
  if (state.player.empCooldown > 0) {
    state.player.empCooldown--;
  }
  
  if(offline)return;
  // A depleted shield battery releases its stored blast.
  if (!carrier && state.player.fireMegatonneBomb && state.player.megatonneBombCooldown === 0) {
    // Calculate direction to screen center
    const centerX = state.canvas.width / 2;
    const centerY = state.canvas.height / 2;
    let dirX = centerX - state.player.x;
    let dirY = centerY - state.player.y;
    
    const mag = Math.hypot(dirX, dirY) || 1;
    state.pushMegatonneBomb({
      x: state.player.x,
      y: state.player.y,
      dx: (dirX / mag) * 6, // Slower than regular bullets
      dy: (dirY / mag) * 6,
      size: 20, // Larger than regular bullets
      owner: "player",
      frame: 0
    });
    
    // Set cooldown (5 seconds at 60fps)
    state.player.megatonneBombCooldown = 300;
    
    // Reset flag
    state.player.fireMegatonneBomb = false;
  }
  
  // EMP, the mega cannon and the automatic payloads share the same
  // trigger budget as the mounts. Do not count a weapon on cooldown.
  const draw=reactorVolley();
  if (p.empLevel && !p.voltronMode && p.empCooldown === 0) {
    // Find nearest enemy for homing
    const allTargets = [
      ...state.enemies,
      ...state.diamonds,
      ...state.tanks,
      ...state.walkers,
      ...state.mechs,
      ...state.dropships
    ];
    
    if (allTargets.length > 0) {
      // Find closest enemy
      let closestTarget = null;
      let closestDist = Infinity;
      
      for (const target of allTargets) {
        if (!target || target.health <= 0 || state.protectedLang(target)) continue;
        const dist = Math.hypot(target.x - state.player.x, target.y - state.player.y);
        if (dist < closestDist && (r.kit?.id!==1||dist<=reach.emp)) {
          closestDist = dist;
          closestTarget = target;
        }
      }
      
      if (closestTarget && draw(3)) {
        // Calculate direction to target
        const dx = closestTarget.x - state.player.x;
        const dy = closestTarget.y - state.player.y;
        const mag = Math.hypot(dx, dy) || 1;
        
        // Create player EMP projectile (player-themed, weaker than Gold Star's)
        const rank=state.player.empLevel;
        const empAOE = 55+25*rank;
        const slowDuration = 60*(1+rank);
        const slowStrength = .3+.1*rank;
        
        state.pushEmpProjectile({
          x: state.player.x,
          y: state.player.y,
          dx: (dx / mag) * 6,
          dy: (dy / mag) * 6,
          targetX: closestTarget.x,
          targetY: closestTarget.y,
          size: 10,
          owner: "player",
          maxRange:r.kit?.id===1?reach.emp:undefined,
          aoe: empAOE,
          slowDuration: slowDuration,
          slowStrength: slowStrength,
          level: 0
        });
        
        // Set cooldown (3 seconds at 60fps)
        state.player.empCooldown = state.player.empCooldownMax;
      }
    }
    
    // Reset flag
    state.player.firePlayerEMP = false;
  }
  
  if(state.shootCooldown!==0)return;
  let dirX = 0, dirY = 0;
  // Automatic targeting on all devices. Direction keys override the aim.
  if (state.keys["arrowup"]) dirY = -1; 
  if (state.keys["arrowdown"]) dirY = 1;
  if (state.keys["arrowleft"]) dirX = -1; 
  if (state.keys["arrowright"]) dirX = 1;
  const vector=dirX||dirY?null:aim(autoReach(r,p,state.frameCount));
  const assisted=!!vector;
  if(vector)({x:dirX,y:dirY}=vector);
  if ((dirX !== 0 || dirY !== 0) && state.shootCooldown === 0) {
    // Manual fire can shoot into empty space. Assisted fire checks each mount.
    const distance=vector?(vector.distance??Math.hypot(dirX,dirY)):0;
    const baseAngle = Math.atan2(dirY, dirX);
    
    if(p.voltronMode&&!carrier){
      if(r.kit?.ultimate){
        state.setShootCooldown(barrage(r.kit,baseAngle,vector));
        return;
      }
      const special=primary(baseAngle,1,true,distance);
      if(special){state.setShootCooldown(Math.abs(special));return;}
      const lane=fusionLane(),count=[7,3,5][lane];
      for(let i=0;i<count;i++){
        const angle=baseAngle+(i-(count-1)/2)*.105,orbit=state.frameCount*.045+i*Math.PI/2;
        const radius=lane===2&&i<4?42:0;
        const x=p.x+radius*Math.cos(orbit),y=p.y+radius*Math.sin(orbit);
        state.pushBullet({x,y,dx:Math.cos(angle)*14,dy:Math.sin(angle)*14,
          size:8,owner:'player',color:['#ff9255','#78faff','#e6abff'][lane],damage:[11,14,10][lane],homing:true,homingStrength:.065});
      }
      state.setShootCooldown(assisted?7:6);
      return;
    }
    if(!carrier&&p.megaCannonLevel&&!p.megaShotCooldown&&(vector||aim(r.kit?.id===1?reach.fluxOrb:Infinity))&&draw(6)){
      const n=p.megaCannonLevel;
      state.pushBullet({x:p.x,y:p.y,owner:'player',dx:12*Math.cos(baseAngle),dy:12*Math.sin(baseAngle),
        size:16,damage:20+20*n,color:'plasma',megaCannon:true,aoeRadius:50+15*n,empDuration:45,empStrength:.3});
      p.megaShotCooldown=180;
    }

    // Split a limited volley budget across the spread. A centred shot
    // still rewards aiming, while the outer pellets cover flanking ships.
    const patternBoost=1+.04*pickup(0),payload=pickup(1);
    function volley(count,spacing,speed,size,damage,props={}){
      for(let i=0;i<count;i++){
        const angle=baseAngle+(i-(count-1)/2)*spacing;
        state.pushBullet({x:state.player.x,y:state.player.y,owner:'player',
          dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,size,damage,...props});
      }
    }
    const speed=10+2*r.velocity;
    const cycle=primary(baseAngle,patternBoost,false,distance,draw);
    if(cycle===-1||cycle===-2){state.setShootCooldown(cycle===-2?12:1);return;}
    // Carry fractional frames so each fire-rate rank matters.
    const period=Math.max(cycle?2:3,(Math.abs(cycle)||10)/(state.player.fireRateBoost*state.run.rate*fireRate()*(1+.1*pickup(0))))*(assisted?1.25:1)+(state.run.shotFraction||0);
    state.run.shotFraction=period%1;
    state.setShootCooldown(Math.floor(period));

    // All three carrier forms use the normal single gun and its cadence.
    // Independent weapons belong to the drones built during fusion.
    if(carrier){volley(1,0,speed,6,10);return;}
    if(cycle<0)return;
    // A faster mount must not also multiply rear, wing and payload fire.
    r.payloadClock=(r.payloadClock??10)+(cycle||10);
    const trigger=r.payloadClock>=10;
    if(trigger)r.payloadClock%=10;
    const tick=trigger?++r.weaponVolley:r.weaponVolley;
    if(!cycle&&r.twin){
      for(const side of [-1,1])state.pushBullet({x:p.x-side*7*Math.sin(baseAngle),y:p.y+side*7*Math.cos(baseAngle),
        dx:speed*Math.cos(baseAngle),dy:speed*Math.sin(baseAngle),owner:'player',size:6,color:'#ff975d',damage:(11+r.twin)*patternBoost/2});
    }else if(!cycle&&r.triple){
      volley(1,0,speed,6,(8+r.triple)*patternBoost);
      volley(2,.44,speed,5,2*patternBoost,{color:'#72faff'});
    }else if(!cycle&&r.quad)volley(4,.165,speed,6,(13+r.quad)*patternBoost/4,{color:'#dfa2ff'});
    else if(!cycle)volley(1,0,speed,6,10);
    const missiles=pickup(1),attack=depth(0);
    if(missiles&&!r.salvo&&state.frameCount>=r.missileAt){
      r.missileAt=state.frameCount+66;
      const twin=missiles===2||missiles>=4;
      r.salvo={left:twin?2:1,twin,rank:missiles,next:state.frameCount,angle:baseAngle};
      launchNext(p,r);
    }
    if(trigger){
      // Independent rear guns cover the blind side, including outside the aura.
      if(r.kit?.id!==0&&r.rear&&draw(1.5))for(let i=0;i<state.run.rear;i++){
        const angle=baseAngle+Math.PI+(i-(state.run.rear-1)/2)*.24;
        state.pushBullet({x:state.player.x,y:state.player.y,dx:Math.cos(angle)*10,dy:Math.sin(angle)*10,
          size:5,owner:'player',damage:8,color:'#68eaff',rear:true});
      }
      const energy=r.kit?.id===1;
      if(r.seeker&&tick%(8-r.seeker)===0&&(!energy||distance<=reach.ionLaser)&&draw(2))volley(1,0,11,6,7*(1+.08*payload),{color:'#ffad55',homing:true,homingStrength:.085+.01*payload});
      if(r.arc&&tick%Math.max(4,12-2*r.arc-Math.ceil(payload/2))===0&&(!energy||aim(reach.arcPulse))&&draw(2))state.triggerArc(r.arc);
      if(r.plasma&&tick%8===0&&draw(2))volley(1,0,8,9,7*(1+.08*payload),{color:'plasma',plasma:true,aoeRadius:48+14*r.plasma+4*payload});
      if(r.repulsor&&tick%(10-r.repulsor)===0&&(!energy||distance<=reach.repulsor)&&draw(2))volley(2,.4,10,7,3,{color:'repulsor',repulsor:true,range:180});
      if(attack&&++state.run.volleys>=Math.max(4,9-attack)&&(!energy||distance<=reach.ionLaser)&&draw(1.5)){
        state.run.volleys=0;
        for(const sign of [-1,1]){
          state.pushBullet({x:state.player.x-sign*16*Math.sin(baseAngle),y:state.player.y+sign*16*Math.cos(baseAngle),
            owner:'player',dx:13*Math.cos(baseAngle),dy:13*Math.sin(baseAngle),damage:attack>=3?6:4,homing:attack>=5,size:6,color:'#ff8656'});
        }
      }
    }
    state.setFireIndicatorAngle(state.firingIndicatorAngle + Math.PI / 2);
  }
}

export function updateBullets() {
  const tooth=toothLock();
  let targets;
  state.filterBullets(b => {
    if(b.arc)return true; // Resolved along its entire length in the collision pass.
    if(b.carrierShot&&++b.age>210)return false;
    const ejecting=b.sideLaunch&&++b.age<=3;
    if((b.homing||b.seekerMine)&&!ejecting&&(b.owner==='player'||tooth&&b.owner==='gold')){
      // Share one snapshot across the volley. Keep missed lists lazy.
      if(!targets){
        targets=[];
        const stars=jumpStars();
        if(stars)for(const star of stars)if(star.health)targets.push(star);
        for(const group of [state.enemies,state.diamonds,state.tanks,state.walkers,state.mechs,state.dropships])
          for(const e of group)if(e?.health>0&&!state.protectedLang(e)&&(e.type!=='diamond'||e.vulnerable))targets.push(e);
      }
      let closest=null,best=Infinity,x=0,y=0;
      for(const e of targets){
        if(tooth&&e!==tooth)continue;
        if((b.seekerMine||b.sideLaunch||b.guidedEnergy||b.carrierShot)&&(e.entry||e.shift||e.flyby))continue;
        const dx=e.x-b.x,dy=e.y-b.y,d=dx*dx+dy*dy;
        if(!tooth&&b.missedEnemies?.includes(e))continue;
        // Hold a long-range lock across nearer traffic. Fall back if it vanishes.
        if(e===b.lock&&b.carrierShot){closest=e;best=d;x=dx;y=dy;break;}
        if(d<best){closest=e;best=d;x=dx;y=dy;}
      }
      if(b.carrierShot)b.lock=closest;
      if(b.seekerMine){
        if(!steerMine(b,closest,best))return false;
      }else if((b.sideLaunch||b.guidedEnergy||tooth)&&closest&&best>0){
        // Turn even when the target is directly behind the launch tube.
        const a=Math.atan2(b.dy,b.dx),delta=Math.atan2(y,x)-a;
        const turn=Math.atan2(Math.sin(delta),Math.cos(delta));
        const rate=b.sideLaunch ? .26 : Math.max(.135,b.homingStrength||0);
        const heading=a+Math.max(-rate,Math.min(rate,turn));
        const speed=b.sideLaunch?10:Math.hypot(b.dx,b.dy);
        b.dx=speed*Math.cos(heading);b.dy=speed*Math.sin(heading);
      }else if(closest&&best>0){
        if(best<6400&&x*b.dx+y*b.dy<0){
          (b.missedEnemies??=[]).push(closest);
        }else{
          const v2=b.dx*b.dx+b.dy*b.dy,k=b.homingStrength||.06;
          const scale=k*Math.sqrt(v2/best);
          const dx=b.dx*(1-k)+x*scale,dy=b.dy*(1-k)+y*scale;
          const norm=Math.sqrt(v2/(dx*dx+dy*dy||1));
          b.dx=dx*norm;b.dy=dy*norm;
        }
      }
    }

    let speed=bypassesShield(state.weaponType(b))?1:state.wave===3?servoField(b)*state.coreDrag(b):royalField(b) ? .48 : denial(b);
    if(!speed)return false;
    if(b.maxRange!=null){
      speed=energyStep(b,speed);
      if(!speed)return false;
    }
    if(b.gun!=null&&!flight(b,speed,state.wave,Math.max(state.canvas.width,state.canvas.height),state.frameCount))return false;
    b.x += b.dx*speed; b.y += b.dy*speed;
    
    // Track distance traveled for range-limited bullets
    if (b.repulsor && b.range && b.maxRange==null) {
      if (!b.startX) {
        b.startX = b.x;
        b.startY = b.y;
      }
      const distTraveled = Math.hypot(b.x - b.startX, b.y - b.startY);
      if (distTraveled > b.range) {
        return false; // Remove bullet if beyond range
      }
    }
    
    return b.x >= -40 && b.x <= state.canvas.width+40 && b.y >= -40 && b.y <= state.canvas.height+40;
  });
}

export function updateEmpProjectiles() {
  state.filterEmpProjectiles(emp => {
    const tooth=(emp.owner==='player'||emp.owner==='gold')&&toothLock();
    if(tooth){emp.targetX=tooth.x;emp.targetY=tooth.y;}
    // Apply homing behavior - redirect toward target
    if (emp.targetX !== undefined && emp.targetY !== undefined) {
      const dx = emp.targetX - emp.x;
      const dy = emp.targetY - emp.y;
      const dist = Math.hypot(dx, dy);
      
      if (dist > 0) {
        // Gradually turn toward target (homing strength)
        const homingStrength = 0.15; // How aggressively it homes
        const speed = Math.hypot(emp.dx, emp.dy);
        const targetDx = (dx / dist) * speed;
        const targetDy = (dy / dist) * speed;
        
        emp.dx += (targetDx - emp.dx) * homingStrength;
        emp.dy += (targetDy - emp.dy) * homingStrength;
        
        // Normalize speed to maintain consistent velocity
        const currentSpeed = Math.hypot(emp.dx, emp.dy);
        if (currentSpeed > 0) {
          emp.dx = (emp.dx / currentSpeed) * speed;
          emp.dy = (emp.dy / currentSpeed) * speed;
        }
      }
    }
    
    let drag=emp.owner==="diamond"?1:state.coreDrag(emp);
    if(emp.maxRange!=null){
      drag=energyStep(emp,drag);
      if(!drag)return false;
    }
    emp.x += emp.dx*drag;
    emp.y += emp.dy*drag;
    if(tooth&&hitChaff(emp))return false;
    
    // Check if EMP reached target location
    const distToTarget = Math.hypot(emp.x - emp.targetX, emp.y - emp.targetY);
    if (distToTarget < 30 || emp.x < -40 || emp.x > state.canvas.width + 40 || emp.y < -40 || emp.y > state.canvas.height + 40) {
      // EMP explodes - create shockwave effect
      state.pushExplosion({
        x: emp.x,
        y: emp.y,
        dx: 0,
        dy: 0,
        radius: 20,
        color: emp.ballistic?"#ffac4a":"rgba(100, 200, 255, 0.9)",
        life: 20
      });
      
      // Create expanding shockwave rings
      for (let ring = 0; ring < 3; ring++) {
        state.pushRedPunchEffect({
          x: emp.x,
          y: emp.y,
          maxR: emp.aoe,
          r: ring * 20,
          life: 30 - ring * 5,
          maxLife: 30 - ring * 5,
          color: emp.ballistic?"#ffb75f99":`rgba(100, 200, 255, ${0.7 - ring * 0.2})`,
          fill: false,
          ring: true
        });
      }
      
      // Apply slow effect based on EMP owner
      if (emp.owner === "gold" || emp.owner === "player") {
        // Gold star or player EMP affects enemies
        const allTargets = [
          ...state.enemies,
          ...state.mechs,
          ...state.tanks,
          ...state.dropships,
          ...state.walkers,
          ...state.diamonds
        ];
        
        // Use different visual color for player EMP
        const empColor = emp.ballistic?'#ffc66b':emp.owner === "player" ? "rgba(200, 255, 150, 0.8)" : "rgba(150, 220, 255, 0.8)";
        
        for (const target of allTargets) {
          const dist = Math.hypot((target.x || 0) - emp.x, (target.y || 0) - emp.y);
          if (dist < emp.aoe) {
            // Apply slow effect
            target.slowedBy = emp.slowStrength;
            target.slowDuration = emp.slowDuration;
            target.slowTimer = emp.slowDuration;
            
            // Visual feedback
            state.pushExplosion({
              x: target.x,
              y: target.y,
              dx: 0,
              dy: 0,
              radius: 8,
              color: empColor,
              life: 15
            });
          }
        }
      } else if (emp.owner === "diamond") {
        // Diamond EMP affects player
        const distToPlayer = Math.hypot(state.player.x - emp.x, state.player.y - emp.y);
        if (!state.phased() && distToPlayer < emp.aoe) {
          // Apply slow effect to player
          if(state.run.kit?.id===1)state.run.empUntil=state.frameCount+emp.slowDuration;
          state.player.slowedBy = emp.slowStrength;
          state.player.slowDuration = emp.slowDuration;
          state.player.slowTimer = emp.slowDuration;
          
          // Visual feedback
          state.pushExplosion({
            x: state.player.x,
            y: state.player.y,
            dx: 0,
            dy: 0,
            radius: 12,
            color: "rgba(255, 100, 100, 0.8)",
            life: 20
          });
        }
      }
      
      return false; // Remove EMP projectile
    }
    
    return true; // Keep EMP projectile
  });
}

export function updateMegatonneBombs() {
  state.filterMegatonneBombs(bomb => {
    const drag=state.coreDrag(bomb);
    bomb.x += bomb.dx*drag;
    bomb.y += bomb.dy*drag;
    bomb.frame = (bomb.frame || 0) + 1;
    
    // Check if bomb reached the screen center
    const centerX = state.canvas.width / 2;
    const centerY = state.canvas.height / 2;
    const distToCenter = Math.hypot(bomb.x - centerX, bomb.y - centerY);
    
    // Explode when within 30 pixels of screen center
    if (distToCenter < 30) {
      createMegatonneExplosion(centerX, centerY);
      return false; // Remove bomb
    }
    
    // Remove if off screen (safety check)
    if (bomb.x < -40 || bomb.x > state.canvas.width + 40 || 
        bomb.y < -40 || bomb.y > state.canvas.height + 40) {
      return false;
    }
    
    return true; // Keep bomb
  });
}

function createMegatonneExplosion(x, y) {
  sfx('megaton');
  const AOE_RADIUS = 450; // MASSIVE area of effect radius (increased from 150)
  
  // Create multiple large main explosion visuals
  state.pushExplosion({
    x: x,
    y: y,
    dx: 0,
    dy: 0,
    radius: 100, // Much larger main explosion (increased from 40)
    color: "rgba(255, 200, 50, 1)",
    life: 60 // Longer lasting (increased from 30)
  });
  
  // Additional explosion layers for depth
  state.pushExplosion({
    x: x,
    y: y,
    dx: 0,
    dy: 0,
    radius: 80,
    color: "rgba(255, 150, 0, 0.9)",
    life: 50
  });
  
  // Create MANY expanding shockwave rings (increased from 5 to 15)
  for (let ring = 0; ring < 15; ring++) {
    state.pushRedPunchEffect({
      x: x,
      y: y,
      maxR: AOE_RADIUS,
      r: ring * 30,
      life: 70 - ring * 3, // Longer lasting effects
      maxLife: 70 - ring * 3,
      color: `rgba(255, ${100 + ring * 5}, 0, ${0.9 - ring * 0.05})`,
      fill: false,
      ring: true
    });
  }
  
  // Add intense particle effects
  for (let i = 0; i < 80; i++) {
    const angle = (Math.PI * 2 * i) / 80;
    const dist = Math.random() * AOE_RADIUS * 0.8;
    state.pushExplosion({
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist,
      dx: Math.cos(angle) * 3,
      dy: Math.sin(angle) * 3,
      radius: 10 + Math.random() * 15,
      color: `rgba(255, ${150 + Math.random() * 50}, 0, ${0.8 + Math.random() * 0.2})`,
      life: 40 + Math.random() * 20
    });
  }
  
  // Damage all enemies in MASSIVE AOE
  const allTargets = [
    ...state.enemies,
    ...state.mechs,
    ...state.tanks,
    ...state.dropships,
    ...state.walkers,
    ...state.diamonds
  ];
  
  for (const target of allTargets) {
    if (!target || target.health === undefined || (target.type==='diamond'&&!target.vulnerable)) continue;
    const dist = Math.hypot((target.x || 0) - x, (target.y || 0) - y);
    if (dist < AOE_RADIUS) {
      // DEVASTATING damage scales with distance (increased from 50 to 200)
      const damageFactor = 1 - (dist / AOE_RADIUS);
      const damage = 200 * damageFactor; // Up to 200 damage at center
      state.damageEnemy(target,damage);
      
      // Enhanced visual feedback
      state.pushExplosion({
        x: target.x,
        y: target.y,
        dx: 0,
        dy: 0,
        radius: 25, // Larger hit feedback (increased from 15)
        color: "rgba(255, 200, 0, 0.95)",
        life: 35 // Longer lasting (increased from 20)
      });
    }
  }
}

export function updatePowerUps() {
  state.filterPowerUps(p => { p.lifetime--; return p.lifetime > 0; });
}

export function updateTunnels() { 
  for (let i = state.tunnels.length-1; i >= 0; i--) { 
    const t = state.tunnels[i]; 
    if (!t.active) continue; 
    t.x -= t.speed; 
    if (t.x+t.width < 0) state.tunnels.splice(i,1); 
  }
}

export function updateExplosions(){ 
  state.filterExplosions(ex => { 
    ex.x += ex.dx; 
    ex.y += ex.dy; 
    ex.life--; 
    return ex.life>0; 
  }); 
}

export function updateRedPunchEffects() {
  for (let i = state.redPunchEffects.length-1; i >= 0; i--) {
    const e = state.redPunchEffects[i];
    e.life--;
    e.r = e.maxR * (1 - e.life / e.maxLife);
    if (e.life <= 0) state.redPunchEffects.splice(i,1);
  }
}

export function updateDebris() {
  for (let i = state.debris.length - 1; i >= 0; i--) {
    const d = state.debris[i];
    d.x += d.dx;
    d.y += d.dy;
    d.rotation += d.rotationSpeed;
    d.life--;
    if (d.life <= 0) {
      state.debris.splice(i, 1);
    }
  }
}

export function updateCloudParticles() {
  // Clouds move from bottom to top (creating descending effect like Dragon Ball Z Nimbus)
  state.cloudParticles.forEach(c => {
    c.y -= c.speed * 0.5; // Move upward (bottom to top)
    // Wrap around when cloud goes off top
    if (c.y + c.size < 0) {
      c.y = state.canvas.height + c.size;
      // Randomize x position when wrapping for variety
      c.x = Math.random() * state.canvas.width;
    }
  });
}

// Thruster particle system for engine effects
function addThrusterParticles() {
  if (!state.player.thrusterParticles) state.player.thrusterParticles = [];
  
  // Add particles more frequently during dash
  const frameSkip = state.player.dashing ? 1 : 2;
  if (state.frameCount % frameSkip !== 0) return;
  
  // Calculate the back of the ship (opposite to movement direction)
  const rotation = state.player.rotation;
  const thrusterOffset = state.player.size * 0.4; // Position behind the ship
  
  // Create more particles during dash for intense visual feedback
  const baseParticleCount = Math.random() > 0.5 ? 2 : 1;
  const particleCount = state.player.dashing ? baseParticleCount * 3 : baseParticleCount;
  
  for (let i = 0; i < particleCount; i++) {
    // Position particles at the back of the ship
    const offsetX = -Math.cos(rotation) * thrusterOffset;
    const offsetY = -Math.sin(rotation) * thrusterOffset;
    
    // Add some randomness to particle spawn position
    const spread = state.player.size * (state.player.dashing ? 0.3 : 0.15);
    const perpX = -Math.sin(rotation) * (Math.random() - 0.5) * spread;
    const perpY = Math.cos(rotation) * (Math.random() - 0.5) * spread;
    
    // Dash particles are more intense - brighter and faster
    const dashBoost = state.player.dashing ? 2 : 1;
    const hueShift = state.player.dashing ? 40 : 0; // More cyan/white during dash
    
    state.player.thrusterParticles.push({
      x: state.player.x + offsetX + perpX,
      y: state.player.y + offsetY + perpY,
      vx: -Math.cos(rotation) * (2 + Math.random() * 2) * dashBoost - state.player.vx * 0.3,
      vy: -Math.sin(rotation) * (2 + Math.random() * 2) * dashBoost - state.player.vy * 0.3,
      life: 15 + Math.random() * 10,
      maxLife: 25,
      size: (2 + Math.random() * 3) * (state.player.dashing ? 1.5 : 1),
      hue: 20 + Math.random() * 40 + hueShift // Orange to yellow, or cyan/white during dash
    });
  }
}

function updateThrusterParticles() {
  if (!state.player.thrusterParticles) state.player.thrusterParticles = [];
  
  for (let i = state.player.thrusterParticles.length - 1; i >= 0; i--) {
    const p = state.player.thrusterParticles[i];
    
    // Update position
    p.x += p.vx;
    p.y += p.vy;
    
    // Reduce velocity (friction)
    p.vx *= 0.95;
    p.vy *= 0.95;
    
    // Decrease life
    p.life--;
    
    // Remove dead particles
    if (p.life <= 0) {
      state.player.thrusterParticles.splice(i, 1);
    }
  }
}
