import {farSide} from './farSide.js';
// The Moon is painted in depth layers. Large, static relief maps are baked
// once and shared by the approach, cockpit, surface run and orbital duel.
import {floorAt,terrain,lunarTilt} from '../moon.js';
import {shape} from './ronin.js';
import {complex} from './flyover.js';

const tau=Math.PI*2;
const noise=n=>{const a=Math.sin(n*17.9473+21.2)*43124.21;return a-Math.floor(a);};
const clamp=x=>Math.min(1,Math.max(0,x));
const mod=(n,m)=>(n%m+m)%m;
function box(c,ink,x,y,w,h){c.fillStyle=ink;c.fillRect(x,y,w,h);}
function oval(c,x,y,r,ry,ink){
  c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);c.fillStyle=ink;c.fill();
}
function glow(c,x,y,r,ink){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');
  box(c,g,x-r,y-r,2*r,2*r);
}
const layers=new Map();
function layer(key,w,h,paint){
  if(layers.has(key))return layers.get(key);
  const image=document.createElement('canvas');
  image.width=w;image.height=h;
  paint(image.getContext('2d'),w,h);
  layers.set(key,image);
  return image;
}
function crater(c,x,y,r,ratio=1){
  c.save();c.translate(x,y);c.scale(1,ratio);
  oval(c,0,0,r*1.08,r*1.04,'#eef1f477');
  oval(c,r*.13,r*.07,r,r,'#1621389c');
  oval(c,r*.22,r*.17,r*.83,r*.8,'#b1b6c77c');
  oval(c,r*.08,r*.1,r*.67,r*.67,'#35415672');
  c.beginPath();c.arc(0,0,r,2.74,4.8);c.lineWidth=Math.max(.65,r*.073);c.strokeStyle='#fffee1aa';c.stroke();
  if(r>10){
    shape(c,'#eef4ed99',-r*.17,r*.05,r*.02,-r*.14,r*.23,r*.15);
    shape(c,'#0f182966',r*.02,-r*.14,r*.34,r*.2,r*.09,r*.1);
  }
  c.restore();
}
function moon(c,n){
  const d=n/2;
  c.translate(d,d);c.beginPath();c.arc(0,0,d-1,0,tau);c.clip();
  box(c,'#8d99ad',-d,-d,n,n);
  // Basalt patches, weathering, then ejecta and impact scars.
  for(let i=0;i<185;i++){
    const x=(noise(i)-.5)*n,y=(noise(i+451)-.5)*n;
    oval(c,x,y,3+noise(i+17)*99,8+noise(i+50)*60,i%3?'#3545601f':'#f2efe129');
  }
  for(let i=0;i<22;i++){
    const x=Math.sin(i*15.6)*160,y=85*Math.cos(i*3.7)-68;
    for(let j=0;j<8;j++)oval(c,x+56*Math.sin(j*30),y+19*Math.cos(i+j),
      noise(i+j)*66+16,noise(j)*55+19,'#323d561a');
  }
  for(let i=0;i<34000;i++){
    box(c,i%2?'#ffffff25':'#0f172a37',(noise(i)-.5)*n,(noise(i+38091)-.5)*n,noise(i+11)*5+1,1.6);
  }
  for(let i=0;i<1800;i++){
    const x=(noise(i*13)-.5)*n,y=(noise(i*13+8)-.5)*n;
    const k=Math.sqrt(Math.max(0,1-(x*x+y*y)/d**2));
    if(!k)continue;
    c.save();c.translate(x,y);c.rotate(Math.atan2(y,x)+Math.PI/2);
    crater(c,0,0,1.4+noise(i+1603)**8*16,k);c.restore();
  }
  for(const [x,y,r] of [[-54,138,31],[-199,-113,24],[189,82,38]]){
    for(let i=0;i<80;i++){
      const a=noise(i)*tau,r1=r*(1+noise(i*3)*9);
      shape(c,'#fefcea33',x,y,x+Math.cos(a)*r1,y+Math.sin(a)*r1,x+r*.32,y+r*.1);
    }
    crater(c,x,y,r);
  }
  const g=c.createRadialGradient(-d*.54,-d*.47,d*.19,-d*.23,-d*.21,d*1.25);
  g.addColorStop(0,'#fbf4d935');g.addColorStop(.43,'#17284c33');
  g.addColorStop(.73,'#0a183ac8');g.addColorStop(1,'#040d21fa');
  box(c,g,-d,-d,n,n);
}
function earth(c){
  c.translate(129,129);c.beginPath();c.arc(0,0,126,0,tau);c.clip();
  box(c,'#226cca',-130,-130,260,260);
  for(let i=0;i<145;i++){
    const x=Math.sin(i*6.82)*61+Math.cos(i*.23)*34,y=Math.cos(i*1.6)*110;
    if(Math.sin(.048*x+.039*y)+Math.sin(.07*y)<-.3)oval(c,x,y,12+noise(i)*16,noise(i+7)*16+6,'#77c7b4a3');
  }
  for(let i=0;i<580;i++){
    const x=(noise(4*i+1)-.5)*260,y=(noise(i+15)-.5)*260;
    const a=Math.sin(y*.119+Math.sin(x*.042)*2);
    if(a>-.6)oval(c,x,y,noise(i)*14+3,1+noise(i+34)*3.3,a>.5?'#f6ffffa0':'#deffff42');
  }
  const shade=c.createRadialGradient(-98,-88,27,-50,-29,181);
  shade.addColorStop(0,'#92eefa52');shade.addColorStop(.55,'#1066bc12');
  shade.addColorStop(.68,'#0b245eaa');shade.addColorStop(.91,'#070d25f9');
  box(c,shade,-128,-128,256,256);
  c.lineWidth=5;c.strokeStyle='#87e6ff';c.stroke();
}
function sky(c,w,h,z,view){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#020717');g.addColorStop(.54,'#0b1635');g.addColorStop(1,'#223b5f');
  box(c,g,0,0,w,h);
  glow(c,w*.21,h*.4,w*.53,'#453e873d');
  const dx=z.across,dy=z.down;
  for(let i=0;i<244;i++){
    const d=.12+.34*noise(i+1),r=i%13?1.4:2;
    const x=mod(w*noise(i+41)-dx*d+view.x*55*d,w),y=mod(h*noise(i*2+123)+dy*d+view.y*40*d,h);
    box(c,i%7?'#92b3df8c':'#ffeddc',x,y,r,r);
    if(i%43===0){box(c,'#dcf4ff',x-2,y,7,1);box(c,'#dcf4ff',x+.7,y-3,1,7);}
  }
  const side=z.side,dark=z.dark;
  if(side<1){
    const r=Math.min(w,h)*(.52+1.15*side+.26*dark);
    const x=w*(.6-.37*dark-.19*side)+view.x*11,y=h*(.78-.11*dark)+r*.56*side+view.y*9+19*Math.sin(dy*.0024);
    c.save();c.globalAlpha=clamp((1-side)*2.2);
    glow(c,x,y,r*1.29,dark>.6?'#ff805ba9':'#659ef3ba');
    if(dark){
      c.save();c.globalAlpha*=dark;
      glow(c,x+r*.739,y-r*.674,r*.72,'#ff8245a6');c.restore();
    }
    oval(c,x,y,r+1.8,r+1.8,dark>.6?'#ffc287':'#b4cfea');
    c.drawImage(layer('moon',672,672,moon),x-r,y-r,2*r,2*r);
    c.save();c.beginPath();c.arc(x,y,r,0,tau);c.clip();
    oval(c,x+r*(.57-.646*dark),y+r*(.5-.45*dark),r*.995,r*.995,
      'rgba(2,7,23,'+(.70+dark*.135)+')');
    c.restore();
    if(dark){
      const sx=x+r*.739,sy=y-r*.674;
      c.globalAlpha*=dark;glow(c,sx,sy,62,'#fffbbcdd');
      shape(c,'#ffe6bdcc',sx-158,sy,sx,sy-2,sx+166,sy,sx,sy+2);
      oval(c,sx,sy,6,6,'#fff9ca');
    }
    c.restore();
  }
  if(dark<.95){
    c.save();c.globalAlpha=(1-dark)*clamp((side-.86)*7.15);
    const x=w*(.28+.10*z.high)-dx*.013+view.x*7,y=h*(.325-.075*side)+view.y*6;
    const r=h*(.086+.024*side);
    glow(c,x,y,r*1.45,'#3da4ffc2');
    c.drawImage(layer('earth',258,258,earth),x-r,y-r,2*r,2*r);c.restore();
  }
}

