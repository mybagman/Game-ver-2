import {shotRange} from './energy.js';
import {bypassesShield,damageType,drainShield,shieldCost} from './shields.js';
import { sfx } from './sound.js';
// == Globals and initial state ==
export let canvas, ctx;

export function setCanvas(c) { canvas = c; }
export function setCtx(c) { ctx = c; }

export let cloudParticles = [];
export const langMineLimit=5;
export let bullets = [];
export let enemies = [];
export let diamonds = [];
export let tunnels = [];
export let tanks = [];
export let walkers = [];
export let mechs = [];
export let dropships = [];
export let debris = [];
export let explosions = [];
export let lightning = [];
export let powerUps = [];
export let reflectionEffects = [];
export let redPunchEffects = [];
export let minionsToAdd = [];
export let homingMissiles = [];
export let railGunShots = []; // Rail gun projectiles for Gold Star
export let empProjectiles = [];
export let groundObjects = []; // Ground collision objects for building waves
export let megatonneBombs = []; // Megatonne bomb projectiles
export let miniDrones = []; // Mini-drones spawned by gold star level ups

export let keys = {};
export let shootCooldown = 0;
export let frameCount = 0;
export let firingIndicatorAngle = 0;

// Weapon system state
export let waveFireRotation = 0;
export let fireLightningStrike = false;
export let lightningStrikeLevel = 0;
export let lightningStrikes = []; // Active lightning strike arcs

export let score = 0;
export let wave = 0;
export let waveTransition = false;
export let waveTransitionTimer = 0;
export const WAVE_BREAK_MS = 4200;
function newRun() {
  return { path:[],specialBeam:0,twin:0,triple:0,quad:0,seeker:0,arc:0,plasma:0,repulsor:0,velocity:0,recycler:0,weaponVolley:0,lastStand:0,tractor:0,overcharge:0,pulseGuard:0,patchKit:0,volleys:0,level:1,spawnOrder:0,crew:0,cash:0,heal:0,fusion:0,transform:0,cooldown:0,hull:0,recharge:0,gun:0,rapid:0,plates:0,shield:0,rear:0,guard:false,page:null, cleared:0, launched:-1,
    hard:false, damage:1, regen:1, rate:1, armour:0,
    pending:[], notice:'', until:0, objective:null };
}
export let run = newRun();

// Perspective tracking - side view starts at wave 11
export function isSideView() {
  return wave >= 11;
}

export let highScore = 0;
export let highScores = [];

export let gameOver = false;
export let recordedScoreThisRun = false;
export let lastDeathWave = 0;

export let cinematic = {
  playing: false,
  playerName: "Cheetah Man",
  openingPlayed: false // Track if opening cinematic has been shown
};

let boostCharge=100;
export let player = {
  activeWeapon: null,
  weapons: {
    goldStar: { active: false, damage: 25, fireRate: 100, range: 300, lastFired: 0 }
  },
  get score() { return score; },
  set score(value) { setScore(value); },
  x: 0,
  y: 0,
  size: 22,
  speed: 4,
  health: 100,
  maxHealth: 100,
  lives: 3,
  invulnerable: false,
  invulnerableTimer: 0,
  reflectAvailable: false,
  fireRateBoost: 1,
  healAccumulator: 0,
  rotation: -Math.PI / 2, // Start pointing up (0 degrees in game coordinates)
  targetRotation: -Math.PI / 2,
  vx: 0, // velocity x
  vy: 0, // velocity y
  thrusterParticles: [], // engine particles
  // Dash system properties
  dashing: false,
  dashTimer: 0,
  dashCooldown: 0,
  // Boost meter system properties
  boosting: false,
  // Lock every source of boost, including pickups, battery returns and regen.
  get boostMeter(){return boostCharge;},
  set boostMeter(value){boostCharge=overcharging()?0:value;},
  empLevel:0, speedLevel:0, chargeLevel:0,
  // Keep the undamaged rating separate, including any docked battery.
  boostCapacity:100,
  get maxBoostMeter(){
    const loss=run.kit?.id===1?run.kit.capacityLoss||0:0;
    return this.boostCapacity*(100-loss)/100;
  },
  set maxBoostMeter(n){this.boostCapacity=n;},
  boostTimer:0, boostCooldown:0,
  // Rank zero is locked until purchased.
  dashLevel: 0,
  ramLevel: 0,
  megaCannonLevel: 0,
  // Mega cannon charging system
  megaCannonCharging: false,
  megaCannonChargeTime: 0,
  megaCannonMaxCharge: 60, // frames (~1 second at 60fps)
  // Reflector power-up system (now creates shield instead of missiles)
  reflectorLevel: 0,
  reflectorCooldown: 0,
  reflectorPowerUpCount: 0, // Track power-ups collected before leveling
  // Shield system
  // Heavy has a single reservoir. All sources of boost spending or recovery
  // change shielding immediately, including pickups and movement between ticks.
  shieldHP:0,shieldCap:0,shieldOn:false,
  get shieldHealth(){return run.kit?.id===2?this.boostMeter:this.shieldHP;},
  set shieldHealth(n){if(run.kit?.id===2)this.boostMeter=Math.max(0,n);else this.shieldHP=n;},
  get maxShieldHealth(){return run.kit?.id===2?this.maxBoostMeter:this.shieldCap;},
  set maxShieldHealth(n){if(run.kit?.id===2)this.maxBoostMeter=n;else this.shieldCap=n;},
  get shieldActive(){return run.kit?.id===2?this.boostMeter>0:this.shieldOn;},
  set shieldActive(on){if(run.kit?.id!==2)this.shieldOn=on;},
  // Megatonne Bomb system
  fireMegatonneBomb: false,
  megatonneBombCooldown: 0,
  // Player Homing EMP system
  lastFireKeyPress: { key: null, time: 0 }, // Track double-tap for fire buttons
  empCooldown: 0, // Cooldown timer for EMP (frames)
  empCooldownMax: 180, // 3 seconds at 60fps
  firePlayerEMP: false, // Flag to trigger EMP firing
  // Ram Mode system
  ramMode: false,
  ramModeTimer: 0,
  ramModeCooldown: 0,
  // Mega Shot system
  megaShotCooldown: 0,
  megaShotSequence: [], // Track key sequence for down + forward + shoot
  // Voltron Mode system
  voltronMode: false,
  voltronTimer: 0,
  voltronBoostDrainRate: 0.3, // Drain per frame
  voltronAuraDrainRate: 0.01, // Drain per frame
  voltronPowerMultiplier: 1.0 // Scales with aura level
};

