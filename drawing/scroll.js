import {shape} from './ronin.js';
import {approach,ring} from './armada.js';

const noise=i=>{const n=Math.sin(i*143.27+26)*43256;return n-Math.floor(n);};
const fade=t=>Math.min(1,Math.max(0,t));
const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function sky(c,top,mid,base){
  const g=c.createLinearGradient(0,0,0,540);
  g.addColorStop(0,top);g.addColorStop(.65,mid);g.addColorStop(1,base);
  box(c,g,0,0,960,540);
}
function cloud(c,x,y,size,lit){
  c.save();c.translate(x,y);c.scale(size,size);
  for(let j=0;j<2;j++){
    c.fillStyle=j?(lit?'#e9c7ba':'#7689b5'):'#394c79';
    c.beginPath();
    for(let i=-3;i<=3;i++){
      const r=58-10*Math.abs(i)+10*Math.cos(i*4);
      c.moveTo(i*38+r,9*Math.sin(i*4)-j*13);c.ellipse(i*38,9*Math.sin(i*4)-j*13,r,r*.59,0,0,7);
    }
    c.fill();
  }
  c.restore();
}
function runway(c,t){
  const offset=t*2.6;
  for(let i=Math.floor(offset/108)-6;i<=Math.floor(offset/108)+1;i++){
    const y=offset-i*108;
    const coast=22+Math.sin(i*.47)*1.4;
    for(let j=0;j<10;j++){
      const n=i*91+j+37,x=j*96;
      if(i>coast+j*.83+Math.sin(j)*2)continue;
      box(c,'#192238',x,y,96,109);
      box(c,'#333849',x+3,y+5,90,99);
      box(c,'#ffb56566',x+5,y+2,35,2);
      if(i<12&&(j===4||j===5)){
        box(c,'#222639',x,y,96,109);
        const side=j===4?1:-1,a=j===4?390:564;
        box(c,'#c4b2a5',a,y,5,108);
        for(let k=0;k<3;k++){
          const yy=y+k*35;
          box(c,'#6accec',a-side*6,yy,6,14);
          shape(c,'#9d733a',a+side*5,yy,a+side*22,yy+16,a+side*22,yy+26,a+side*5,yy+10);
        }
        if(j===4){
          box(c,'#e0e6fa77',478,y+5,4,44);
          if(i%4===0)shape(c,'#9ab3d7',440,y+78,480,y+50,520,y+78,480,y+64);
        }
        continue;
      }
      if(noise(n+7)>.71){
        // Rooftop antenna and octagonal service deck.
        const a=x+47,b=y+55;
        ring(c,a,b,35,'#151e34',10);ring(c,a,b,32,'#708198',2);
        ring(c,a,b,23,'#252938',13);
        for(let k=0;k<8;k++){
          const rad=k*Math.PI/4;
          box(c,k%2?'#ad7450':'#89b4c2',a+34*Math.cos(rad),b+34*Math.sin(rad),3,3);
        }
        shape(c,'#181a32',a-12,b+10,a+12,b-16,a+20,b+18);
        shape(c,'#9594a5',a-18,b-8,a-3,b+13,a+21,b+9,a+8,b+23,a-13,b+17);
        box(c,'#dd8352',a-3,b-19,5,5);
        continue;
      }
      const b=34+noise(n)*45,d=29+noise(n+8)*54;
      box(c,'#0e172b',x+15,y+18,b+5,d+8);
      box(c,'#52536b',x+8,y+8,b,d);
      box(c,'#858092',x+8,y+8,b,3);
      box(c,'#262c46',x+13,y+14,b-11,d-11);
      for(let k=0;k<4;k++)box(c,k===2?'#e49257':'#465376',x+17,y+19+k*5,b*.48,2);
      if(noise(n+4)>.8){
        shape(c,'#141524',x,y+27,x+26,y+39,x+17,y+8,x+60,y+29,x+79,y+24,x+55,y+66,x+11,y+73);
        for(let k=0;k<5;k++){
          const a=x+20+noise(n+k)*34,yy=y+38+18*noise(k+n+8);
          shape(c,'#e5482e',a-11,yy,a,yy-20-15*Math.sin(k+t*.1),a+9,yy);
          box(c,'#ffc563',a-4,yy-9,8,10);
        }
        c.save();c.globalAlpha*=.58;
        for(let k=0;k<5;k++){
          c.fillStyle=k%2?'#211d32':'#3f3449';
          c.beginPath();c.arc(x+44+k*6+Math.sin(k+t*.04)*6,y+58+k*11,9+3*k,0,7);c.fill();
        }
        c.restore();
      }
    }
  }
}
export function ascent(c,w,h,t,p){
  c.save();c.scale(w/960,h/540);
  if(p<.82){
    sky(c,'#20476a','#196182','#517d91');
    for(let i=0;i<170;i++){
      const y=(noise(i+15)*540+t*.84+540)%540;
      box(c,'#a3d4dd47',noise(i)*960,y,5+noise(i+32)*36,2);
    }
    if(p<.39){runway(c,t);box(c,"#0c112d44",0,0,960,540);}
    c.globalAlpha=fade((p-.32)/.22);
    sky(c,'#162754','#48669d','#ffa275');
    c.globalAlpha=1;
  }
  if(p>.55){
    c.save();c.globalAlpha=fade((p-.55)/.26);
    approach(c,960,540,0,t);c.restore();
  }
  for(let layer=0;layer<3;layer++){
    c.globalAlpha=fade((p-.11-layer*.05)*6)*fade((.91-p)*5)*(.46-layer*.08);
    if(!c.globalAlpha)continue;
    for(let i=0;i<10;i++){
      const n=i+layer*23;
      const y=(noise(n+87)*820+t*(.68+.67*layer))%820-130;
      cloud(c,noise(n+19)*1100-70,y,.42+layer*.28+noise(n)*.47,layer===2);
    }
  }
  c.globalAlpha=1;
  // Hot exhaust and tracer streaks emphasise the changing vertical speed.
  for(let i=0;i<38;i++){
    const y=(noise(i+12)*640+t*(2+noise(i)*3)+640)%640-60;
    box(c,p<.3?'#ffac7259':'#a0d6ff52',noise(i+93)*960,y,1.3,9+noise(i+69)*29);
  }
  c.restore();
}