// Periodic ridges loop without seams. Fractured rock faces share a single
// sun direction while successive slopes scroll at different rates.
function ridge(c,w,h,near){
  const count=160,step=w/count;
  const edge=i=>{
    const a=tau*i/count;
    return h*(.51-.17*Math.cos(3*a)-.12*Math.cos(8*a+.7)-.065*Math.sin(19*a)
      -.066*noise(mod(i,count))-.046*Math.sin(43*a));
  };
  const top=near?'#65728b':'#7c8dac',light=near?'#a4acb8':'#b0bfd2';
  const shade=near?'#24324d':'#455677',dark=near?'#182338':'#334364';
  for(let i=0;i<count;i++){
    const x=i*step,y=edge(i),end=edge(i+1),l=x-h*(.15+.14*noise(i));
    shape(c,shade,x,y,x+step+1,end,x+step+1,h,x,h);
    shape(c,end<y?top:dark,x,y,x+step+1,end,l+step,h,l,h);
    if(end<y)shape(c,light,x,y,x+step,end,l+22,y+(h-y)*.52);
    shape(c,end>y?shade:top,x,y,x+step,end,l+20,h);
  }
  for(let i=0;i<500;i++){
    const ix=Math.floor(noise(1173+i)*count),x=ix*step,y=edge(ix)+10+noise(i)*100;
    shape(c,i%2?'#050c2526':'#c8d3dc2b',x,y,x+noise(i+29)*15,y+3,x-15,y+27);
  }
}
function regolith(c,w,h){
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#929aab');g.addColorStop(.4,'#646c83');g.addColorStop(1,'#232e49');box(c,g,0,0,w,h);
  for(let i=0;i<190;i++)crater(c,noise(i)*w,noise(i+200)*h,2+noise(i+933)**4*61,.13+noise(i+45)*.17);
  for(let i=0;i<3800;i++){
    const x=noise(i+7)*w,y=noise(i+4098)*h;
    box(c,i%3?'#090e2738':'#ffefe749',x,y,1+noise(i+331)*14,noise(i+117)*3);
  }
  for(let i=0;i<140;i++){
    const x=noise(i+20)*w,y=noise(i+53)*h,d=1+noise(i+67)**5*16;
    shape(c,'#192239',x-3*d,y+1,x,y-d,x+d,y);
    shape(c,'#b3bac7',x-d,y,x,y-d,x+d*.5,y);
  }
}
function rilles(c,w,h){
  for(let j=0;j<3;j++){
    const x=w*(.16+j*.34);
    for(let i=0;i<16;i++){
      const path=y=>x+68*Math.sin(y*.04+j)+17*Math.sin(y*.24);
      const y=h*i/16,d=h/16,a=path(y),b=path(y+d),r=4+i*1.1;
      shape(c,'#c7c5c2',a-r-6,y,a+r,y,b+r,y+d+1,b-r-7,y+d+1);
      shape(c,'#0d142b',a-r,y,a+r,y,b+r,y+d+1,b-r,y+d+1);
    }
    oval(c,x+32,53,61,17,'#cbd2db');oval(c,x+30,51,59,16,'#080e20');
    oval(c,x+16,55,41,8,'#2a303d');
  }
}
function repeat(c,image,x,y,w,h,scale=1){
  const span=image.width*scale;
  for(let left=-mod(x,span);left<w;left+=span)c.drawImage(image,left,y,span+.5,h);
}
function flats(c,w,h){
  box(c,'#626f88',0,0,w,h);
  for(let i=0;i<330;i++){
    const r=1+noise(i+83)**5*34;
    const x=r*1.3+noise(i+655)*(w-r*2.6),y=r*1.3+noise(i+221)*(h-r*2.6);
    crater(c,x,y,r);
  }
  for(let i=0;i<4800;i++){
    const x=noise(i)*w,y=noise(3472+i)*h;
    box(c,i%3?'#060c2530':'#fff4d736',x,y,1+noise(i+19)*5,2);
  }
}
function surface(c,w,h,z,p,view){
  const side=z.side,high=z.high,offset=z.across;
  const ground=floorAt(z,h),k=h/540;
  c.save();c.globalAlpha=clamp(side*2);
  const top=ground-h*(.144+.36*high);
  const haze=c.createLinearGradient(0,top,0,ground);
  haze.addColorStop(0,'#538ed500');haze.addColorStop(1,'#96abd886');
  box(c,haze,0,top,w,ground-top);
  for(let i=0;i<2;i++){
    const img=layer('ridge'+i,1440,220,(ctx,a,b)=>ridge(ctx,a,b,i));
    const height=h*(i?.137+.275*high:.195+.35*high);
    const y=ground-height-(i?0:19*k)+view.y*5;
    repeat(c,img,offset*(i?.42:.135)-view.x*16,y,w,height+33*k,k*(i?1:.81));
  }
  const img=layer('soil',1536,170,regolith);
  repeat(c,img,offset*.62,ground-.054*h,w,.081*h,k*.78);
  if(p>.277&&p<.456){
    const scroll=mod(offset*.71,1.27*w);
    for(let i=-1;i<2;i++)crater(c,(i+1.09)*w*1.27-scroll,ground-.023*h,w*.148,.083);
  }
  box(c,'#d2d7e1',0,ground-2,w,5);
  repeat(c,img,offset,ground,w,h*(.176+(z.crossing?.tilt||0)),k);
  if(p>.36&&p<.57){
    c.globalAlpha=clamp((p-.36)*16)*clamp((.57-p)*18);
    repeat(c,layer('rilles',1400,150,rilles),offset,ground,w,h*.18,k);
  }
  c.restore();
}
function wells(c,z){
  for(const q of z.wells){
    c.save();c.translate(q.x,q.y);c.scale(1,.92);
    const r=q.radius;
    glow(c,0,0,r,'#b95bf580');
    for(let i=0;i<4;i++){
      const u=mod(i*.25-(z.tick-q.born)*.008,1);
      c.globalAlpha=.14+.45*Math.sin(u*Math.PI);
      c.lineWidth=1.7;c.strokeStyle='#d0a2ff';c.beginPath();c.arc(0,0,(.19+.8*u)*r,0,tau);c.stroke();
    }
    c.globalAlpha=.75;
    for(let i=0;i<3;i++){
      const y=mod(z.tick*.65+18*i,54)-31;
      shape(c,'#f6deff',-12,y,0,y+5,12,y,0,y+11);
    }
    c.restore();
  }
}
const still={x:0,y:0};
export function moonSky(c,w,h,r){
  const z=r.moon,view=r.scenery||still;
  if(z.battle?.lift){
    if(z.battle.lift<1){
      c.save();
      const scale=1+z.battle.lift*1.15;
      c.translate(.38*w,.5*h);c.scale(scale,scale);c.translate(-.38*w,-.5*h);
      sky(c,w,h,z,view);c.restore();
    }
    farSide(c,z.battle,w,h);return;
  }
  const tilt=lunarTilt(z);
  if(tilt*.98*h<floorAt(z,h)){
    c.save();c.translate(0,-tilt*h*.98);
    sky(c,w,h,z,view);
    if(z.side)surface(c,w,h,z,r.progress,view);
    c.restore();
  }
  if(z.base||z.crossing)complex(c,z,w,h,floorAt(z,h),(z.crossing||z.base?.command)&&layer('flats',640,640,flats));
  if(z.wells?.length)wells(c,z);
}
export function lunarPanorama(c,w,h,t,p,view=still){
  moonSky(c,w,h,{moon:{...terrain(p),down:t*1.65,across:t*1.7,tick:t},progress:p,scenery:view});
}
