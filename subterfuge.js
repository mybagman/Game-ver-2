import * as s from './state.js';
import {sfx} from './sound.js';

const groups=()=>[s.enemies,s.diamonds,s.tanks,s.walkers,s.mechs,s.dropships];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const bossTypes=new Set(['boss','mini-boss','mother-core','diamond','molten-diamond','heirloom','operator']);
function boss(e){
  const pair=s.run.pair;
  return e.boss||e.isBoss||e.ace||e.goody||e.flagship||e.operator||e.lam||e.leader||e.coreShip||
    e===pair?.pilot||e===pair?.ai||bossTypes.has(e.type)||s.diamonds.includes(e);
}
export function attached(){
  const {run:r,goldStar:g,player:p}=s;
  return r.kit?.id===3&&r.kit.docked&&r.guard&&g.alive&&g.health>0&&!g.voltronMerged&&
    !p.voltronMode&&!(r.empUntil>s.frameCount);
}
export const cyberRadius=235;
export const bombTicks=26;
export const jamTime=n=>60+30*n;
export const retaliationTime=n=>90+30*n;
export const salvo=n=>2+2*n;
export const spoofTime=n=>45+30*n;
export const sight=n=>440-60*n;
export function upgradeText(i,n){
  return [
    'Return: stun normal foes within '+cyberRadius+' px for '+jamTime(n)/60+'s.',
    'Switch: +'+15*n+'% fire rate and damage for '+retaliationTime(n)/60+'s.',
    'Return or Switch: fire '+salvo(n)+' bombs. Glitch fires '+20*n+'% faster when deployed.',
    'Docked: a fake ship draws fire for '+spoofTime(n)/60+'s every 6s.',
    'Docked: foes see you at '+sight(n)+' px and aim worse. Bosses ignore it.'
  ][i];
}
export function jammed(e){return s.frameCount<e.jammedUntil;}
function camo(e){
  const n=s.run.kit?.wingman?.ranks[4];
  return n&&attached()&&s.aimTarget()===s.player&&!boss(e)?n:0;
}
export function lost(e){
  const n=camo(e);
  return !!n&&dist(e,s.player)>sight(n);
}
// Give each gun a stale, offset aim point for a short time. Collision checks
// always use the real ship, and boss targeting never uses this offset.
export function lockTarget(e){
  const n=camo(e);
  if(!n)return s.aimTarget();
  if(dist(e,s.player)>sight(n)){
    return {x:s.canvas.width*.5,y:s.canvas.height*.5};
  }
  if(!e.fix||e.fix.until<=s.frameCount){
    const a=Math.atan2(s.player.y-e.y,s.player.x-e.x)+Math.PI/2;
    const offset=(Math.random()-.5)*n*36;
    e.fix={x:s.player.x+Math.cos(a)*offset,y:s.player.y+Math.sin(a)*offset,until:s.frameCount+8*n};
  }
  return e.fix;
}
function targets(o,r,hit){
  for(const list of groups())for(const e of list){
    if(!(e.health>0)||e.flyby||e.entry||e.shift||e.releasing)continue;
    if(dist(e,o)<=r+(e.size||e.width||24)/2)hit(e);
  }
}
function blast(k,o,r,color){
  k.effects.push({x:o.x,y:o.y,r,color,t:s.frameCount});
}
export function finishDecoy(k,w,swap){
  const {player:p,goldStar:g,frameCount:t}=s;
  const [cyber,flag,weapons]=w.ranks;
  const site={x:g.x,y:g.y};
  if(swap){
    blast(k,p,57,'#d899ff');
    p.x=g.x;p.y=g.y;p.vx=p.vy=s.run.glideX=s.run.glideY=0;
    k.phase=Math.max(k.phase||0,t+15);
    k.docked=true;
    if(flag)k.retaliateUntil=t+retaliationTime(flag);
    blast(k,p,75,'#a4ffff');
  }else if(cyber){
    blast(k,site,cyberRadius,'#7bfff8');
    targets(site,cyberRadius,e=>{
      if(!boss(e)){
        e.jammedUntil=t+jamTime(cyber);
        if(e.woven){e.lock=e.healing=null;e.screen=0;}
        if(e.drone){e.panels=[];e.links=[];e.lock=null;}
        if(e.type==='reflector'){e.shieldActive=false;e.ward=null;}
      }
      s.damageEnemy(e,4+2*cyber,'energy',{glitchShot:true});
    });
  }
  if(weapons){
    const count=salvo(weapons);
    k.bombs=Array.from({length:count},(_,i)=>{
      const a=p.rotation+i*Math.PI*2/count;
      return {...site,dx:7*Math.cos(a),dy:7*Math.sin(a),end:t+bombTicks};
    });
    sfx('launch');
  }
}
export function deceptionTick(k,t){
  const rank=k.wingman?.ranks[3];
  if(!attached()||!rank)k.spoof=null;
  else if(t>=(k.spoofAt||0)&&!s.enteringBattle()){
    const p=s.player;
    k.spoof={x:p.x,y:p.y,rotation:p.rotation,size:p.size,end:t+spoofTime(rank),
      dx:p.x>s.canvas.width/2?-1:1};
    k.spoofAt=t+360;
  }
  if(k.spoof?.end>t){
    const d=k.spoof;
    d.x=Math.max(18,Math.min(s.canvas.width-18,d.x+2.4*d.dx));
    d.y=Math.max(18,d.y-.85);
  }else k.spoof=null;
  if(k.bombs?.length)k.bombs=k.bombs.filter(b=>{
    b.x+=b.dx;b.y+=b.dy;
    let hit=false;
    targets(b,5,()=>{hit=true;});
    if(!hit&&t<b.end)return true;
    blast(k,b,56,'#ffb756');
    targets(b,56,e=>s.damageEnemy(e,12,'ballistic',{glitchShot:true}));
    sfx('blast');return false;
  });
}
export function drawDeception(c,k,t){
  for(const b of k.bombs||[]){
    c.strokeStyle='#fa62ce';c.lineWidth=3;c.beginPath();c.moveTo(b.x-2*b.dx,b.y-2*b.dy);c.lineTo(b.x,b.y);c.stroke();
    c.fillStyle='#fff299';c.fillRect(b.x-3,b.y-3,6,6);
  }
  for(const list of groups())for(const e of list)if(jammed(e)){
    c.strokeStyle='#6fffff';c.lineWidth=2;c.beginPath();
    c.arc(e.x,e.y,(e.size||24)/2+5,t*.09,t*.09+4.6);c.stroke();
    c.fillStyle='#bffeff';c.fillRect(e.x-4,e.y-5,3,10);c.fillRect(e.x+2,e.y-5,3,10);
  }
}