export let goldStar = {
  x: 0,
  y: 0,
  size: 36,
  health: 200,
  maxHealth: 200,
  alive: true,
  collecting: false,
  collectTimer: 0,
  speed: 3.5,  // Increased from 2 to 3.5 (1.75x faster)
  reflectAvailable: false,
  redPunchLevel: 0,
  blueCannonLevel: 1,
  redKills: 0,
  blueKills: 0,
  punchCooldown: 0,
  cannonCooldown: 0,
  respawnTimer: 0,
  healAccumulator: 0,
  targetPowerUp: null,
  // Rail gun system (replaces homing missile)
  railGunLevel: 0,
  railGunCooldown: 0,
  railGunPowerUpCount: 0, // Track power-ups collected before leveling
  // Animation states for visual upgrades
  redPunchCharging: false,
  redPunchChargeTimer: 0,
  blueCannonTurretDeployed: false,
  blueCannonTurretDeployTimer: 0,
  dronePodDetached: false,
  dronePodReturnTimer: 0,
  // Power-up visual effect animations
  redPunchAnimation: { active: false, frame: 0, particles: [] },
  blueCannonAnimation: { active: false, frame: 0, energyLines: [] },
  homingMissileLevel: 0,
  homingMissileAnimation: { active: false, frame: 0 },
  railGunAnimation: { active: false, frame: 0, charge: [] }
};

export const GOLD_STAR_PICKUP_FRAMES = 30;
export const PICKUP_RADIUS = 60;
export const MIN_SPAWN_DIST = 220;

export const goldStarAura = {
  baseRadius: 50,
  radius: 50,
  pulse: 0,
  level: 0,
  active: false
};

export let auraSparks = [];
export let auraShockwaves = [];
export let auraPulseTimer = 0;

export let backgroundOffset = 0;

// Mutation functions
export function incrementFrameCount() { frameCount++; }
export function decrementShootCooldown() { if (shootCooldown > 0) shootCooldown--; }
export function setShootCooldown(val) { shootCooldown = val; }
export function setFireIndicatorAngle(val) { firingIndicatorAngle = val; }
export function incrementBackgroundOffset(val) { backgroundOffset += val; }
export function setWaveTransition(val) { waveTransition = val; }
export function setWaveTransitionTimer(val) { waveTransitionTimer = val; }
export function incrementWaveTransitionTimer() { waveTransitionTimer++; }
export function incrementWave() { wave++; }
export function setGameOver(val) { gameOver = val; }
export function setRecordedScoreThisRun(val) { recordedScoreThisRun = val; }
export function setLastDeathWave(val) { lastDeathWave = val; }
export function addScore(val) {
  score+=val;
  // Patrol kills pay through Glitch's drops. Retain the bonus for boss fights.
  if(!run.chapter||run.deployed)run.cash+=Math.min(12,Math.floor(val/10));
}
export function setHighScore(val) { highScore = val; }
export function addHighScore(entry) { highScores.push(entry); }
export function setAuraSparks(val) { auraSparks = val; }
export function setAuraShockwaves(val) { auraShockwaves = val; }
export function incrementAuraPulseTimer() { auraPulseTimer++; }

// Explicit setters/getters for primitives so callers don't accidentally capture import-time snapshots
export function setScore(value) { score = value; }
export function getScore() { return score; }
export function setWave(value) { wave = value; }
export function getWave() { return wave; }

// Array mutators
export function clearBullets() { bullets.length = 0; }
export function clearLightning() { lightning.length = 0; }

export function filterMiniDrones(fn) {
  for (let i = miniDrones.length - 1; i >= 0; i--) {
    if (!fn(miniDrones[i])) miniDrones.splice(i, 1);
  }
}
export function filterBullets(fn) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    if (!fn(bullets[i])) bullets.splice(i, 1);
  }
}
export function filterPowerUps(fn) {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    if (!fn(powerUps[i])) powerUps.splice(i, 1);
  }
}
export function filterLightning(fn) {
  for (let i = lightning.length - 1; i >= 0; i--) {
    if (!fn(lightning[i])) lightning.splice(i, 1);
  }
}
export function filterExplosions(fn) {
  let live=0;
  for(const e of explosions)if(fn(e))explosions[live++]=e;
  explosions.length=live;
}
export function filterEnemies(fn) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    if (!fn(enemies[i])) enemies.splice(i, 1);
  }
}

