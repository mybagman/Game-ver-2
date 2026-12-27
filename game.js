import {specialtyTick,drawSpecialty} from './specialty.js';
import {dropOnLoss} from './progression.js';
import {chaseSky} from './drawing/descent.js';
import {assemblyFrame} from './drawing/graveyard.js';
import {friendsIntro,fateFrame,spiralBanner} from './drawing/lunar.js';
import {muster,tactics,salvage,insignia} from './ranks.js';
import {watchCommand,beginDefeat,defeatFrame} from './drawing/defeat.js';
import {droneEntrance} from './goody.js';
import {beginLoss,lossFrame} from './drawing/loss.js';
import {arrival} from './drawing/arrival.js';
import {flyover} from './drawing/transit.js';
import {touch,viewport,touchFrame,playerVisibility} from './touch.js';
import {openingCinematicState} from './openingCinematic.js';
import { dock, status, targets } from './campaign.js';
import { scene, engine, sfx, bossEncounter } from './sound.js';
import * as state from './state.js';
import {
  updatePlayerMovement,
  handleShooting,
  updateBullets,
  updateEmpProjectiles,
  updateMegatonneBombs,
  updatePowerUps,
  updateTunnels,
  updateExplosions,
  updateRedPunchEffects,
  updateDebris,
  updateCloudParticles
} from './updates.js';
import { updateEnemies } from './enemies.js';
import { updateLightning, checkBulletCollisions, updateLightningStrikes, checkRamModeCollisions } from './collisions.js';
import { updateGoldStar, bankDrops } from './goldstar.js';
import { updateGoldStarAura, resetAuraOnDeath } from './aura.js';
import { updateMiniDrones, drawMiniDrones } from './minidrones.js';
import { tryAdvanceWave, spawnWave, renderCinematic } from './waveManager.js';
import { updateReflectorSystem, updateHomingMissiles, drawHomingMissiles } from './homingMissiles.js';
import { updateRailGunSystem, updateRailGunShots, drawRailGunShots } from './railgun.js';
import { updateVoltron, drawVoltronUI, fusionFrame } from './voltron.js';
import { renderOpeningCinematic, isOpeningCinematicComplete } from './openingCinematic.js';
/* patched imports: consolidated drawing helpers from drawing.js */
// Replace the single `from './drawing.js'` import with these direct imports:
import { scroll,trackScenery } from './drawing/scroll.js';
import { drawGroundObjects } from './drawing/background.js';
import { drawBullets, drawEmpProjectiles, drawMegatonneBombs, drawLightningStrikes } from './drawing/bullets.js';
import { flightSignals, drawDiamonds, drawEnemies, drawDropship, drawDropships, drawTanks, drawWalkers, drawMechs } from './drawing/Enemies.js';
import { drawGoldStarAura, drawGoldStar } from './drawing/goldstar.js';
import { drawUI } from './drawing/UI.js';
import { drawPlayer } from './drawing/player.js';
import { drawPowerUps } from './drawing/powerups.js';

// Consolidated single import from Effects.js to avoid duplicate identifier declarations
import {
  drawReentryEffects,
  drawDebris,
  drawLightning,
  drawExplosions,
  updateAndDrawReflectionEffects,
  drawRedPunchEffects,
  drawTunnels,
  drawTunnelCollisions,
  triggerTunnelCollision
} from './drawing/Effects.js';

import { respawnPlayer, respawnGoldStar, resetGoldStar } from './utils.js';

// --- Game loop and integration with high-score UI ---

