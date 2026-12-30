import {crusher} from './graveyard.js';
import {pinTurn,initFortress} from './lunar.js';
import {brockTurn,spectaclesTurn} from './chameleon.js';
import {kingTurn,sidestep} from './king.js';
import * as s from './state.js';
import {sfx,dialogue} from './sound.js';

const tau=2*Math.PI;
const bearing=(o,p)=>Math.atan2(p.y-o.y,p.x-o.x);
const point=(o,a,d)=>({x:o.x+d*Math.cos(a),y:o.y+d*Math.sin(a)});
const limit=(v,n)=>Math.max(44,Math.min(n-44,v));

// The call signs belong to the minds inside the heirlooms.
const names=['Pawn','Glasses','Pin','Claw','Moor','Helios','Replay','Echo',
  'Undertow','Chorus','Regent','Sundrop','Tempest','Noon','Briar','Pitch',
  'Cadence','Vector','Latch','Verdict','Rally','Gemini','Quill','Lullaby',
  'Wick','Piper','Plummet','Fossil','Haven','Sentry','Vigil','Cinder','Threshold','Coda'];
const moves=['Royal advance','Magnifier','Denial','Crusher','Deep anchor',
  'Sunbreaker','Tape loop','Prism split','Riptide','Harmonics','Broadside','Flare rain',
  'Storm eye','Shadow sweep','Thorn bloom','Resonance','Drum roll','Parallel lines',
  'Deadbolt','Final seal','Recall','Double helix','Ink stroke','Cradle song','Blackout',
  'Refrain','Fault drop','Fang rush','Nest guard','Crossfire','Rosary','Backdraft',
  'Closing doors','Last refrain'];

export function deployPair(pilot){
  const page=pilot.page,id=page.id;
  const hp=Math.round((id===2?190:240+id*24)*(s.run.hard?1.15:1));
  const ai={type:'heirloom',size:54,health:hp,maxHealth:hp,fromBoss:true,
    x:s.canvas.width*(pilot.x<s.canvas.width*.5?.78:.22),y:s.canvas.height*.42,
    pilot:names[id],bond:page.item,awakened:false,guard:0};
  if(id===0)ai.mirror={charge:72,max:72,active:true,linked:false,echo:0};
  s.pushEnemy(ai);
  s.run.pair={ai,pilot,page,move:moves[id],clock:0,beat:0,round:0,solo:null,cast:null};
  if(id===3){
    ai.health=ai.maxHealth=Math.round(hp*1.35);
    ai.parryChance=.22;
    pilot.plateCaps=[85,110,135];pilot.plates=[...pilot.plateCaps];pilot.size=92;
    if(s.run.yard)s.run.yard.scrap=[];
  }
  if(id===2)initFortress(s.run.pair);
}

function tell(text,frames){
  s.run.notice=text;s.run.until=s.frameCount+frames;
}

