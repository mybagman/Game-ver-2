import * as state from '../state.js';

const supplies={
  overdrive:['F','#ff5672'],freeze:['T','#68faff'],drone:['D','#edabff'],
  health:['+','#74ffb6'],reflect:['S','#6abaff'],boost:['B','#fc9347'],salvage:['$','#ffdc5e']
};
export function drawPowerUps(){
  const c=state.ctx;
  for(const p of state.powerUps){
    const [icon,ink]=supplies[p.type]||supplies.salvage;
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
