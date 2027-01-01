import {drawBuoy} from './bullets.js';
import * as s from '../state.js';
import {shape} from './ronin.js';
import {clamp,saxBarrels} from '../asteroid.js';
import {drawBowWave} from '../heavyGlitch.js';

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
  }
  for(const x of saxBarrels){
    const y=Math.abs(x)>10?-41:-46;
    c.fillStyle=ink;c.fillRect(x-3,y,6,17);
    c.fillStyle='#d3efff';c.fillRect(x-1.5,y,3,10);
    c.fillStyle='#fd8332';c.fillRect(x-2.5,y,5,3);
    if(e.quadFlash>e.clock)plate('#fff398',x-4,y,x,y-2*(e.quadFlash-e.clock),x+4,y);
  }
  disk(c,0,-27,11,ink);disk(c,0,-27,5+5*e.power,'#ff9632');
  disk(c,0,-27,3+3*e.power,'#fffaba');
}
// A band of reflected light moves across the wing plates as the ships turn.
function plating(c,e,copy,t=s.frameCount){
  const y=33*Math.sin(t*.036+e.heading);
  const g=c.createLinearGradient(-8,y-18,8,y+18);
  g.addColorStop(0,copy?'#65c7fa':e.lang?'#b7c3ba':'#ffb753');
  g.addColorStop(.4,copy?'#b6faff':e.lang?'#fff4d7':'#ffe6ac');
  g.addColorStop(.5,'#ffffff');
  g.addColorStop(.68,copy?'#4595d6':e.lang?'#889893':'#cd672e');
  g.addColorStop(1,copy?'#91eaff':e.lang?'#dae1d4':'#ffd882');
  return g;
}
const fieldPaint={base:'#e1c98e',olive:'#8b9556',shade:'#45563c',stripe:'#fa5520',glass:'#ff9521',light:'#fff0b5'};
const echoPaint={base:'#c0e3f5',olive:'#5aa9ca',shade:'#235178',stripe:'#58fcff',glass:'#5beaff',light:'#e5ffff'};
const ink='#0b1020',steel='#51607a',ivory='#fff9de';

function wolfRoundel(c,moon){
  disk(c,0,0,9.2,ivory);
  disk(c,0,0,8.6,ink);
  disk(c,.7,-.8,7,moon);
  // One continuous profile keeps the jaw open against the moon at sprite size.
  c.beginPath();
  c.moveTo(-5.8,4.9);
  c.lineTo(-4.6,2.6);c.lineTo(-6.7,3.2);c.lineTo(-4.8,.1);
  c.quadraticCurveTo(-6.4,-.7,-6.8,-3.4);
  c.lineTo(-3.4,-2.3);c.quadraticCurveTo(-2.2,-3.4,-.5,-3.6);
  c.lineTo(1.6,-6.9);c.lineTo(3.4,-6.1);
  c.lineTo(2.8,-4.6);c.lineTo(1.2,-1.5);c.lineTo(5.2,-4);
  c.quadraticCurveTo(5.7,-2.9,4.1,-1.5);c.lineTo(2.6,.1);
  c.quadraticCurveTo(2.1,2,4.3,5.5);c.lineTo(2.3,4.5);
  c.lineTo(2.8,7.4);c.lineTo(-.3,5.9);c.lineTo(-1,7.6);
  c.lineTo(-3.5,4.8);c.lineTo(-4.4,6.4);c.lineTo(-4.8,4.4);
  c.closePath();c.lineJoin='round';c.strokeStyle=ink;c.lineWidth=1.4;c.stroke();
  c.fillStyle=ivory;c.fill();
  shape(c,ink,1,-6.3,1.6,-7.2,3.6,-6.3,3.1,-5.1,2,-5.4);
  shape(c,ivory,1.6,-6.6,2,-6.8,2.7,-6.3);
  shape(c,ink,-2.6,-1.3,-.4,-2.6,-.8,-1.4);
  shape(c,ink,-5.9,-2.7,-3.7,-1.8,-4.7,-.7);
  shape(c,ink,-6,4.4,-1.8,.9,-2.3,2.8,.6,1.3,-.5,4,1,6.4,-2.1,4.6,-2.4,5.4,-4,3.9);
}

// The port insignia and starboard stencil face the player on Lang's approach.
function wingMark(c,side,paint){
  c.save();c.scale(-side,-1);
  if(side<0){
    wolfRoundel(c,paint.stripe);
  }else{
    // Block numerals stay sharp without a font dependency.
    shape(c,ink,-8,-6.5,8,-6.5,8,5,6,6.5,-8,6.5);
    shape(c,ivory,-6.6,-3.6,-5.2,-5, -1,-5,-1,3.6,-2.4,5,-6.6,5);
    c.fillStyle=ink;c.fillRect(-4.6,-3,1.7,6);
    shape(c,ivory,6.6,-5,6.6,-3,3,-3,3,-1,6.6,-1,6.6,3.6,5.2,5,1,5,1,3,4.6,3,4.6,1,1,1,1,-5);
  }
  c.restore();
}

