import {activateVoltron} from './voltron.js';
import {activateSpecial} from './classActions.js';
import {switchOrder} from './glitch.js';
import {blinkDash} from './specialty.js';
import {active} from './progression.js';
import { installTouch, touch } from './touch.js';
import { select, dockPointer } from './campaign.js';
import { unlock, toggleSound, nextTrack, waitingForAudio } from './sound.js';
import * as state from './state.js';
import { resetGame } from './game.js';
import { titleKey,titlePointer,skipOpeningCinematic } from './openingCinematic.js';

const DASH_DURATION = 15; // frames (~250ms at 60fps)
const DASH_COOLDOWN = 30; // frames (~500ms at 60fps)
const DASH_SPEED_BASE = 2.5; // Base dash speed multiplier
export const BOOST_SPEED_MULTIPLIER = 2.0; // 2x normal speed for boost
export const BOOST_COST = 12;
export const BOOST_REGENERATION_RATE = 0.3; // Boost meter regeneration per frame
// Helper function to get dash speed multiplier based on level
export function getDashSpeedMultiplier(level) {
  return DASH_SPEED_BASE + (level - 1) * 0.5; // 2.5x, 3.0x, 3.5x for levels 1-3
}

export function setupInputHandlers() {
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('pointerup', unlock);
  window.addEventListener('touchend',unlock,{capture:true,passive:true});
  installTouch(key=>keyDown({key,preventDefault(){}}),key=>keyUp({key}));
  window.addEventListener("pointermove", e => {
    if(e.target===state.canvas&&e.pointerType!=='touch')titlePointer(e,false)||dockPointer(e,false);
  });
  // iOS can omit a synthetic click on the canvas. Dispatch the tap once,
  // on release, and ignore its delayed compatibility mouse event.
  let lastTap=-Infinity;
  function canvasSelect(e){
    if(e.target!==state.canvas||touch.paused)return;
    if(e.type==='pointerup'){
      if(e.pointerType==='mouse'||e.isPrimary===false)return;
      lastTap=performance.now();
    }else if(performance.now()-lastTap<650)return;
    titlePointer(e,true)||dockPointer(e,true);
  }
  window.addEventListener('pointerup',canvasSelect);
  window.addEventListener('click',canvasSelect);
  window.addEventListener('keydown',keyDown);
  window.addEventListener('keyup',keyUp);
  function keyDown(e){
    if(touch.paused)return;
    const key = e.key.toLowerCase();

    
    // Ignore key repeat events to prevent held keys from triggering dash
    if (e.repeat) {
      return;
    }
    
    if (e.target?.tagName === 'INPUT') return;
    if (key === 'm') { toggleSound(); return; }
    const starting=state.cinematic.playing && !state.cinematic.openingPlayed && waitingForAudio();
    unlock();
    if(titleKey(key)){e.preventDefault();return;}
    if(starting && !state.run.preflight && key!=='escape'){e.preventDefault();return;}
    if (key === "n") { nextTrack(); return; }
    if (state.run.loss||state.run.defeat||state.run.transform||state.run.arrival) return;
    if (select(key)) { e.preventDefault(); return; }
    if (state.cinematic.playing) {
      if (!state.cinematic.openingPlayed && ['escape','enter',' '].includes(key)) skipOpeningCinematic();
      return;
    }
    if (state.gameOver && key !== 'r') return;
    if (key === "r") {
      if (state.gameOver) {
        resetGame();
      }
    }
    // Steering and firing never activate speed boost.
    const p = state.player;
    if(key==="g"){activateVoltron();return;}
    const moving=touch.move || state.keys.w || state.keys.a || state.keys.s || state.keys.d;
    if(state.run.pair?.freeze?.held||state.run.pair?.grab?.held||state.run.pair?.stunUntil>state.frameCount)return;
    if(key==='b'){
      if((p.speedLevel||state.run.night?.phase==='skim') && moving && !p.boostCooldown && !p.ramMode && !p.dashing &&
          !p.voltronMode && !state.waveTransition && p.boostMeter>=BOOST_COST){
        p.boosting=true;p.boostTimer=24;p.boostCooldown=120;
        p.boostMeter-=BOOST_COST;
      }
      return;
    }
    if (key === "e" && p.dashLevel && !p.boosting && !p.ramMode && !p.dashCooldown && moving) {
      if(blinkDash(touch.move?.x??(+!!state.keys.d-+!!state.keys.a),touch.move?.y??(+!!state.keys.s-+!!state.keys.w)))return;
      p.dashing = true;
      p.dashTimer = DASH_DURATION;
      p.dashCooldown = DASH_COOLDOWN;
    }

    if (e.key === "ArrowUp") state.keys["arrowup"] = true;
    if (e.key === "ArrowDown") state.keys["arrowdown"] = true;
    if (e.key === "ArrowLeft") state.keys["arrowleft"] = true;
    if (e.key === "ArrowRight") state.keys["arrowright"] = true;
    
    if(key==='x'&&state.run.kit?.id===3){switchOrder('switch');return;}
    if(key==='v'){if(!e.repeat)activateSpecial();return;}
    if(key==='q'){
      switchOrder();
      return;
    }
    if(key==='f'&&active(4))state.run.fireStorm=true;
    state.keys[key] = true;
  }

  function keyUp(e){
    const key = e.key.toLowerCase();
    const normalizedKey = e.key === 'ArrowUp' ? 'arrowup' : 
                          e.key === 'ArrowDown' ? 'arrowdown' :
                          e.key === 'ArrowLeft' ? 'arrowleft' :
                          e.key === 'ArrowRight' ? 'arrowright' : key;
    
    if (e.key === "ArrowUp") state.keys["arrowup"] = false;
    if (e.key === "ArrowDown") state.keys["arrowdown"] = false;
    if (e.key === "ArrowLeft") state.keys["arrowleft"] = false;
    if (e.key === "ArrowRight") state.keys["arrowright"] = false;
    
    state.keys[normalizedKey] = false;
  }

  window.addEventListener("resize", () => {
    if(touch.enabled)return;
    if (!state.canvas) return;
    state.canvas.width = window.innerWidth;
    state.canvas.height = window.innerHeight;
  });
}