const names=['Ren','Mika','Tala','Luca','Hana','Teo','Nia','Rui','Ari','Cleo','Sora','Jin','Emi'];
const families=['Park','Rao','Chen','Silva','Kade','Voss','Bennett','West','Ito','Torres','Khan','Singh','Reed','Lee','Costa','Ward','Fox'];
function assignPilot(e){
  if(!['red-square','triangle','reflector','boss','mini-boss','mother-core'].includes(e.type))return;
  e.serial=run.crew++;
  e.relic=({'red-square':'spur',triangle:'lens',reflector:'aegis'})[e.type];
  const mark=['Ember','Vega','Cinder','Storm','Dawn','Winter','Amber','Flint','Iris','Sol','Opal','Frost','Pine','Moth','Luna','Rose'];
  const item=['Spur','Lens','Aegis','Pin','Visor','Cuff','Boot','Scope','Shield'];
  const role=['spur','lens','aegis'].indexOf(e.relic);
  e.bond=role<0?e.ace?.name||'Signet':mark[e.serial%mark.length]+' '+item[role+3*(Math.floor(e.serial/mark.length)%3)];
  e.pilot=names[e.serial%names.length]+' '+families[(e.serial*7)%families.length];
}
export function pushEnemy(e) {
  assignPilot(e);
  enemies.push(e);
}
// Recheck liveness on each hit. A second shot in the same tick as the
// final projection's destruction can already damage Lang.
export function activeClones(){
  let count=0;
  for(const q of run.belt?.copies||[])if(q.health>0&&enemies.includes(q))count++;
  return count;
}
export function protectedLang(e){
  return !!e?.lang&&(e.shift||activeClones()>0);
}
// Break the resistance aura and rebuild loop before returning fire on H.
export function lunarFocus(){
  const g=run.trio,pair=run.pair?.page?.id===2?run.pair:null;
  if((!g||g.done)&&!pair)return null;
  const [l,a,m]=g&&!g.done?g.ships:[];
  return [a,m,l,pair?.pilot,pair?.ai].find(e=>e?.health>0&&!e.shift&&enemies.includes(e));
}
// Every source of passive Heavy shield recovery shares the same hit timer.
export function shieldDelay(){
  return run.kit?.id===2?Math.max(0,(run.kit.shieldAt||0)-frameCount):0;
}
// Only acquisition uses the hologram. Collisions still use the real ship.
export function phased(){
  const k=run.kit;
  if(k?.id===2)return !!k.wingman?.tow&&frameCount<k.wingman.tow.until&&!(run.empUntil>frameCount);
  return k?.id===3&&frameCount<k.phase;
}
export function aimTarget(){
  const k=run.kit;
  if(k?.id===3&&k.ultimate?.n===3&&k.ultimate.echoes)return k.ultimate.echoes[(frameCount>>5)%2];
  if(k?.id===3&&!run.guard&&goldStar.alive&&goldStar.health>0&&k.wingman?.anchor&&
    !(run.empUntil>frameCount)&&!player.voltronMode&&!enteringBattle())return goldStar;
  if(k?.id===3&&run.guard&&k.docked&&goldStar.alive&&goldStar.health>0&&!player.voltronMode&&!(run.empUntil>frameCount)&&k.spoof?.end>frameCount)return k.spoof;
  return k?.id===3&&k.decoy?.end>frameCount&&frameCount<k.cloak?k.decoy:player;
}
export function aimPoint(){
  const {x,y}=aimTarget();
  return {x,y};
}
export function enteringBattle(){
  return frameCount<run.ingress?.armedAt;
}
export function retaliation(){
  const k=run.kit;
  return k?.id===3&&frameCount<k.retaliateUntil?1+.15*k.wingman.ranks[1]:1;
}
export function droneOverclock(){
  const k=run.kit;
  return k?.id===4&&run.guard&&!k.homeFleet&&frameCount<k.clockEnd&&goldStar.alive&&goldStar.health>0&&
    !(run.empUntil>frameCount)&&(k.fleet.some(d=>d.health>0&&d.role===k.clockRole)||
      k.docked&&k.master?.some(d=>d.role===k.clockRole))
    ? (k.clockRole===5 ? .18 : .12) : 0;
}
const supportRound=b=>b.drone||b.glitchShot||b.podShot||b.carrierShot;
export function pushBullet(b) {
  if((b.owner==='player'||b.owner==='gold')&&enteringBattle())return;
  // A shell, missile or mine may land after the pilot has changed forms.
  if(b.owner==='player'||b.owner==='gold')b.fusionShot??=player.voltronMode;
  const k=run.kit;
  if(k?.id===3&&b.owner==='player'&&!supportRound(b)&&!b.rear&&!b.fragment){
    b.pilotShot=true;
    if(k.mods[11]&&frameCount>=(k.strideAt||0)){
      k.strideAt=frameCount+18;k.strideEnd=frameCount+10;
    }
  }
  // Presentation follows the ship, independently of splash, piercing or fusion flags.
  if(run.kit?.id===0&&(b.owner==='player'||b.owner==='gold')){
    b.ballistic=b.missile?'rocket':b.heavy||b.megaCannon?'siegeGun':
      b.sticky||b.plasma||b.repulsor?'shellGun':b.gunSound||'rifle';
    if(!b.fragment){
      sfx(b.ballistic);
      if(b.mountShot){
        if(k.muzzle?.tick!==frameCount||b.heavy)
          k.muzzle={tick:frameCount,a:k.angle,heavy:!!b.heavy};
      }
    }
  }
  if (b.owner === 'player' && !supportRound(b)) {
    // The gun tradeoff follows the loadout, even while attack bits rebuild.
    const attackWing=k?.id===4&&k.types.some(i=>i===0||i===3);
    const pilotPower=(attackWing ? .65 : 1)*(1+droneOverclock());
    b.damage = (b.damage ?? 10) * run.damage * retaliation() * pilotPower * (player.voltronMode ? player.voltronPowerMultiplier : 1);
    if(run.overcharge&&player.boostMeter>player.maxBoostMeter/2)b.damage*=1+.08*run.overcharge;
    const energy=k?.id===1&&!b.missile;
    if(energy){
      b.maxRange=shotRange(b);
      if(b.emitter!=='backupPulse')b.coilStart=frameCount;
    }
    const special=energy?(b.emitter||(b.megaCannon||b.plasma?'fluxOrb':b.repulsor?'sonicPulse':b.homing?'seeker':b.rear?'droneGun':b.beam?'particleGun':'backupPulse')):
      b.megaCannon?'cannon':b.missile?'rocket':b.plasma?'plasmaGun':
      b.repulsor?'repulseGun':player.voltronMode&&!k?.fusionBay?'fusionGun':b.homing?'seeker':null;
    if(!b.ballistic&&special)sfx(special);
    else if(!b.ballistic&&!b.rear){
      sfx(run.quad?'quad':run.triple?'triple':run.twin?'twin':'shot');
      if(goldStarAura.active&&goldStarAura.level)sfx('auraGun');
    }else if(!b.ballistic)sfx('droneGun');
  }else if(!b.ballistic&&b.owner==='gold'){
    sfx('glitchGun');
  }else if(!b.ballistic&&supportRound(b)){
    sfx(b.carrierShot?'rocket':'droneGun');
  }
  bullets.push(b);
}
export function isKinetic(shot){
  return bypassesShield(damageType(shot));
}
export function pushLightning(l) { lightning.push(l); }
export function pushExplosion(e) { if(explosions.length<280||e.radius>=12)explosions.push(e); }
// Only live simulation ticks count toward the five-second collection window.
export const pickupLifetime=5*60;
export function pushPowerUp(p) { p.lifetime=p.type==='salvage'?8*60:pickupLifetime;powerUps.push(p); }
export function pushTunnel(t) { tunnels.push(t); }
export function pushDiamond(d) { diamonds.push(d); }
export function pushTank(t) { tanks.push(t); }
export function pushWalker(w) { walkers.push(w); }
export function pushMech(m) { mechs.push(m); }
export function pushDropship(d) { dropships.push(d); }
export function pushDebris(d) { debris.push(d); }
export function pushCloudParticle(c) { cloudParticles.push(c); }
export function pushReflectionEffect(r) { reflectionEffects.push(r); }
export function pushRedPunchEffect(e) { redPunchEffects.push(e); }
export function pushAuraSpark(s) { auraSparks.push(s); }
export function pushAuraShockwave(s) { auraShockwaves.push(s); }
export function pushHomingMissile(m) { m.fusionShot=player.voltronMode;m.damageType='ballistic';sfx('rocket');homingMissiles.push(m); }
export function pushRailGunShot(r) {
  r.fusionShot=player.voltronMode;
  r.ballistic=run.kit?.id===0;
  r.damageType=r.ballistic?'ballistic':'energy';
  sfx(r.ballistic?'siegeGun':'rail');railGunShots.push(r);
}
export function pushEmpProjectile(e) {
  if(e.owner==='player'||e.owner==='gold'){
    e.ballistic=run.kit?.id===0;
    sfx(e.ballistic?'shellGun':'empGun');
  }
  empProjectiles.push(e);
}
export function pushGroundObject(g) { groundObjects.push(g); }
export function pushMegatonneBomb(b) { megatonneBombs.push(b); }
export function pushLightningStrike(s) { lightningStrikes.push(s); }

