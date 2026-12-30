import {attached} from '../subterfuge.js';
import {heavyDocked} from '../heavyGlitch.js';
import {hullDocked} from '../tesla.js';
import {hull} from './hulls.js';
import {appearance} from '../mastery.js';
import {colors,active,depth} from '../progression.js';
import { apex } from '../voltron.js';
import { shape,armament,mask } from './ronin.js';
import * as state from '../state.js';

// A rigid cradle bridges the twin reactors and grips the folded mask.
function drawEnergyDock(c){
  shape(c,'#08142c',-5,9,5,9,10,20,0,33,-10,20);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'#08142c',7,9,12,9,16,17,15,26,7,31,6,26,10,18);
    shape(c,'#87a4c8',8,10,11,10,15,18,14,25,8,29,9,25,12,18);
    shape(c,'#e3faff',8,10,11,10,15,18,13,18);
    shape(c,'#37fff2',12,20,14,20,13,24,9,27,9,25,12,23);
    c.restore();
  }
  mask(c,0,21,23);
}

// Reinforced engine collar with twin exhausts flanking the gold mask.
function drawBallisticDock(c,t){
  shape(c,'#070e21',-12,10,12,10,16,25,0,32,-16,25);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'#a73126',5,10,13,10,17,21,15,27,8,27,8,19);
    shape(c,'#ff8442',7,11,12,11,16,20,11,19);
    shape(c,'#e1edff',9,10,13,10,16,18,14,18);
    c.fillStyle='#364963';c.fillRect(8,21,9,6);
    c.fillStyle='#ffd069';c.fillRect(9,24,7,3);
    shape(c,'#ff6434',8,27,17,27,12,36+2*Math.sin(t*.4));
    shape(c,'#fff6bd',10,27,15,27,12,32);
    c.restore();
  }
  mask(c,0,20,21);
}

// Armoured collar, wedge and paired launch ports share the cruiser's transform.
function drawRam(c){
  const tubes=state.run.kit.wingman?.ranks[4];
  shape(c,'#030b1a',0,-43,19,-25,14,-11,0,-16,-14,-11,-19,-25);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'#708dac',0,-41,17,-25,14,-14,6,-17,10,-26,0,-33);
    shape(c,'#e4f3ff',0,-41,17,-25,14,-23,0,-35);
    shape(c,'#70ecff',0,-42,18,-25,0,-39);
    shape(c,'#ffb745',11,-22,15,-21,14,-17,10,-18);
    if(tubes){
      c.fillStyle='#0c172c';c.fillRect(11,-32,6,11);
      c.fillStyle='#bdeafa';c.fillRect(12,-30,4,7);
      c.fillStyle='#ff802b';c.fillRect(12,-32,4,3);
    }
    c.restore();
  }
  mask(c,0,-25,23);
}

