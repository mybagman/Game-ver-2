import {sfx,dialogue} from '../sound.js';
import {shape,ronin,mask} from './ronin.js';
import {ring} from './armada.js';
import {heirloom} from './heirlooms.js';
import {fateLine,finishFate} from '../lunar.js';
import * as s from '../state.js';

const tau=Math.PI*2,ink='#070c22';
const rand=i=>{const v=Math.sin(i*835.41+197)*3421;return v-Math.floor(v);};
function disc(c,x,y,r,fill){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function line(c,a,b,col,width=2){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineWidth=width;c.strokeStyle=col;c.stroke();
}
function bloom(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,1,x,y,r);
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function planet(c,x,y,r,earth){
  c.save();c.translate(x,y);c.scale(r/100,r/100);
  disc(c,0,0,100,earth?'#19699b':'#afbcd4');c.clip();
  for(let j=0;j<75;j++){
    const x=rand(j)*200-100,y=rand(j+82)*200-100;
    if(earth){
      c.beginPath();c.ellipse(x,y,7+rand(j)*27,3+rand(j+8)*9,-.3,0,tau);
      c.fillStyle=j%3?'#80c5e758':'#71aa9288';c.fill();
    }else{
      const r=2+rand(j*3)**5*13;
      disc(c,x,y,r,'#e9edf36a');disc(c,x+1,y-1,r,'#515e7988');
    }
  }
  const g=c.createRadialGradient(-78,-74,10,-79,-70,172);
  g.addColorStop(0,'#ffffff30');g.addColorStop(.47,'#34487433');
  g.addColorStop(.63,'#09112ac4');g.addColorStop(1,'#030919fc');
  disc(c,0,0,100,g);ring(c,0,0,100,earth?'#85e5ff':'#c5cdff',earth?3:1.5);c.restore();
}
// Three depths pass the camera at different rates, even during boss holds.
function lunarTraffic(c,t,p){
  for(let i=0;i<65;i++){
    const z=rand(i+91),x=rand(i+703)*960,y=((rand(i+188)*640+t*(1+z*3.3))%640+640)%640-50;
    c.fillStyle=z>.8?'#cff7ff98':'#89bfff66';c.fillRect(x,y,1+z,z*z*10+1);
  }
  for(let i=0;i<21;i++){
    const z=rand(155+i),speed=.9+z*z*3.1;
    const y=((rand(i+77)*900+t*speed)%900+900)%900-170;
    if(y< -90||y>630)continue;
    const x=rand(i+617)*990-15+Math.sin(i+y*.004)*46;
    c.save();c.translate(x,y);c.rotate(t*.003*(i%2?1:-1)+i*2.3);
    const k=.13+z*z*.67;c.scale(k,k);
    if(p<.44&&i%3===0){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        c.fillStyle='#426493';c.fillRect(7,-2,58,4);
        for(let j=0;j<4;j++){
          c.fillStyle='#668eb9';c.fillRect(14+j*14,-17,13,34);
          c.fillStyle='#19356a';c.fillRect(15+j*14,-16,11,31);
        }
        c.restore();
      }
      shape(c,'#98b1ca',-10,-23,9,-20,10,21,-9,24);
      shape(c,'#3b4c77',0,-22,10,-20,10,22,0,23);
      disc(c,-5,15,3,'#ff9d61');
    }else{
      shape(c,'#131932',-38,-9,-21,-34,16,-30,37,-5,28,22,-3,37,-33,18);
      shape(c,'#58688b',-38,-9,-21,-34,16,-30,1,-14,-20,6);
      shape(c,'#313e63',-20,6,1,-14,16,-30,37,-5,9,8,-3,37);
      shape(c,'#8b9abb',-38,-9,-21,-34,16,-30,-17,-28);
      shape(c,'#23294a',-20,6,9,8,-3,37,-33,18);
    }
    c.restore();
  }
}
export function moonSky(c,t,p,storm,boss){
  c.fillStyle='#04091d';c.fillRect(0,0,960,540);
  if(boss){
    for(let i=0;i<33;i++){
      const x=rand(i)*1100-80,y=445-.37*x+100*Math.sin(x*.009+t*.003)+rand(i+20)*136-68;
      bloom(c,x,y,100+110*rand(i+43),['#9832ad57','#e2498051','#3b77ed59'][i%3]);
    }
    bloom(c,170,393,204,'#386bdd80');
    for(let j=0;j<72;j++){
      const x=rand(j+137)*1000;
      const y=446-.37*x+86*Math.sin(x*.009+t*.003)+rand(j)*57;
      const r=18+rand(j*7)*47;
      disc(c,x,y,r,'#9a7fff13');
      disc(c,x+7,y+14,r,'#05092844');
    }
    for(let i=0;i<140;i++){
      const x=rand(i+99)*960,y=489-.37*x+146*Math.sin(x*.009+t*.003)*rand(i);
      c.fillStyle=i%3?'#fff5dcaa':'#e1a2ff88';c.fillRect(x,y,2,2);
    }
  }else bloom(c,470,355,521,'#1038748e');
  for(let i=0;i<172;i++){
    const y=((rand(i)*600+t*(.08+rand(53+i)**6*2))%600+600)%600;
    c.fillStyle=i%4?'#a6c6ff87':'#fff8c7';
    c.fillRect(rand(i+2)*960,y,1+i%2,1+i%3);
  }
  if(!boss)planet(c,211-135*p,735-p*276,571-525*p,true);
  planet(c,735+80*Math.cos(p*3),118+53*p,boss?138:15+p*p*103,false);
  if(storm){
    c.save();c.translate(480,270);
    bloom(c,0,0,400,'#ff542391');
    c.rotate(storm*.0036);
    for(let j=0;j<8;j++){
      c.rotate(tau/8);c.beginPath();c.moveTo(22,0);
      c.bezierCurveTo(18,140,380,165,570,-170);
      c.strokeStyle=j%2?'#ffbd624d':'#ff6a3950';c.lineWidth=16;c.stroke();
      c.strokeStyle='#ffdf9466';c.lineWidth=2;c.stroke();
    }
    for(let i=0;i<86;i++){
      const a=rand(i)*tau+storm*.0015,r=36+rand(i+91)*495;
      c.beginPath();c.arc(0,0,r,a,a+.055+rand(i+17)*.14);
      c.strokeStyle='#ffcc8270';c.lineWidth=i%3+1;c.stroke();
    }
    disc(c,0,0,24,'#200e26');ring(c,0,0,28,'#ffdd86',5);c.restore();
  }
  lunarTraffic(c,t,p);
  c.fillStyle='#02092046';c.fillRect(0,0,960,540);
}
export function lunarShip(c,e){
  const l=e.pilot==='L',a=e.pilot==='A',h=!e.lam,col=e.color||'#ff2345';
  c.save();c.translate(e.x,e.y);c.rotate(e.heading-Math.PI/2);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    if(e.id===43){
      shape(c,ink,5,-21,31,-33,32,14,9,27);
      shape(c,'#62764d',8,-15,27,-26,28,12,11,22);
      shape(c,col,14,-9,25,-14,26,-7,14,-2);
      c.fillStyle='#bac7bd';c.fillRect(19,9,5,26);
    }else if(l){
      disc(c,23,0,20,ink);disc(c,23,0,16,'#1768a6');ring(c,23,0,13,col,3);
      disc(c,23,6,7,'#d4ffff');
    }else if(a){
      shape(c,ink,4,19,30,-21,17,13,28,25,9,21);
      shape(c,col,7,15,25,-12,13,15,22,21);
    }else if(h){
      shape(c,ink,1,14,24,-18,50,-30,41,4,12,27,5,25);
      shape(c,col,6,11,25,-15,46,-25,36,1,12,23);
      shape(c,'#8c0d39',12,18,29,-11,43,-22,34,0);
      shape(c,'#ffb167',17,4,25,-15,43,-23);
      shape(c,'#ff5b87',16,-7,36,-43,29,-18,7,7);
    }else{
      shape(c,ink,0,-8,17,-29,29,-11,24,23,7,11);
      shape(c,'#337675',7,-8,17,-23,25,-9,20,16,8,6);
      for(let i=0;i<3;i++)shape(c,col,10,-8+6*i,21,-4+6*i,22,-1+6*i,9,-5+6*i);
    }
    shape(c,'#87eeff',6,-11,11,-33,14,-12);
    c.restore();
  }
  shape(c,ink,-12,-18,0,-27,12,-18,14,7,0,h?43:30,-14,7);
  shape(c,col,-9,-15,0,-21,9,-15,10,7,0,h?36:24,-10,7);
  shape(c,'#22233e',0,-14,8,0,0,15,-8,0);
  shape(c,'#ffefc6',0,-8,5,0,0,9,-5,0);
  c.restore();
}