export function filterAuraSparks(fn) { auraSparks = auraSparks.filter(fn); }
export function filterAuraShockwaves(fn) { auraShockwaves = auraShockwaves.filter(fn); }
export function filterHomingMissiles(fn) {
  for (let i = homingMissiles.length - 1; i >= 0; i--) {
    if (!fn(homingMissiles[i])) homingMissiles.splice(i, 1);
  }
}
export function filterRailGunShots(fn) {
  for (let i = railGunShots.length - 1; i >= 0; i--) {
    if (!fn(railGunShots[i])) railGunShots.splice(i, 1);
  }
}
export function filterEmpProjectiles(fn) {
  for (let i = empProjectiles.length - 1; i >= 0; i--) {
    if (!fn(empProjectiles[i])) empProjectiles.splice(i, 1);
  }
}
export function filterMegatonneBombs(fn) {
  for (let i = megatonneBombs.length - 1; i >= 0; i--) {
    if (!fn(megatonneBombs[i])) megatonneBombs.splice(i, 1);
  }
}
export function filterLightningStrikes(fn) {
  for (let i = lightningStrikes.length - 1; i >= 0; i--) {
    if (!fn(lightningStrikes[i])) lightningStrikes.splice(i, 1);
  }
}

export function pushMinion(m) { minionsToAdd.push(m); }
export function flushMinions() {
  if (minionsToAdd.length) {
    minionsToAdd.forEach(assignPilot);
    enemies.push(...minionsToAdd);
    minionsToAdd.length = 0;
  }
}

