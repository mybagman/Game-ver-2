import {nightRun,deployGoliath} from './night.js';
import {moonRoute,commandFlight,commandPass,lunarPatrol} from './moon.js';
import {deployJackie} from './prism.js';
import {belt,disciplePass,chamber,deployLang} from './asteroid.js';
import {approachBoss} from './encounter.js';
import {friendsTurn,fateTurn} from './lunar.js';
import {bankDrops} from './goldstar.js';
import {prepareArrival} from './drawing/arrival.js';
import {interception} from './goody.js';
import {openStage,visit} from './chameleon.js';
import {applyPlayerDamage} from './collisions.js';
import {deployPair} from './bonds.js';
import {deployPatrol} from './patrol.js';
import {planStage,enterFlight} from './stages.js';
import {bank} from './progression.js';
import {crewPass} from './graveyard.js';
import {pages,cutIn} from './story.js';
import {warning} from './drawing/scroll.js';
import {deployPilot,leaderSize} from './pilots.js';
import {spawnAce,mountBatteries,armEncounter} from './command.js';
import {carrier,approach} from './drawing/armada.js';
import { preflight, launch, cleared, beginTravel } from './campaign.js';
import {fateFrame} from './drawing/lunar.js';
import {ejectionFrame,assemblyFrame} from './drawing/graveyard.js';
import { scene, sfx, dialogue, engine } from './sound.js';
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

export function spawnWave(waveIndex,withArrival=false) {
  console.log('[spawnWave] called with waveIndex:', waveIndex);
  if (waveIndex < 0 || waveIndex >= waves.length) {
    console.warn('[spawnWave] invalid waveIndex:', waveIndex, 'waves.length:', waves.length);
    return;
  }

  if(!state.run.kit)return preflight(()=>spawnWave(waveIndex,withArrival));
  const waveData = waves[waveIndex];
  console.log('[spawnWave] spawning wave', waveIndex, waveData);

  // Align with the final launch shot after the canvas has fitted the device.
  if(waveIndex===0){
    const {width,height}=state.canvas;
    Object.assign(state.player,{x:width/2,y:height/2,rotation:-Math.PI/2});
    Object.assign(state.goldStar,{x:width/4,y:height/2});
  }

  if (waveData.tunnel) spawns.spawnTunnel();
  
  // Ground object spawning removed - city themes no longer used

  const r=state.run;
  state.filterPowerUps(p=>p.type!=='combat');
  r.belt=waveIndex===4?belt():null;
  r.moon=waveIndex===5?moonRoute():null;
  r.night=waveIndex===6?nightRun():null;
  r.impactReady=0;r.yard=waveIndex===3?{tick:0,scrap:[],energy:0}:null;
  r.arrival=null;r.trio=null;r.empUntil=0;r.surgeReady=0;r.glideX=r.glideY=0;
  if(withArrival)prepareArrival(waveIndex);
  r.pending=[];
  r.objective=null;
  launch();
  r.chapter=pages[waveIndex];
  r.commandGroups=[];
  r.pair=null;
  r.deployed=false;
  r.panel=0;r.ingress=r.landingPulse=null;r.breakups=[];r.clearAt=0;r.rewindAt=r.fusionAt=undefined;
  scene('battle',waveIndex);
  if (r.hard) {
    spawns.spawnTriangles(1);
    const elite=state.enemies.at(-1);
    Object.assign(elite,{mentor:r.chapter,elite:true,health:180,speed:2.25,size:45});
  }
  // Stage seven sends squadrons from its live defence clock.
  const plan=r.night?{commands:[],length:1,schedule:[]}:planStage(waveIndex,waveData);
  r.commandGroups=plan.commands;
  r.scrollStart=state.frameCount;
  r.stageStart=state.frameCount+openStage(r.chapter);
  r.stageLength=plan.length;
  r.progress=0;
  r.sector=0;r.lastLesson=-1;r.flyby=null;r.squad=null;
  r.pending=plan.schedule.map(({delay,group})=>({at:r.stageStart+delay,group}));
  if(waveData.theme==='siege-defense')r.objective={hp:100};
  sendFormations();
  r.notice=waveIndex===2?'LOW EARTH ORBIT   /   ZERO-G':waveIndex===0?'01   /   CANTERBURY PLAINS    •    NZ':'PAGE '+(waveIndex+1)+'   /   '+r.chapter.title.toUpperCase();
  r.until=r.stageStart+160;
  if(waveIndex>=3&&waveIndex<=5&&!r.arrival)dialogue('GLITCH',r.chapter.opening,waveIndex>3);
  if(!r.visitor){r.radio='GLITCH   /   '+r.chapter.opening;r.radioUntil=state.frameCount+280;}
}

