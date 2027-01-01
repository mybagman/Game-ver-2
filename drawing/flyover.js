// A continuous orthographic camera. At full lift the three world axes
// have equal projected lengths, with the flight path heading up and right.
import {sectorSpacing} from '../moon.js';
import {shape} from './ronin.js';
import {drawSite,dish} from './lunarBase.js';
const ink='#081329',ice='#83f3ff',gold='#ffb24e',white='#d3dee3';
const metal=['#70879e','#253d59','#122238'],light=['#b2c4cf','#415b76','#253951'];
const dark=['#425975','#15263e','#0a162b'];
function rect(c,colour,x,y,w,h){c.fillStyle=colour;c.fillRect(x,y,w,h);}
function disc(c,colour,x,y,r){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=colour;c.fill();
}
export function camera(w,h,ground,lift){
  const yaw=lift*Math.PI/4,pitch=lift*Math.asin(1/Math.sqrt(3));
  const k=1-lift*(1-Math.min(.67,1.2*h/w));
  const a=k*Math.cos(yaw),b=-k*Math.sin(yaw)*Math.sin(pitch);
  const u=k*Math.sin(yaw),v=k*Math.cos(yaw)*Math.sin(pitch),up=k*Math.cos(pitch);
  const cx=w*.5,cy=ground-lift*h*.305;
  const xy=(x,d,z=0)=>[cx+x*a+d*u,cy+x*b+d*v-z*up];
  // The three local drawing planes take dimensions in world units.
  function top(c,x,d,z){c.transform(a,b,u,v,...xy(x,d,z));}
  function front(c,x,d,z){c.transform(a,b,0,up,...xy(x,d,z));}
  function block(c,x,d,z,width,depth,height,palette=metal){
    const y=d+depth,r=x+width,t=z+height;
    const A=xy(x,d,t),B=xy(x,y,t),C=xy(r,y,t);
    if(lift>0){
      shape(c,palette[2],...A,...B,...xy(x,y,z),...xy(x,d,z));
      shape(c,palette[0],...A,...B,...C,...xy(r,d,t));
    }
    shape(c,palette[1],...B,...C,...xy(r,y,z),...xy(x,y,z));
  }
  function visible(x,d,r){
    const [px,py]=xy(x,d);
    return px>=-r*k&&px<=w+r*k&&py>=-r*k&&py<=h+r*k;
  }
  return {xy,front,top,block,visible,k,lift};
}

