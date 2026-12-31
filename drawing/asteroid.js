import {drawBuoy} from './bullets.js';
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
// Armoured knuckles, a folded thumb pod and a narrow engine cuff.
function gauntlet(c,e){
  const ink='#100f22',red='#af3035',edge='#f57850';
  const plate=(color,...points)=>shape(c,color,...points);
  for(const side of [-1,1]){
    const x=side*12;
    plate('#27d6ff',x-7,33,x+7,33,x,55+4*Math.sin(s.frameCount*.37));
    plate('#e9ffff',x-4,33,x+4,33,x,47);
  }
  plate(ink,-25,6,23,6,23,40,-25,40);
  plate('#858da6',-21,17,19,17,19,36,-21,36);
  c.fillStyle='#272439';c.fillRect(-21,23,40,9);
  for(let j=0;j<6;j++){c.fillStyle='#6ce7ff';c.fillRect(-18+j*6,25,3,5);}
  plate(ink,-34,-7,-36,-26,-27,-41,-9,-47,12,-46,26,-38,31,-19,26,9,18,21,-22,21);
  plate(red,-30,-7,-32,-25,-24,-37,-7,-43,10,-42,22,-35,27,-18,21,6,15,17,-18,17);
  plate(edge,-30,-22,-23,-36,-8,-41,9,-40,20,-34,6,-35,-16,-32);
  plate('#641b32',-30,-9,-12,1,13,-6,19,11,13,16,-18,16);
  // The battered thumb is an offset shield over the starboard mount.
  plate(ink,8,7,21,-18,34,-24,41,-19,43,-5,37,8,19,20);
  plate(red,14,7,24,-15,34,-20,38,-16,39,-5,34,6,20,15);
  plate(edge,18,3,25,-14,34,-18,28,-10);
  plate(ink,-24,-24,-11,-15,-16,-15,-6,-3,-22,-14,-17,-14);
  plate(ink,-11,5,-8,-10,7,-10,10,5,4,11,-5,11);
  plate('#5beaff',-7,3,-4,-7,4,-7,6,1);
  for(const g of e.guards){
    const x=g.side*31;
    disk(c,x,0,9,ink);disk(c,x,0,6,g.ready>e.clock?'#575066':'#6cfaff');
    c.fillStyle='#abb4c5';c.fillRect(x-2,-13,4,12);
    c.fillStyle=ink;c.fillRect(g.side*14-3,-42,6,17);
    c.fillStyle='#78eeff';c.fillRect(g.side*14-1.5,-43,3,10);
  }
  disk(c,0,-27,11,ink);disk(c,0,-27,5+5*e.power,'#ff9632');
  disk(c,0,-27,3+3*e.power,'#fffaba');
}
// A band of reflected light moves across the wing plates as the ships turn.
function plating(c,e,copy){
  const y=33*Math.sin(s.frameCount*.036+e.heading);
  const g=c.createLinearGradient(-8,y-18,8,y+18);
  g.addColorStop(0,copy?'#65c7fa':e.lang?'#b7c3ba':'#ffb753');
  g.addColorStop(.4,copy?'#b6faff':e.lang?'#fff4d7':'#ffe6ac');
  g.addColorStop(.5,'#ffffff');
  g.addColorStop(.68,copy?'#4595d6':e.lang?'#889893':'#cd672e');
  g.addColorStop(1,copy?'#91eaff':e.lang?'#dae1d4':'#ffd882');
  return g;
}
const fieldPaint={base:'#d9c389',olive:'#82894e',shade:'#414f38',stripe:'#f34f20',glass:'#ff9d28',light:'#ffefaa'};
const echoPaint={base:'#acd5ea',olive:'#549fc3',shade:'#224e72',stripe:'#4ffaff',glass:'#54deff',light:'#deffff'};

