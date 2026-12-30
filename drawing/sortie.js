import {readySignal} from './ready.js';
// Six-second silent demonstrations. Coordinates are local to the film frame.
// No AI, input, weapons or saved progress are advanced by the preview.
import {drawPlayer8Bit} from './player.js';
import {mask} from './ronin.js';
import {orders} from '../glitch.js';
const tau=2*Math.PI;
const clamp=x=>Math.max(0,Math.min(x,1));
function ease(x){x=clamp(x);return x*x*(3-2*x);}
const mix=(a,b,t)=>a+(b-a)*t;
export function sortie(c,id,t){
  const ink=orders[id].color,gold='#ffcd5a',red='#ff506f',white='#f1ffff';
  const launch=ease((t-.65)/.65),recall=ease((t-4)/.52),out=launch*(1-recall);
  const path=[{lane:[0,0,1,1,2][id],id:0,rank:1}];
  function line(x,y,u,v,col,w){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function ring(x,y,r,col,w=2){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
  }
  function spark(x,y,col,r){
    const grad=c.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,white);grad.addColorStop(.23,col);grad.addColorStop(1,col+'00');
    c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function burst(x,y,start,col){
    const u=(t-start)/.68;
    if(u<0||u>=1)return;
    c.save();c.globalAlpha=1-u;
    ring(x,y,6+68*u,col,4-3*u);spark(x,y,col,57*(1-u));
    for(let j=0;j<24;j++){
      const a=j*2.4,d=(36+j%6*12)*Math.sqrt(u);
      line(x+d*Math.cos(a),y+d*Math.sin(a),x+d*.79*Math.cos(a),y+d*.79*Math.sin(a),j%2?white:col,2);
    }
    c.restore();
  }
  function round(x,y,u,v,f,col,w=4){
    if(f<0||f>1)return;
    const a=mix(x,u,f),b=mix(y,v,f);
    line(mix(x,u,Math.max(0,f-.1)),mix(y,v,Math.max(0,f-.1)),a,b,col,w);
    spark(a,b,col,w*2.4);
  }
  function foe(x,y,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      c.fillStyle='#591948';c.strokeStyle=red;c.lineWidth=2;
      c.beginPath();c.moveTo(-24,0);c.lineTo(-5,8);c.lineTo(-23,21);c.lineTo(12,14);c.lineTo(21,0);c.fill();c.stroke();
      line(18,7,30+4*Math.sin(53*t),7,red,3);c.restore();
    }
    spark(-8,0,red,12);c.restore();
  }
  c.save();c.lineCap='round';
  const sky=c.createLinearGradient(0,0,440,270);
  sky.addColorStop(0,'#030618');sky.addColorStop(.6,'#152449');sky.addColorStop(1,'#070d20');
  c.fillStyle=sky;c.fillRect(0,0,480,270);
  const world=c.createRadialGradient(150,603,380,150,603,435);
  world.addColorStop(0,'#090e24');world.addColorStop(.51,'#17274c');world.addColorStop(.54,ink);
  world.addColorStop(.56,ink+'45');world.addColorStop(1,ink+'00');
  c.fillStyle=world;c.fillRect(0,0,480,270);
  for(let j=0;j<100;j++){
    const x=(j*173.6+1440-t*(22+15*(j%7)))%500-10,y=j*j*1.27%270;
    line(x,y,x+1+j%5,y,j%5?'#a2c6ff55':'#ffffffaa',j%2+0.6);
  }
  const drift=15*Math.sin(t*2),step=ease((t-.75)/1.05);
  let x=86,y=138+drift,h=x+14,k=y-53;
  const ex=403,ey=127;
  if(id===0){
    y+=35*out;k=y-53-57*out;h=x+14*(1-out);
    for(let j=0;j<7;j++){
      let u=(t-1.21-j*.31)/.42;
      round(x+30,y,ex,ey,u,ink);round(h,k,ex,ey,u,gold);
      if(u>.93&&u<1.23)spark(ex-12,ey,gold,21);
    }
    if(t>4.46)for(let i=0;i<6;i++)round(x+32,y,ex,ey,(t-4.46-i*.11)/.38,ink,6);
  }else if(id===1||id===3){
    y=130+71*step+drift*(1-step);x+=127*step;
    h=mix(x+14,86,out);k=mix(y-53,126,out);
    const tether=id===1;
    if(out){
      if(tether){line(x,y,h,k,ink+'60',13);line(x,y,h,k,white,2);}
      else if(t<3.15)ring(h,k,36,ink);
      for(let j=0;j<(tether?4:6);j++){
        const f=(t-.91-j*(tether?.48:.25))/.77,v=tether?.23+.14*j:0;
        const a=mix(h,x,v),b=mix(k,y,v);
        round(ex,ey+j*3,a,b,f,red,6);
        if(f>1&&f<1.32)spark(a,b,ink,17);
        if(f>=1&&t<4)spark(h-18+8*j,k-29,ink,6);
      }
    }
    if(!tether&&t>=4)for(let j=0;j<6;j++){
      const u=clamp((t-4)/(.8+j*.05));
      if(u<1)spark(mix(86,ex,u),126+(j-2.5)*39*Math.sin(Math.PI*u),ink,10);
    }
    if(tether){
      const power=.24+.59*recall;
      c.fillStyle='#050d19';c.fillRect(x-43,y+41,86,9);
      c.fillStyle=ink;c.fillRect(x-41,y+43,82*power,5);
      if(t>4.45&&t<5.05){line(x+30,y,ex,ey,ink+'77',15);line(x+30,y,ex,ey,white,4);}
    }
  }else if(id===2){
    x+=278*recall;y=135;
    h=mix(100,364,launch);k=y-54*(1-launch+recall);
    if(out){line(x,y,h,k,ink+'66',10);line(x,y,h,k,ink,2);ring(h,k,24,ink);}
    for(let j=0;j<3;j++){
      const a=180+j*70,b=135+12*Math.sin(j*4),when=4.17+j*.09;
      if(t<when){foe(a,b,.8);round(a,b,-20,b+15,(t*.8+j*.33)%1,red);}
      burst(a,b,when,gold);
    }
    if(t>4&&t<4.6)line(70,135,x,135,ink+'99',37);
  }else{
    h+=175*out;
    if(t>1&&t<3.38)ring(ex,ey,46,ink);
    for(let j=0;j<3;j++){
      const a=j*tau/3+t*2.2;
      const u=mix(x-45,ex+64*Math.cos(a),out),v=mix(y-50+50*j,ey+64*Math.sin(a),out);
      if(t>1.25&&t<3.38)round(u,v,ex,ey,(t*2+j*.3)%1,ink);
      line(u-16,v,u,v,ink,3);ring(u,v,9,white);spark(u,v,ink,10);
      if(t<4)round(ex,ey,0,60+j*64,(t*.55+j*.24)%1,red);
    }
    burst(x,y,4,ink);
  }
  if(id!==2){
    const death=id===4?3.38:5;
    if(t<death)foe(ex,ey,1.34);
    burst(ex,ey,death,gold);
  }
  for(const side of [-1,1])spark(x-33,y+side*10,ink,14+3*Math.sin(t*50));
  drawPlayer8Bit(c,{x,y,rotation:0,size:43,preview:path,classId:id,boosting:id===2&&recall>0&&recall<1});
  if(t>=1&&t<4){
    const max=[7,4,1,6,1][id];
    const n=Math.min(max,Math.max(0,Math.floor((t-1.68)/[.31,.48,1,.25,1][id])+1));
    const ready=[n===7,n>0,true,n>0,t>=3.38][id];
    readySignal(c,id,h,k,t,id===2||id===4?0:n,max,ready,Math.atan2(y-k,x-h));
  }
  mask(c,h,k,36,true,1,path);
  if(t>=4&&id!==2)burst(h,k,4.4,ink);
  c.restore();
}