// Roads and recessed cable ducts under the viaduct. The projected texture
// scrolls in lockstep with the bridge piers and the two command decks.
function apron(c,m,start,len,w){
  c.save();m.top(c,start,0,0);
  rect(c,'#08102455',-w*.32,-188,len+w*.64,430);
  for(const side of [-1,1]){
    const d=side*318;
    rect(c,'#314058',-w*1.3,d-47,len+2.6*w,94);
    for(let i=-14;i<35;i++){
      const x=i*112;
      rect(c,'#475975',x,d-44,110,88);
      rect(c,'#8494a5',x,d-1,47,3);
    }
    for(const y of [-37,37])rect(c,'#a9b3be',-w*1.3,d+y,len+2.6*w,2);
    // A service road turns off to each row of fuel storage.
    for(let i=0;i<5;i++){
      const x=len*.5+(i-2)*w*.64;
      rect(c,'#29384f',x-21,d,42,d>0?770:-770);
      rect(c,'#92a4bb',x-18,d,2,d>0?770:-770);
    }
  }
  c.restore();
}
function silo(c,m,x,d,tall,seed){
  const r=tall?55:34,H=tall?92:53;
  const [sx,sy]=m.xy(x,d);
  const rx=r*m.k,ry=rx*.58*m.lift;
  const oval=(z,colour,scale=1)=>{
    const [a,b]=m.xy(x,d,z);
    c.beginPath();c.ellipse(a,b,rx*scale,ry*scale,0,0,Math.PI*2);
    c.fillStyle=colour;c.fill();
  };
  const top=m.xy(x,d,H)[1];
  oval(0,ink,1.13);rect(c,ink,sx-rx,top,2*rx,sy-top);
  rect(c,'#6c8299',sx-rx*.94,top,rx*1.12,sy-top);
  rect(c,'#a4b6c2',sx-rx*.8,top,rx*.23,sy-top);
  for(let i=0;i<2;i++){
    const y=top+(sy-top)*(.21+i*.49);
    c.beginPath();c.ellipse(sx,y,rx,ry,0,0,Math.PI);
    c.lineWidth=3;c.strokeStyle=i?ink:seed%2?'#e55838':gold;c.stroke();
  }
  oval(H,ink,1.05);oval(H,'#a6bac9',.94);oval(H,'#627e98',.76);
  oval(H,ink,.31);oval(H,seed%2?gold:ice,.19);
}
// Visible landmarks along the two service roads belong to the next site.
function yard(c,m,x,d,i,site,tick){
  if(!m.visible(x+138,d+70,240))return;
  const h=i%2?36:72;
  c.save();m.top(c,x,d,0);
  rect(c,'#0b183680',30,23,284,198);
  rect(c,'#415573',-6,-6,291,174);
  rect(c,'#bbcae0',-6,157,291,5);
  c.restore();
  if(site===1&&i%2===0){
    // Ammunition containers, stacked in staggered rows.
    for(let j=0;j<3;j++)for(let l=2;l>=0;l--){
      const a=x+8+88*l,b=d+7+50*j,H=23+19*((j+l)%3);
      m.block(c,a,b,0,79,44,H,l===1?light:['#d3804f','#984029','#622f32']);
      c.save();m.top(c,a,b,H);
      for(let u=10;u<76;u+=13)rect(c,ink+'88',u,3,4,37);
      rect(c,gold,0,4,78,4);c.restore();
    }
    return;
  }
  if(site===2&&i%2===0){
    // Striped aircraft revetments and silhouettes of the docked wing.
    m.block(c,x,d,0,274,160,19,dark);
    c.save();m.top(c,x,d,20);
    for(let j=0;j<3;j++){
      const a=j*90;
      rect(c,ink,a+5,7,81,145);rect(c,ice,a+14,13,63,4);
      shape(c,'#91a5b9',a+45,23,a+79,117,a+58,102,a+54,134,a+36,134,a+32,102,a+11,117);
      rect(c,'#d9583a',a+41,60,8,68);
      rect(c,white,a+42,61,6,19);
    }
    c.restore();
    return;
  }
  if(site===3&&i%2===0){
    for(let j=2;j>=0;j--){
      const a=x+46+j*93;
      m.block(c,a-35,d+36,0,70,76,48,light);
      c.save();c.translate(...m.xy(a,d+74,73));c.scale(m.k,m.k);
      dish(c,0,0,1.35,tick+7*i);c.restore();
    }
    return;
  }
  if(site===4&&i%2===0){
    for(let j=1;j>=0;j--){
      const a=x+j*142;
      m.block(c,a,d+15,0,124,130,55);
      m.block(c,a+8,d+23,55,108,114,16,dark);
      m.block(c,a+25,d+40,71,74,80,48,light);
      c.save();m.front(c,a+60,d+82,119);
      rect(c,ink,-2,-56,5,56);rect(c,white,-1,-52,1,45);
      disc(c,tick%48<23?'#ff553f':gold,0,-56,5);c.restore();
      c.save();m.front(c,a,d+120,119);
      rect(c,ink,25,6,74,18);rect(c,'#ff6544',28,10,68,6);c.restore();
    }
    return;
  }
  if((i+site)%3===0){
    for(let j=2;j>=0;j--)silo(c,m,x+52+j*82,d+77,j===1,i+j);
    return;
  }
  for(let j=1;j>=0;j--){
    const l=x+j*139;
    m.block(c,l,d,0,127,147,h);
    m.block(c,l+9,d+10,h,108,126,9,light);
    c.save();m.top(c,l,d,h+10);
    for(let k=0;k<5;k++)rect(c,'#425877',24,29+k*18,79,10);
    rect(c,'#c45134',3,5,9,135);
    c.restore();
    c.save();m.front(c,l,d+147,h);
    rect(c,ink,10,6,104,h-6);
    for(let k=0;k<6;k++)rect(c,k===3?ice:gold,17+k*16,10,10,3);
    c.restore();
  }
}
function link(c,m,x,span,z,number){
  const n=12,step=span/n;
  // Flare the road out onto the regolith at the two outer gates.
  const q=z.crossing;
  if(!q.from||!q.to){
    const sign=q.from?1:-1,end=q.from?x+span:x;
    c.save();m.top(c,end,0,0);
    shape(c,'#2e4158',0,-103,sign*362,-165,sign*362,165,0,103);
    for(const d of [-1,1]){
      shape(c,white,0,98*d,sign*348,157*d,sign*348,162*d,0,103*d);
      for(let i=0;i<7;i++)rect(c,gold,i*51*sign,d*(75+i*9),25*sign,5);
    }
    c.restore();
  }
  for(let i=0;i<n;i++){
    const left=x+step*i;
    if(i%3===0)m.block(c,left,-84,0,step*.52,180,21,dark);
    m.block(c,left,-81,19,step+.5,165,13,dark);
  }
  c.save();m.top(c,x,0,33);
  rect(c,ink,0,-66,span,132);
  for(let i=0;i<n;i++){
    rect(c,'#304364',step*i,-62,step-1,124);
    const k=i*step;
    for(const y of [-59,56]){
      rect(c,'#ebede1',k,y,step-2,3);
      rect(c,'#f38b38',k,y*.72,step*.63,4);
    }
    if(i<2||i>9){
      const a=k+step*.32;
      shape(c,i%2?ice:white,a,-26,a+22,0,a,26,a-10,26,a+12,0,a-10,-26);
    }
  }
  // Deck numerals identify the destination even with the HUD hidden.
  c.fillStyle=white;c.font='900 89px monospace';c.textAlign='center';
  c.fillText(number,span*.5,32,span*.32);
  for(const sign of [-1,1]){
    const x=span*(sign<0 ? .23 : .77);
    for(let i=-2;i<=2;i++)
      shape(c,'#94aabb',x+i*11-9,-20,x+i*11-3,-20,x+i*11+9,20,x+i*11+3,20);
  }
  c.restore();
  for(const d of [-103,83]){
    m.block(c,x,d,23,span,20,20);
    c.save();m.top(c,x,d,44);
    rect(c,'#c8d4dc',0,1,span,4);
    for(let j=0;j<n;j++){
      const active=(j-Math.floor(z.tick/4)+6000)%n<3;
      rect(c,ink,j*step,0,5,20);
      rect(c,active?ice:'#3779a2',j*step+9,8,step-17,8);
    }
    c.restore();
    for(const f of [.08,.92]){
      const a=x+span*f;
      m.block(c,a,d,0,18,20,68,light);
      const [x0,y0]=m.xy(a+10,d+10,72);
      disc(c,'#ff742c66',x0,y0,8);disc(c,gold,x0,y0,3);
    }
  }
}
export function complex(c,z,w,h,ground,soil){
  const q=z.crossing,t=q?.tilt||0;
  const m=camera(w,h,ground,t);
  if(!q){drawSite(c,z.base,z.tick,w,h,ground,m,-w*.5,false);return;}
  const span=sectorSpacing*w,x=-span*q.travel-w*.5;
  const start=x+w,length=span-w,site=q.to?.index??5;
  // The highlands drop out behind the rising ground plane.
  if(t>.002){
    c.save();
    const horizon=ground-t*h*.98;
    c.beginPath();c.rect(0,horizon,w,h-horizon);c.clip();
    c.globalAlpha=Math.min(1,t*3);
    c.save();
    const tile=Math.max(w*1.08,h*1.65,960),offset=z.across%tile;
    m.top(c,-offset,0,0);
    for(let i=-2;i<=2;i++)for(let j=-2;j<=1;j++){
      if(m.visible((i+.5)*tile-offset,(j+.5)*tile,tile*.72))
        c.drawImage(soil,i*tile,j*tile,tile+1,tile+1);
    }
    c.restore();
    const g=c.createLinearGradient(0,horizon,0,h);
    g.addColorStop(0,'#9facc1bf');g.addColorStop(.35,'#14284a33');g.addColorStop(1,'#0617307d');
    rect(c,g,0,horizon,w,h-horizon);
    apron(c,m,start,length,w);
    for(let i=3;i>=-3;i--)yard(c,m,start+length*.5+i*w*.53-146,-543-(i%2)*60,i+6,site,z.tick);
    c.restore();
  }
  if(q.from&&m.visible(x+w*.5,0,w*.76))drawSite(c,q.from,z.tick,w,h,ground,m,x,false);
  if(q.to&&m.visible(x+span+w*.5,0,w*.76))drawSite(c,q.to,z.tick,w,h,ground,m,x+span,true);
  if(t>.002){
    c.save();c.globalAlpha=Math.min(1,t*3);
    link(c,m,start,length,z,q.to?'0'+(q.to.index+1):'OUT');
    c.globalAlpha=Math.min(1,Math.max(0,(t-.23)*4));
    for(let i=3;i>=-3;i--)yard(c,m,start+length*.5+i*w*.57-146,420+(i%2)*61,i+7,site,z.tick);
    c.restore();
  }
}