// Compact roadster interceptor. The steep windscreen sits behind a long
// vented bonnet. Slim winglets double as the engine nacelles.
export function drawPlayer8Bit(ctx,player,zoom=1){
  const k=(player.size||state.player.size)*zoom/28;
  const path=player.preview||state.run.path;
  const id=player.classId??state.run.kit?.id;
  const scheme=appearance(id);
  const livery=scheme?.count>=5?scheme:null;
  const ink='#090e23',red=livery?.paint||'#ee2439',white='#fff7da',cyan='#69fff2';
  const boost=player.dashing||player.boosting||player.ramMode;
  ctx.save();ctx.translate(player.x,player.y);ctx.rotate(player.rotation+Math.PI/2);
  ctx.scale(k,k);ctx.lineJoin='round';
  const panel=(colour,...points)=>shape(ctx,colour,...points);
  if(scheme&&(player.preview||boost||player.vx||player.vy)){
    // Mirrored exhaust ribbons in ship coordinates. Keep preview jets inside the card.
    const t=player.preview?performance.now()*.006:state.frameCount*.12;
    const end=(player.preview?29:boost?49:37)+2*Math.sin(t);
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      panel(scheme.trail+'55',2,16,9,16,11,end,6,end-6);
      panel(scheme.trail,3,16,8,16,8,end-2,5,end-9);
      panel(scheme.trim,4,16,7,16,6,end-9);
      const y=19+(end-19)*(t%3)/3;
      panel(scheme.trim,10,y-2,11,y,10,y+2,9,y);
      ctx.restore();
    }
  }
  if(id!=null){
    const tick=player.preview?performance.now()*.005:state.frameCount*.08;
    hull(ctx,id,livery,tick,path.length-1,player.vx||player.vy,boost,player.preview);
  }else{
    if(path.length){
      const {lane:id,rank:n}=path[0],color=colors[id];
      const tick=player.preview?performance.now()*.004:state.frameCount*.07;
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);
        // Weapon pylons, heavy shoulder plates or split relay fins.
        if(id===0){
          panel(ink,6,3,13,-8,15,-14-n,18,-8,21+n,14,9,11);
          panel('#ae2441',9,5,15,-8,19+n,11,14,8);
          panel(color,11,4,16,-7,16,8,13,10);
          ctx.fillStyle=white;ctx.fillRect(14,-11-n,2,9+n);
          if(n>=3)panel(color,17,2,20,-9,19+n,9);
        }else if(id===1){
          panel(ink,7,-5,14,-14,20,-10,20+n,9,15,15,7,8);
          panel('#266298',10,-4,15,-11,18,-9,18+n,8,15,12,9,6);
          panel(color,13,-8,15,-11,18,-9,18+n,7,16,3);
          if(n>=3)panel(white,10,-6,15,-10,13,-3,9,0);
        }else{
          panel(ink,7,8,12,-4,21+n,-10,16,4,19,13,11,10);
          panel('#9350cc',9,7,14,-3,19+n,-8,15,4,17,10);
          panel(color,12,1,19+n,-8,15,1,11,6);
          const y=-10+Math.sin(tick)*2;
          panel(white,14,y-4,17,y,14,y+4,11,y);
          if(n>=3)panel(color,17,6,21,2,20,15);
        }
        for(let j=0;j<n;j++){
          ctx.fillStyle=j%2?white:color;ctx.fillRect(id===2?12:15,6-j*2,2.4,1.3);
        }
        if(!player.preview&&player.size<60&&(player.vx||player.vy||zoom>1)){
          const end=19+n*2+3*Math.sin(tick*3);
          panel(color+'aa',12,9,17,9,15,end);
          panel(white,13,10,16,10,15,end-4);
        }
        ctx.restore();
      }
    }
    ctx.beginPath();ctx.moveTo(0,-19);
    for(const [x,y] of [[7,-18],[10,-13],[9,-3],[16,9],[15,14],[9,12],[8,17],
      [-8,17],[-9,12],[-15,14],[-16,9],[-9,-3],[-10,-13],[-7,-18]])ctx.lineTo(x,y);
    ctx.closePath();ctx.fillStyle=ink;ctx.fill();
    ctx.strokeStyle=ink;ctx.lineWidth=zoom>1?5:2;ctx.stroke();
    if(zoom>1){ctx.strokeStyle=cyan;ctx.lineWidth=2.4;ctx.stroke();}
    panel(red,-8,-13,-6,-17,6,-17,8,-13,7,14,-7,14);
    panel(ink,-5,-17,5,-17,3,-15,-3,-15);
    panel(livery?.trail||'#ff6148',-4,-13,4,-13,6,-4,-6,-4);
    panel(ink,-8,-1,-5,-4,5,-4,8,-1,6,10,-6,10);
    panel('#147797',-7,-1,-5,-3,5,-3,7,-1,5,4,-5,4);
    panel('#8efbff',-7,-1,-5,-3,5,-3,7,-1,5,0,-5,1);
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      panel(livery?.shade||'#ba122f',6,-16,9,-11,8,9,5,8,7,-3);
      panel(ink,2,-15,8,-14,9,-8,5,-10);
      panel(white,3,-14,7,-14,8,-10,5,-11);
      panel('#ffc044',7,-14,9,-12,8,-10);
      panel(white,6,-9,7,-7,6,-4,3,-3);
      panel(livery?.shade||'#84152f',2,-11,4,-9,4,-6,3,-7);
      panel(livery?.trim||'#ffbc36',9,0,15,9,14,12,9,9);
      panel('#fff6dc',10,4,14,9,10,8);
      panel(red,8,3,9,12,7,15,2,14,4,11);
      panel(livery?.trail||'#e7423b',1,8,1,6,3,5,5,6,5,8);
      panel(ink,1,14,8,13,8,17,2,17);
      ctx.fillStyle='#ff6035';ctx.fillRect(3,12,5,1.5);
      ctx.fillStyle='#ffe6ab';ctx.fillRect(4,15,3,1);
      if(zoom>1||player.vx||player.vy){
        const y=18+(boost?15:player.vx||player.vy?8:3)+1.4*Math.sin(state.frameCount*.46);
        panel(scheme?.trail||(boost?'#ff7325':'#00dccc'),2,17,9,17,5.5,y+3);
        panel('#fff',4,17,7,17,5.5,y);
      }
      ctx.restore();
    }
    panel('#ffdf67',-8,10,8,10,7,11,-7,11);
    if(path.length)shipTrim(ctx,path);
    if(livery)for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      panel(livery.trim,4,-14,6,-13,4,-5,2,-5);
      panel(livery.paint,11,3,17,-4,17,7,13,9);
      panel(livery.trim,11,3,17,-4,17,-1,12,5);
      ctx.restore();
    }
  }
  ctx.save();ctx.translate(0,11);ctx.scale(.9,.73);armament(ctx,player.gear,player.aura);ctx.restore();
  // Dorsal mount. The two swept clamps frame a gold mask and violet lens.
  if(id===3&&(player.preview||player===state.player&&attached())){
    const glow=state.frameCount<state.run.kit?.retaliateUntil?'#ff7854':'#ca8aff';
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);
      if(!player.preview&&state.run.kit.wingman?.ranks[4]){
        panel('#bbfaff',8,-5,12,-2,17,6,13,4);
        panel('#584098',15,0,19,3,25,8,21,7);
      }
      panel(ink,0,-14,11,-5,7,1,0,-1);
      panel(glow,4,-10,10,-5,7,-2,6,-6);
      panel('#ffd260',0,-13,6,-8,4,-3,0,-1);
      panel(ink,0,-10,5,-8,3,-5,0,-4);
      panel('#95ffff',0,-8,4,-7,0,-6);
      ctx.restore();
    }
    panel(white,0,-15,2,-11,0,-9,-2,-11);
  }
  if(player===state.player&&heavyDocked())drawRam(ctx);
  if(player===state.player&&hullDocked()){
    if(id===0)drawBallisticDock(ctx,state.frameCount);
    else drawEnergyDock(ctx);
  }
  if(zoom>1){
    ctx.fillStyle=ink;ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,2.55,0,Math.PI*2);ctx.fill();
  }
  if(player.invulnerable){
    ctx.strokeStyle='#c3ffff';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.arc(0,0,21,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
}
// One fitting per fork. Keep the centre of the canopy clear for the mobile hit marker.
function shipTrim(c,path){
  const ink='#0a1024',white='#fffadf';
  const p=(color,...v)=>shape(c,color,...v);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(const {id,lane,rank:n} of path){
      const color=colors[lane],dark=['#a21d35','#126988','#673293'][lane];
      switch(id){
        case 0: // Painted bonnet
          p(color,0,-16,1+n,-7,0,-9);
          p(white,0,-14,1,-10,0,-10);
          break;
        case 1: { // Cannon rails, field vanes or charge cells
          const y=-12-n*1.45;
          p(ink,10,0,10,y+2,12,y-2,14,y+2,14,-3);
          p(dark,11,-1,11,y,13,y,13,-4);
          if(lane===0){c.fillStyle=white;c.fillRect(11.2,y-2,1.6,5);}
          else p(color,11,y+4,16,y-2,13,y+7);
          for(let i=0;i<n;i++){c.fillStyle=color;c.fillRect(11,-5-i*2,2,1.2);}
          break;
        }
        case 2: { // Ram prow, shield rim or repair light
          const y=-17-n;
          p(ink,0,-16,0,y-1,7,y+1,10,-13,5,-16);
          p(color,0,y,6,y+1,9,-14,5,-17,0,-17);
          if(lane===0)p(white,0,y-3,2,-17,0,-18);
          if(lane===2)p(white,4,y-1,6,y+1,4,y+3,2,y+1);
          break;
        }
        case 3: // Illuminated canopy surround
          p(dark,1,5,6,4,8,2,7,8,1,9);
          p(color,1,6,6,5,7,4,6,7,1,8);
          c.fillStyle=white;c.fillRect(.4,5.4,Math.min(n,6),1.65);
          if(n>6)c.fillRect(.4,7.5,n-6,1.45);
          // The outer strip stays visible above the mobile aim marker.
          c.fillStyle=color;c.fillRect(5.6,-5.4,.85+n*.1,1+n*.76);
          break;
        case 4: // Vent slats along the wing root
          p(ink,7,-2,10,1,14,10,9,9);
          for(let i=0;i<n;i++)p(color,8+i*.65,i*1.65,10+i*.65,1+i*1.65,10+i*.65,2.2+i*1.65,8+i*.65,1.2+i*1.65);
          break;
        case 5: { // Outboard blade tips
          const x=19+1.7*n;
          p(ink,15,7,x,-5-lane*2,x-2,11,15,13);
          p(dark,16,7,x-1,-2-lane*2,x-3,10,16,11);
          p(color,16,7,x-1,-2-lane*2,x-3,6,16,10);
          break;
        }
        case 6: { // Aft stabilisers
          const y=16+.68*n;
          p(ink,8,11,14,11,12,y+1,8,y);
          p(dark,9,12,13,12,11.5,y,9,y-1);
          p(color,9,12,11,y,9,y-2);
          c.fillStyle=white;c.fillRect(10,y-2,1.8,1.4);
          break;
        }
      }
    }
    c.restore();
  }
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

  const c=state.ctx,p=state.player,r=state.run,t=state.frameCount;
  c.save();c.translate(p.x,p.y);
  const arc=(radius,start,span,colour,width)=>{
    c.strokeStyle=colour;c.lineWidth=width;c.beginPath();c.arc(0,0,radius,start,start+span);c.stroke();
  };
  const rapid=active(0);
  if(rapid){
    const f=t%52/52;
    c.globalAlpha=1-f;
    if(rapid)arc((19+23*f)*zoom,0,2*Math.PI,'#ff8039',3);
    c.globalAlpha=1;
  }
  if(depth(1)&&t>=r.blockAt)arc(24*zoom,0,2*Math.PI,'#63faffaa',1.8);
  if(r.storm&&t-r.storm.at<36){
    c.save();c.translate(r.storm.x-p.x,r.storm.y-p.y);
    const f=(t-r.storm.at)/36;
    c.globalAlpha=1-f;
    for(let j=0;j<4;j++)arc(10+f*(1-j*.12)*Math.hypot(state.canvas.width,state.canvas.height),0,Math.PI*2,['#fffbc2','#ffb338','#ff5077','#ff8039'][j],8+j*5);
    c.restore();
  }
  if(t<r.flashAt)arc(24+Math.abs(30-r.flashAt+t)*1.8,0,Math.PI*2,r.flashColor,3);
  c.restore();
  const clone=r.kit?.decoy,hidden=state.aimTarget()!==p;
  if(clone?.end>t&&r.kit.mods[4]){
    c.save();
    c.strokeStyle='#81ffff';c.lineWidth=3;
    for(const hit of clone.catches){
      const u=(t-hit.t)/10;
      if(u>=1)continue;
      c.globalAlpha=1-u;c.beginPath();
      c.moveTo(hit.x+(clone.x-hit.x)*u,hit.y+(clone.y-hit.y)*u);
      c.lineTo(clone.x,clone.y);c.stroke();
    }
    c.globalAlpha=.78;c.globalCompositeOperation='lighter';
    drawPlayer8Bit(c,clone,zoom);
    c.fillStyle='#98f9ff';
    for(let i=-2;i<=2;i++)c.fillRect(clone.x-12*zoom,clone.y+(i*5+t%4)*zoom,24*zoom,zoom);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';
    const x=Math.max(36,Math.min(state.canvas.width-36,clone.x)),y=clone.y<50?clone.y+32:clone.y-32;
    c.fillStyle='#051532ef';c.fillRect(x-33,y-10,66,19);
    c.fillStyle='#89ffff';c.font='bold 13px monospace';c.textAlign='center';c.textBaseline='middle';
    c.fillText('ECHO ×'+clone.shots,x,y);
    c.fillRect(x-33,y+9,66*(clone.end-t)/clone.life,2);
    c.restore();
  }
  const echo=r.kit?.spoof;
  if(echo?.end>t&&attached()){
    c.save();c.globalAlpha=.58;c.globalCompositeOperation='lighter';
    drawPlayer8Bit(c,echo,zoom);
    c.fillStyle='#cb8aff';
    for(let i=-3;i<=3;i++)c.fillRect(echo.x-16*zoom,echo.y+(i*4+t%4)*zoom,32*zoom,zoom);
    c.restore();
  }
  if(!hidden&&!state.phased())drawThrusterParticles(c,p);
  c.save();c.globalAlpha=hidden?.64:state.phased()?.5:1;

  // draw 8-bit sprite centered on player.x, player.y
  if(state.player.voltronMode){
    state.ctx.save();
    state.ctx.translate(state.player.x,state.player.y);
    state.ctx.rotate(state.player.rotation+Math.PI/2);
    apex(state.ctx,0,0,.9*(r.ingress?1+(zoom-1)*.45:1),state.frameCount);
    state.ctx.restore();
  } else drawPlayer8Bit(state.ctx, state.player,zoom);
  c.restore();
  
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

  const muzzle=r.kit?.muzzle;
  if(muzzle&&t-muzzle.tick<3){
    const f=1-(t-muzzle.tick)/3;
    c.save();c.translate(p.x,p.y);c.rotate(muzzle.a);
    c.scale(zoom,zoom);c.translate(p.size*.76,0);
    const reach=(muzzle.heavy?32:17)*f;
    for(const [col,scale] of [['#ff6d19',1],['#fff6b3',.62]]){
      c.fillStyle=col;c.beginPath();c.moveTo(0,-3);
      c.lineTo(8*scale,-8*scale);c.lineTo(6*scale,-2);
      c.lineTo(reach*scale,0);c.lineTo(6*scale,2);
      c.lineTo(8*scale,8*scale);c.lineTo(0,3);c.fill();
    }
    c.restore();
  }
  // firing indicator (small dot) when gold star aura active and either shooting or moving
  if (r.kit?.id!==0 && state.goldStarAura.active && (state.shootCooldown > 0 || (state.keys["arrowup"] || state.keys["arrowdown"] || state.keys["arrowleft"] || state.keys["arrowright"]))) {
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