// Swing wings pivot under the engine shoulders. The roundel is on the port wing only.
function swingWing(c,side,sweep,metal,paint){
  const {base,olive,shade,stripe}=paint;
  c.save();c.translate(13,-4);c.rotate(.08+.41*sweep);
  shape(c,'#0a1120',-5,-11,4,-10,35,7,35,16,24,16,4,12,-5,14);
  shape(c,base,-3,-9,4,-8,33,8,33,14,25,14,2,10,-3,11);
  shape(c,olive,1,-8,14,-2,16,3,24,6,22,13,4,10);
  shape(c,shade,2,6,17,9,25,14,3,11);
  shape(c,metal,3,-9,33,8,32,10,11,-1,3,-4);
  shape(c,'#fcffed',5,-8,24,2.5,18,.4,7,-5);
  shape(c,stripe,25,4,31,7,29,14,23,13);
  shape(c,'#fff9da',23,3,25,4,23,13,21,13);
  if(side<0){
    disk(c,14.5,5.5,4.3,'#182439');disk(c,14.5,5.5,3.1,'#fff8df');disk(c,14.5,5.5,1.9,stripe);
  }else{
    // Painted 05 marking, legible without loading a stencil font.
    c.save();c.translate(11.5,1.6);c.rotate(.23);
    c.strokeStyle='#172429';c.lineWidth=1.25;c.strokeRect(0,0,3,5);
    shape(c,'#172429',9,-.6,9,.6,6,.6,6,1.8,9,1.8,9,5.6,4.8,5.6,4.8,4.4,7.8,4.4,7.8,3,4.8,3,4.8,-.6);
    c.restore();
  }
  disk(c,32,9,1.45,'#f4ffff');
  c.restore();
}
function interceptor(c,copy,sweep,metal){
  const paint=copy?echoPaint:fieldPaint;
  const {base,olive,shade,stripe,glass,light}=paint,ink='#0a1120';
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    swingWing(c,side,sweep,metal,paint);
    // Clipped tailplanes, canted fins and paired ion nozzles.
    shape(c,ink,8,9,17,14,29,27,29,35,10,30);
    shape(c,olive,12,13,27,28,27,33,15,30);
    shape(c,metal,15,14,27,27,27,30,17,21);
    shape(c,stripe,23,25,26,28,26,32,22,31);
    const jet=46+4*sweep+2.5*Math.sin(s.frameCount*.35+side);
    shape(c,'#168bff88',6,30,20,30,17,42,13,jet+5,9,42);
    shape(c,'#48edff',7,32,19,32,13,jet);
    shape(c,'#f2ffff',9,32,17,32,13,jet-5);
    shape(c,ink,5,-14,17,-19,21,-13,19,25,20,34,6,34);
    shape(c,'#52677a',7,19,18,19,18,32,8,32);
    shape(c,'#253245',14,19,18,19,18,32,14,32);
    for(let i=0;i<3;i++){
      c.fillStyle=metal;c.fillRect(8,22+i*3,10,1.4);
    }
    c.fillStyle='#93ffff';c.fillRect(8,31,10,2);
    shape(c,metal,6,-12,16,-17,19,-12,18,19,7,23);
    shape(c,ink,8,-11,16,-15,18,-10,9,-7);
    shape(c,olive,8,-4,18,-8,17,13,13,20,7,18);
    shape(c,shade,14,-6,18,-8,17,13,14,17);
    shape(c,base,8,-4,14,5,13,9,8,6);
    shape(c,'#c7ffff',11,-6,17,-8,16,-6,11,-5);
    shape(c,shade,8,13,14,11,14,15,8,17);
    shape(c,ink,14,4,17,7,21,28,16,25);
    shape(c,metal,15,8,17,11,20,26,17,24);
    shape(c,stripe,16,14,18,16,19,21,17,20);
    c.restore();
  }
  // Long radar nose, anti-glare panel and a two-pane amber canopy.
  shape(c,ink,0,-49,6,-35,9,-17,11,3,5,23,0,30,-5,23,-11,3,-9,-17,-6,-35);
  shape(c,metal,0,-45,5,-31,8,-14,9,3,3,22,0,26,-3,22,-9,3,-8,-14,-5,-31);
  shape(c,base,0,-36,5,-29,7,-12,8,2,0,22,-6,6,-5,-25);
  shape(c,olive,1,-34,6,-23,8,3,2,21,-3,11,2,2,-1,-7);
  shape(c,shade,-7,-6,0,0,7,-5,4,11,0,19,-4,10);
  shape(c,'#243041',0,-46,4,-33,-4,-33);
  shape(c,'#fcf8da',0,-45,-1,-34,-3,-34);
  shape(c,ink,0,-32,5,-24,6,-11,3,-4,-3,-4,-6,-11,-5,-24);
  shape(c,glass,0,-29,3,-23,4,-18,-4,-18,-3,-23);
  shape(c,glass,-4,-16,4,-16,4,-11,2,-7,-2,-7,-4,-11);
  shape(c,'#20153066',1,-28,3,-23,4,-18,1,-18);
  shape(c,'#20153066',2,-16,4,-16,4,-11,2,-7,-2,-7,1,-10);
  shape(c,light,0,-28,-1,-19,-3,-19,-2,-23);
  shape(c,light,-3,-15,1,-15,-2,-9);
  c.fillStyle=ink;c.fillRect(-3.8,1,7.6,10);
  for(let j=0;j<3;j++){
    c.fillStyle=j===2?'#75edff':metal;c.fillRect(-3,2+3*j,6,1.5);
  }
}
function fighter(c,e,sweep){
  const copy=e.type==='projection',ace=e.lang||copy;
  c.save();c.translate(e.x,e.y);c.rotate(e.heading+Math.PI/2);
  if(copy)c.globalAlpha=.84;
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
  if(e.guards){gauntlet(c,e);c.restore();return;}
  const metal=plating(c,e,copy);
  if(ace)interceptor(c,copy,sweep,metal);
  else ambusher(c,metal);
  if(e.shieldActive||e.repairing){
    c.strokeStyle=e.repairing?'#6effb5':'#6de4ff';c.lineWidth=2;
    for(let j=0;j<6;j++){const a=s.frameCount*.02+j*tau/6;c.beginPath();c.arc(0,0,49,a,a+.82);c.stroke();}
  }
  c.restore();
}
function ambusher(c,metal){
  const glow='#55dbec';
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,glow,5,15,17,15,10,35+Math.sin(s.frameCount*.41)*6);
    shape(c,'#fff5c5',8,20,14,20,10,30);
    shape(c,'#090e20',0,-44,54,25,35,20,27,32,18,23,0,28);
    shape(c,metal,0,-40,48,20,34,16,27,27,18,19,0,24);
    shape(c,'#f6ffff',0,-40,48,20,32,5,6,-26);
    shape(c,'#813f2c',0,-37,14,-1,42,18,20,14,0,22);
    shape(c,'#101931',13,1,39,17,20,13);
    shape(c,glow,22,8,39,17,27,15);
    shape(c,metal,10,-3,17,11,8,21);
    shape(c,'#f4ffff',19,15,32,16,27,24,26,19);
    c.restore();
  }
  shape(c,'#111322',0,-29,9,0,0,13,-9,0);
  shape(c,glow,0,-24,5,-4,0,1,-5,-4);
  shape(c,'#fff6d1',0,-20,2,-6,-2,-4);
}
export function pirateFleet(c,z){
  c.save();
  const sax=z.disciple;
  if(sax?.health>0){
    for(const g of sax.guards)if(g.flash>sax.clock){
      c.strokeStyle='#afffff';c.lineWidth=2;c.beginPath();c.moveTo(g.x,g.y);c.lineTo(g.tx,g.ty);c.stroke();
      disk(c,g.tx,g.ty,5,'#fff6cc');
    }
    if(sax.drain){
      for(let j=0;j<10;j++){
        const f=(j*.1+sax.clock*.024)%1;
        disk(c,s.player.x+(sax.x-s.player.x)*f,s.player.y+(sax.y-s.player.y)*f,2+3*f,'#ffa846');
      }
    }
  }
  // The projections mirror Lang's wing position even while flanking.
  const sweep=z.lang?clamp((Math.hypot(z.lang.flightX||0,z.lang.flightY||0)-1)/5):0;
  for(const e of s.enemies)if(e.raider&&e.health>0)fighter(c,e,sweep);
  c.save();
  for(const m of z.smoke){
    for(let j=0;j<10;j++){
      const x=m.x+Math.cos(j*2.4)*m.age*.85,y=m.y+Math.sin(j*2.4)*m.age*.6;
      const r=24+m.age*.6,g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'#8b95a8');g.addColorStop(.6,'#55556c');g.addColorStop(1,'#33334500');
      c.globalAlpha=.58*(1-m.age/145);disk(c,x,y,r,g);
    }
  }
  c.restore();
  for(const m of z.mines)drawBuoy(c,m);
  c.restore();
}
export function pirateStatus(c,z,w){
  const e=z.lang||z.disciple;
  if(!e||e.health<=0)return;
  c.save();c.translate(w/2,88);c.textAlign='center';c.font='bold 12px monospace';
  c.fillStyle='#070a19eb';c.fillRect(-156,0,312,30);
  c.fillStyle='#ff9f54';c.fillRect(-150,18,300*e.health/e.maxHealth,4);
  c.fillStyle='#70dcff';c.fillRect(-150,24,300*(e.shieldHealth||0)/700,2);
  c.fillStyle='#fff3de';c.fillText(e.lang?'LANG   /   '+(e.repairing?'REPAIRING':e.shift?'CLOAKED':z.escape>=330?'OPEN SPACE':z.escape?'BREAKOUT':'THE CHAMBER'):'SAX   /   '+(e.drain?'BOOST DRAIN':'CANNON')+'   +'+Math.round(100*e.power)+'%',0,13);
  c.restore();
}
