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
  g.addColorStop(0,copy?'#65c7fa':e.lang?'#b1cde4':'#ffb753');
  g.addColorStop(.4,copy?'#b6faff':e.lang?'#e0f4ff':'#ffe6ac');
  g.addColorStop(.5,'#ffffff');
  g.addColorStop(.68,copy?'#4595d6':e.lang?'#7290b3':'#cd672e');
  g.addColorStop(1,copy?'#91eaff':e.lang?'#cfecff':'#ffd882');
  return g;
}
function fighter(c,e){
  const copy=e.type==='projection',ace=e.lang||copy;
  const glow=ace?'#ff6039':'#55dbec';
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
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,glow,5,15,17,15,10,35+Math.sin(s.frameCount*.41)*6);
    shape(c,'#fff5c5',8,20,14,20,10,30);
    shape(c,'#090e20',0,-44,54,25,35,20,27,32,18,23,0,28);
    shape(c,metal,0,-40,48,20,34,16,27,27,18,19,0,24);
    shape(c,'#f6ffff',0,-40,48,20,32,5,6,-26);
    shape(c,ace?'#354d70':'#813f2c',0,-37,14,-1,42,18,20,14,0,22);
    shape(c,'#101931',13,1,39,17,20,13);
    shape(c,glow,22,8,39,17,27,15);
    shape(c,metal,10,-3,17,11,8,21);
    shape(c,'#f4ffff',19,15,32,16,27,24,26,19);
    c.restore();
  }
  shape(c,'#111322',0,-29,9,0,0,13,-9,0);
  shape(c,glow,0,-24,5,-4,0,1,-5,-4);
  shape(c,'#fff6d1',0,-20,2,-6,-2,-4);
  if(e.shieldActive||e.repairing){
    c.strokeStyle=e.repairing?'#6effb5':'#6de4ff';c.lineWidth=2;
    for(let j=0;j<6;j++){const a=s.frameCount*.02+j*tau/6;c.beginPath();c.arc(0,0,49,a,a+.82);c.stroke();}
  }
  c.restore();
}
function buoy(c,m){
  c.save();c.translate(m.x,m.y);
  if(m.fuse){
    c.strokeStyle='#ff385f';c.lineWidth=2;c.beginPath();
    c.arc(0,0,68,-tau/4,tau*(m.fuse/18-.25));c.stroke();
  }
  // Keep the beacon upright, even while the mine drifts into position.
  c.rotate(.1*Math.sin(m.age*.065));
  const ink='#100f22',armed=m.age>50;
  const paint=m.fuse?'#ff2040':'#ff751b',lamp=armed?'#ff2648':'#ffca38';
  const pulse=.5+.5*Math.sin(m.age*(m.fuse ? .95 : .17));
  const r=(m.fuse?18:10)+6*pulse;
  const halo=c.createRadialGradient(0,-15,2,0,-15,r);
  halo.addColorStop(0,lamp+'ec');halo.addColorStop(1,lamp+'00');
  disk(c,0,-15,r,halo);
  // Keel, reflective mast, flared float and retroreflective waterline.
  shape(c,ink,-5,9,5,9,3,19,-3,19);
  c.fillStyle='#bedfff';c.fillRect(-1.5,12,3,5);
  shape(c,ink,-9,-1,-5,-14,5,-14,9,-1);
  shape(c,'#ffcb54',-7,-2,-3,-13,3,-13,7,-2);
  shape(c,ink,-4,-3,0,-11,4,-3);
  shape(c,ink,-16,2,-9,-5,9,-5,16,2,12,10,6,14,-6,14,-12,10);
  shape(c,paint,-13,3,-8,-3,8,-3,13,3,10,9,5,12,-5,12,-10,9);
  shape(c,'#ffed99',-13,3,-8,-3,8,-3,10,-1,-6,-1,-9,3);
  shape(c,'#a62928',-10,8,10,8,5,12,-5,12);
  shape(c,'#ffffff',-14,3,14,3,12,7,-12,7);
  disk(c,0,-15,5.5,ink);disk(c,0,-15,4.3,lamp);
  disk(c,0,-15,m.fuse?3.8:1.4+1.5*pulse,'#fffde5');
  c.restore();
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
  for(const e of s.enemies)if(e.raider&&e.health>0)fighter(c,e);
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
  for(const m of z.mines)buoy(c,m);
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