function simulate(){
  // Increment frame count if available
  if (typeof state.incrementFrameCount === 'function') {
    state.incrementFrameCount();
  } else if (typeof state.frameCount === 'number') {
    state.frameCount++;
  }

  state.run.ranked=muster();
  tactics(state.run.ranked);
  const watched=watchCommand(),bossClock=state.run.pair?.clock;
  const online=()=>!(state.run.empUntil>state.frameCount);
  // Updates (order preserved)
  try { updatePlayerMovement(); } catch (e) { console.error('[gameLoop] updatePlayerMovement error:', e); }
  trackScenery(state.run,state.player,state.canvas);
  try { if (online()) updateGoldStarAura(); } catch (e) { console.error('[gameLoop] updateGoldStarAura error:', e); }
  specialtyTick();
  try { handleShooting(); } catch (e) { console.error('[gameLoop] handleShooting error:', e); }
  try { updateBullets(); } catch (e) { console.error('[gameLoop] updateBullets error:', e); }
  try { updateEmpProjectiles(); } catch (e) { console.error('[gameLoop] updateEmpProjectiles error:', e); }
  try { updateMegatonneBombs(); } catch (e) { console.error('[gameLoop] updateMegatonneBombs error:', e); }
  try { updateLightning(); } catch (e) { console.error('[gameLoop] updateLightning error:', e); }
  try { updateLightningStrikes(); } catch (e) { console.error('[gameLoop] updateLightningStrikes error:', e); }
  try { updateExplosions(); } catch (e) { console.error('[gameLoop] updateExplosions error:', e); }
  try { updatePowerUps(); } catch (e) { console.error('[gameLoop] updatePowerUps error:', e); }
  try { updateTunnels(); } catch (e) { console.error('[gameLoop] updateTunnels error:', e); }
  try { updateRedPunchEffects(); } catch (e) { console.error('[gameLoop] updateRedPunchEffects error:', e); }
  try { if (online()) updateGoldStar(); else bankDrops(); } catch (e) { console.error('[gameLoop] updateGoldStar error:', e); }
  try { if (online()) updateMiniDrones(); } catch (e) { console.error('[gameLoop] updateMiniDrones error:', e); }
  try { updateEnemies(); } catch (e) { console.error('[gameLoop] updateEnemies error:', e); }

  try { updateDebris(); } catch (e) { console.error('[gameLoop] updateDebris error:', e); }
  try { updateCloudParticles(); } catch (e) { console.error('[gameLoop] updateCloudParticles error:', e); }
  try { if (online()) updateReflectorSystem(); } catch (e) { console.error('[gameLoop] updateReflectorSystem error:', e); }
  try { updateHomingMissiles(); } catch (e) { console.error('[gameLoop] updateHomingMissiles error:', e); }
  try { if (online()) updateRailGunSystem(); } catch (e) { console.error('[gameLoop] updateRailGunSystem error:', e); }
  try { updateRailGunShots(); } catch (e) { console.error('[gameLoop] updateRailGunShots error:', e); }
  try { updateVoltron(); } catch (e) { console.error('[gameLoop] updateVoltron error:', e); }
  try { checkBulletCollisions(); } catch (e) { console.error('[gameLoop] checkBulletCollisions error:', e); }
  try { checkRamModeCollisions(); } catch (e) { console.error('[gameLoop] checkRamModeCollisions error:', e); }
  salvage(state.run.ranked);
  if(beginDefeat(watched,bossClock)&&state.player.health>0)return false;
  try { return tryAdvanceWave() === true; }
  catch (e) { console.error('[gameLoop] tryAdvanceWave error:', e);return false; }
}