// Independent engine pods ride on short armoured wings. Under thrust they
// slide out on their rails, opening a gap between the pods and the keel.
function drivePod(c,side,thrust,metal,paint,t){
  const {base,olive,shade,stripe}=paint;
  shape(c,ink,12,-11,34,-4,34,19,12,22);
  for(const y of [-6,6,13]){
    c.fillStyle=steel;c.fillRect(14,y,17,4);
    c.fillStyle=metal;c.fillRect(14,y,17,1.4);
  }
  c.save();c.translate(30+3*thrust,0);
  const jet=44+10*thrust+1.6*Math.sin(t*.31+side);
  shape(c,'#237aff88',-8,30,8,30,6,40,0,jet+5,-6,40);
  shape(c,'#43edff',-6,31,6,31,4,39,0,jet,-4,39);
  shape(c,'#f5ffff',-4,31,4,31,2,37,0,jet-5,-2,37);
  shape(c,ink,-10,9,10,9,7,25,8,34,-8,34,-7,25);
  shape(c,steel,-7,17,7,17,5,26,6,32,-6,32,-5,26);
  for(const y of [20,24,28]){
    c.fillStyle=metal;c.fillRect(-5.5,y,11,1.5);
  }
  c.fillStyle='#94ffff';c.fillRect(-6,31,12,2);
  // Blunt forward battery and a deep, stepped engine cowl.
  shape(c,ink,-7,-10,-6,-24,-1,-29,5,-26,7,-11);
  shape(c,metal,-5,-12,-4,-23,-1,-26,3,-24,5,-12);
  shape(c,shade,-3,-22,3,-21,5,-13,-4,-13);
  c.fillStyle=ink;c.fillRect(-2.5,-25,5,7);
  c.fillStyle=paint.light;c.fillRect(-1,-24,2,5);
  shape(c,ink,-12,-10,-7,-18,6,-18,12,-11,12,11,7,20,-8,20,-12,14);
  shape(c,metal,-10.5,-9,-6,-16,5,-16,10.5,-10,10.5,10,6,18,-7,18,-10.5,13);
  shape(c,olive,-9,-9,-5,-14,4,-14,9,-8,9,10,5,16,-6,16,-9,12);
  shape(c,base,-9,-9,-5,-14,4,-14,9,-8,8,-2,-5,5,-9,3);
  shape(c,shade,-9,1,9,-5,9,9,5,16,-6,16,-9,11);
  shape(c,stripe,-9,9,9,9,7,13,-8,13);
  shape(c,ivory,-9,9,9,9,8.5,10,-9,10);
  shape(c,ivory,-6,-16,5,-16,7,-13,2,-14,-6,-14,-10,-9);
  c.translate(0,-1);
  wingMark(c,side,paint);
  c.restore();
}

