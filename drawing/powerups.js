import {boosts} from '../progression.js';
import * as state from '../state.js';

export function drawPowerUps(){
  const c=state.ctx;
  for(const p of state.powerUps){
    const opacity=p.lifetime<60 ? .65+.35*Math.sin(p.lifetime*.38):1;
    if(p.type==='combat'){
      const b=boosts[p.boost],t=state.frameCount;
      c.save();c.translate(p.x,p.y);
      c.globalAlpha*=opacity;
      c.fillStyle='#071326';c.strokeStyle=b.color;c.lineWidth=3;
      c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fill();c.stroke();
      for(let j=0;j<3;j++){
        const a=t*.05+j*2*Math.PI/3;c.beginPath();c.arc(0,0,20,a,a+1.36);c.stroke();
      }
      if(p.recovery){
        c.strokeStyle='#fff5b5';c.lineWidth=1.5;
        c.beginPath();c.arc(0,0,24+2*Math.sin(t*.12),0,Math.PI*2);c.stroke();
      }
      c.font='bold 18px monospace';c.textAlign='center';c.fillStyle=b.color;
      if(p.boost===6){
        c.lineWidth=2;
        for(const r of [3,6,9]){c.beginPath();c.arc(-1,-1,r,0,Math.PI*1.87);c.stroke();}
        c.beginPath();c.moveTo(8,-3);c.lineTo(8,6);c.lineTo(11,9);c.stroke();
      }else if(p.boost===5){
        for(const x of [-6,0,6]){
          c.fillRect(x-2,-4,4,10);c.fillRect(x-1,-7,2,3);c.fillRect(x-2,7,4,1);
        }
      }else c.fillText(['»','↑','+','ϟ','✦'][p.boost],0,6);
      c.fillStyle='#061121';c.fillRect(-27,21,54,15);
      c.fillStyle=b.color;c.font='bold 12px monospace';c.fillText(b.name,0,33);
      c.restore();continue;
    }
    const icon='$',ink='#ffdc5e';
    c.save();
    c.globalAlpha*=opacity;
    c.translate(p.x,p.y);
    c.rotate(Math.PI/4);
    c.fillStyle='#071526';c.strokeStyle=ink;c.lineWidth=2;
    c.fillStyle='#ffdc5e30';c.fillRect(-12,-12,24,24);c.fillStyle='#071526';
    c.fillRect(-9,-9,18,18);c.strokeRect(-9,-9,18,18);
    c.rotate(-Math.PI/4);
    c.font='bold 14px monospace';c.fillStyle=ink;c.textAlign='center';
    c.fillText(icon,0,5);
    c.restore();
  }
}