let lastTick;
export function gameLoop(now) {
  // Pace the frame-based simulation on 90/120/144 Hz monitors.
  const interval = 1000/60;
  if (Number.isFinite(lastTick) && now >= lastTick && now-lastTick < interval-.8) {
    requestAnimationFrame(gameLoop);
    return;
  }
  lastTick = !Number.isFinite(lastTick) || now-lastTick>100 || now<lastTick ? now : lastTick+interval;
  state.cinematic.menuOpen=!!openingCinematicState.menu;
  const paused=touchFrame();
  const run=state.run,pair=run.deployed?run.pair:null;
  const live=pair&&(pair.pilot.health>0||pair.ai.health>0);
  bossEncounter(live?pair:null,!!live&&!paused&&!state.gameOver&&!state.waveTransition&&
    !state.cinematic.playing&&!run.panel&&!run.page&&!run.arrival&&!run.loss&&!run.defeat&&
    !run.transform&&!pair.assembly&&!pair.fate&&!run.trio?.intro&&!run.squad?.reveal&&!(run.flyby?.closeup&&!run.flyby.done));
  if(paused){requestAnimationFrame(gameLoop);return;}
  if(state.run.loss){
    if(ensureCanvas()&&lossFrame(state.ctx,state.canvas.width,state.canvas.height)){
      state.run.loss=null;
      if(!state.player.lives){
        state.setLastDeathWave(state.wave);state.setGameOver(true);
        scene('end');sfx('loss');saveHighScoresOnGameOver();showGameOverUI();touchFrame();
        return;
      }
      respawnPlayer();
      state.player.rotation=-Math.PI/2;
      scene(state.run.deployed?'boss':'battle');
    }
    requestAnimationFrame(gameLoop);return;
  }
  if(state.run.defeat){
    if(ensureCanvas())defeatFrame(state.ctx,state.canvas.width,state.canvas.height);
    requestAnimationFrame(gameLoop);return;
  }
  if(state.run.pair?.assembly){
    if(ensureCanvas())assemblyFrame(state.ctx,state.canvas.width,state.canvas.height,state.run.pair);
    requestAnimationFrame(gameLoop);return;
  }
  if(state.run.pair?.fate){
    if(ensureCanvas())fateFrame(state.ctx,state.canvas.width,state.canvas.height,state.run.pair);
    requestAnimationFrame(gameLoop);return;
  }
  if(state.run.transform){
    if(ensureCanvas()) fusionFrame(state.ctx,state.canvas.width,state.canvas.height);
    requestAnimationFrame(gameLoop);
    return;
  }
  if (state.run.page) {
    if (ensureCanvas()) dock(state.ctx,state.canvas.width,state.canvas.height);
    requestAnimationFrame(gameLoop);
    return;
  }
  // If cinematic is playing, render it instead of game
  if (state.cinematic && state.cinematic.playing) {
    if (!ensureCanvas()) return;
    if (state.ctx && state.canvas) {
      state.ctx.clearRect(0, 0, state.canvas.width, state.canvas.height);
      
      // Check if this is the opening cinematic (not yet played)
      if (!state.cinematic.openingPlayed) {
        const stillPlaying = renderOpeningCinematic(state.ctx, state.canvas.width, state.canvas.height);
        
        // If opening cinematic is complete, launch the selected stage
        if (!stillPlaying || isOpeningCinematicComplete()) {
          state.cinematic.playing=false;
          state.cinematic.openingPlayed=true;
          const stage=openingCinematicState.startStage||0;
          state.setWave(stage);
          spawnWave(stage,stage>0);
        }
      } else {
        // Render other cinematics (Vesper, Planetfall, etc.)
        renderCinematic(state.ctx, state.canvas.width, state.canvas.height);
      }
    }
    requestAnimationFrame(gameLoop);
    return;
  }

  if(state.run.arrival){
    if(ensureCanvas())arrival(state.ctx,state.canvas.width,state.canvas.height,touch.enabled?playerVisibility():1);
    requestAnimationFrame(gameLoop);return;
  }
  if(state.run.trio?.intro){
    if(ensureCanvas())friendsIntro(state.ctx,state.canvas.width,state.canvas.height,state.run.trio);
    requestAnimationFrame(gameLoop);return;
  }
  if(state.run.squad?.reveal){
    if(ensureCanvas()){
      renderFrame();drawPlayer(touch.enabled?playerVisibility():1);
      droneEntrance(state.ctx,state.canvas.width,state.canvas.height,state.run.squad);
    }
    requestAnimationFrame(gameLoop);return;
  }
  if(state.run.flyby?.closeup&&!state.run.flyby.done){
    if(ensureCanvas()){
      renderFrame();drawPlayer(touch.enabled?playerVisibility():1);
      flyover(state.ctx,state.canvas.width,state.canvas.height,state.run.flyby);
    }
    requestAnimationFrame(gameLoop);return;
  }
  const steps=now-lastTick>=interval-.8?2:1;
  // At 30-50 Hz run at most one extra fixed step, without drawing twice.
  // Re-enter the scene checks on the next frame if an encounter changes.
  let victory=false;
  for(let i=0;i<steps;i++){
    if(i)lastTick+=interval;
    victory=simulate();
    const r=state.run;
    if(r.defeat||state.player.health<=0){
      if(r.defeat&&state.player.health>0)defeatFrame(state.ctx,state.canvas.width,state.canvas.height);
      else if(state.run.pair?.page.id===0&&state.player.lives>1){
        // Keep the fight running through a respawn.
        dropOnLoss();state.player.lives--;sfx('rupture');respawnPlayer();
        state.player.rotation=-Math.PI/2;
      }else if(ensureCanvas()){renderFrame();beginLoss();}
      requestAnimationFrame(gameLoop);return;
    }
    if(victory||state.gameOver||state.waveTransition||state.cinematic.playing||r.page||
       r.transform||r.arrival||r.trio?.intro||r.squad?.reveal||r.flyby?.closeup||
       r.pair?.assembly||r.pair?.fate||r.pair?.pilot.shift===48)break;
  }

  if (!ensureCanvas()) return;
  if (state.ctx && state.canvas) {
    state.ctx.clearRect(0, 0, state.canvas.width, state.canvas.height);
  }

  // Use the new renderFrame sequence (order matters)
  try { renderFrame(); } catch (e) {}

  // Some effects / overlays that were previously drawn after main scene:
  // draw any red punch effects (screen flash / hit indicators)
  if (typeof drawRedPunchEffects === 'function') {
    try { drawRedPunchEffects(); } catch (e) { console.error('[gameLoop] drawRedPunchEffects error:', e); }
  }

  // draw player on top of many world objects (keep original drawPlayer if present)
  if (!touch.enabled && typeof drawPlayer === 'function') {
    try { drawPlayer(); } catch (e) { console.error('[gameLoop] drawPlayer error:', e); }
  } else if (!touch.enabled && state.player && state.ctx) {
    // fallback: simple player representation if drawPlayer helper isn't available.
    try {
      const p = state.player;
      const ctx = state.ctx;
      ctx.save();
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(p.x || state.canvas.width / 2, p.y || state.canvas.height / 2, p.size || 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } catch (e) { console.error('[gameLoop] fallback drawPlayer error:', e); }
  }

  if (victory && !state.gameOver) {
    state.setGameOver(true);
    saveHighScoresOnGameOver();
  } else {
    victory = false;
  }
  if (state.ctx && state.canvas) {
    flightSignals(state.ctx);
    insignia(state.ctx);
    targets(state.ctx,state.canvas.width,state.canvas.height);
    status(state.ctx,state.canvas.width,state.canvas.height);
    if(state.run.pair?.spiral)spiralBanner(state.ctx,state.run.pair.spiral);
    // Keep the fighter above boss tags, linked AI and radio captions on phones.
    if(touch.enabled)drawPlayer(playerVisibility());
  }
  if (!state.run.page && !state.cinematic.playing) {
    engine(state.player.vx || state.player.vy, state.player.dashing || state.player.boosting || state.player.ramMode, Math.atan2(state.player.vy,state.player.vx));
  }
  // If gameOver, draw overlay on canvas
  const isGameOver = (typeof state.getGameOver === 'function') ? state.getGameOver() : Boolean(state.gameOver);
  if (isGameOver) {
    touchFrame();
    scene('end'); sfx(victory?'win':'loss');
    try {
      if (state.ctx && state.canvas) {
        state.ctx.save();
        state.ctx.fillStyle = "rgba(0,0,0,0.6)";
        state.ctx.fillRect(0, 0, state.canvas.width, state.canvas.height);
        state.ctx.fillStyle = "white";
        state.ctx.font = "48px Arial";
        state.ctx.textAlign = "center";
        state.ctx.fillText(victory ? "VICTORY" : "GAME OVER", state.canvas.width / 2, state.canvas.height / 2 - 20);
        state.ctx.font = "20px Arial";
        if (victory) state.ctx.fillText("Kestrel stands down. The Hollow fleet is pulling back.", state.canvas.width / 2, state.canvas.height / 2 - 85, state.canvas.width * .9);
        state.ctx.fillText(touch.enabled?'Tap to restart':"Press R to restart" , state.canvas.width / 2, state.canvas.height / 2 + 30);
        state.ctx.restore();
      }
    } catch (e) {}
    // Note: DOM overlay is already shown by showGameOverUI() call above when lives run out
    return;
  }

  requestAnimationFrame(gameLoop);
}

/* New renderFrame() added per patch — this centralizes draw order */
export function renderFrame() {
  // Defensive no-op if ctx or canvas missing
  if (!state.ctx || !state.canvas) {
    console.error('[renderFrame] No ctx or canvas! ctx:', !!state.ctx, 'canvas:', !!state.canvas);
    return;
  }

  const {ctx,canvas,run,wave,frameCount}=state;
  const squad=run.squad;
  const storm=wave===1&&squad&&!squad.done ? frameCount-squad.start+(squad.flybyTime||0) : 0;
  const chase=run.pair?.page.id===0?run.pair.chase:0;
  if(!chase||chase<260)
    scroll(ctx,canvas.width,canvas.height,wave,frameCount-(run.scrollStart??0),run.progress||0,storm,run.pair?.clock,run.trio&&!run.trio.returned&&!run.trio.done?run.trio.tick:0,run.scenery);
  if(chase)chaseSky(ctx,canvas.width,canvas.height,chase,run.scenery);
  if(wave===11||wave===12)drawReentryEffects();

  // 4) World objects: tunnels, ground, planet colliders
  if (typeof drawTunnels === 'function') {
    try { drawTunnels(); } catch (e) {}
  }
  if (typeof drawTunnelCollisions === 'function') {
    try { drawTunnelCollisions(); } catch (e) {}
  }
  if (typeof drawGroundObjects === 'function') {
    try { drawGroundObjects(); } catch (e) {}
  }

  // Keep live fighters and projectiles in front of Vesper’s flight decks.
  if(state.wave===10)drawDiamonds();

  // 5) Enemies / bullets / dropships / mechs / tanks / walkers
  if (typeof drawEnemies === 'function') {
    try { drawEnemies(); } catch (e) {}
  }
  if (typeof drawDropship === 'function' && Array.isArray(state.mechs)) {
    try {
      state.mechs.forEach(m => { if (m.deploying || m.dropshipVisible) drawDropship(m); });
    } catch (e) {}
  }
  if (typeof drawDropships === 'function') {
    try { drawDropships(); } catch (e) {}
  }
  if (typeof drawTanks === 'function') {
    try { drawTanks(); } catch (e) {}
  }
  if (typeof drawWalkers === 'function') {
    try { drawWalkers(); } catch (e) {}
  }
  if (typeof drawMechs === 'function') {
    try { drawMechs(); } catch (e) {}
  }

  // 6) Bullets and related effects
  if (typeof drawBullets === 'function') {
    try { drawBullets(); } catch (e) {}
  }
  if (typeof drawEmpProjectiles === 'function') {
    try { drawEmpProjectiles(); } catch (e) {}
  }
  if (typeof drawMegatonneBombs === 'function') {
    try { drawMegatonneBombs(); } catch (e) {}
  }
  if (typeof updateAndDrawReflectionEffects === 'function') {
    try { updateAndDrawReflectionEffects(); } catch (e) {}
  }

  // 7) Items / diamonds / lightning / debris / explosions / homing missiles
  if (typeof drawDiamonds === 'function') {
    if(state.wave!==10)drawDiamonds();
  }
  if (typeof drawPowerUps === 'function') {
    try { drawPowerUps(); } catch (e) {}
  }
  if (typeof drawLightning === 'function') {
    try { drawLightning(); } catch (e) {}
  }
  if (typeof drawLightningStrikes === 'function') {
    try { drawLightningStrikes(); } catch (e) {}
  }
  if (typeof drawHomingMissiles === 'function') {
    try { drawHomingMissiles(state.ctx); } catch (e) {}
  }
  if (typeof drawRailGunShots === 'function') {
    try { drawRailGunShots(state.ctx); } catch (e) {}
  }
  if (typeof drawExplosions === 'function') {
    try { drawExplosions(); } catch (e) {}
  }
  if (typeof drawDebris === 'function') {
    try { drawDebris(); } catch (e) {}
  }

  const offline=run.empUntil>frameCount;
  if(offline){ctx.save();ctx.globalAlpha=.32;}
  // 8) Gold star aura & star itself (before UI so aura sits behind UI)
  if (typeof drawGoldStarAura === 'function') {
    try { drawGoldStarAura(state.ctx); } catch (e) { console.error('[renderFrame] drawGoldStarAura error:', e); }
  }
  if (typeof drawGoldStar === 'function') {
    try { drawGoldStar(); } catch (e) { console.error('[renderFrame] drawGoldStar error:', e); }
  }
  
  // 8b) Mini-drones (between gold star and UI)
  if (typeof drawMiniDrones === 'function') {
    try { drawMiniDrones(state.ctx); } catch (e) { console.error('[renderFrame] drawMiniDrones error:', e); }
  }

  if(offline)ctx.restore();
  drawSpecialty(ctx);
  // 9) UI last (HUD)
  if (typeof drawUI === 'function') {
    try { drawUI(); } catch (e) {}
  }
  
  // 9.5) Voltron UI overlay
  try {
    drawVoltronUI(state.ctx);
  } catch (e) {
    console.error('[gameLoop] drawVoltronUI error:', e);
  }
  

}

export function ensureCanvas() {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    return false;
  }
  // set canvas in state using setter if available, otherwise assign
  if (typeof state.setCanvas === 'function') {
    try { state.setCanvas(canvas); } catch (e) { state.canvas = canvas; }
  } else {
    state.canvas = canvas;
  }

  const ctx = canvas.getContext && canvas.getContext("2d");
  if (!ctx) return false;

  if (typeof state.setCtx === 'function') {
    try { state.setCtx(ctx); } catch (e) { state.ctx = ctx; }
  } else {
    state.ctx = ctx;
  }

  // Match canvas to window size
  const [width,height]=viewport();
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  // Initialize player/goldStar positions if missing
  if (!state.player) state.player = {};
  if (typeof state.player.x !== 'number' || typeof state.player.y !== 'number') {
    state.player.x = canvas.width / 2;
    state.player.y = canvas.height / 2;
  }
  if (!state.goldStar) state.goldStar = {};
  if (typeof state.goldStar.x !== 'number' || typeof state.goldStar.y !== 'number') {
    try { respawnGoldStar(); } catch (e) {}
  }

  return true;
}