function pulse(c,a,b,t,col){
  line(c,a,b,col+'66',1.6);
  const k=t%36/36;
  disc(c,a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,3,col);
}
function projected(c,group){
  const wards=new Set();
  for(const d of group?.drones||[]){
    if(d.health>0&&d.healing) pulse(c,d,d.healing,s.frameCount,'#7eff9e');
    if(d.health>0&&d.lock){
      line(c,d,d.lock,'#ff985766');ring(c,d.lock.x,d.lock.y,15,'#ff9857');
    }
    const q=d.ward;
    if(!q||q.health<=0||d.health<=0||!d.screen&&!d.flash)continue;
    pulse(c,d,q,s.frameCount+d.index*9,'#bfadff');
    const r=(q.size||60)/2+11;
    if(d.flash)ring(c,q.x,q.y,r+9-d.flash,'#fff1ff',3);
    if(wards.has(q)||!d.screen)continue;
    wards.add(q);
    disc(c,q.x,q.y,r,'#9160ff23');
    for(let i=0;i<6;i++){
      const a=i*tau/6+s.frameCount*.014;
      c.beginPath();c.arc(q.x,q.y,r,a,a+.9);
      c.lineWidth=3;c.strokeStyle='#c6baff';c.stroke();
    }
  }
}
function airstrike(c,g){
  const e=g.army;
  if(!e||e.gone||e.x==null)return;
  c.save();c.translate(e.x,e.y);c.rotate(e.heading);
  for(const y of [-34,34]){
    shape(c,'#77efbd4a',-59,y-13,-204,y,-59,y+13);
    shape(c,'#f0ffc7',-54,y-6,-139,y,-54,y+6);
  }
  c.scale(2.1,2.1);
  lunarShip(c,{...e,x:0,y:0,heading:0});c.restore();
}
function drawSpiral(c,u){
  const t=u.age,colors=['#ff5367','#89ffbb','#ffc865','#58ddff'];
  c.save();
  bloom(c,u.x,u.y,138,'#ff47755a');
  if(u.shield>0){
    const radius=u.radius+47;
    for(let j=0;j<4;j++){
      const start=t*.043+j*tau/4;
      c.beginPath();c.arc(u.x,u.y,radius,start,start+1.5);
      c.strokeStyle=colors[j];c.lineWidth=2+4*u.shield/160;c.stroke();
    }
  }
  for(const [i,path] of u.trails.entries()){
    const e=u.pilots[i];
    for(let j=1;j<path.length;j++){
      c.globalAlpha=j/path.length*.65;
      line(c,path[j-1],path[j],colors[i],1+j*.49);
    }
    c.globalAlpha=1;
    line(c,e,u.pilots[(i+1)%4],colors[i]+'aa',2);
    if(u.shield>0)ring(c,e.x,e.y,40,'#9bffce',2);
  }
  for(const net of u.webs){
    for(const [a,b] of net.lines)line(c,a,b,net.age>=48?'#ff548e':'#ffbede99',net.age>=48?3:1.5);
  }
  if(u.fan?.age<=42){
    const hot=u.fan.age>=34;
    if(!hot)c.setLineDash([8,9]);
    for(const [i,v] of u.fan.tips.entries())line(c,u,v,i===2?'#ffcf65':hot?'#ff4182':'#ffabceae',hot?6:2);
    c.setLineDash([]);
  }

  if(t>=70&&t<112){
    c.setLineDash([8,8]);
    for(let i=0;i<4;i++){
      const a=u.bearing+i*tau/4;
      line(c,u,{x:u.x+1200*Math.cos(a),y:u.y+1200*Math.sin(a)},'#ffe290c0');
    }
    c.setLineDash([]);
  }
  c.restore();
}
export function spiralBanner(c,u){
  const t=u.age;
  c.save();
  const y=s.player.y>s.canvas.height*.55?s.canvas.height*.16:s.canvas.height*.83;
  c.translate(s.canvas.width/2,y);const k=Math.min(1,s.canvas.width/670);c.scale(k,k);
  c.fillStyle='#07091eee';c.fillRect(-290,-30,580,60);
  if(u.speak&&t<108){
    for(const [i,id] of [2,40,42,41].entries()){
      c.save();c.translate([-250,-186,186,250][i],0);
      c.beginPath();c.rect(-30,-30,60,60);c.clip();c.scale(.217,.217);
      lunarFace(c,id,t);c.restore();
    }
  }
  c.fillStyle='#fff4d2';c.font='italic 900 23px sans-serif';c.textAlign='center';
  c.fillText(u.speak&&t<108?'“You can’t stop all of us!”':'FATE SPIRAL',0,7,303);
  c.fillStyle='#76ffc5';c.fillRect(-290,26,580*u.shield/160,4);
  c.restore();
}
export function moonSignals(c){
  const {trio:g,pair}=s.run;
  c.save();c.textAlign='center';c.font='bold 15px monospace';
  if(g&&!g.done){
    const [l,a,m]=g.ships;
    projected(c,g);
    const wave=g.repulse;
    if(wave){
      const r=wave.radius||74-wave.age;
      ring(c,wave.x,wave.y,r,'#77ffd6',4);
      ring(c,wave.x,wave.y,r+10,'#acffea80',7);
      if(!wave.radius){c.fillStyle='#a8ffde';c.fillText('REPULSE',wave.x,wave.y-80);}
    }
    if(!pair?.spiral&&g.boost&&a.health>0)for(const q of [l,m])if(q.health>0)pulse(c,a,q,g.tick,'#ffcc57');
    if(g.link&&!pair?.spiral){
      for(const [x,y] of [[l,a],[a,m],[m,l]])line(c,x,y,'#fff49b',4);
      c.fillStyle='#fff49b';c.fillText('AMPLIFIED',(l.x+m.x)/2,Math.max(l.y,m.y)+80);
    }
    if(g.rebuild){
      const {wreck,time,duration}=g.rebuild;
      line(c,m,wreck,'#8affbf',3);
      c.save();c.globalAlpha=.28+time/duration*.7;lunarShip(c,wreck);c.restore();
      ring(c,wreck.x,wreck.y,45,'#82ffb4');
      c.fillStyle='#acffdd';c.fillText('REBUILD '+Math.floor(100*time/duration)+'%',wreck.x,wreck.y+63);
    }
    if(a.dodge&&a.health>0){
      c.save();c.globalAlpha=.32;lunarShip(c,{...a,x:a.x-a.slide*4});c.restore();
    }
    airstrike(c,g);
    if(!pair?.spiral)for(const e of g.ships){
      if(e.health<=0)continue;
      if(g.mark&&(e===l||e===a))line(c,e,g.mark,e.color+'84');
      if(g.repair&&e.pilot==='M')line(c,e,g.repair,'#82ffe7',4);
      c.fillStyle=ink;c.fillRect(e.x-30,e.y+39,60,20);
      c.fillStyle=e.color;c.fillRect(e.x-30,e.y+56,60*e.health/e.maxHealth,3);
      c.fillText(e===a&&g.boost?'A ↑':e.pilot,e.x,e.y+53);
    }
    if(g.mark)ring(c,g.mark.x,g.mark.y,25,'#fff3aa');
    if(!g.returned){c.fillStyle='#ffcf90';c.fillText('↻  SOLAR VORTEX',s.canvas.width/2,129);}
  }
  if(pair?.page.id===2){
    const {ai,pilot:p,threads,cosmic:r,clock}=pair;
    projected(c,pair);
    if(pair.spiral)drawSpiral(c,pair.spiral);
    const {wall,combo,net}=pair;
    const label=(x,y,text,color)=>{
      const width=text.length*10+18;
      x=Math.max(width/2,Math.min(s.canvas.width-width/2,x));
      y=Math.max(96,Math.min(s.canvas.height-10,y));
      c.fillStyle='#04051bee';c.fillRect(x-width/2,y-16,width,22);
      c.fillStyle=color;c.fillText(text,x,y);
    };
    if(wall?.hp>0){
      c.beginPath();
      for(const v of wall.points)c.lineTo(v.x,v.y);
      for(const [width,color] of [[16,'#69dcff44'],[7,'#69dcff9a'],[2,'#e6ffff']]){
        c.lineWidth=width;c.strokeStyle=color;c.stroke();
      }
      for(const side of [-1,1]){
        const v=wall.points[8+side*(clock%9)];
        disc(c,v.x,v.y,4,'#fff');
      }
    }
    if(clock%260>=188&&clock%260<232&&ai.health>0){
      if(clock%260<205)pulse(c,ai,wall?.points[8]||ai,clock,'#75dbff');
      if(pair.reinforce>0)ring(c,ai.x,ai.y,47,'#7ffeff',4);
      label(ai.x,ai.y-52,'REINFORCE','#7ffeff');
    }
    if(net){
      const hot=net.age>=48;
      c.save();c.globalAlpha=Math.min(1,(71-net.age)/10);
      if(!hot)ring(c,net.x,net.y,116,'#ffafc990');
      if(net.age<25)pulse(c,ai,net.centre,clock,'#ff91c1');
      for(const [a,b] of net.lines)line(c,a,b,hot?'#ff477d':'#ffafd3ac',hot?3:1.6);
      if(hot)disc(c,net.x,net.y,net.radius,'#ff397027');
      c.restore();
    }
    if(pair.snare>0){
      const q=s.player;
      for(let i=0;i<3;i++){
        c.beginPath();c.ellipse(q.x,q.y,30,12,clock*.04+i*Math.PI/3,0,tau);
        c.strokeStyle='#ff729f';c.lineWidth=2;c.stroke();
      }
      label(q.x,q.y+49,'SNARED','#ffaace');
    }
    if(combo||pair.pull){
      const end=pair.pull?s.player:combo,hot=pair.pull||combo.age>=42;
      const emp=combo?.emp,col=emp?'#72f4ff':'#ff7da6';
      const origin=pair.pull?p:{x:(ai.x+p.x)/2,y:(ai.y+p.y)/2};
      if(!pair.pull)for(const e of [ai,p])line(c,e,origin,col,4);
      if(pair.pull){
        const a=Math.atan2(end.y-p.y,end.x-p.x),len=Math.hypot(end.x-p.x,end.y-p.y);
        c.save();c.translate(p.x,p.y);c.rotate(a);
        shape(c,'#ff478837',0,-6,len,-26,len,26,0,6);
        for(let i=0;i<8;i++){
          const u=(i+1-(clock%40)/40)/8;
          c.beginPath();c.ellipse(len*u,0,5,6+20*u,0,0,tau);
          c.strokeStyle='#ffb1de';c.lineWidth=2;c.stroke();
        }
        c.restore();
      }
      if(!hot)c.setLineDash([9,7]);
      if(emp){
        disc(c,end.x,end.y,98,hot?'#83edff88':'#37bbff25');
        ring(c,end.x,end.y,98,col,3);
        ring(c,end.x,end.y,98*Math.min(1,combo.age/42),'#c3ffff');
      }else{
        const u=pair.pull?1:combo.travel;
        const head={x:origin.x+(end.x-origin.x)*u,y:origin.y+(end.y-origin.y)*u};
        line(c,origin,end,'#ffc5e678',2);c.setLineDash([]);
        line(c,origin,head,'#ff458d70',10);
        line(c,origin,head,'#ffdfed',2);
        disc(c,head.x,head.y,5,col);
        ring(c,end.x,end.y,20,col,3);
      }
      c.setLineDash([]);
      label(end.x,end.y-(emp?102:35),emp?'EMP':pair.pull?'TRACTOR  '+Math.ceil(pair.pull/60)+'s':'TRACTOR LOCK',col);
    }
    if(s.run.empUntil>s.frameCount){
      label(s.canvas.width/2,115,'AI + DRONES OFFLINE  '+((s.run.empUntil-s.frameCount)/60).toFixed(1)+'s','#77ecff');
      ring(c,s.goldStar.x,s.goldStar.y,26,'#77ecff');
    }
    if(p.denial){
      for(let j=0;j<7;j++){
        const a=clock*.045+j*tau/7;
        c.beginPath();c.arc(p.x,p.y,126,a,a+.61);c.strokeStyle='#ff395b';c.lineWidth=3;c.stroke();
        c.beginPath();c.arc(p.x,p.y,87,a+.18,a+.7);c.strokeStyle='#ff839c9a';c.stroke();
      }
      c.fillStyle='#ffbeca';c.fillText('DENIAL',p.x,p.y+83);
    }
    if(threads&&ai.health>0){
      if(!threads.active)c.setLineDash([8,10]);
      for(const end of threads.tips){
        line(c,ai,end,threads.active?'#ff369684':'#ffc2d689',threads.active?9:2);
        if(threads.active)line(c,ai,end,'#fff0ff');
      }
      c.setLineDash([]);
    }
    if(r){
      const from={x:r.x,y:0},to={x:r.x+r.k*s.canvas.height,y:s.canvas.height};
      if(r.age<55){
        for(const side of [-1,1]){
          const shift=side*(72-r.age);
          line(c,{...from,x:from.x+shift},{...to,x:to.x+shift},'#ffda6d');
        }
        c.fillStyle='#fff6cb';c.fillText('COSMIC RAY',Math.max(88,Math.min(s.canvas.width-88,r.x)),105);
      }else{
        line(c,from,to,'#f78453bb',38);line(c,from,to,'#fffac8',16);
      }
    }
  }
  c.restore();
}