// Additional near-field layers run faster than the distant orbital backdrop.
function orbit(c,index,t,p){
  approach(c,960,540,index,t,p);
  for(let i=0;i<55;i++){
    const z=noise(i*8+index),y=(noise(i+89)*620+t*(1.3+z*4))%620-65;
    box(c,'#adeaff59',noise(i*2+32)*960,y,1+z,6+z*21);
  }
  for(let i=0;i<7;i++){
    const n=i+index*13,y=(t*2.1+noise(n)*1680)%1680-180;
    const x=i%2?960-160*noise(n+1):160*noise(n+1);
    c.save();c.translate(x,y);c.rotate(.1*Math.cos(n)+.03*Math.sin(t*.01));
    if(index<7){
      // Relay masts and paired solar sails.
      box(c,'#0a142b',-8,-82,16,164);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        box(c,'#506587',0,-6,95,12);
        box(c,'#151f39',16,-44,95,88);
        for(let a=0;a<5;a++)for(let b=0;b<6;b++)box(c,b===0?'#425577':'#25365c',18+a*18,-42+b*14,16,12);
        c.restore();
      }
      ring(c,0,0,21,'#7688a7',5);
      box(c,'#f58d51',-3,-78,6,6);
    }else{
      shape(c,'#131329',-120,-99,62,-99,111,-35,111,85,-84,85,-120,33);
      box(c,'#30355a',-72,-77,120,128);
      for(let j=0;j<9;j++)box(c,'#161931',-66,-64+j*12,96,7);
      box(c,'#ff7759',60,-55,6,73);
    }
    c.restore();
  }
}
function landscape(c,index,t,p){
  const cave=index>=24;
  sky(c,cave?'#100d21':'#242745',cave?'#392040':'#97525f',cave?'#b3432c':'#f9ae66');
  for(let layer=0;layer<3;layer++){
    const dist=t*(.28+layer*.53),color=cave?['#381c36','#22162e','#100e1d'][layer]:['#794250','#482c44','#261e33'][layer];
    const baseline=306+layer*93;
    for(let i=Math.floor(dist/100)-1;i<=Math.floor(dist/100)+10;i++){
      const x=i*100-dist,n=i+index*31+layer*17;
      const peak=baseline-50-noise(n)*117;
      shape(c,color,x-100,baseline,x+35,peak,x+163,baseline,x+163,541,x-100,541);
      shape(c,cave?'#ff794423':'#ffbc8033',x+35,peak,x+134,baseline,x+64,baseline);
      if(cave){
        shape(c,color,x-60,0,x+120,0,x+27,35+noise(n+4)*(157-layer*43));
        if(noise(n+15)>.55)shape(c,index>29?'#ff7d54':'#62b7c6',x,baseline,x-14,peak+39,x+19,baseline);
      }else if(layer===1&&noise(n+11)>.4){
        const y=240+90*noise(n+19);
        box(c,color,x,y,72,211);
        box(c,color,x+13,y-25,4,28);
        for(let j=0;j<7;j++)box(c,'#efa76588',x+6,y+13+j*12,38,3);
      }
    }
  }
  for(let i=0;i<55;i++){
    const x=1050-(noise(i+21)*1080+t*(1.8+noise(i)*3))%1080;
    box(c,cave?'#ff9734a8':'#ffd99977',x,noise(i)*540,4+noise(i+88)*14,2);
  }
  if(cave)box(c,'rgba(170,36,11,'+fade((index+p-25)*.022)+')',0,0,960,540);
}
export function scroll(c,w,h,index,t,p){
  if(index===0)return ascent(c,w,h,t,p);
  c.save();c.scale(w/960,h/540);
  if(index<=10)orbit(c,index,t,p);
  else if(index<=12){
    sky(c,'#101b4b','#405d86','#ffbc84');
    for(let i=0;i<32;i++){
      c.globalAlpha=.19+.25*noise(i);
      cloud(c,1160-(noise(i+20)*1460+t*(.7+noise(i)*2.5))%1460,noise(i+24)*560,.5+noise(i+16),index===12);
    }
  }else landscape(c,index,t,p);
  c.restore();
}