export function saveHighScoresOnGameOver() {
  if (state.recordedScoreThisRun) return;
  // ensure we have setter fallbacks
  const high = Math.max(Number(state.highScore || 0), Number(state.score || 0));
  if (typeof state.setHighScore === 'function') {
    try { state.setHighScore(high); } catch (e) { state.highScore = high; }
  } else {
    state.highScore = high;
  }

  try {
    state.addHighScore && state.addHighScore({ name: (state.cinematic && state.cinematic.playerName) || "Player", score: Number(state.score || 0) });
  } catch (e) {}

  try {
    localStorage.setItem("mybagman_highscores", JSON.stringify(state.highScores || []));
    localStorage.setItem("mybagman_best", String(state.highScore || high));
  } catch (e) {}

  if (typeof state.setRecordedScoreThisRun === 'function') {
    try { state.setRecordedScoreThisRun(true); } catch (e) { state.recordedScoreThisRun = true; }
  } else {
    state.recordedScoreThisRun = true;
  }
}

export function loadHighScores() {
  try {
    const raw = localStorage.getItem("mybagman_highscores");
    const best = localStorage.getItem("mybagman_best");
    if (raw) {
      const scores = JSON.parse(raw);
      if (Array.isArray(scores)) {
        scores.forEach(s => {
          try {
            state.addHighScore && state.addHighScore(s);
          } catch (e) {}
        });
      }
    }
    if (best) {
      const num = Number(best);
      if (!Number.isNaN(num)) {
        if (typeof state.setHighScore === 'function') {
          try { state.setHighScore(num); } catch (e) { state.highScore = num; }
        } else {
          state.highScore = num;
        }
      }
    }
  } catch (e) {}
}