// Four friends share the same flight suit clasp, each with a distinct silhouette.
export function lunarFace(c,id,t,mood){
  const h=id===2,l=id===40,a=id===41,m=id===42,sad=mood==='grief';
  const hair=h?'#d92735':a?'#141828':l?'#ffce7d':'#754237';
  const shade=h?'#811334':a?'#070c1a':l?'#ad6339':'#3d2032';
  const trim=h?'#ff596d':l?'#5addff':a?'#ffc768':'#9bffaf';
  const skin=h?'#ffd1ae':a?'#ffd2aa':'#ffddca';
  const p=(...v)=>shape(c,...v);
  c.save();c.scale(l ? 1.19 : a ? .95 : 1,a ? .94 : 1);
  if(!a&&id!==43){
    p(ink,-101,-93,71,-126,155,-29,122,46,203,112,67,97,73,151,-138,129,-109,68,-159,93);
    p(shade,-88,-86,78,-100,140,-28,111,54,175,104,47,80,-107,115,-91,48,-138,77);
    if(h)for(let i=0;i<4;i++)p(hair,53,-104,124,-76+i*26,221-i*11,11+i*34+8*Math.sin(t*.07),83,-11+i*20);
  }
  p(ink,-237,182,-162,95,-56,64,55,57,165,91,247,182);
  p('#303354',-216,177,-141,99,0,138,147,99,211,180);
  p(trim,-164,110,-79,75,0,159,79,75,164,110,90,102,0,182,-90,102);
  p('#c87a60',-41,34,43,31,47,100,0,138,-45,98);
  p(ink,-101,-44,-72,-124,83,-119,98,-34,76,52,38,97,0,116,-52,88,-80,56);
  p(skin,-94,-44,-65,-117,78,-112,90,-26,70,50,33,90,0,108,-46,82,-74,50);
  p('#b562545d',17,-63,92,-49,68,50,0,108,34,63,20,13);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    p(ink,13,-6,45,-18,79,-23,63,3,28,5);
    p('#fff9ec',20,-5,46,-13,68,-16,58,0,32,2);
    disc(c,42,-7,10,ink);disc(c,42,-6,6,a?'#613a2c':'#935236');disc(c,39,-10,3,'#fff');
    p(shade,11,sad?-36:-20,54,-39,73,-32,48,-29,15,-15);
    p(ink,79,-12,104,-31,115,20,85,39);
    p(trim,91,-9,102,-21,108,13,89,27);
    if(a){c.strokeStyle='#7cefff';c.lineWidth=4;c.strokeRect(9,-23,68,34);}
    if(l)for(let j=0;j<5;j++)disc(c,38+6*j,18+j%2*6,2,'#c98060');
    c.restore();
  }
  p('#a65a49',-4,6,-12,29,6,32,-5,25);
  p('#6f2334',-28,54,4,sad?46:56,27,sad?54:48,8,61);
  p(ink,-98,6,-133,-94,-78,-162,22,-157,113,-114,123,-30,86,9,51,-66,-49,-57);
  p(hair,-98,-14,-122,-91,-72,-151,17,-148,103,-109,114,-39,82,-15,55,-82,-69,-43);
  if(a){
    // A, the trio’s young Chinese tactician. Side part and a gold comms clip.
    p(hair,-102,-79,-97,-125,-39,-162,37,-158,88,-119,96,-38,60,-56,34,-93,-8,-39,1,-70,-62,-26,-44,-62);
    p('#384164',-90,-93,-54,-135,27,-141,-21,-118,-12,-126);
    p('#617094',45,-131,78,-109,95,-66,76,-90);
    p(trim,66,-62,93,-73,95,-67,69,-56);
    p('#89d7e7',-11,-15,11,-15,11,-11,-11,-11);
  }else{
    p(hair,-104,-92,-89,55,-54,-34,40,-83,80,-65,30,-124);
    p(hair,-40,-100,-21,-18,28,-64,12,-107);
    p(h?'#ff7649':'#ffd692',-100,-99,-62,-134,21,-129,-48,-112);
    if(h){p('#fff2b3',56,-78,104,-55,51,-71);disc(c,100,-56,6,'#ffce4f');}
    if(m){p('#42635d',-118,-119,68,-132,97,-101,-110,-83);for(let i=0;i<5;i++)p('#ffe6c2',-82+i*9,-102,-79+i*9,-110,-76+i*9,-103);}
  }
  if(id===43){
    p(ink,-132,-15,-127,-112,-73,-171,70,-171,125,-118,133,-13,94,-4,74,-54,-71,-54,-95,-3);
    p('#526446',-117,-67,-107,-120,-66,-158,63,-158,107,-114,119,-70);
    p('#a9ba75',-105,-84,-88,-123,7,-155,-41,-107,85,-112);
    p('#e9edbf',-23,-108,0,-96,23,-108,22,-94,0,-82,-23,-95);
    p('#598177',-109,-54,100,-58,72,6,33,7,0,-15,-42,9,-78,4);
    p('#adf8ce',-81,-44,3,-48,-65,-22);
  }
  disc(c,0,150,14,ink);disc(c,0,150,8,trim);c.restore();
}

