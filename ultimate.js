import {siegeRam,drawLines,ramProw} from './siegeRam.js';
import {saturation,startBattery,extendBattery} from './ordnance.js';
import {reach} from './energy.js';
import {drawGunship} from './drawing/gunship.js';
import * as s from './state.js';
import {drawWingman} from './drawing/wingman.js';
import {mask,shape} from './drawing/ronin.js';

export const tiers=['AI Contract','AI Fusion','True Fusion'];
export const lore=[
  'A contract grants the pilot a small share of the AI’s superintelligence.',
  'Implants let humans interface with superintelligence through thought.',
  'Human and superintelligence are 100% integrated, working as one.'
];
export const effects=[
  ['Saturation • heavy broadsides and rockets','Fast Attack • broadsides, speed and mines','Autonomous Ghost • broadsides and turret pods'],
  ['Capacitor wings','Twin piercing plasma arrays','Reactor core • piercing beams and plasma'],
  ['Armoured ram • drive through enemy hulls','Winch ram • reel in three enemies','Siege ram • five cables and impact shockwaves'],
  ['Phase blades','Mirrored crossfire and phasing','Phase echoes draw fire and crossfire'],
  ['Stock gun • build escorts and hunters from zero','Stock gun • build up to 24 auto-Hunt drones','Pilot Glitch • carrier launches missiles and bombers']
];
const colors=['#ff9740','#48e6ff','#8fffc4','#ff69be','#ba88ff'];
const clamp=u=>Math.max(0,Math.min(1,u));
export const seconds=n=>8+4*n;
export function launch(k,n){
  // In Commander tier three the pilot collision body follows Glitch. The station is scenery only.
  k.ultimate={n,age:0,x:s.player.x,y:s.player.y,bombers:[],volley:0};
  if(k.id===0)startBattery(k,k.ultimate,s.player);
  if(k.id===4&&n===3){
    const p=s.player,g=s.goldStar;
    k.ultimate.hull={health:p.health,maxHealth:p.maxHealth,shieldHP:p.shieldHP,shieldOn:p.shieldOn};
    Object.assign(p,{health:g.health,maxHealth:g.maxHealth,shieldHP:0,shieldOn:false});
  }
}
export function recoverPilot(k){
  if(!k?.ultimate)return;
  const {hull}=k.ultimate;
  if(hull){
    const p=s.player,g=s.goldStar;
    g.health=Math.max(0,Math.min(p.health,g.maxHealth));
    if(!g.health){g.alive=false;g.respawnTimer=0;}
    Object.assign(p,hull);
  }
  delete k.ultimate;
}
function round(o,a,v,damage,opts={}){
  s.pushBullet({x:o.x,y:o.y,dx:v*Math.cos(a),dy:v*Math.sin(a),size:5,
    owner:'player',damage,color:colors[s.run.kit.id],...opts});
}
export function barrage(k,a,vector){
  const u=k.ultimate,n=u.n,id=k.id,p=s.player;
  if(id===0)return saturation(u,a,vector);
  if(id===4)return 0; // The pilot keeps the regular gun in every carrier form.
  const volley=(count,spacing,v,d,opts,fan=.024)=>{
    for(let i=0;i<count;i++){
      const j=i-(count-1)/2;
      round({x:p.x-j*spacing*Math.sin(a),y:p.y+j*spacing*Math.cos(a)},a+j*fan,v,d,opts);
    }
  };
  const rocket={missile:true,size:9,homing:n>1,homingStrength:.105,color:'#ffcc65'};
  const beat=u.volley++;
  if(id===1){
    const emitter=n===2?'plasmaGun':'ionLaser';
    const distance=vector?.distance??(vector?Math.hypot(vector.x,vector.y):0);
    if(n===2||distance<=reach.ionLaser)volley(n===2?4:2,15,18,13,{beam:true,pierces:3,size:9,emitter});
    if(n===3&&beat%4===0)volley(3,18,12,30,{plasma:true,aoeRadius:90,homing:true,size:14,emitter:'plasmaGun'},.24);
    return n===3?3:6;
  }
  if(id===2){
    volley(n===2?4:2,18,13,24,{...rocket,plasma:true,aoeRadius:54});
    return 11;
  }
  volley(3,9,19,8,{homing:true,homingStrength:.11},.18);
  if(n>1)for(const d of u.echoes||[])round(d,a,17,9,{homing:true});
  return 5;
}
const angle=(o,e)=>Math.atan2(e.y-o.y,e.x-o.x);
export function step(k,p,enemy,pulse){
  const u=k.ultimate,t=++u.age;
  if(k.id===3){
    u.echoes=[-1,1].map(side=>({
      x:Math.max(18,Math.min(s.canvas.width-18,p.x+side*88*Math.cos(t*.042))),
      y:Math.max(18,Math.min(s.canvas.height-18,p.y+side*75*Math.sin(t*.042))),size:p.size
    }));
    if(t%(u.n===1?100:65)===1)k.phase=s.frameCount+14;
  }
  if(k.id===2){
    if(t%45===1){
      p.shieldHealth=Math.min(p.maxShieldHealth,p.shieldHealth+5*u.n);
      p.shieldActive=true;
    }
    siegeRam(k,p,u,pulse);
  }
  if(k.id===4&&u.n===3)carrierPass(u,p,enemy,t);
}