export function resetGame() {
  hideGameOverUI();
  state.resetGame();
  state.player.megaCannonCharging = false;
  state.player.megaCannonChargeTime = 0;
  if (state.canvas) {
    state.player.x = state.canvas.width / 2;
    state.player.y = state.canvas.height / 2;
  }
  try { resetGoldStar(); } catch (e) {} // Full reset for new game
  state.run.empUntil=0;
  if(state.run.pair)state.run.pair.pull=0;
  try { resetAuraOnDeath(); } catch (e) {}

  // resetGame sets the first wave to index zero.
  try { spawnWave(state.wave); } catch (e) {}
  requestAnimationFrame(gameLoop);
}

/* ---- Integration with simple high-score DOM overlay and UI from example ----
   Helper functions for overlay UI. Query elements lazily so this module can run
   before or after DOMContentLoaded.
*/

function getOverlayElements() {
  return {
    overlayEl: typeof document !== 'undefined' ? document.getElementById('overlay') : null,
    finalScoreEl: typeof document !== 'undefined' ? document.getElementById('final-score') : null,
    continueBtn: typeof document !== 'undefined' ? document.getElementById('continue-btn') : null,
    restartBtn: typeof document !== 'undefined' ? document.getElementById('restart-btn') : null,
    highscoreList: typeof document !== 'undefined' ? document.getElementById('highscore-list') : null,
    newHighscorePanel: typeof document !== 'undefined' ? document.getElementById('new-highscore') : null,
    newHighscoreInput: typeof document !== 'undefined' ? document.getElementById('new-highscore-name') : null,
    saveHighscoreBtn: typeof document !== 'undefined' ? document.getElementById('save-highscore-btn') : null
  };
}

