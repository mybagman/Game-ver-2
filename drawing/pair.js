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
    path(pilot,ai,color+'65',2);
    const u=(clock%48)/48;
    ring(c,ai.x+(pilot.x-ai.x)*u,ai.y+(pilot.y-ai.y)*u,3,color,3);
  }
  if(charging){
    const m=cast.mark;
    c.setLineDash([6,7]);
    for(const source of solo?[solo]:[ai,pilot])path(source,m,color+'be',1.6);
    c.setLineDash([]);
    ring(c,m.x,m.y,17+(50-beat)*1.35,color,2);
    if(page.id===0)ring(c,m.x,m.y,118,'#ffbd6366',2);
  }
  if(ai.health>0){
    c.save();c.translate(ai.x,ai.y);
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
    const label=ai.guard?'AI  /  AWAKENING':charging?pair.move.toUpperCase():'AI  /  '+ai.pilot.toUpperCase();
    const width=label.length*7.5+14,x=Math.max(width/2,Math.min(s.canvas.width-width/2,ai.x));
    const y=ai.y>s.canvas.height-115?ai.y-47:ai.y+53;
    c.fillStyle='#090a1de8';c.fillRect(x-width/2,y-14,width,19);
    c.textAlign='center';c.font='bold 13px monospace';c.fillStyle=ai.guard?'#fff':color;
    c.fillText(label,x,y,width-6);
  }
  c.restore();
}