function clearWeaponState(){
  player.activeWeapon=null;
  player.weapons.goldStar.active=false;
  player.weapons.goldStar.lastFired=0;
  gameState.ui.weaponStatus.goldStar.cooldown=0;
}
// A new mission restores the existing ships, including their upgraded limits.
// The campaign clock, score, lives and the upgrade and salvage ledgers survive.
export function refitShips(){
  for(const group of [bullets,lightning,railGunShots,homingMissiles,empProjectiles,
    lightningStrikes,megatonneBombs,reflectionEffects,redPunchEffects,auraSparks,
    auraShockwaves,miniDrones,explosions,minionsToAdd])group.length=0;
  shootCooldown=waveFireRotation=firingIndicatorAngle=auraPulseTimer=0;
  clearWeaponState();
  fireLightningStrike=false;
  Object.assign(run,{cooldown:0,transform:0,guard:true,burnout:false,empUntil:0,fusionResistUntil:0,
    drawingCharge:false,glideX:0,glideY:0,shotFraction:0,impactReady:0,surgeReady:0});
  Object.assign(player,{health:player.maxHealth,boostMeter:player.maxBoostMeter,
    shieldHealth:player.maxShieldHealth,shieldActive:player.maxShieldHealth>0,
    serviceAt:0,healAccumulator:0,reflectAvailable:false,reflectorCooldown:0,fireRateBoost:1,
    targetRotation:player.rotation,vx:0,vy:0,thrusterParticles:[],slowTimer:0,
    invulnerable:false,invulnerableTimer:0,dashing:false,dashTimer:0,dashCooldown:0,
    boosting:false,boostTimer:0,boostCooldown:0,ramMode:false,ramModeTimer:0,ramModeCooldown:0,
    fireMegatonneBomb:false,megatonneBombCooldown:0,firePlayerEMP:false,empCooldown:0,
    megaCannonCharging:false,megaCannonChargeTime:0,megaShotCooldown:0,megaShotSequence:[],
    voltronMode:false,voltronTimer:0,voltronPowerMultiplier:1,lastFireKeyPress:{key:null,time:0}});
  Object.assign(goldStar,{alive:true,health:goldStar.maxHealth,voltronMerged:false,
    serviceAt:0,respawnTimer:0,healAccumulator:0,reflectAvailable:false,collecting:false,
    collectTimer:0,targetPowerUp:null,punchCooldown:0,cannonCooldown:0,railGunCooldown:0,
    homingMissileCooldown:0,redPunchCharging:false,redPunchChargeTimer:0,
    blueCannonTurretDeployed:false,blueCannonTurretDeployTimer:0,dronePodDetached:false,dronePodReturnTimer:0});
  for(const a of [goldStar.redPunchAnimation,goldStar.blueCannonAnimation,goldStar.homingMissileAnimation,goldStar.railGunAnimation])
    Object.assign(a,{active:false,frame:0});
  goldStarAura.active=false;goldStarAura.pulse=0;
}
// Call this to reset everything for a new run
export function resetGame() {
  run = newRun();
  Object.assign(player,{empLevel:0,speedLevel:0,chargeLevel:0,dashLevel:0,ramLevel:0,megaCannonLevel:0,voltronBoostDrainRate:.3,voltronAuraDrainRate:.01});
  goldStar.voltronMerged=false;
  console.log('[resetGame] resetting game state for a new run');

  // clear collections
  cloudParticles.length = 0;
  bullets.length = 0;
  enemies.length = 0;
  diamonds.length = 0;
  tunnels.length = 0;
  tanks.length = 0;
  walkers.length = 0;
  mechs.length = 0;
  dropships.length = 0;
  debris.length = 0;
  explosions.length = 0;
  lightning.length = 0;
  powerUps.length = 0;
  reflectionEffects.length = 0;
  redPunchEffects.length = 0;
  minionsToAdd.length = 0;
  auraSparks.length = 0;
  auraShockwaves.length = 0;
  homingMissiles.length = 0;
  railGunShots.length = 0;
  empProjectiles.length = 0;
  groundObjects.length = 0;
  megatonneBombs.length = 0;
  lightningStrikes.length = 0;
  miniDrones.length = 0;

  // reset simple state
  keys = {};
  shootCooldown = 0;
  frameCount = 0;
  waveFireRotation = 0;
  fireLightningStrike = false;
  lightningStrikeLevel = 0;
  firingIndicatorAngle = 0;
  score = 0;
  wave = 0;
  waveTransition = false;
  waveTransitionTimer = 0;
  gameOver = false;
  recordedScoreThisRun = false;
  lastDeathWave = 0;
  auraPulseTimer = 0;
  backgroundOffset = 0;

  // reset player
  player.x = 0;
  player.y = 0;
  player.size = 22;
  player.speed = 4;
  clearWeaponState();
  gameState.game.paused = false;
  player.serviceAt=goldStar.serviceAt=0;
  player.health = player.maxHealth = 100;
  player.lives = 3;
  player.invulnerable = false;
  player.invulnerableTimer = 0;
  player.reflectAvailable = false;
  player.fireRateBoost = 1;
  player.healAccumulator = 0;
  player.rotation = -Math.PI / 2;
  player.targetRotation = -Math.PI / 2;
  player.vx = 0;
  player.vy = 0;
  player.thrusterParticles = [];
  player.dashing = false;
  player.dashTimer = 0;
  player.dashCooldown = 0;
  player.megaCannonCharging=false;player.megaCannonChargeTime=0;
  player.boosting = false;
  player.boostMeter = 100;
  player.maxBoostMeter = 100;
  player.boostTimer=0;player.boostCooldown=0;
  player.reflectorLevel = 0;
  player.reflectorCooldown = 0;
  player.fireMegatonneBomb=false;
  player.megatonneBombCooldown=0;
  player.shieldHealth = 0;
  player.maxShieldHealth = 0;
  player.shieldActive = false;
  player.lastFireKeyPress = { key: null, time: 0 };
  player.empCooldown = 0;
  player.empCooldownMax = 180;
  player.firePlayerEMP = false;
  player.ramMode = false;
  player.ramModeTimer = 0;
  player.ramModeCooldown = 0;
  player.megaShotCooldown = 0;
  player.megaShotSequence = [];
  player.voltronMode = false;
  player.voltronTimer = 0;
  player.voltronPowerMultiplier = 1.0;

  // reset gold star
  goldStar.x = 0;
  goldStar.y = 0;
  goldStar.size = 36;
  goldStar.health = goldStar.maxHealth = 200;
  goldStar.alive = true;
  goldStar.collecting = false;
  goldStar.collectTimer = 0;
  goldStar.speed = 3.5;  // Increased from 2 to 3.5 (1.75x faster)
  goldStar.reflectAvailable = false;
  goldStar.redPunchLevel = 0;
  goldStar.blueCannonLevel = 1;
  goldStar.redKills = 0;
  goldStar.blueKills = 0;
  goldStar.punchCooldown = 0;
  goldStar.cannonCooldown = 0;
  goldStar.respawnTimer = 0;
  goldStar.healAccumulator = 0;
  goldStar.targetPowerUp = null;
  goldStar.railGunLevel = 0;
  goldStar.railGunCooldown = 0;
  goldStar.redPunchCharging = false;
  goldStar.redPunchChargeTimer = 0;
  goldStar.blueCannonTurretDeployed = false;
  goldStar.blueCannonTurretDeployTimer = 0;
  goldStar.dronePodDetached = false;
  goldStar.dronePodReturnTimer = 0;
  goldStar.redPunchAnimation = { active: false, frame: 0, particles: [] };
  goldStar.blueCannonAnimation = { active: false, frame: 0, energyLines: [] };
  goldStar.homingMissileLevel = 0;
  goldStar.homingMissileAnimation = { active: false, frame: 0 };
  goldStar.railGunPowerUpCount = 0;
  goldStar.railGunAnimation = { active: false, frame: 0, charge: [] };

  // aura
  goldStarAura.radius = goldStarAura.baseRadius = 50;
  goldStarAura.pulse = 0;
  goldStarAura.level = 0;
  goldStarAura.active = false;

  console.log('[resetGame] state after reset:', {
    gameOver, score, wave, playerLives: player.lives, playerHealth: player.health, goldStarAlive: goldStar.alive
  });
}