// Utility: check whether a score would qualify as a high score (top 5)
function isHighScore(score) {
  const scores = state.highScores || [];
  if (!Array.isArray(scores) || scores.length < 5) return true;
  const lowest = scores.slice(0, 5).reduce((min, s) => Math.min(min, s.score), Infinity);
  return score > lowest;
}

// Render the high score list into the DOM if element exists
function renderHighScoreList() {
  const { highscoreList } = getOverlayElements();
  if (!highscoreList) return;
  const scores = state.highScores || [];
  highscoreList.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const li = document.createElement('li');
    if (scores[i]) {
      li.textContent = `${scores[i].name} — ${scores[i].score}`;
    } else {
      li.textContent = `--- — 0`;
    }
    highscoreList.appendChild(li);
  }
}

// Only show overlay when game actually ended - called ONLY from gameLoop when player dies
export function showGameOverUI() {
  // Critical fix: Only check if game is actually over, don't call shouldShowGameOver
  const isGameOver = (typeof state.getGameOver === 'function') ? state.getGameOver() : Boolean(state.gameOver);
  if (!isGameOver) return;

  const { overlayEl, finalScoreEl } = getOverlayElements();
  if (!overlayEl) return;

  // Properly set display properties
  overlayEl.classList.remove('hidden');
  overlayEl.style.display = 'flex';
  overlayEl.style.pointerEvents = 'auto';
  
  if (finalScoreEl) finalScoreEl.textContent = String(state.score || 0);

  // If new high score, show the panel
  if (isHighScore(state.score || 0)) {
    const { newHighscorePanel, newHighscoreInput } = getOverlayElements();
    if (newHighscorePanel) newHighscorePanel.classList.remove('hidden');
    if (newHighscoreInput) {
      newHighscoreInput.value = ((state.cinematic && state.cinematic.playerName) || '').slice(0, 3).toUpperCase();
    }
  }

  // render list
  try { renderHighScoreList(); } catch (e) {}
}