// Heavy split prow enclosing a recessed gun deck, with a hard cel shadow
// along the inner edge of each slab of armour.
function prow(c,metal,paint){
  const {shade,olive,base,stripe}=paint;
  shape(c,ink,2,-18,3,-45,11,-45,17,-35,19,-18,18,13,11,26,5,18);
  shape(c,metal,4,-19,5,-43,10,-43,15,-34,17,-18,16,12,11,22,7,17);
  shape(c,shade,4,-19,5,-40,10,-40,14,-33,15,-18,14,10,10,17,6,12);
  shape(c,olive,6,-24,7,-39,11,-37,15,-25,16,-13,12,-4,7,-10);
  shape(c,base,6,-27,7,-40,10,-40,14,-32,12,-20,9,-21);
  shape(c,ivory,5,-43,10,-43,15,-34,16,-26,13,-33,10,-41,5,-41);
  shape(c,stripe,5,-38,11.8,-38,14,-33,5,-33);
  shape(c,ink,5,-20,15,-23,15,-21,5,-18);
  shape(c,metal,6,-18,15,-21,12,-17,6,-15);
  shape(c,base,12,-5,16,-11,15,10,11,19,10,7);
  c.fillStyle=ink;c.fillRect(12,-10,3,12);
  for(let i=0;i<3;i++){
    c.fillStyle=paint.light;c.fillRect(12.5,-9+i*4,2,2);
  }
}
function cruiser(c,copy,thrust,metal,t=s.frameCount){
  const paint=copy?echoPaint:fieldPaint;
  const {base,olive,shade,stripe,glass,light}=paint;
  // The keel is visible through the bow slot and between the aft engines.
  shape(c,ink,-10,-32,10,-32,15,18,11,34,7,38,-7,38,-11,34,-15,18);
  shape(c,steel,-7,-30,7,-30,9,31,5,36,-5,36,-9,31);
  c.fillStyle=ink;c.fillRect(-3.5,-32,7,21);
  c.fillStyle=stripe;c.fillRect(-1.5,-30,3,14);
  c.fillStyle=light;c.fillRect(-.6,-30,1.2,10);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    drivePod(c,side,thrust,metal,paint,t);
    prow(c,metal,paint);
    // Heavy twin gun mount on the foredeck.
    c.fillStyle=ink;c.fillRect(1,-19,4,11);
    c.fillStyle=metal;c.fillRect(1.6,-18,2,9);
    shape(c,ink,5,16,14,20,14,29,10,36,4,36);
    shape(c,metal,7,20,12,21,12,29,9,34,6,34);
    shape(c,olive,7,22,11,23,10,29,7,32);
    c.restore();
  }
  shape(c,ink,-8,-8,-5,-14,5,-14,8,-8,7,5,-7,5);
  shape(c,metal,-6,-8,-4,-12,4,-12,6,-8,5,3,-5,3);
  shape(c,shade,-5,-7,-3,-10,3,-10,5,-7,4,3,-4,3);
  shape(c,olive,-5,-7,-3,-10,3,-10,5,-7,3,-4,-4,-4);
  // Stepped command tower with a panoramic amber bridge and an offset mast.
  shape(c,ink,-12,1,0,-4,12,1,10,17,6,24,6,35,-6,35,-6,24,-10,17);
  shape(c,metal,-10,2,0,-2,10,2,8,16,4,22,-4,22,-8,16);
  shape(c,base,-9,3,0,0,9,3,7,15,4,21,-5,19);
  shape(c,olive,1,0,9,3,7,15,4,21,-4,19,1,14);
  shape(c,ink,-11,4,0,1,11,4,10,10,0,12,-10,10);
  shape(c,glass,-9,5,0,3,9,5,8,8,0,10,-8,8);
  shape(c,light,-9,5,0,3,8,5,-1,5,-8,7);
  for(const x of [-5,0,5]){
    c.fillStyle=ink;c.fillRect(x-.6,3,1.2,7);
  }
  shape(c,shade,-7,12,0,14,7,12,4,19,-4,19);
  shape(c,metal,-5,15,0,16,5,15,3,18,-3,18);
  c.fillStyle=steel;c.fillRect(-4,23,8,10);
  for(const y of [24,28,32]){
    c.fillStyle=y===32?'#83f9ff':metal;c.fillRect(-4,y,8,1.5);
  }
  shape(c,ink,-12,14,-7,13,-8,27,-11,38,-13,37);
  shape(c,metal,-11,16,-9,16,-10,27,-12,37);
  c.fillStyle=stripe;c.fillRect(-13,28,4,3);
}
// Use the panel clock here. Simulation time is paused for the pilot cut-in.
export function langFlyby(c,t){
  const u=1-(1-clamp(t/58))**3,bank=.42*(1-u)+.105*Math.sin(t*.035);
  const scale=1.2+1.85*u+.17*Math.sin(t*.045);
  c.save();c.translate(60*(1-u),-115*(1-u)+Math.sin(t*.07)*6);
  c.rotate(Math.PI+bank);c.scale(scale,scale);
  cruiser(c,false,1-.56*u,plating(c,{lang:true,heading:bank},false,t),t);
  c.restore();
}
function fighter(c,e,thrust){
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
  if(ace)cruiser(c,copy,thrust,metal);
  else ambusher(c,metal);
  const locked=e.lang&&s.activeClones();
  if(locked||e.shieldActive||e.repairing){
    c.strokeStyle=e.repairing?'#6effb5':locked?'#cbfaff':'#6de4ff';c.lineWidth=locked?3:2;
    for(let j=0;j<6;j++){const a=s.frameCount*.02+j*tau/6;c.beginPath();c.arc(0,0,49,a,a+.82);c.stroke();}
    if(locked){
      c.lineWidth=1.5;c.strokeStyle='#549aff';
      c.beginPath();c.arc(0,0,53,0,tau);c.stroke();
    }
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
    if(sax.bow)drawBowWave(c,sax,sax.heading,sax.bow,sax.bowFlash);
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
  // The projections mirror Lang's engine output even while flanking.
  const thrust=z.lang?clamp((Math.hypot(z.lang.flightX||0,z.lang.flightY||0)-1)/5):0;
  for(const e of s.enemies)if(e.raider&&e.health>0)fighter(c,e,thrust);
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
  const copies=e.lang&&s.activeClones();
  const mode=e.repairing?'REPAIRING':e.shift?'CLOAKED':z.escape>=330?'OPEN SPACE':z.escape?'BREAKOUT':'THE CHAMBER';
  const status=copies?'INVULNERABLE  /  CLONES ×'+copies:mode;
  const weapon=e.drain?'BOOST DRAIN':e.bow?'BOW WAVE':'ION CANNON';
  c.fillStyle=copies?'#95edff':'#fff3de';
  c.fillText(e.lang?'LANG   /   '+status:'SAX   /   '+weapon+'   +'+Math.round(100*e.power)+'%',0,13);
  c.restore();
}