export function friendsIntro(c,w,h,g){
  const t=g.intro++-156;
  if(t<0){
    const warning='We’re entering an area of high solar winds.';
    if(t===-155)dialogue('GLITCH',warning);
    c.save();c.scale(w/960,h/540);moonSky(c,s.frameCount+t-123,.5,t-124,false);
    shape(c,ink,0,340,960,316,960,540,0,540);
    mask(c,143,430,148,true);
    c.fillStyle='#86fffa';c.font='italic 900 27px sans-serif';c.fillText('GLITCH',251,398);
    c.fillStyle='white';c.font='bold 31px sans-serif';c.fillText(warning,250,453,655);
    c.restore();return;
  }
  if(t===0)dialogue('L','We can take this clown!');
  c.save();c.scale(w/960,h/540);
  moonSky(c,s.frameCount+t-123,.5,t-124,false);
  for(const [i,e] of g.ships.entries()){
    const u=Math.min(1,Math.max(0,(t-i*12)/18));
    c.save();c.translate(320*i,(i===1?-1:1)*590*((1-u)**3));
    const frame=[-42,409,53,70,363,70,269,409];
    shape(c,e.color,...frame);c.clip();
    for(let j=0;j<28;j++){
      c.fillStyle='#13183942';c.fillRect(0,73+j*13,355,5);
    }
    c.save();c.translate(158,231);const k=1.04+t*.001;c.scale(k,k);lunarFace(c,e.id,t);c.restore();
    shape(c,ink,-50,329,320,312,320,420,-50,420);
    c.textAlign='center';c.fillStyle=e.color;c.font='italic 900 52px sans-serif';
    c.fillText(e.pilot,143,372);c.font='bold 17px monospace';
    c.fillStyle='#fff';c.fillText(['TIDAL CANNON','SQUAD BOOST','SALVAGE RIG'][i],143,397);
    c.restore();
  }
  c.textAlign='center';c.font='italic 900 28px sans-serif';c.fillStyle='#fff2d4';
  if(t>36)c.fillText('“We can take this clown!”',480,476);
  c.restore();if(t>=123)g.intro=0;
}