// Only Glitch occupies the combat plane. The carrier banks around the arena
// on a separate orbit and launches from the two visible shoulder tubes.
function carrierPass(u,p,enemy,t){
  const {width:w,height:h}=s.canvas;
  const a=Math.max(0,t-42)*Math.PI/210,f=clamp((t-15)/30);
  if(t<=15){u.x=p.x;u.y=p.y;}
  const rx=Math.max(w*.14,w*.5-120),ry=Math.max(h*.12,h*.5-129);
  u.x+=(w*.5+rx*Math.sin(a)-u.x)*f*.14;
  u.y+=(h*.52+ry*Math.cos(a)-u.y)*f*.14;
  u.bank=.35*Math.cos(a)*f;
  u.zoom=1+clamp(t/22)*(.51+.17*Math.cos(a));
  if(t<42)return;
  const phase=(t-42)%48;
  if(enemy&&(phase===0||phase===8)){
    const side=phase?1:-1,dx=Math.cos(u.bank),dy=Math.sin(u.bank);
    const tube={x:u.x+u.zoom*(side*29*dx+23*dy),y:u.y+u.zoom*(side*29*dy-23*dx)};
    round(tube,angle(tube,enemy),12,38,{carrierShot:true,lock:enemy,age:0,missile:true,
      homing:true,homingStrength:.18,plasma:true,aoeRadius:82,size:12});
    u.flare={side,t};
  }
  if(enemy&&t%32===10)u.bombers.push({x:u.x,y:u.y,age:0});
  u.bombers=u.bombers.filter(b=>{
    b.age++;
    if(enemy&&b.age<55){
      const dir=angle(b,enemy);
      b.x+=Math.cos(dir)*9;b.y+=Math.sin(dir)*9;
      if(b.age%15===0)round(b,dir,12,29,{missile:true,drone:true,homing:true,plasma:true,aoeRadius:74,size:11});
    }else b.y-=10;
    return b.age<85&&b.y>-20;
  });
}

function drawBattery(c,u){
  for(const q of u.pods){
    c.save();c.translate(q.x,q.y);c.rotate(q.heading);
    const tint=q.glitch?'#69f3ff':'#ffba51';
    shape(c,'#101629',-12,-6,-3,-12,8,-7,8,7,-3,12,-12,6);
    c.fillStyle=tint;c.fillRect(-9,-5,4,10);
    c.fillStyle='#d6e7fe';
    if(q.gun>=6){
      for(const y of [-5,2])c.fillRect(-1,y,13,4);
    }else c.fillRect(0,-2,q.gun===5?19:13,4);
    c.fillStyle='#617d99';c.beginPath();c.arc(0,0,5,0,7);c.fill();
    c.restore();
  }
  const g=u.ghost;
  if(g){
    const angle=g.lock?Math.atan2(g.lock.y-g.y,g.lock.x-g.x)+Math.PI/2:0;
    drawWingman(c,0,g.ranks,g.x,g.y,1.05,u.age,angle);
  }
}