// Coordinates are locked before a volley. A moving target can outrun the trap.
// Shots use the normal hostile projectile path, including Glitch's slow field.
function fire(pair,o,k){
  const {page,cast}=pair,{mark:m}=cast,id=page.id;
  const w=s.canvas.width,h=s.canvas.height;
  const a=bearing(o,m),dir=pair.round%2?1:-1;
  const speed=pair.solo?1.15:1;
  function shot(from,angle,v=4,wait=0){
    s.pushLightning({x:from.x,y:from.y,dx:v*speed*Math.cos(angle),dy:v*speed*Math.sin(angle),
      size:9,damage:pair.student?6:pair.solo?13:10,bondColor:page.color,wait:pair.student?wait+18:wait});
  }
  function fan(from,n,gap=.24,v=4,angle=bearing(from,m),wait=0){
    for(let j=0;j<n;j++)shot(from,angle+(j-(n-1)/2)*gap,v,wait);
  }
  function wheel(from,n,angle,v=3,wait=0){fan(from,n,tau/n,v,angle,wait);}
  const flank=(side,d)=>point(o,a+side*Math.PI/2,d);
  const side=k%2?1:-1;
  switch(id){
    case 1: shot(o,a+(k-2)*.062,5+k*.85);break;
    case 2: for(const d of [-1,1])shot(flank(d,65),a+d*(k-2)*.18,4);break;
    case 3: if(!k)for(let i=-1;i<=1;i++)shot(flank(i,60),a,4,Math.abs(i)*16);break;
    case 4: if(!k)for(let i=1;i<=6;i++)shot(point(o,a,22*i),a,4.1,7*i);break;
    case 5: if(k===0||k===4)fan(o,7,.16,k?6:3.2);break;
    case 6: if(k%2===0)fan(cast.origin,3,.32,3+k,cast.angle);break;
    case 7: if(k===0)for(const e of [o,...(pair.pilot.health>0?pair.pilot.echoes||[]:[])]){
      fan(e,3,.34,3.7);
    }else if(k===4)wheel(o,6,a);break;
    case 8: for(const d of [-1,1])shot(o,a+d*(.24+k*.21),4.8-k*.45);break;
    case 9: if(k%2===0)wheel(o,5,a+.18*k,2.8+k*.35);break;
    case 10: if(k<3)for(let i=-2;i<=2;i++)shot(flank(i,30),a+(k-1)*.18,4.2);break;
    case 11: for(const d of [-1,1])shot({x:m.x+d*(32+44*k),y:3},Math.PI/2,5.5);break;
    case 12: if(k<3)for(const d of [-1,1])fan(flank(d,42),2,.34,5,a+d*.19*k);break;
    case 13: fan(o,2,.14,4.8,a+dir*(k-2)*.39);break;
    case 14: if(!k)for(let j=0;j<5;j++)fan(point(m,tau*j/5,136),3,.3,3,tau*j/5+Math.PI,18);break;
    case 15: for(const d of [-1,1])shot(flank(d,25),a+d*.17*Math.sin(k*1.5),5);break;
    case 16: fan(o,k===4?7:2,.21,4+k*.5);break;
    case 17: if(k===1||k===4)for(let j=-3;j<=3;j++)shot(flank(j,34),a,3.4+k*.6);break;
    case 18: for(let j=0;j<3;j++)shot(o,a+j*tau/3+k*.29*dir,4);break;
    case 19: if(!k)for(let j=0;j<12;j++){
      const b=tau*j/12;shot(point(m,b,142),b+Math.PI+.27,4,18);
    }break;
    case 20: fan({x:side>0?2:w-2,y:h*(.17+k*.16)},2,.2,5);break;
    case 21: for(const d of [-1,1])shot(flank(d*side,55),a+d*side*.14,3.3+.6*k);break;
    case 22: fan(point(cast.origin,cast.angle,28*k),3,.19,5,cast.angle+dir*(k-2)*.14);break;
    case 23: if(k%2===0)wheel(o,6,a+k*.32,2.4+k*.45,12);break;
    case 24: if(k<4)fan(o,3,.27,5,a+.12*side,26-k*8);break;
    case 25: for(const d of [-1,1])shot(o,a+d*(.12+.18*k),3+k*.7,8);break;
    case 26: for(const d of [-1,1])shot({x:m.x+d*(122-k*23),y:2},Math.PI/2,4+k*.6);break;
    case 27: fan(flank(side,72),3,.13,6.2);break;
    case 28: if(!k)for(let i=0;i<12;i++){
      const b=i*tau/12;shot(point(o,b,78),b,3,18);
    }break;
    case 29: if(k%2===0)for(const y of [2,h-2])fan({x:o.x,y},3,.23,4.5);break;
    case 30: if(!k)for(let i=0;i<9;i++)shot(o,i*tau/9+pair.round*.35,4.5,i*5);break;
    case 31: fan({x:w*(.5+(k-2)*.17),y:h-2},3,.19,5,-Math.PI/2);break;
    case 32: for(const d of [-1,1])shot({x:d<0?2:w-2,y:m.y+side*(105-k*21)},d<0?0:Math.PI,4+k*.7);break;
    case 33: // The music box plays the daughter's five notes from alternating sides.
      for(const d of [-1,1])fan(flank(d,52),2,.22,[3,4.2,3.6,5,6][k],a+d*[.5,.24,.34,.15,0][k],12);
      break;
  }
}

// A flight captain demonstrates one beat of the master's signature.
export function discipleTurn(e){
  if(!e.lesson)return;
  if(e.mentor.id===0){
    if(!e.rush&&!e.windup&&!e.recover)sidestep(e);
    return;
  }
  if(!--e.lesson){
    const mark=s.aimPoint();
    fire({page:e.mentor,pilot:e,round:0,student:true,
      cast:{mark,origin:e,angle:bearing(e,mark)}},e,e.mentor.id===17?1:0);
  }
}