// Optional: defensive check you can call before rendering the game over screen to avoid false positives
export function shouldShowGameOver() {
  // adjust conditions to match your intended rules
  return gameOver || (player.lives <= 0) || (!goldStar.alive && wave > 0);
}

// Getters for live access to objects/primitives
export function getGameOver() { return gameOver; }
export function getPlayer() { return player; }
export function getPlayerLives() { return player.lives; }
export function getPlayerHealth() { return player.health; }

// Add helper to reset animation state for live objects
export function resetAllAnimationTimers() {
  function resetList(list) {
    if (!Array.isArray(list)) return;
    list.forEach(obj => {
      if (!obj) return;
      if (typeof obj.animFrame !== 'undefined') obj.animFrame = 0;
      if (typeof obj.animTimer !== 'undefined') obj.animTimer = 0;
      if (obj.animation && typeof obj.animation.reset === 'function') {
        try { obj.animation.reset(); } catch (e) { /* ignore animation reset errors */ }
      }
    });
  }

  resetList(enemies);
  resetList(mechs);
  resetList(tanks);
  resetList(bullets);
  resetList(walkers);
  resetList(minionsToAdd);
  // extend with other live lists as needed...
}

// The default API shares the same live state as the game loop.
const gameState = {
  player,
  enemies,
  projectiles: bullets,
  powerUps,
  ui: {
    get score() { return score; },
    get health() { return player.health; },
    weaponStatus: { goldStar: { available: false, ammo: 0, cooldown: 0 } }
  },
  game: {
    paused: false,
    get gameOver() { return gameOver; },
    set gameOver(value) { setGameOver(value); },
    get wave() { return wave + 1; },
    set wave(value) { setWave(value - 1); },
    enemySpawnRate: 1000,
    lastEnemySpawn: 0
  }
};

export default gameState;
export { resetGame as resetGameState, pushEnemy as addEnemy, pushBullet as addProjectile };
export function removeEnemy(index) { enemies.splice(index, 1); }
export function removeProjectile(index) { bullets.splice(index, 1); }
export function updatePlayerPosition(x, y) {
  player.x = x;
  player.y = y;
}
// Combat repairs only. Dock services, respawns and max hull purchases
// never charge the reactor. Excess healing gives charge, never stored HP.
export function repairHull(amount){
  if(player.health<=0||amount<=0)return 0;
  const gain=Math.min(amount,Math.max(0,player.maxHealth-player.health));
  player.health+=gain;
  const k=run.kit;
  if(k?.tank==='Sustain')
    k.reactor=Math.min(12,(k.reactor||0)+gain+2*(amount-gain));
  return gain;
}
export function updatePlayerHealth(amount) {
  player.health = Math.max(0, Math.min(player.maxHealth, player.health + amount));
}
export function setActiveWeapon(name) {
  player.activeWeapon = name;
  player.weapons.goldStar.active = name === 'goldStar';
}
export function deactivateWeapon(name) {
  if (player.activeWeapon === name) setActiveWeapon(null);
}
export function updateWeaponCooldown(name, cooldown) {
  if (name === 'goldStar') gameState.ui.weaponStatus.goldStar.cooldown = cooldown;
}

