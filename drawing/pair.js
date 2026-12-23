import {drawBrock} from '../chameleon.js';
import * as s from '../state.js';
import {heirloom} from './heirlooms.js';
import {ring} from './armada.js';

// Target brackets are placed in world space so both combatants stay identifiable.
export function drawPair(c){
  const pair=s.run.pair;
  if(!pair)return;
  const {pilot,ai,cast,beat,page,solo,clock}=pair;
  const link=pilot.health>0&&ai.health>0;
  const charging=cast&&beat>=20&&beat<=50;
  const color=solo?'#ff6d56':page.color;
  c.save();
  function path(a,b,ink,weight){
    c.strokeStyle=ink;c.lineWidth=weight;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  }
  if(link){
    const feeding=ai.mirror?.linked&&ai.mirror.charge<ai.mirror.max;
    path(pilot,ai,feeding?'#68faff':color+'65',feeding?3:2);
    const u=feeding?1-(clock%20)/20:(clock%48)/48;
    ring(c,ai.x+(pilot.x-ai.x)*u,ai.y+(pilot.y-ai.y)*u,3,color,3);
  }
  if(charging){
    const m=cast.mark;
    c.setLineDash([6,7]);
    for(const source of solo?[solo]:[ai,pilot])path(source,m,color+'be',1.6);
    c.setLineDash([]);
    ring(c,m.x,m.y,17+(50-beat)*1.35,color,2);

  }
  if(page.id===1)drawBrock(c,pair);
  if(page.id===0){
    if(pilot.health>0){
      const wake=pilot.wake;
      if(wake&&wake.until>s.frameCount){
        c.save();c.globalAlpha=Math.min(1,(wake.until-s.frameCount)/6);
        path(wake,pilot,'#47cdff50',25);
        path(wake,pilot,'#b4faffbd',3);
        ring(c,wake.x,wake.y,22,'#91eaff99',2);
        c.restore();
      }
      if(pair.zen){
        for(let i=0;i<3;i++)ring(c,pilot.x,pilot.y,45+(clock*2+i*30)%90,'#ffe78199',2);
      }else if(!pilot.shift){
        ring(c,pilot.x,pilot.y,126,'#ffd56760',1.5);
        c.strokeStyle='#ffd56722';c.lineWidth=1;
        for(let j=-3;j<=3;j++){
          const a=j*32,b=Math.sqrt(126**2-a*a);
          for(const d of [0,1]){
            c.beginPath();c.moveTo(pilot.x+(d?a:-b),pilot.y+(d?-b:a));
            c.lineTo(pilot.x+(d?a:b),pilot.y+(d?b:a));c.stroke();
          }
        }
      }
      if(pair.beam&&(pair.check||pair.flash)){
        const b=pair.beam,len=Math.hypot(s.canvas.width,s.canvas.height);
        const end={x:b.x+len*b.ux,y:b.y+len*b.uy};
        c.save();c.lineCap='butt';
        if(pair.check){
          path(b,end,'#ff20425e',b.width);
          c.setLineDash([12,7]);
          for(const side of [-1,1]){
            const x=b.uy*side*b.width/2,y=-b.ux*side*b.width/2;
            path({x:b.x+x,y:b.y+y},{x:end.x+x,y:end.y+y},'#ffdb86',2);
          }
          c.setLineDash([]);
          ring(c,b.x,b.y,20+pair.check*.58,'#ff664f',4);
        }else{
          c.globalAlpha=pair.flash/12;
          path(b,end,'#ff5533',b.width);path(b,end,'#fff9c6',b.width*.55);
        }
        c.restore();
      }
    }
    if(ai.ramming){
      ring(c,ai.x,ai.y,43,'#fff5d1',5);
      path(ai,{x:ai.x-83*Math.cos(ai.aim),y:ai.y-83*Math.sin(ai.aim)},'#ff5b3866',30);
    }
    if(ai.health>0&&ai.target){
      c.setLineDash([8,6]);path(ai,{x:ai.x+156*Math.cos(ai.aim),y:ai.y+156*Math.sin(ai.aim)},'#ff7557',3);c.setLineDash([]);
    }
  }
  if(ai.health>0){
    c.save();c.translate(ai.x,ai.y);
    const shield=ai.mirror;
    if(shield){
      if(shield.active){
        c.fillStyle=shield.echo>8?'#9effff88':'#31efff24';
        c.beginPath();c.arc(0,0,40,0,Math.PI*2);c.fill();
      }
      ring(c,0,0,40,'#172343',4);
      c.strokeStyle=shield.active?'#6bffff':'#ff9763';c.lineWidth=4;
      c.beginPath();c.arc(0,0,40,-Math.PI/2,Math.PI*(2*shield.charge/shield.max-.5));c.stroke();
    }
    c.fillStyle='#090b20';c.beginPath();c.arc(0,0,29,0,Math.PI*2);c.fill();
    ring(c,0,0,30,'#292139',5);
    c.strokeStyle=ai.guard?'#fff':color;c.lineWidth=4;
    c.beginPath();c.arc(0,0,30,-Math.PI/2,Math.PI*(2*ai.health/ai.maxHealth-.5));c.stroke();
    if(ai.guard)ring(c,0,0,33+ai.guard*.6,'#c3fcff');
    c.save();c.scale(.19,.19);heirloom(c,page,clock);c.restore();
    c.rotate(clock*(solo?.064:.027));
    for(let i=0;i<(ai.awakened?6:3);i++){
      c.rotate(Math.PI*2/(ai.awakened?6:3));c.fillStyle=color;c.fillRect(-3,-37,6,4);
    }
    c.restore();
    const refill=shield?.linked&&shield.charge<shield.max;
    const label=page.id===3?(pair.grab?.held?'CRUSHER':pair.grab?'CLAW  /  EVADE':'AI  /  CLAW'):ai.ramming?'RAM  /  ARMOURED':pair.zen&&refill?'ZEN  /  CHARGING':refill?'PAWN  /  CHARGING':pair.zen?'ZEN  /  UNITED':ai.target?'PAWN  /  RUSH':ai.guard?'AI  /  AWAKENING':shield?(shield.active?'PAWN  /  REFLECT':'PAWN  /  EXPOSED'):charging?pair.move.toUpperCase():'AI  /  '+ai.pilot.toUpperCase();
    const width=label.length*7.5+14,x=Math.max(width/2,Math.min(s.canvas.width-width/2,ai.x));
    const y=ai.y>s.canvas.height-115?ai.y-(shield?52:47):ai.y+(shield?60:53);
    c.fillStyle='#090a1de8';c.fillRect(x-width/2,y-14,width,19);
    c.textAlign='center';c.font='bold 13px monospace';c.fillStyle=ai.guard?'#fff':color;
    c.fillText(label,x,y,width-6);
  }
  c.restore();
}
