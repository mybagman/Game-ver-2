import {saturation,startBattery} from './ordnance.js';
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
  ['Saturation • slow, unlimited siege and rockets','Fast Attack • speed and seeker mines','Autonomous Ghost • Glitch flanks and deploys turrets'],
  ['Capacitor wings','Twin piercing plasma arrays','Reactor core • piercing beams and plasma'],
  ['Armoured sponsons','Fortress guns and shield pulses','Siege ram • impact shockwaves and armour'],
  ['Phase blades','Mirrored crossfire and phasing','Phase echoes draw fire and crossfire'],
  ['Slow carrier, quad rockets and escorts','24 auto-Hunt drones, quad seekers and four guns','Pilot Glitch with escorts and bomber support']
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
export function barrage(k,a){
  const u=k.ultimate,n=u.n,id=k.id,p=s.player;
  const volley=(count,spacing,v,d,opts,fan=.024)=>{
    for(let i=0;i<count;i++){
      const j=i-(count-1)/2;
      round({x:p.x-j*spacing*Math.sin(a),y:p.y+j*spacing*Math.cos(a)},a+j*fan,v,d,opts);
    }
  };
  const rocket={missile:true,size:9,homing:n>1,homingStrength:.105,color:'#ffcc65'};
  const gun={color:'#fff1bc',size:4};
  if(id===0)return saturation(u,a,volley);
  const beat=u.volley++;
  if(id===4){
    if(n===1||beat%3===0)volley(n===3?2:4,n===1?19:12,14,10,rocket,.08);
    if(n>1)volley(n===2?4:1,21,20,5,gun);
    return n===1?8:4;
  }
  if(id===1){
    volley(n===2?4:2,15,18,13,{beam:true,pierces:3,size:9,emitter:'ionLaser'});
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
    if(u.n===3&&enemy&&Math.hypot(p.x-enemy.x,p.y-enemy.y)<86+(enemy.size||0)/2&&t>=(u.impact||0)){
      pulse(p,145,colors[2]);s.damageEnemy(enemy,92,'kinetic');u.impact=t+18;
    }
  }
  if(k.id!==4)return;
  if(u.n!==3)return;
  const f=clamp((t-16)/32);
  if(t<16){u.x=p.x;u.y=p.y;}
  u.x+=(s.canvas.width*.5-u.x)*f*.12;
  u.y+=(s.canvas.height*.81-u.y)*f*.12;
  if(t<42)return;
  if(k.id===4){
    if(enemy&&t%32===10)u.bombers.push({x:u.x,y:u.y,age:0});
    u.bombers=u.bombers.filter(b=>{
      b.age++;
      if(enemy&&b.age<55){
        const a=angle(b,enemy);
        b.x+=Math.cos(a)*9;b.y+=Math.sin(a)*9;
        if(b.age%15===0)round(b,a,12,29,{missile:true,drone:true,homing:true,plasma:true,aoeRadius:74,size:11});
      }else b.y-=10;
      return b.age<85&&b.y>-20;
    });
  }
}

function batteryHull(c,n,t,open){
  const ink='#080e1e',steel='#617891',silver='#dce8f2',amber='#ffbb46';
  const panel=(color,...v)=>shape(c,color,...v);
  const bar=(color,...v)=>{c.fillStyle=color;c.fillRect(...v);};
  const disc=(color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    panel(ink,0,-43,15,-21,30,-14,39,23,11,30,0,24);
    panel(steel,0,-37,13,-16,24,-11,31,19,0,21);
    panel('#9e382a',0,-28,11,-8,9,20,0,15);
    panel(amber,3,23,12,22,8,34+3*Math.sin(t*.53));
    c.translate(open*(n===3?9:5),0);
    if(n===2){
      // Swept launch rails and twin high-output drives.
      panel(ink,4,-20,32,0,51,34,9,21);
      panel('#ca4b2b',8,-12,30,3,45,29,9,13);
      bar(ink,18,9,15,21);bar(steel,20,12,11,15);
      panel('#48d8ff',19,28,32,28,26,47+5*Math.sin(t*.52));
      panel('#f5ffff',22,28,29,28,26,40);
    }
    if(n===3){
      panel(ink,0,-18,44,-26,51,11,38,27,0,19);
      panel(steel,3,-16,40,-22,47,10,35,22,2,15);
      bar(ink,35,-17,7,31);
      for(let i=0;i<4;i++)bar(amber,36,i*7-15,5,4);
      bar(silver,12,-42,2,34);bar(ink,10,-33,6,15);
      disc(t%30<15?'#ff5837':silver,13,-42,3);
      c.strokeStyle='#58edff';c.lineWidth=1.5;
      c.beginPath();c.arc(13,-42,5+(t%30)*.4,-1.35,.22);c.stroke();
    }
    // Twin barrels on each side. Contract rotates the mounts aft.
    c.save();c.translate(26,n===1?6:-6);c.rotate(n===1?open*Math.PI:0);
    for(const x of [-4,4]){
      const y=-35+(t%9<3?4:0);
      bar(ink,x-3.5,y,7,36);bar(silver,x-1.7,y+2,3.4,27);
      bar(amber,x-3,y+3,6,3);
    }
    bar(ink,-10,-12,20,23);bar(steel,-8,-9,16,13);
    for(let i=0;i<3;i++)bar('#233451',-6,-7+i*4,12,2);
    c.restore();
    if(n<3){
      disc(ink,11,4,12);disc('#a25227',11,4,10);
      for(let j=0;j<8;j++){
        const a=t*.065+j*Math.PI/4;disc(amber,11+7*Math.cos(a),4+7*Math.sin(a),1.8);
      }
      disc(silver,11,4,3);
      c.save();c.translate(n===1?28:38,n===1?-20:2);
      bar(ink,-7,-10,14,22);
      for(const x of [-3,3]){
        bar(silver,x-2,-7,4,14);panel('#ff6334',x-2,-7,x,-13,x+2,-7);
      }
      c.restore();
    }
    c.restore();
  }
  if(n===3){
    panel(ink,0,-27,15,-2,11,18,-11,18,-15,-2);
    panel('#7bdcff',0,-21,10,-3,0,2,-10,-3);
    for(let j=0;j<3;j++)bar(amber,-7,6+j*4,14,2);
  }else mask(c,0,n===1?-28:0,29,true);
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
  const col=colors[id],open=u?1-Math.pow(1-clamp(u.age/28),3):1;
  if(id===0){
    batteryHull(c,n,t,open);
    if(!u&&n===3)drawWingman(c,0,[2,3,3,3,3],-48,-35,.77,t,-.3);
    return;
  }
  if(id!==4){chassis(c,id,n,t,open);return;}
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
      if(n===2)c.fillRect(-2,-33,4,18);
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
    c.translate(u.x,u.y);c.scale(1+f*.68,1+f*.68);
    c.globalAlpha=.88-.46*clamp((u.age-22)/20);
    station(c,k.id,u.age,22+f*36);
    // Keep the original pod bays visible inside the orbital ring.
    for(const side of [-1,1]){
      c.fillStyle='#282149';c.fillRect(side*29-8,-24,16,48);
      c.fillStyle='#dfbaff';
      for(let i=0;i<5;i++)c.fillRect(side*29-5,-18+8*i,10,4);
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
