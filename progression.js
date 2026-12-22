import * as s from './state.js';
import {sfx} from './sound.js';

// A build is a single workshop loadout. Switching never consumes ranks.
export const builds=[
  {name:'Attack',color:'#ff8452',parts:'Gun power, Rapid fire, Mega cannon, Rear guns',
    effect:n=>'Twin wing shots every '+[0,8,7,6,5,4][n]+' volleys.'},
  {name:'Defence',color:'#54ecff',parts:'Hull plating, Armour, Shield battery, Dash and ram',
    effect:n=>'Block one bullet every '+[0,10,8,7,6,5][n]+'s.'},
  {name:'Support',color:'#e3a0ff',parts:'Any Mask AI upgrade',
    effect:n=>'Heal Glitch '+n+' HP/s in link. Range +'+12*n+'px.'}
];
export function spec(id=s.run.build){
  if(!builds[id])return null;
  const r=s.run,p=s.player,g=s.goldStar;
  const ranks=[r.gun+r.rapid+p.megaCannonLevel+r.rear,
    r.hull+r.plates+r.shield+p.ramLevel,
    r.slow+r.heal+r.escorts+r.fusion+s.goldStarAura.level+g.redPunchLevel+g.railGunLevel+
    g.blueCannonLevel-1+p.reflectorLevel][id];
  const tier=r.marksBuilt[id],next=[[1,1],[2,2],[3,4],[4,6],[8,9]][tier];
  const ready=!!next&&r.cleared>=next[0]&&ranks>=next[1];
  const preview=tier+(ready||!tier?1:0);
  const goal=next?(r.cleared>=next[0]?'Stage '+next[0]+' cleared':'Clear stage '+next[0])+
    '   •   '+ranks+'/'+next[1]+' matching '+(next[1]===1?'rank':'ranks'):'Fully upgraded';
  return {...builds[id],id,tier,ranks,next,ready,preview,goal};
}
export function loadout(){
  const a=spec();
  return a?a.name.toUpperCase()+' MK '+a.tier:'STOCK';
}
export const boosts=[
  {name:'RAPID',detail:'Faster fire',color:'#ff8052'},
  {name:'STASIS',detail:'Slower enemy shots',color:'#bf97ff'},
  {name:'WARD',detail:'Blocks 3 shots',color:'#44ffde'}
];
export const goals=[6,15,27,42];
export function startFlight(){
  Object.assign(s.run,{haul:0,marks:0,dropCount:0,boosts:[],boostUntil:0,pickupUntil:0,volleys:0,blockAt:0,pulse:null,ward:0,flashAt:0});
}
export function dropBoost(e,x,y){
  const r=s.run;
  if(!r.chapter||e.fromBoss||e.woven||e.sawDrone||e.servo)return;
  const count=r.dropCount=(r.dropCount||0)+1;
  if(count%5!==3)return;
  const id=(Math.floor(count/5)+s.wave)%3;
  s.pushPowerUp({x:x+(x>s.canvas.width/2?-30:30),y:Math.max(26,y),boost:id,
    type:'combat',size:26,lifetime:540,active:true});
}
export function active(id){return (s.run.boosts?.[id]||0)>s.frameCount;}
export function collectBoost(id){
  const r=s.run,b=boosts[id],duration=6+(r.sector||0);
  r.boosts??=[];r.boosts[id]=s.frameCount+duration*60;
  if(id===2)r.ward=3;
  r.flashAt=s.frameCount+30;r.flashColor=b.color;
  r.boostText=b.name+'  /  '+b.detail+'  •  '+duration+'s';
  r.boostUntil=s.frameCount+100;
  sfx('overdrive');
}
export function bank(value){
  const r=s.run;
  r.cash+=value;
  if(!r.chapter||r.haul==null)return;
  r.haul+=value;
  const before=r.marks;
  while(r.haul>=goals[r.marks])r.marks++;
  if(before===r.marks)return;
  const bonus=3*(r.marks-before);
  r.cash+=bonus;
  const {x,y}=s.player;
  r.pulse={x,y,at:s.frameCount};
  s.filterLightning(l=>l.wait>0||Math.hypot(l.x-x,l.y-y)>145);
  r.pickup='PULSE '+r.marks+'/4   •   +'+bonus+' BONUS SALVAGE';
  r.pickupUntil=s.frameCount+105;
  sfx('clear');
}
export function intercept(){
  const r=s.run;
  if(active(2)&&r.ward>0){
    if(!--r.ward)r.boosts[2]=0;
  }else{
    if(r.build!==1||s.frameCount<r.blockAt)return false;
    r.blockAt=s.frameCount+60*[0,10,8,7,6,5][spec().tier];
  }
  r.flashAt=s.frameCount+18;r.flashColor='#70ffed';sfx('switch');return true;
}