function arrive(){
  const r=state.run;
  r.visitor=null;r.radioUntil=0;
  bankDrops(true);
  state.clearLightning();state.clearBullets();
  r.panel=1;
  state.cinematic.playing=state.cinematic.openingPlayed=true;
  engine(false);scene('boss');sfx('intercept');
}

// Deploy only on the last panel so the full shield and flight start together.
function launchDuel(){
  const r=state.run,page=r.chapter;
  r.panel=0;r.deployed=true;
  state.cinematic.playing=false;
  approachBoss();
  // Lang flies alone. His projections are produced during the fight.
  if(r.belt){deployLang();return;}
  if(r.moon){deployJackie();return;}
  if(r.night){deployGoliath();return;}
  let officer;
  if([7,8].includes(page.id))officer=spawnAce(page.id);
  else if(!r.commandGroups.length)officer=deployPilot(page);
  else{
    for(const group of r.commandGroups)spawnHandlers[group.type](group);
    officer=state.enemies.find(e=>e.type==='boss')||state.diamonds.find(e=>e.partType!=='satellite')||state.enemies[0];
    if(page.id===10)mountBatteries(officer);
  }
  Object.assign(officer,{page,pilot:page.name,bond:page.item});
  armEncounter();
  deployPair(officer);
  r.notice=(page.name+'  +  '+r.pair.ai.pilot).toUpperCase();
  r.until=state.frameCount+155;
  r.radio='GLITCH   /   '+page.hint;r.radioUntil=state.frameCount+156;
}

function sendFormations(){
  const r=state.run;
  while(r.pending.length && r.pending[0].at<=state.frameCount){
    const {group}=r.pending.shift();
    // Leave the coastal pass clear for the King's personal guard.
    if(r.chapter.id===0&&group.flight===8)continue;
    const forces=[state.enemies,state.tanks,state.walkers,state.mechs];
    const before=forces.map(units=>units.length);
    const start=before[0];
    spawnHandlers[group.type](group);
    forces.forEach((units,j)=>{
      for(let i=before[j];i<units.length;i++){
        units[i].mentor=r.chapter;units[i].formation=group.flight;
      }
    });
    for(let i=start,end=state.enemies.length;i<end;i++){
      const unit=state.enemies[i];
      if(['red-square','triangle','reflector'].includes(unit.type)&&group.flight%5===2&&
        r.lastLesson!==group.flight){
        unit.lesson=45;unit.captain=true;r.lastLesson=group.flight;
      }
      if(r.moon){
        group.sidePass=r.moon.side>.5;
        lunarPatrol(unit);
      }
      enterFlight(unit,group,state.canvas.width,state.canvas.height,r.chapter.id);
      if(group.escorts)deployPatrol(unit,group,r.chapter.id);
    }
  }
}