function hideGameOverUI() {
  const { overlayEl, newHighscorePanel } = getOverlayElements();
  if (!overlayEl) return;
  overlayEl.classList.add('hidden');
  overlayEl.style.display = 'none';
  overlayEl.style.pointerEvents = 'none';
  if (newHighscorePanel) newHighscorePanel.classList.add('hidden');
}

// Continue from current wave with new lives (maps to example continueFromCurrentWave)
export function continueFromCurrentWave() {
  if (!state.player) state.player = {};
  state.player.lives = 3;
  state.player.health = state.player.maxHealth || 100;
  try { respawnPlayer(); } catch (e) {}
  state.player.invulnerable = true;
  state.player.invulnerableTimer = 180; // e.g., 3 seconds at 60fps

  if (typeof state.setGameOver === 'function') {
    try { state.setGameOver(false); } catch (e) { state.gameOver = false; }
  } else {
    state.gameOver = false;
  }

  hideGameOverUI();

  scene(state.run.deployed?'boss':'battle');
  // Don't respawn enemies - keep existing ones alive
  // This makes continuing feel like gaining an extra life
  requestAnimationFrame(gameLoop);
}

// Start a fresh new game (maps to example startNewGame)
function startNewGame() {
  resetGame();
}

// Hook up DOM buttons if they exist - queries elements lazily
// NOTE: Continue and Restart buttons are now handled in index.js to avoid conflicts
(function hookUpButtons() {
  if (typeof document === 'undefined') return;
  
  // Use setTimeout to ensure DOM is ready
  setTimeout(() => {
    const { saveHighscoreBtn, newHighscoreInput } = getOverlayElements();

    // Only handle save highscore button here - continue/restart handled in index.js
    if (saveHighscoreBtn && newHighscoreInput) {
      saveHighscoreBtn.addEventListener('click', () => {
        const raw = newHighscoreInput.value || '---';
        const name = raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, '-');
        try {
          state.addHighScore && state.addHighScore({ name, score: state.score || 0 });
          localStorage.setItem("mybagman_highscores", JSON.stringify(state.highScores || []));
          localStorage.setItem("mybagman_best", String(state.highScore || 0));
        } catch (e) {}
        const { newHighscorePanel } = getOverlayElements();
        if (newHighscorePanel) newHighscorePanel.classList.add('hidden');
        try { renderHighScoreList(); } catch (e) {}
      });

      // allow Enter to submit
      newHighscoreInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          try { saveHighscoreBtn.click(); } catch (err) {}
        }
      });

      // optional: enforce only letters, up to 3 chars
      newHighscoreInput.addEventListener('input', (e) => {
        try {
          const filtered = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
          e.target.value = filtered.slice(0, 3);
        } catch (err) {}
      });
    }
  }, 0);
})();

// Expose some helpers for debugging in console (as in example)
try {
  if (typeof window !== 'undefined') {
    window.__gameState = state;
    window.startNewGame = startNewGame;
    window.continueFromCurrentWave = continueFromCurrentWave;
    window.showGameOverUI = showGameOverUI;
  }
} catch (e) {}

// Ensure highscores are loaded at startup
try { loadHighScores(); } catch (e) {}

// CRITICAL FIX: Ensure overlay is hidden at startup and gameOver is false
try { 
  hideGameOverUI(); 
  if (typeof state.setGameOver === 'function') {
    state.setGameOver(false);
  } else {
    state.gameOver = false;
  }
} catch (e) {}

export default {
  gameLoop,
  renderFrame,
  ensureCanvas,
  saveHighScoresOnGameOver,
  loadHighScores,
  resetGame,
  showGameOverUI,
  hideGameOverUI,
  continueFromCurrentWave,
  startNewGame
};
