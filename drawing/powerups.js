import {boosts} from '../progression.js';
import * as state from '../state.js';

export function drawPowerUps(){
  const c=state.ctx;
  for(const p of state.powerUps){
    if(p.type==='combat'){
      const b=boosts[p.boost],t=state.frameCount;
      c.save();c.translate(p.x,p.y);
      if(p.lifetime<90)c.globalAlpha=.65+.35*Math.sin(t*.3);
      c.fillStyle='#071326';c.strokeStyle=b.color;c.lineWidth=3;
      c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fill();c.stroke();
      for(let j=0;j<3;j++){
        const a=t*.05+j*2*Math.PI/3;c.beginPath();c.arc(0,0,20,a,a+1.36);c.stroke();
      }
      c.font='bold 18px monospace';c.textAlign='center';c.fillStyle=b.color;
      c.fillText(['»','↑','◆','Ⅱ','✦'][p.boost],0,6);
      c.fillStyle='#061121';c.fillRect(-27,21,54,15);
      c.fillStyle=b.color;c.font='bold 12px monospace';c.fillText(b.name,0,33);
      c.restore();continue;
    }
    const icon='$',ink='#ffdc5e';
    c.save();
    c.translate(p.x,p.y);
    c.rotate(Math.PI/4);
    c.fillStyle='#071526';c.strokeStyle=ink;c.lineWidth=2;
    c.shadowColor=ink;c.shadowBlur=5+Math.sin(state.frameCount*.1)*3;
    c.fillRect(-9,-9,18,18);c.strokeRect(-9,-9,18,18);
    c.rotate(-Math.PI/4);
    c.font='bold 14px monospace';c.fillStyle=ink;c.textAlign='center';
    c.fillText(icon,0,5);
    c.restore();
  }
}