export function triggerArc(level){
  fireLightningStrike=true;lightningStrikeLevel=level;
}
export function consumeLightningStrike() {
  fireLightningStrike = false;
  return lightningStrikeLevel;
}
// All sources of damage honour the same stage boundaries, including a
// point-blank fusion volley, the mask, splash damage and ram attacks.
// Read the current formation on impact: M can rebuild A as a new ship.
export function protectedByA(e){
  const g=run.trio,a=g?.ships?.[1],pair=run.pair;
  if(!a||g.done||e===a||a.health<=0)return false;
  const ally=g.ships.includes(e)||g.drones?.includes(e)||
    (g.returned&&pair?.page?.id===2&&(e===pair.pilot||e===pair.ai||pair.drones?.includes(e)));
  return !!ally&&enemies.includes(a);
}
// One resistance pass per hit, whether it lands on the screen or hull.
export function weaponDamage(e,amount,weapon){
  if(weapon!=='ballistic'&&weapon!=='energy')return amount;
  const pair=run.pair;
  if(protectedByA(e))return amount*.2;
  if(pair?.page?.id===1&&(e===pair.pilot||e===pair.ai))return amount*.7;
  return amount;
}
export function drainLightBarrier(unit,amount,shot,weapon){
  const hit=drainShield(unit,'barrier',amount,weapon);
  if(!hit.spent)return hit;
  // Reflect a volley as one readable, dodgeable return. The remaining
  // rounds still wear down the barrier, even while its emitter resets.
  if(shot&&!shot.reflected&&frameCount>=(unit.returnAt??0)){
    const dx=shot.dx??shot.vx,dy=shot.dy??shot.vy,v=Math.hypot(dx,dy);
    if(v>0){
      unit.returnAt=frameCount+12;
      pushLightning({x:shot.x,y:shot.y,dx:-6*dx/v,dy:-6*dy/v,wait:7,
        size:9,bondColor:'#ff92cd',reflected:true,damage:Math.min(18,Math.max(4,amount))});
    }
  }
  unit.flashAt=run.pair.clock;
  if(hit.broken)sfx('switch');
  return hit;
}
// Stock cannons need standoff distance. Ram and fusion have reinforced hulls.
export function closeRange(e){
  return !player.ramMode&&!player.voltronMode&&Math.hypot(player.x-e.x,player.y-e.y)<(e.size||32)/2+36;
}
// Scale only this step. A shot recovers its full velocity on leaving the
// field or passing the fighter. Reflections and homing retain their direction.
export function coreDrag(shot){
  const p=run.pair?.pilot;
  if(!p?.coreShip||!p.slowRadius)return 1;
  const x=shot.x-p.x,y=shot.y-p.y;
  const approaching=x*(shot.dx??shot.vx)+y*(shot.dy??shot.vy)<0;
  return approaching&&x*x+y*y<p.slowRadius**2 ? .5 : 1;
}
export function weaponType(b){
  if(!b)return;
  if(b.owner==='player'&&run.kit?.id===0)return 'ballistic';
  return damageType(b)??(b.owner==='player'&&!supportRound(b)&&run.kit?.id===1?'energy':undefined);
}
export function overcharging(){
  return run.kit?.id===1&&frameCount<run.kit.overUntil;
}
// Limit hull loss only, after any shields or breakable armour. All fusion
// sources share one allowance per target, including pods, wakes and splash.
// A brief volley can take 4%. Sustained fire earns more every simulation tick,
// without banking a lethal burst during phase changes or a long cloak.
const fusionHits=new WeakMap();
const majorTypes=new Set(['boss','lang','mother-core','diamond','molten-diamond']);
const minorTypes=new Set(['mini-boss','disciple','heirloom','lunar-wing','operator','command-ship']);
function fusionDamage(e,amount,shot){
  if(!(shot?.fusionShot??player.voltronMode)||amount<=0||e.partType==='satellite')return amount;
  const major=e===run.pair?.pilot||e.page||e.ace||e.flagship||e.coreShip||e.lang||majorTypes.has(e.type);
  if(!major&&!e.boss&&!e.isBoss&&!e.stage&&!e.rook&&!e.lam&&!e.goody&&!e.operator&&
      e!==run.pair?.ai&&!minorTypes.has(e.type))return amount;
  let hit=fusionHits.get(e);
  if(!hit){
    hit={at:frameCount,remaining:.04,hp:e.maxHealth||e.health};
    fusionHits.set(e,hit);
  }
  const hp=e.maxHealth||hit.hp;
  const perSecond=major ? .12 : .20;
  const available=Math.min(.04,hit.remaining+(frameCount-hit.at)*perSecond/60);
  const damage=Math.min(.60*amount,hp*available);
  hit.remaining=Math.max(0,available-damage/hp);
  hit.at=frameCount;
  run.fusionResistUntil=frameCount+24;
  return damage;
}
export function damageEnemy(e,amount,weapon,shot){
  if(protectedLang(e))return;
  weapon??=weaponType(shot);
  if(e.type==='reflector'||e.reflector){
    if(bypassesShield(weapon))return;
    amount*=shieldCost(weapon);
  }
  amount=weaponDamage(e,amount,weapon);
  if(weapon&&e.resist===weapon&&e.team?.health>0){
    amount*=.6;e.resistFlash=frameCount+7;
  }
  if(e.coreShip&&(weapon==='ballistic'||weapon==='energy')){
    amount*=.7;
    e.resistUntil=frameCount+7;
  }
  const before=e.health;
  resolveDamage(e,amount,shot,weapon);
  // Drain only real HP loss. Ignore absorbed damage, flybys and overkill.
  const k=run.kit;
  if(k?.tank==='Sustain'&&weapon!=='reactor'&&!e.flyby&&before>0&&e.health<before&&player.health>0){
    const rank=k.mods[11]||0;
    k.drain=Math.min(2+.5*rank,k.drain+(before-Math.max(0,e.health))*(4+rank)/100);
  }
  // Keep the same target for the wave and scoring systems. Resolve the
  // lethal hit before exposing the new health pool to any other projectile.
  const pair=run.pair;
  if(before>0&&!e.health&&!e.turret&&e===pair?.pilot&&pair.page.id===3){
    const hull={...e};
    pair.grab=pair.arm=pair.salvage=pair.cast=pair.leech=null;
    pair.servos=[];pair.shells=[];pair.spikes=[];pair.beat=0;
    Object.assign(e,{plates:[],shift:0,exposed:0,flare:0,salvoAngle:null,releasing:true});
    if(!e.coreShip){
      // Eject on the battlefield. Keep the same boss identity and Claw's rebuild timer.
      pair.ejection={hull,tick:0};
      pair.ready=pair.clock+100;
      const hp=Math.round(e.maxHealth*.7);
      Object.assign(e,{coreShip:true,hullHP:e.maxHealth,size:60,health:hp,maxHealth:hp,coreShield:120,maxCoreShield:120});
      sfx('rupture');
      return;
    }
    pair.assembly={hull,tick:0};
    pair.dockAt=pair.clock;
    e.slowRadius=0;
    pair.reactor={age:99,x:canvas.width/2,y:canvas.height/2};
    Object.assign(run.yard,{gate:null,scrap:[],route:3600,orbit:80});
    Object.assign(e,{coreShip:false,turret:true,health:e.hullHP,maxHealth:e.hullHP,size:156,
      x:canvas.width/2,y:canvas.height/2,coreShield:120,maxCoreShield:120});
    sfx('rupture');
  }
}
function resolveDamage(e,amount,shot,weapon){
  if(e.lang){
    e.lastHit=e.clock;e.repairing=false;
  }
  const pierce=bypassesShield(weapon),energy=weapon==='energy';
  // A deployed cruiser screen spends the same pool whether the
  // incoming round strikes the cruiser or the carrier behind it.
  if(e.screen&&!pierce&&(e===run.moon?.battle?.carrier||e===run.night?.goliath)){
    const guard=e.screen.find(q=>q.health>0&&q.cover&&q.shieldActive&&q.shieldHealth>0);
    if(guard){
      const hit=drainShield(guard,'shieldHealth',amount,weapon);
      if(hit.broken)guard.shieldActive=false;
      amount=hit.remaining;
      if(!amount)return;
    }
  }
  if(e.shieldActive&&e.shieldHealth>0){
    const hit=drainShield(e,'shieldHealth',amount,weapon);
    if(hit.broken)e.shieldActive=false;
    amount=hit.remaining;
    if(!amount)return;
  }
  // The coastal encounter strips his escort armour and forces an early exit.
  if(e.ramming)return;
  if(e.flyby){e.health=Math.max(1,e.health-amount);return;}
  if(e.health<=0||e.shift||e.cores?.length||e.type==='diamond'&&!e.vulnerable)return;
  // Evasion rewards direct pilot hits inside the usual standoff radius.
  // Collision damage, splash and drone fire retain their existing rules.
  const breached=run.kit?.tank==='Soak'&&shot?.owner==='player'&&frameCount<e.breachEnd;
  // The microwave already trades range for power at the source.
  if(!shot?.tow&&!shot?.sonic&&closeRange(e)&&!breached&&!(run.kit?.id===3&&shot?.pilotShot))amount*=.12;
  if(e.coreShip||e.turret){
    const pair=run.pair;
    if(e.releasing||e.turret&&pair?.servos?.some(u=>u.health>0))return;
    const hit=drainShield(e,'coreShield',amount,weapon);
    amount=hit.remaining;
    if(hit.broken)sfx('rupture');
    e.health=Math.max(0,e.health-fusionDamage(e,amount,shot));
    if(!e.health&&e.turret&&pair){
      pair.ai.health=0;
      const yard=run.yard;
      for(const saw of yard.saws||[])saw.health=0;
      yard.links=[];yard.saws=[];yard.blades=[];yard.chain=yard.mist=null;yard.mistSlow=0;
      pair.rebuildAt=pair.leech=pair.freeze=pair.reactor=null;pair.spikes=[];
    }
    return;
  }
  if(e.collecting&&!pierce){
    run.yard.energy=Math.min(100,run.yard.energy+amount*shieldCost(weapon)*1.4);
    e.flash=9;return;
  }
  if(e.plates?.length&&!e.exposed){
    const i=e.plates.length-1;
    e.plates[i]-=energy||shot?.gun<3?amount*.8:amount;
    if(e.plates[i]<=0){e.plates.pop();e.exposed=105;sfx('overdrive');}
    return;
  }
  if(e.superMode)amount*=.75;
  // Projected shields absorb damage at the recipient, including splash and rail shots.
  const lunar=run.pair?.page?.id===2?run.pair:null;
  const spiral=lunar?.spiral;
  if(!pierce&&spiral?.shield>0&&spiral.pilots.includes(e)&&spiral.pilots.every(p=>p.health>0)){
    amount=drainShield(spiral,'shield',amount,weapon).remaining;
    if(amount<=0)return;
  }
  if(!pierce&&(e.lam||lunar&&(e===lunar.pilot||e===lunar.ai))){
    let budget=amount*.45;
    for(const fleet of [run.trio,lunar])for(const d of fleet?.drones||[]){
      if(d.ward!==e||d.health<=0||!d.screen||!enemies.includes(d))continue;
      const hit=drainShield(d,'screen',amount,weapon,budget);
      budget-=hit.absorbed;amount=hit.remaining;d.flash=9;
      if(amount<=0)return;
    }
  }
  // Also protect against point-blank rounds, rams, splash and instant hits.
  if(!pierce&&e===run.pair?.pilot&&e.barrier>0&&run.pair.ai.health>0){
    amount=drainLightBarrier(e,amount,shot,weapon).remaining;
    if(!amount)return;
  }
  if(energy&&(e.armour||e.armored||e.armourCap||e.ace?.item==='gauntlet'&&!e.braking||
      tanks.includes(e)||walkers.includes(e)||mechs.includes(e)||dropships.includes(e)))amount*=.8;
  if(e.type==='heirloom'){
    if(e.guard)return;
    if(e.parryChance&&amount>0){
      // A successful deflection guarantees the next hit penetrates.
      if(!e.parried&&Math.random()<e.parryChance){
        e.parried=true;e.parryUntil=frameCount+15;sfx('switch');return;
      }
      e.parried=false;
    }
    e.health=Math.max(0,e.health-fusionDamage(e,amount,shot));
    if(!e.awakened&&e.health<=e.maxHealth/2){
      e.health=e.maxHealth/2;e.awakened=true;e.guard=30;
      sfx('overdrive');
    }
    return;
  }
  amount=fusionDamage(e,amount,shot);
  if(e.lang){
    // Reserve the final hull segment for open space, even after a burst.
    const exit=run.belt.escape;
    const floor=exit>=330?0:e.maxHealth*.16;
    e.health=Math.max(floor,e.health-amount);
    return;
  }
  if(!e.stage){e.health-=amount;return;}
  const floor=e.maxHealth*(3-e.stage)/3;
  e.health=Math.max(floor,e.health-amount);
  if(e.health===floor&&floor>0){
    if(e.plates)e.exposed=0;
    e.stage++;
    e.shift=48;
    e.counterAngle=Math.atan2(player.y-e.y,player.x-e.x);
    e.counterTimer=0;
    e.salvoAngle=null;
    // Each breached reactor section calls a fresh escort formation.
    if(e.type==='diamond'){e.vulnerable=false;e.phase=null;e.clock=0;}
    sfx(e.stage===3?'lastStand':'overdrive');
  }
}