function station(c,id,t,r){
  const col=colors[id];
  c.save();c.rotate(t*.006);
  for(let i=0;i<12;i++){
    c.rotate(Math.PI/6);
    for(const [width,color] of [[19,'#101730'],[15,'#7587ad'],[11,'#202d4c'],[3,col]]){
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,.02,.49);c.stroke();
    }
    if(i%3===0){c.fillStyle='#455577';c.fillRect(0,-4,r,8);c.fillStyle=col;c.fillRect(0,-1,r,2);}
    c.fillStyle='#ebf6ff';c.fillRect(r-5,-2,10,4);
    if(id===0||id===4){c.fillStyle=col;c.fillRect(r+7,4,9,3);}
  }
  c.restore();
  shape(c,'#101733',0,-29,23,8,0,24,-23,8);
  shape(c,col,0,-20,12,7,0,14,-12,7);
}
export function hardware(c,id,n,t,u){
  const col=colors[id],open=extendBattery(u);
  if(id===0){
    drawGunship(c,n,t,open,u,s.run.crossfire);
    if(!u&&n===3)drawWingman(c,0,[2,3,3,3,3],-83,-55,.70,t,-.3);
    return;
  }
  if(id!==4){chassis(c,id,n,t,open);if(id===2)ramProw(c,n,t,u);return;}
  if(n===3){
    if(!u)station(c,id,t,51);
    const f=u?clamp((u.age-20)/23):1;
    c.save();c.translate(0,u?0:9);
    const scale=u?1+.8*Math.sin(Math.PI*clamp(u.age/43)):1;
    c.scale(scale,scale);
    for(const side of [-1,1])shape(c,col,side*9,0,side*28,-12,side*20,18,side*6,24);
    c.shadowBlur=12;c.shadowColor=col;mask(c,0,0,30+13*f,true);c.restore();return;
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const w=12+open*(n===2?64:38),y=n===2?34:0;
    shape(c,'#080f24',0,-36,w,y-11,w-4,y+19,5,12);
    shape(c,'#45557a',1,-31,w-4,y-8,w-7,y+13,5,6);
    shape(c,col,6,-26,w-6,y-6,w-9,y,6,-18);
    for(const [x,h] of [[w,y],[w*.59,20]]){
      c.save();c.translate(x,h);
      shape(c,'#18233b',-9,-12,0,-22,9,-12,9,16,0,22,-9,16);
      c.fillStyle=col;
      for(let j=0;j<4;j++)c.fillRect(-6,j*6-10,12,3);
      shape(c,'#afffff',-4,16,4,16,0,24+3*Math.sin(t));
      c.restore();
    }
    c.restore();
  }
}
export function core(c,id,n,t){
  c.save();c.shadowBlur=14+5*Math.sin(t*.17);c.shadowColor=colors[id];
  mask(c,0,n===2?-34:0,32,true);c.restore();
}
export function foreground(c,k){
  const u=k?.ultimate;if(!u)return;
  c.save();
  if(k.id===0)drawBattery(c,u);
  if(k.id===2)drawLines(c,u,s.player);
  for(const d of u.echoes||[]){
    c.globalAlpha=.46;c.save();c.translate(d.x,d.y);c.rotate(s.player.rotation+Math.PI/2);
    chassis(c,3,u.n,u.age,1);c.restore();
  }
  if(k.id===4&&u.n===3){
    for(const b of u.bombers){
      c.globalAlpha=1;c.save();c.translate(b.x,b.y);
      shape(c,'#ffbf54',0,-13,16,7,4,5,0,10,-4,5,-16,7);
      c.fillStyle='#372158';c.fillRect(-3,-6,6,11);c.restore();
    }
    const f=clamp(u.age/22);
    c.translate(u.x,u.y);c.rotate(u.bank||0);c.scale(u.zoom||1,u.zoom||1);
    const clear=clamp((Math.hypot(u.x-s.player.x,u.y-s.player.y)-70)/90);
    c.globalAlpha=.88-(.68-.4*clear)*clamp((u.age-22)/20);
    station(c,k.id,u.age,22+f*36);
    // The carrier's keel, engine trails and launch tubes ride inside its ring.
    shape(c,'#100c26',0,-46,17,-20,26,13,13,32,-13,32,-26,13,-17,-20);
    shape(c,'#7354ae',0,-40,14,-16,21,13,0,22,-21,13,-14,-16);
    shape(c,'#ece1ff',0,-40,-1,-17,-13,-11);
    shape(c,'#15152c',0,-27,8,-12,6,17,0,24,-6,17,-8,-12);
    shape(c,'#ffcb64',0,-21,5,-10,0,-4,-5,-10);
    for(const side of [-1,1]){
      const x=side*29;
      shape(c,'#81eaff',x-6,23,x+6,23,x,44+3*Math.sin(u.age*.3));
      c.fillStyle='#11152d';c.fillRect(x-9,-26,18,53);
      c.fillStyle='#8a6ecc';c.fillRect(x-7,-23,14,45);
      c.fillStyle='#282149';c.fillRect(x-6,-22,12,41);
      c.fillStyle='#dfbaff';
      for(let i=0;i<5;i++)c.fillRect(x-5,-18+8*i,10,4);
      if(side===u.flare?.side&&u.age-u.flare.t<6)
        shape(c,'#fff3a7',x-7,-23,x,-46+3*(u.age-u.flare.t),x+7,-23);
    }
  }
  c.restore();
}

// Each chassis grows its own silhouette as the contract progresses.
function chassis(c,id,n,t,open){
  const glow=colors[id],ink='#091326',steel='#627691',light='#dcf4ff';
  const poly=(color,...points)=>shape(c,color,...points);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    poly(ink,0,-37,19,-7,16,29,0,20);
    poly(steel,0,-30,15,-6,12,23,0,15);
    poly(glow,5,20,14,21,10,34+4*Math.sin(t*.4));
    c.translate(9*open,0);
    if(id===1){
      for(let j=0;j<n;j++){
        c.strokeStyle=j===0?light:glow;c.lineWidth=3;c.beginPath();
        c.ellipse(10,0,10+j*8,28+j*5,Math.sin(t*.08)*.32,0,Math.PI*2);c.stroke();
      }
      poly(glow,12,-46,19,-9,12,13,6,-9);
    }else if(id===2){
      for(let j=n-1;j>=0;j--){
        c.save();c.translate(13*j,6*j);
        poly(ink,-4,-35,23,-14,19,26,-5,30);
        poly(steel,0,-29,19,-11,15,21,0,24);
        poly(glow,0,-26,18,-10,18,-3,0,-19);c.restore();
      }
      if(n===3)poly(light,-10,-55,43,-14,37,-8,-10,-37);
    }else{
      for(let j=0;j<n;j++){
        const x=28+12*j;
        poly(ink,0,9,x,-31+13*j,x-13,27,0,16);
        poly(glow,3,9,x-3,-24+13*j,x-16,17,0,15);
      }
    }
    c.restore();
  }
  core(c,id,n,t);
}