function coastalPass(r,now){
  const {width:w,height:h}=state.canvas;
  if(!r.flyby){
    const ship={type:'interceptor',flyby:true,leader:true,fromBoss:true,page:r.chapter,
      pilot:r.chapter.name,size:leaderSize,health:80,x:w*.2,y:-48,heading:Math.PI/2};
    state.pushEnemy(ship);r.flyby={ship,start:now,closeup:0};
    r.notice='JULIUS   /   COASTAL INTERCEPT';r.until=now+98;
    r.radio='JULIUS   /   I will sacrifice my rook!';
    r.radioUntil=now+170;sfx('intercept');
  }
  const pass=r.flyby,e=pass.ship,t=now-pass.start;
  if(pass.done)return;
  e.beat=t;
  if(!e.departing){
    e.x=w*(.5+.05*Math.sin(t*.032));e.y=h*(.41+.017*Math.sin(t*.06));
    e.heading=Math.atan2(state.player.y-e.y,state.player.x-e.x);
    if(!pass.launched&&(t>=88||e.health<=1||!state.enemies.includes(e))){
      approachBoss();
      pass.launched=true;pass.launchTime=t;
      spawns.spawnTriangles(1);
      const rook=state.enemies.at(-1);
      Object.assign(rook,{rook:true,elite:true,captain:true,mentor:r.chapter,
        pilot:'Rook',bond:'Castle',size:64,health:360,maxHealth:360,reload:26,
        x:e.x,y:e.y,heading:Math.PI/2,entry:{a:{x:e.x,y:e.y},b:{x:w*.72,y:h*.43},age:0,bend:58,across:false}});
      r.notice='ROOK   /   ELITE BODYGUARD';r.until=now+132;sfx('launch');
    }
    if(pass.launched&&(e.health<=1||t-pass.launchTime>=42)){
      e.departing=true;pass.depart=t;pass.x=e.x;pass.y=e.y;
      r.radio='ROOK   /   You’ll never reach my king.';
      r.radioUntil=now+140;
    }
  }else{
    const u=(t-pass.depart)/58;
    e.x=pass.x+w*.34*u*u;e.y=pass.y-(pass.y+65)*u*u;
    e.heading=Math.atan2(-pass.y-65,w*.34);
    if(u>=1){
      state.filterEnemies(unit=>unit!==e);pass.done=true;
      r.notice='PACIFIC OCEAN   /   3 OF 4';r.until=now+134;
    }
  }
}

