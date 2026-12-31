import * as s from '../state.js';
import {shape} from './ronin.js';
import {clamp} from '../asteroid.js';

const tau=Math.PI*2;
const noise=i=>{const x=Math.sin(i*122.83+7)*37581;return x-Math.floor(x);};
function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function vein(c,x,y,dx,dy,seed,heat){
  c.beginPath();c.moveTo(x,y);
  for(let i=1;i<=7;i++){
    const v=(noise(seed+i)-.5)*.16;
    c.lineTo(x+dx*i/7+dy*v,y+dy*i/7-dx*v);
  }
  c.lineWidth=4;c.strokeStyle='#190f21';c.stroke();
  c.lineWidth=1.6;c.strokeStyle=heat?'#ffac61':'#8bb9d0';c.stroke();
}
// Stable triangular facets, illuminated from the upper left.
function stone(c,x,y,r,seed,hot=false){
  let px=x+r,py=y;
  const count=r<22?7:17;
  for(let j=1;j<=count;j++){
    const a=j*tau/count,d=j===count?r:r*(.91+.16*noise(seed+j));
    const nx=x+Math.cos(a)*d,ny=y+Math.sin(a)*d;
    const light=Math.cos(a+2.2)*.5+noise(seed+31*j)*.43+.52;
    const col=['#151425','#262338','#383146','#544658','#73616a','#a18479'][Math.floor(light*3.9)];
    shape(c,col,x-r*.22,y-r*.33,px,py,nx,ny);
    if(r>20)shape(c,light>.85?'#ffcf9766':'#0a0c1c88',px,py,nx,ny,x+(nx-x)*.74,y+(ny-y)*.8);
    px=nx;py=ny;
  }
  if(r>40){
    for(let j=0;j<7;j++){
      const a=noise(seed+j)*tau,q=r*noise(seed+35+j)*.64;
      const u=x+Math.cos(a)*q,v=y+Math.sin(a)*q,b=r*(.04+noise(seed+j+89)*.09);
      disk(c,u,v+b*.16,b,'#e8b29836');disk(c,u,v,b,'#14162780');
    }
    vein(c,x-.6*r,y-.58*r,r,r*.98,seed,hot);
    if(hot)vein(c,x-.13*r,y-.13*r,.83*r,-.46*r,seed,true);
  }
}
function cavern(c,z,w,h){
  const exit=clamp(z.escape/330),room=z.chamber*(1-clamp(z.escape/84));
  const amount=z.cave*(1-clamp((exit-.63)/.37));
  if(!amount)return;
  c.save();c.globalAlpha=amount;
  const g=c.createRadialGradient(w*.5,h*.42,10,w*.5,h*.45,Math.max(w,h)*.73);
  g.addColorStop(0,'#203657');g.addColorStop(.46,'#101b31');g.addColorStop(1,'#080916');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  // Distant ore suspended in the shaft gives the passage depth.
  for(let i=0;i<62;i++){
    const depth=noise(i+13);
    const x=w*noise(i*31),y=(h*noise(i*17)+z.scroll*(.23+.5*depth))%h;
    c.fillStyle=i%5?'#628db755':'#ffc18c99';
    c.fillRect(x,y,1+depth,1+depth+Math.min(17,z.escape*.14)*depth);
  }
  const step=h/10;
  for(let layer=0;layer<3;layer++){
    const t=z.scroll*(.36+.32*layer),start=Math.floor(t/step);
    for(const side of [-1,1]){
      let px,py;
      const edge=side<0?0:w;
      for(let i=-2;i<=12;i++){
        const j=i-start,y=i*step+t%step;
        const id=j+side*143+layer*653;
        const bend=Math.sin(j*.38)*.085+Math.cos(j*.16)*.057;
        const lip=(.235-layer*.05+noise(id)*.073)*(1-room*.77);
        const x=edge+w*((1-room)*bend-side*lip);
        if(i>-2){
          const shade=['#20304a','#303347','#494456'][layer];
          shape(c,shade,edge,py-1,px,py-1,x,y,edge,y);
          shape(c,noise(id+1)>.5?'#090e2399':'#17172d80',edge,y,px,py,x,y);
          const rim=z.fracture>noise(id+18)?'#ff8c4a':layer===0?'#4a859d':'#947a77';
          shape(c,rim,px,py,x,y,x+side*4,y-5);
          if(layer===2&&z.fracture>noise(id+10))vein(c,edge,y,x-edge,-step,id,true);
          if(layer===1&&j%4===0){
            c.fillStyle='#10152a';c.fillRect(x-10,y-15,20,30);
            c.fillStyle='#ffbc68';for(let k=0;k<3;k++)c.fillRect(x-6,y-9+k*7,12,2);
          }
        }
        px=x;py=y;
      }
    }
  }
  if(room>0){
    c.globalAlpha=room*.48;
    c.strokeStyle='#607487';c.lineWidth=5;
    for(let i=0;i<16;i++){
      c.beginPath();c.ellipse(w*.5,h*.5,w*.42,h*.455,0,i*tau/16,i*tau/16+.31);c.stroke();
    }
    for(let j=0;j<9*z.fracture;j++){
      const a=j*2.4;
      vein(c,w*.5+w*.4*Math.cos(a),h*.5+h*.44*Math.sin(a),w*.14*Math.cos(a),h*.19*Math.sin(a),j,true);
    }
  }
  c.restore();
}
export function asteroidSky(c,z,w,h){
  c.save();
  const t=z.scroll,exit=clamp((z.escape-210)/120);
  const g=c.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#080c22');g.addColorStop(.58,'#203555');g.addColorStop(1,'#4b3546');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<140;i++){
    const d=noise(i+70);
    c.fillStyle=i%6?'#b5dafe':'#ffd8a3';
    c.fillRect(w*noise(i),(h*noise(100+i)+t*(.12+d*.37))%h,1+d,1+d+exit*6*d);
  }
  if(!z.inside||z.cave<1){
    c.save();c.globalAlpha=clamp((z.tick-80)/240);
    for(let i=0;i<30;i++){
      const x=noise(i*23)*w,y=(noise(i*37)*h+t*.78)%h;
      shape(c,'#829eb72b',x,y,x-47,y-26,x+2,y-2);
      stone(c,x,y,2+noise(i+9)*5,i);
    }
    c.restore();
    const f=clamp((z.tick-65)/640);
    for(let i=0;i<55;i++){
      const x=noise(30+i)*w,y=h*(f*1.64-.64)+x*.24-h*noise(i)*.52;
      stone(c,x,y,3+noise(i+4)*14,i);
    }
    stone(c,w*.26,h*(f*.92-.64),Math.min(w,h)*.46,97);
  }
  if(exit>0){
    const d=z.escape-210,u=clamp(d/410),r=Math.min(w,h)*(.39-.2*u);
    const x=w*.5,y=h*(.77-.34*u);
    const fire=c.createRadialGradient(x,y,2,x,y,r*1.6);
    fire.addColorStop(0,'#fff2b8');fire.addColorStop(.25,'#ff853b');fire.addColorStop(1,'#ff451000');
    c.fillStyle=fire;c.fillRect(0,0,w,h);
    for(let i=0;i<42;i++){
      const a=i*2.4,q=r*(.16+.86*noise(i+16)+u*(.4+noise(i)*1.9));
      stone(c,x+Math.cos(a)*q,y+Math.sin(a)*q,r*(.09+.29*noise(i+21)),i,true);
    }
  }
  cavern(c,z,w,h);
  for(const b of z.rocks)stone(c,b.x,b.y,b.r,b.seed,true);
  for(const d of z.dust)stone(c,d.x,d.y,d.r,31);
  c.restore();
}
function fighter(c,e){
  const copy=e.type==='projection',ace=e.lang||copy;
  const glow=ace?'#ff6039':'#55dbec';
  c.save();c.translate(e.x,e.y);c.rotate(e.heading+Math.PI/2);
  if(copy)c.globalAlpha=.74;
  if(e.shift)c.globalAlpha=.13;
  if(e.emplacement){
    disk(c,0,0,19,'#111728');disk(c,0,0,16,'#978574');disk(c,0,0,12,'#242438');
    if(e.type==='rack'){
      for(const side of [-1,1]){
        c.fillStyle='#080f23';c.fillRect(side*9-6,-19,12,30);
        for(let i=0;i<3;i++)disk(c,side*9,-13+i*8,3,'#ff7040');
      }
    }else{
      c.fillStyle='#a9bfd1';c.fillRect(-4,-24,8,20);disk(c,0,0,7,'#ffb433');
    }
    c.restore();
    if(e.health<e.maxHealth){
      c.fillStyle='#130f1b';c.fillRect(e.x-16,e.y-27,32,4);
      c.fillStyle='#ffaf58';c.fillRect(e.x-16,e.y-27,32*e.health/e.maxHealth,4);
    }
    return;
  }
  const scale=e.size/80;c.scale(scale,scale);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,glow,5,15,17,15,10,35+Math.sin(s.frameCount*.41)*6);
    shape(c,'#090e20',0,-43,52,23,35,18,27,31,18,22,0,27);
    shape(c,ace?'#455069':'#925438',0,-40,48,20,30,12,9,7);
    shape(c,'#15192b',0,-38,12,-1,41,18,18,16,0,24);
    shape(c,'#8e9eac',0,-40,48,20,21,-10);
    shape(c,glow,22,8,39,17,27,15);
    shape(c,'#768298',7,4,13,15,8,23);c.restore();
  }
  shape(c,'#111322',0,-29,9,0,0,13,-9,0);
  shape(c,glow,0,-24,5,-4,0,1,-5,-4);
  if(e.shieldActive||e.repairing){
    c.strokeStyle=e.repairing?'#6effb5':'#6de4ff';c.lineWidth=2;
    for(let j=0;j<6;j++){const a=s.frameCount*.02+j*tau/6;c.beginPath();c.arc(0,0,49,a,a+.82);c.stroke();}
  }
  c.restore();
}
export function pirateFleet(c,z){
  c.save();
  for(const e of s.enemies)if(e.raider&&e.health>0)fighter(c,e);
  for(const m of z.mines){
    c.save();c.translate(m.x,m.y);c.rotate(m.age*.033);
    for(let j=0;j<8;j++){c.rotate(tau/8);shape(c,'#f3aa70',-3,7,0,15,3,7);}
    disk(c,0,0,10,'#120f21');disk(c,0,0,m.fuse?8:5,m.age<50?'#dfa452':m.fuse?'#fff':'#ff324f');c.restore();
  }
  for(const m of z.smoke){
    for(let j=0;j<10;j++){
      const x=m.x+Math.cos(j*2.4)*m.age*.85,y=m.y+Math.sin(j*2.4)*m.age*.6;
      const r=24+m.age*.6,g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#8b95a8');g.addColorStop(.6,'#55556c');g.addColorStop(1,'#33334500');
      c.globalAlpha=.58*(1-m.age/145);disk(c,x,y,r,g);
    }
  }
  c.restore();
}
export function pirateStatus(c,z,w){
  const e=z.lang||z.disciple;
  if(!e||e.health<=0)return;
  c.save();c.translate(w/2,88);c.textAlign='center';c.font='bold 12px monospace';
  c.fillStyle='#070a19eb';c.fillRect(-156,0,312,30);
  c.fillStyle='#ff9f54';c.fillRect(-150,18,300*e.health/e.maxHealth,4);
  c.fillStyle='#70dcff';c.fillRect(-150,24,300*(e.shieldHealth||0)/700,2);
  c.fillStyle='#fff3de';c.fillText(e.lang?'LANG   /   '+(e.repairing?'REPAIRING':e.shift?'CLOAKED':z.escape>=330?'OPEN SPACE':z.escape?'BREAKOUT':'THE CHAMBER'):'VALE   /   FIRST DISCIPLE',0,13);
  c.restore();
}
