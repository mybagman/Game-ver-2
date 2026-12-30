// Shared by the selection films and live combat. Draw underneath the mask.
export function readySignal(c,id,x,y,t,n,max,ready,angle){
  if(!ready&&!n)return;
  c.save();c.translate(x,y);
  const wave=Math.sin(t*7),tau=2*Math.PI;
  function ring(r,color,width=2,end=tau){
    c.beginPath();c.arc(0,0,r,-Math.PI/2,end-Math.PI/2);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  if(id===0&&ready){
    // Tow the magazine behind the mask, towards the player.
    c.rotate(angle);
    c.strokeStyle='#ffcf74';c.lineWidth=2;
    c.beginPath();c.moveTo(13,-6);c.lineTo(32,-9);c.lineTo(32,9);c.lineTo(13,6);c.stroke();
    c.translate(45,0);c.rotate(.07*wave);
    c.fillStyle='#09152b';c.fillRect(-15,-12,30,24);
    c.strokeRect(-15,-12,30,24);
    for(let i=-1;i<=1;i++){
      c.fillStyle='#ffac35';c.fillRect(8*i-2.5,-5,5,13);
      c.fillStyle='#fff2a4';c.fillRect(8*i-1.5,-8,3,5);
    }
  }else if(id===1&&n){
    const full=n>=max,r=full?55+6*wave:28+14*n/max;
    const g=c.createRadialGradient(0,0,8,0,0,r);
    g.addColorStop(0,'#efffff');g.addColorStop(.32,full?'#50ffde':'#2eeec298');g.addColorStop(1,'#18e2ff00');
    c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
    ring(24,full?'#ffffff':'#71ffdd',3,tau*n/max);
    if(full)ring(31+3*wave,'#66ffea',1.5);
  }else if(id===2&&ready){
    c.rotate(angle);c.strokeStyle='#b0f7ff';c.lineWidth=3;
    for(let i=0;i<2;i++){
      const d=31+i*10+wave*3;
      c.beginPath();c.moveTo(d+7,-9);c.lineTo(d,0);c.lineTo(d+7,9);c.stroke();
    }
    ring(27+3*wave,'#5bddff');
  }else if(id===3){
    for(let i=0;i<n;i++){
      const a=t*3+tau*i/n;
      c.beginPath();c.arc(26*Math.cos(a),26*Math.sin(a),4,0,tau);
      c.fillStyle='#ffedff';c.fill();c.lineWidth=2;c.strokeStyle='#be7aff';c.stroke();
    }
  }else if(id===4&&ready){
    ring(26,'#62ffac',3);ring(33+wave*4,'#62ffaca0');
    c.beginPath();c.moveTo(-8,-34);c.lineTo(-2,-28);c.lineTo(10,-40);
    c.lineWidth=4;c.strokeStyle='#a5ffb9';c.stroke();
  }
  c.restore();
}