// Combat is frozen while Pin stitches three missing pilots back into the scene.
export function fateFrame(c,w,h,pair){
  const scene=pair.fate,frame=scene.tick++;
  // Hold the restored pilots on screen for the cockpit exchange.
  const t=frame<165?frame:Math.max(165,frame-275);
  const ease=(start,length)=>{
    const x=Math.max(0,Math.min(1,(t-start)/length));
    return x*x*(3-2*x);
  };
  if(t===55)sfx('boost');
  if(t===118)sfx('cannon');
  c.save();c.scale(w/960,h/540);
  moonSky(c,s.frameCount+frame,1,0,true);
  const rush=ease(48,59),reveal=ease(117,22);
  c.fillStyle='#09051caa';c.fillRect(0,0,960,540);
  c.save();c.translate(480,255);
  for(let i=0;i<88;i++){
    c.rotate(2.4);
    const r=90+(i*113+Math.min(frame,165)*(5+14*rush)+Math.max(0,frame-165)*3)%540;
    c.fillStyle=i%3?'#ff70a743':'#fff5d87a';
    c.fillRect(r,0,20+100*rush,i%4+1);
  }
  c.restore();
  if(t<96){
    const exit=ease(53,42);
    c.save();c.translate(-620*exit,0);
    shape(c,'#ff3157',0,40,562,40,353,480,0,480);c.clip();
    for(let i=0;i<38;i++)shape(c,'#831643',0,i*13,270+(i*33)%260,240,0,i*13+6);
    c.translate(208,245);const z=1.51+t*.004;c.scale(z,z);lunarFace(c,2,t);
    c.restore();
    c.save();c.translate(-620*exit,0);
    shape(c,'#fff8ca',562,40,570,40,361,480,353,480);
    c.restore();
  }
  const x=723-rush*243,y=222+rush*40;
  if(t<130){
    for(let i=0;i<3;i++){
      const u=ease(24+i*11,49);
      const endX=160+i*320;
      c.save();c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x-265,10+i*70,endX+135,560,endX,52);
      c.setLineDash([1800*u,1801]);
      for(const [width,color] of [[12,'#ff457644'],[4,'#ff5482'],[1.6,'#fffbe3']]){
        c.strokeStyle=color;c.lineWidth=width;c.stroke();
      }
      c.restore();
      for(let j=0;j<18*u;j++){
        const yy=72+23*j;
        line(c,{x:endX-16,y:yy+10},{x:endX+16,y:yy-6},'#ffbcd5',3);
      }
    }
    bloom(c,x,y,160+rush*390,'#ff475fb9');
    c.save();c.translate(x,y);
    c.rotate(.15-rush*1.71);
    const k=.78+.24*ease(0,52)+4.5*rush**4;
    c.scale(k,k);if(scene.echo)c.globalAlpha=.52;
    heirloom(c,pair.page,t);c.restore();
  }
  if(t>=118)for(const [i,e] of scene.group.ships.entries()){
    const x=160+320*i,open=ease(118+i*4,22),leave=ease(166,27);
    c.save();c.translate(x,245);
    const span=147*open;
    shape(c,e.color,-span+42,-178,span+42,-178,span-42,174,-span-42,174);
    c.clip();c.translate(0,leave*-260+6*Math.sin(frame*.047+i));
    c.save();c.scale(1.17,1.17);lunarFace(c,e.id,frame);c.restore();
    c.restore();
    if(t>=143){
      c.save();c.translate(x,440-208*leave+12*Math.sin(frame*.056+i));
      bloom(c,0,0,87,e.color+'a8');
      const z=.3+ease(143,25)*1.5;
      c.scale(z,z);lunarShip(c,{...e,x:0,y:0});c.restore();
    }
  }
  c.fillStyle=ink;c.fillRect(0,0,960,39);c.fillRect(0,492,960,48);
  if(t<112){
    shape(c,ink,0,402,960,370,960,540,0,540);
    c.fillStyle='#ff617f';c.font='italic 900 28px sans-serif';c.fillText('H',48,444);
    c.fillStyle='#fff8e2';c.font='italic 900 43px sans-serif';
    c.fillText('“'+fateLine+'”',46,499,865);
  }
  // One continuous bloom, then a gentle dissolve into the returning formation.
  c.fillStyle='rgba(255,248,238,'+(ease(91,27)*(1-reveal))+')';c.fillRect(0,0,960,540);
  c.restore();
  if(frame>=165&&frame<440){
    const ai=frame>=275;
    const speaker=ai?'GLITCH':'CHEETAH MAN';
    const line=ai?'It seems she can change the course of time.':'What is this sorcery?';
    if(frame===165||frame===275)dialogue(speaker,line);
    c.save();c.scale(w/960,h/540);
    shape(c,ink,0,395,960,358,960,540,0,540);
    c.save();c.beginPath();c.rect(0,390,216,150);c.clip();
    if(ai)mask(c,110,464,146,true);else ronin(c,110,461,.59,frame,true,1,true);
    c.restore();c.textAlign='left';c.font='italic 900 26px sans-serif';
    c.fillStyle=ai?'#8affee':'#ffbf51';c.fillText(speaker,231,432);
    c.fillStyle='white';c.font='bold 35px sans-serif';c.fillText(line,230,490,690);
    c.restore();
  }
  if(t>=192)finishFate(pair);
}