function missionTick(){
  const r=state.run;
  if(!r.deployed&&r.objective?.hp>0){
    if(state.frameCount>=r.until){
      r.notice='DEFEND THE RELAY   /   +80 SALVAGE';r.until=state.frameCount+110;
    }
    for (const e of state.enemies){
      const dx=state.canvas.width/2-e.x, dy=state.canvas.height/2-e.y;
      const dist=Math.hypot(dx,dy);
      if(dist<34){
        r.objective.hp=Math.max(0,r.objective.hp-10);
        spawns.createExplosion(e.x,e.y,'orange');
        e.health=0;
      }else if(!e.entry){
        e.x+=dx/dist*2.6;e.y+=dy/dist*2.6;
      }
    }
    state.filterEnemies(e=>e.health>0);
  }
  if(r.night)return r.night.phase!=='ready'&&!r.night.finished;
  if(!r.pending.length)return false;
  if(r.visitor){
    visit(r.visitor,applyPlayerDamage);
    if(r.visitor)return true;
  }
  const next=r.pending[0],now=state.frameCount;
  if(state.wave===0&&now-r.stageStart>=r.stageLength*.5)coastalPass(r,now);
  const active=(r.belt||r.moon?state.enemies.filter(e=>!e.emplacement).length:state.enemies.length)+state.tanks.length+state.walkers.length+state.mechs.length;
  const hold=r.moon?next.group.flight===commandFlight&&next.at<=now&&commandPass():next.group.flight===8&&next.at<=now&&
    ((state.wave===4&&disciplePass())||(state.wave===3&&crewPass())||(state.wave===1&&interception())||(state.wave===2&&friendsTurn()));
  if(hold||next.at<=now && active>=(next.group.escorts?4:10)){
    // Hold the entire timeline under pressure. No backlog spills in at once.
    r.stageStart++;
    for(const order of r.pending)order.at++;
    return true;
  }
  r.progress=Math.min(1,(now-r.stageStart)/r.stageLength);
  if(next.at<=now){
    sendFormations();
    const sector=Math.min(3,Math.floor(r.progress*4));
    if(!r.moon&&sector!==r.sector){
      if(state.wave===0&&sector===2){r.sector=sector;return r.pending.length>0;}
      r.sector=sector;
      const climb=['','ŌTAUTAHI  /  CHRISTCHURCH','PACIFIC OCEAN','ATMOSPHERIC ASCENT'];
      const route=state.wave===4?['ASTEROID TRAIL','OUTER CRUST','THE BREACH','INNER PASSAGE']:state.wave===3?['SCRAP FIELD','BREAKERS’ YARD','SHATTERED KEEL','WARSHIP GRAVE']:state.wave===2?['LOW EARTH ORBIT','CISLUNAR SPACE','LUNAR TRANSFER','LUNAR ORBIT']:state.wave===1?['','POLAR STORM','RELAY WRECKAGE','HIGH ORBIT']:['','OUTER PATROL','INTERCEPTION','COMMAND GUARD'];
      r.notice=(state.wave===0?climb:route)[sector]+'    /    '+(sector+1)+' OF 4';
      r.until=now+145;

    }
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
  const r=state.run;
  const pair=r.pair;
  if(pair?.fate||pair?.ejection||pair?.assembly){
    if(pair.fate)fateFrame(ctx,width,height,pair);
    else if(pair.ejection)ejectionFrame(ctx,width,height,pair);
    else assemblyFrame(ctx,width,height,pair);
    if(!pair.fate&&!pair.ejection&&!pair.assembly){
      state.cinematic.playing=false;
      state.clearLightning();state.clearBullets();
      for(const shots of [state.homingMissiles,state.railGunShots,state.empProjectiles,
        state.megatonneBombs,state.lightningStrikes,state.redPunchEffects])shots.length=0;
      r.salvo=null;r.glideX=r.glideY=0;
      state.player.invulnerable=true;
      state.player.invulnerableTimer=Math.max(90,state.player.invulnerableTimer||0);
    }
    return state.cinematic.playing;
  }
  if(r.panel){
    const t=r.panel++;
    if(t<=102)warning(ctx,width,height,r.chapter,t);
    else{
      if(t===103)sfx('launch');
      if(t===(r.chapter.id===6?103:120))dialogue(r.chapter.name.toUpperCase(),r.chapter.line,r.chapter.id>=4&&r.chapter.id<=6);
      cutIn(ctx,width,height,r.chapter,t-102);
    }
    if(t===352)launchDuel();
    return !!r.panel;
  }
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
    
    if(!state.run.page)beginTravel(pages[state.wave+1],advanceStage);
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
  if(state.wave===2&&state.run.deployed)fateTurn();
  const pair=state.run.pair;
  if(pair?.fate||pair?.ejection||pair?.assembly){
    state.cinematic.playing=true;
    state.run.radioUntil=0;
    engine(false);
    return;
  }
  if(state.run.belt?.lang&&!state.run.belt.finished)return;
  // The carrier can be the last target in orbit. Its fall is still live combat.
  if(state.run.moon?.battle&&!state.run.moon.battle.finished)return;
  const allEnemiesClear = state.enemies.length === 0 && state.diamonds.length === 0 && state.tunnels.length === 0 && 
                          state.tanks.length === 0 && state.walkers.length === 0 && state.mechs.length === 0;

  if (allEnemiesClear && !state.waveTransition) {
    if(state.player.health<=0||state.frameCount<state.run.clearAt) return;
    if(state.run.belt&&!state.run.deployed&&!chamber())return;
    if(state.run.chapter&&!state.run.deployed){arrive();return;}
    if (state.run.objective?.hp>0) state.run.cash+=80;
    state.run.objective=null;
    // The boss score continues through breakup and planetfall until dock or end.
    bankDrops(true);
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
    if(!state.run.page)beginTravel(pages[state.wave+1],advanceStage);
  }
}

function advanceStage(){
  state.setWaveTransition(false);
  state.setWaveTransitionTimer(0);
  state.incrementWave();
  spawnWave(state.wave,true);
  if((state.wave+1)%2===0){
    if([1,2,3].includes(state.run.kit?.id))bank(state.run.chapter&&!state.run.deployed&&state.wave<11?2:3);
    else spawns.spawnRandomPowerUp(state.canvas.width/2,state.canvas.height/2);
  }
}