function fly(ai,pilot,id,t,solo){
  const {width:w,height:h}=s.canvas;
  const angle=t*(id===1?1.24:1)*(.016+.002*(id%4))*(id%2?-1:1)+id;
  let x,y;
  if(solo){
    x=w*(.5+.37*Math.sin(angle));y=h*(.43+.24*Math.cos(angle*1.7));
  }else switch(id%4){
    case 0:x=pilot.x+Math.cos(angle)*w*.24;y=pilot.y+Math.sin(angle)*h*.32;break;
    case 1:x=w-pilot.x+80*Math.cos(angle);y=h*.55+Math.sin(angle)*h*.26;break;
    case 2:x=w*(.5+.37*Math.cos(angle));y=h*(.4+.18*Math.sin(angle*2));break;
    case 3:x=w*(.5+.31*Math.sin(angle));y=h*.77-pilot.y*.38+65*Math.cos(angle);break;
  }
  const d=Math.hypot(x-ai.x,y-ai.y)||1;
  const v=Math.min(id===1?.11:.075,(solo?(id===1?7:5):3.5)/d)*(ai.slowTimer>0?1-ai.slowedBy:1);
  if(ai.slowTimer>0)ai.slowTimer--;
  ai.x=limit(ai.x+(x-ai.x)*v,w);ai.y=limit(ai.y+(y-ai.y)*v,h);
}

export function updatePair(hurt){
  const pair=s.run.pair;
  if(!pair)return;
  const {pilot,ai,page}=pair;
  const human=pilot.health>0&&(s.enemies.includes(pilot)||s.diamonds.includes(pilot));
  const machine=ai.health>0&&s.enemies.includes(ai);
  if(!human&&!machine){
    if(page.id===2)s.filterEnemies(e=>!pair.drones.includes(e));
    s.run.pair=null;return;
  }
  const ax=ai.x,ay=ai.y,px=pilot.x,py=pilot.y;
  pair.clock++;
  if(machine&&page.id){
    if(ai.guard>0)ai.guard--;
    if((page.id>3)||(!human&&!pair.focus&&!pair.threads&&!pair.twin))fly(ai,pilot,page.id,pair.clock,!human);
  }
  if(!pair.solo&&(!machine||!human)&&!(human&&page.id===3)){
    pair.solo=machine?ai:pilot;
    if(page.id===1){pair.cycle=0;pair.ray=null;pair.focus=null;pair.twin=null;pilot.barrier=0;}
    pair.cast=null;pair.beat=0;
    pair.breakTime=35;
    // Killing a partner cancels their unreleased traps, never bullets in flight.
    s.filterLightning(l=>!(l.bondColor&&l.wait>0));
    sfx('lastStand');
    tell(pair.solo.pilot.toUpperCase()+'   /   LAST STAND',126);
    s.run.radio=machine?ai.pilot+'   /   I still have one order. Protect '+page.name+'.':
      page.id===2?'H   /   It’s not over yet.':page.name+'   /   '+ai.pilot+'? Stay with me!';
    s.run.radioUntil=s.frameCount+145;
    if(page.id===0&&human){
      pilot.rage=true;
      tell('JULIUS   /   ETERNAL RAGE',160);
      pair.reaction='grief';
      pair.lossFrame=s.frameCount;
      const line='noooo! I can’t think without you……';
      s.run.radio='JULIUS   /   '+line;
      s.run.radioUntil=s.frameCount+174;
      dialogue('JULIUS',line);
    }
  }
  if(page.id===0){
    if(ai.guard>0)ai.guard--;
    if(human&&pair.reaction==='grief'&&s.frameCount-pair.lossFrame>=192){
      pair.reaction='shout';
      s.run.radio='JULIUS   /   Ragggghhh!';
      s.run.radioUntil=s.frameCount+105;
      dialogue('JULIUS','Ragggghhh!');
      sfx('lastStand');
    }
    kingTurn(pair,hurt);
    if(machine){
      const shield=ai.mirror;
      shield.linked=human&&Math.hypot(ai.x-pilot.x,ai.y-pilot.y)<=126;
      if(shield.echo>0)shield.echo--;
      if(shield.linked){
        shield.charge=Math.min(shield.max,shield.charge+1);
        // A broken mirror needs a third of its capacity before it can redeploy.
        if(shield.charge>=shield.max/3)shield.active=true;
      }
    }
    return;
  }
  if(page.id===3){
    crusher(pair,hurt);
    if(pair.reactor||!machine){pair.cast=null;pair.beat=0;return;}
  }
  if(page.id===2){
    pinTurn(pair,hurt);
    ai.orbitX=ai.x-ax;ai.orbitY=ai.y-ay;
    pilot.orbitX=pilot.x-px;pilot.orbitY=pilot.y-py;
    return;
  }
  if(page.id===1)spectaclesTurn(pair,hurt);
  if(page.id===1&&human){
    brockTurn(pair,hurt);
    return;
  }
  if(pair.breakTime>0){pair.breakTime--;return;}
  if(pilot.shift&&human)return;
  const source=machine?ai:pilot;
  if(pair.beat===0){
    pair.period=pair.solo?128:ai.awakened?158:188;
    pair.cast=null;
  }
  if(pair.beat===20){
    const mark=s.aimPoint();
    pair.cast={mark,origin:{x:source.x,y:source.y},angle:bearing(source,mark)};
  }
  const f=pair.beat-50;
  if(f>=0&&f<=40&&f%10===0){
    fire(pair,source,f/10);
    if(!pair.solo&&f===30)combine(pair);
    if(f===0)sfx('comms');
  }
  if(pair.solo&&pair.beat===101){
    const a=bearing(source,s.aimTarget());
    for(let j=-1;j<=1;j++)s.pushLightning({x:source.x,y:source.y,dx:5*Math.cos(a+j*.24),dy:5*Math.sin(a+j*.24),damage:12,size:9,bondColor:page.color});
  }
  if(++pair.beat>=pair.period){pair.beat=0;pair.round++;}
}