export function warning(c,w,h,page,t){
  c.save();c.scale(w/960,h/540);
  const pulse=.5+.5*Math.cos(t*.15);
  sky(c,'#08081b','#50132b','#0f0919');
  for(let i=0;i<64;i++){
    const y=(t*4+i*9)%580;
    box(c,'#ff597422',0,y,960,2);
  }
  c.save();c.translate(480,270);c.rotate(-.065);
  for(let j=0;j<4;j++)ring(c,0,0,35+(t*4+j*105)%420,'#ff535444',3);
  box(c,'#090914',-550,-90,1100,180);
  for(const side of [-1,1])for(let i=-16;i<=16;i++){
    const x=i*40+side*(t*3%40),y=side*90;
    shape(c,'#ff563f',x,y,x+23,y,x+9,y+side*19,x-14,y+side*19);
  }
  c.textAlign='center';c.fillStyle='#ffbc89';c.font='bold 22px monospace';
  c.fillText('HOLLOW    /    COMMAND SIGNAL LOCKED',0,-55);
  c.fillStyle=pulse>.45?'#fff3e0':'#ff7454';c.font='italic 900 99px sans-serif';
  c.fillText('WARNING',0,31);
  c.fillStyle='#fff';c.font='bold 23px monospace';
  c.fillText(page.name.toUpperCase()+'   //   '+page.power.toUpperCase(),0,70,860);
  c.restore();c.restore();
}