// Both units share one firing solution. The geometry changes with the team.
function combine({page,pilot,ai,cast,round}){
  const m=cast.mark;
  function launch(o,a,v,wait=0){
    s.pushLightning({x:o.x,y:o.y,dx:v*Math.cos(a),dy:v*Math.sin(a),
      size:9,damage:12,bondColor:page.color,linked:true,wait});
  }
  const axis=bearing(pilot,ai),angle=bearing(pilot,m);
  switch(page.id){
    case 5:case 27:
      // Clear lanes on either side of the pilot's approaching ram.
      for(const d of [-1,1])launch(point(pilot,angle+d*Math.PI/2,70),angle,6);
      break;
    case 1:case 6:case 11:case 17:case 22:case 29:
      // A fast tracer and its delayed echo punish reversing too early.
      for(const unit of [pilot,ai]){
        launch(unit,bearing(unit,m),6);
        launch(unit,bearing(unit,m),7,18);
      }break;
    case 2:case 4:case 10:case 15:case 21:case 26:case 32:
      // The link becomes a moving battery firing perpendicular to its length.
      for(let j=0;j<=5;j++){
        const o={x:pilot.x+(ai.x-pilot.x)*j/5,y:pilot.y+(ai.y-pilot.y)*j/5};
        launch(o,axis+Math.sign(Math.sin(bearing(o,m)-axis))*Math.PI/2,4.5,15);
      }break;
    case 3:
      for(const unit of [pilot,ai])launch(unit,bearing(unit,m),4.6,16);
      break;
    case 7:case 13:case 20:case 25:case 28:
      // Fire from the reflected position as well as the real pilot.
      for(const unit of [pilot,ai]){
        const reflection={x:s.canvas.width-unit.x,y:unit.y};
        for(const d of [-1,1])launch(reflection,bearing(reflection,m)+d*.13,5,16);
      }break;
    case 8:case 12:case 18:case 24:case 30:
      for(const unit of [pilot,ai])for(let j=0;j<3;j++)launch(unit,axis+j*tau/3+round*.4,3.5);
      break;
    default:
      // Interleaved, converging salvos.
      for(const unit of [pilot,ai])for(let j=-1;j<=1;j++)
        launch(unit,bearing(unit,m)+j*.27,4+Math.abs(j),unit===ai?14:0);
  }
}
