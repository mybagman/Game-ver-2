import {fireball} from './loss.js';
import {sfx,dialogue,crewLine} from '../sound.js';
import * as s from '../state.js';
import {shape as poly} from './ronin.js';
import {carrier,ring} from './armada.js';
const ink='#070e1c',steel='#475774',edge='#9bb7ca',amber='#ffab43',ice='#75fffb';
const rect=(c,col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
function line(c,a,b,col,width=2){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function scrap(c,b,distant=false){
  c.save();c.translate(b.x,b.y);c.rotate(b.spin);c.scale(b.r/24,b.r/24);
  if(!distant){
    const rim=b.thrown?'#ff5938':'#ffbb56';
    const plate=(...v)=>poly(c,...v);
    // Toothed turbine, torn solar wing, wrecked cockpit and split reactor.
    if(b.kind===0){
      for(let j=0;j<12;j++){
        c.rotate(Math.PI/6);plate(j%2?steel:edge,-5,-12,1,-25,6,-21,4,-10);
      }
      ring(c,0,0,20,rim,2);ring(c,0,0,14,ink,7);
      ring(c,0,0,10,steel,6);ring(c,0,0,6,rim,3);
    }else if(b.kind===1){
      plate(rim,-27,-14,20,-14,28,-3,17,5,24,14,-27,14);
      rect(c,ink,-25,-12,44,24);
      for(let i=0;i<5;i++)for(let j=0;j<2;j++){
        rect(c,i%2?'#4682b2':'#3d5688',-23+8*i,-10+j*11,7,9);
        rect(c,'#9adcff',-23+8*i,-10+j*11,7,1);
      }
      rect(c,edge,-8,-22,5,42);rect(c,steel,-10,-23,12,6);
      plate('#d66b39',17,-13,30,-8,17,-4,23,2,14,5);
    }else if(b.kind===2){
      plate(rim,-26,16,-19,-5,-10,1,0,-28,12,-6,25,7,16,15,10,11,5,25,-7,17);
      plate(ink,-23,14,-17,-2,-9,6,0,-25,10,-4,22,7,16,12,8,8,3,22,-6,15);
      plate(edge,0,-22,9,0,2,17,-7,10);plate(steel,-20,13,-5,3,-7,13);
      plate('#2a5476',0,-13,5,-3,0,4,-4,-3);rect(c,ice,-1,-9,2,6);
      rect(c,'#f15132',-20,8,14,3);
    }else{
      plate(rim,-20,-12,-12,-23,15,-21,22,1,11,23,-19,15);
      plate(ink,-18,-11,-10,-21,14,-18,20,2,10,21,-17,13);
      for(let j=0;j<3;j++){
        const x=j*10-15;rect(c,steel,x,-15,9,30);rect(c,edge,x,-15,3,27);
        rect(c,'#ff6137',x,-9,8,12);rect(c,'#fff496',x,-7,5,7);
      }
      rect(c,ink,-17,6,33,4);rect(c,rim,-17,7,31,1);
    }
    if(b.hp<b.max){
      plate('#ff5b24',-18,-18,5,-4,-1,2,15,21,-9,4,-2,-4);
      plate('#fff7b4',-13,-14,2,-4,-5,3,11,16,-7,4,0,-4);
    }
    if(b.flash)ring(c,0,0,24,'#fffbd5',3);
    c.restore();return;
  }
  const rim=steel;
  poly(c,rim,-25,-8,-6,-24,16,-21,25,8,11,23,-19,15);
  poly(c,ink,-22,-7,-6,-21,14,-18,22,7,9,20,-17,13);
  if(b.kind===0){
    ring(c,0,0,12,steel,6);ring(c,0,0,8,rim);
  }else{
    poly(c,steel,-18,-7,-4,-18,13,-13,16,3,-12,11);
    for(let j=-1;j<2;j++)rect(c,j?ink:rim,j*8-2,-10,4,17);
  }
  rect(c,edge,-8,-19,17,3);c.restore();
}
export function wreckage(c,t,p,boss,view={x:0,y:0}){
  if(boss!=null&&s.run.yard?.route>=2400){hulk(c,boss,view);return;}
  const sky=c.createLinearGradient(0,0,820,540);
  sky.addColorStop(0,'#030c20');sky.addColorStop(.55,'#36243b');sky.addColorStop(1,'#0a1828');
  rect(c,sky,0,0,960,540);
  for(let i=0;i<145;i++)rect(c,i%3?'#c1eeff80':amber,(i*337+960+view.x*(3+i%3*3))%960,(i*1234+1080+t*(1+i%3)*.39+view.y*(2+i%3*2))%540,1,boss==null?2:6);
  for(let i=0;i<22;i++){
    const y=((i*137+t*(.61+i%4*.32))%780+780)%780-120;
    const z=i%4;
    c.save();c.globalAlpha=.42+z*.09;c.translate(i*423%1000+view.x*(12+z*11),y+view.y*(7+z*6));c.scale(.67+z*.15,.67+z*.15);c.rotate(i+t*.002);
    if(i%4===0){
      rect(c,ink,-72,-3,144,6);
      for(const x of [-68,19]){
        rect(c,steel,x,-14,49,28);
        for(let j=0;j<5;j++)rect(c,'#182643',x+2+j*9,-12,7,24);
      }
      rect(c,edge,-11,-20,22,34);rect(c,ink,-7,-18,13,23);
    }else scrap(c,{x:0,y:0,r:10+i%5*3,spin:i,kind:i%3},true);
    c.restore();
  }
  // Broken ribs, venting fuel and drifting hull fragments behind the fight.
  for(let i=0;i<3;i++){
    const y=((t*.94+i*427)%1280+1280)%1280-360;
    c.save();c.translate((i===1?895:55)+view.x*62,y+view.y*32);c.rotate(i*2+.48+t*.00065);
    c.globalAlpha=.54;
    poly(c,ink,-186,-39,88,-63,147,-34,87,-11,123,8,22,38,-131,27);
    poly(c,steel,-165,-29,67,-55,112,-34,46,-32,21,-2,-123,10);
    for(let j=0;j<8;j++){
      const x=-128+j*24;
      rect(c,ink,x,-31,13,12);
      rect(c,j%3?'#f87939':edge,x+2,-29,9,3);
      rect(c,steel,x,12,9,22+j%3*6);
    }
    for(let j=0;j<5;j++){
      c.save();c.translate(78,-25+j*10);c.rotate(j*.18-.64);
      rect(c,steel,0,-4,63+j*4,8);rect(c,edge,0,-4,47,2);c.restore();
    }
    const glow=c.createRadialGradient(90,-10,0,90,-10,94);
    glow.addColorStop(0,'#ff9c39');glow.addColorStop(1,'#df2f1500');
    rect(c,glow,-4,-104,188,188);
    for(let j=0;j<22;j++){
      const u=((t*1.4+j*72)%160+160)%160;
      c.globalAlpha=.8*(1-u/160);
      rect(c,j%2?amber:'#ff6f33',91+u,-12+Math.sin(41*j)*u*.45,2+j%6,2);
    }
    c.restore();
  }
  if(boss==null){
    c.save();c.globalAlpha=.61;c.translate(480+110*Math.sin(t*.007)+view.x*12,-120+260*p+view.y*7);
    c.rotate(-.44);carrier(c,0,0,130+850*p*p,t,[-1,1]);c.restore();
  }else hulk(c,boss,view);
}

const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
function flare(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  rect(c,g,x-r,y-r,2*r,2*r);
}

// The drive train burns out from the outside in. The last escape pods
// launch through a torn flight deck before the power surge reaches the bow.
function abandonShip(c,u){
  for(let i=0;i<6;i++){
    const x=(i%2?1:-1)*(252-98*Math.floor(i/2)),y=927+25*Math.floor(i/2);
    const f=(u-.56-i*.105)*2.5;
    if(f<0||f>1)continue;
    const h=260*Math.sin(Math.PI*f);
    flare(c,x,y,h*.6,'#ff561b');
    poly(c,'#ff842f',x-32,y,x+32,y,x+9,y+h*.63,x,y+h);
    poly(c,'#fff2ae',x-18,y,x+18,y,x,y+h*.54);
  }
  c.save();c.translate(0,420);
  rect(c,ink,-108,-130,216,260);
  for(let i=0;i<12;i++){
    const x=(i%2?1:-1)*90,y=Math.floor(i/2)*41-114;
    rect(c,steel,x-10,y,20,33);rect(c,amber,x-9,y,18,4);
  }
  for(let i=0;i<5;i++){
    const v=Math.max(0,(u-1.48-i*.115)*1.55),side=i%2?1:-1;
    if(v>1)continue;
    c.save();c.translate(side*(38+540*v*v),-80+40*i-390*v);c.rotate(side*Math.atan(2.77*v));
    if(v)poly(c,'#6cf4ff',-5,10,5,10,0,14+55*v);
    poly(c,'#b7d5e6',-11,12,-10,-6,0,-20,10,-6,11,12);
    rect(c,'#154058',-7,-8,14,8);rect(c,'#fa763d',-11,4,22,4);c.restore();
  }
  c.restore();
  for(const side of [-1,1]){
    for(let i=0;i<26;i++){
      const y=235-i*23,x=side*(74+Math.max(0,i-10)*3);
      const f=u-2.24-i*.04;
      rect(c,ink,x-11,y,22,24);
      rect(c,f<0?steel:f<.28?'#ffb74e':'#593331',x-6,y,12,19);
      if(f>0&&f<.4)flare(c,x,y,76*Math.sin(f*Math.PI/.4),'#ff792c');
    }
  }
}

function warpCore(c,t,power){
  c.save();
  const pulse=Math.sin(t*.044);
  ring(c,0,0,96,ink,191);
  ring(c,0,0,168,steel,22);
  for(let i=0;i<24;i++){
    c.rotate(Math.PI/12);
    poly(c,i%3?'#263951':'#647791',-16,-181,-9,-145,9,-145,16,-181);
    rect(c,edge,-12,-180,24,3);
    rect(c,power>.3?ice:amber,-7,-159,14,5);
    if(i%3===0)rect(c,ink,-6,-191,12,26);
  }
  c.globalAlpha*=.05+.95*power;
  flare(c,0,0,265+pulse*18,'#6052ff');
  for(let j=0;j<3;j++){
    c.save();c.rotate(t*(j===1?-.009:.005)+j*2);
    const r=132-j*24;
    ring(c,0,0,r,'#152448',15);
    for(let i=0;i<6;i++){
      c.rotate(Math.PI/3);
      c.beginPath();c.arc(0,0,r,.035,.94);
      c.strokeStyle=j===1?'#c387ff':'#53c9ff';c.lineWidth=5;c.stroke();
      rect(c,ice,r-6,-4,12,8);
      c.beginPath();c.moveTo(0,0);
      for(let k=1;k<=8;k++)c.lineTo(k*r/8,Math.sin(t*.14+k*4+i)*k);
      c.strokeStyle='#9edfff80';c.lineWidth=1.6;c.stroke();
    }
    c.restore();
  }
  flare(c,0,0,92+10*pulse,'#48ecff');
  ring(c,0,0,37+4*pulse,'#bcffff',7);
  ring(c,0,0,15,'#f3ffff',29);
  c.restore();
}

function bridge(c,t){
  c.save();c.translate(0,-772);
  poly(c,ink,-158,18,-88,-55,0,-92,88,-55,158,18,64,66,-64,66);
  poly(c,steel,-144,17,-84,-46,0,-80,84,-46,144,17,55,54,-55,54);
  for(let i=-5;i<=5;i++){
    const x=i*20,y=Math.abs(i)*8-42;
    rect(c,ink,x-10,y-5,20,40);
    rect(c,i===2||i===3?'#281a27':'#5092ad',x-8,y,16,29);
    rect(c,i===2?amber:'#8ed7ec',x-8,y,16,4);
    if(i===2||i===3)flare(c,x,y,31+5*Math.sin(t*.09),'#ff641c');
  }
  for(const sign of [-1,1]){
    rect(c,ink,sign*84-3,-113,6,118);
    if(t%90<36)flare(c,sign*84,-113,20,'#ff4433');
  }
  c.restore();
}

// Perspective rings follow the same successive port/starboard turns as
// the breach markers. Draw far to near to keep ribs behind the player.
function tube(c,d,view){
  c.save();c.translate(480,270);
  const turn=Math.sin(d*Math.PI/300);
  c.rotate(-.21*turn);
  rect(c,'#020812',-650,-480,1300,960);
  let prev;
  for(let i=22;i>=0;i--){
    const z=(i+1-((d%42+42)%42)/42)/6,r=152/(z+.015);
    const shift=Math.min(1,r/420);
    const x=view.x*42*shift+turn*174*Math.min(1,z)+Math.sin(d*.01+z)*z*14;
    const y=view.y*24*shift+Math.cos(d*.009+z*.6)*Math.min(1,z)*85;
    const points=[];
    for(let j=0;j<10;j++){
      const a=(j+.5)*Math.PI/5;
      points.push({x:x+1.5*r*Math.cos(a),y:y+r*Math.sin(a)});
    }
    if(prev)for(let j=0;j<10;j++){
      const a=points[j],b=points[(j+1)%10],u=prev[j],v=prev[(j+1)%10];
      poly(c,j%2?'#162139':'#253448',a.x,a.y,b.x,b.y,v.x,v.y,u.x,u.y);
      line(c,a,b,ink,r*.047);
      line(c,a,b,'#48596f',r*.009);
      line(c,a,u,ink,r*.06);
      const lit=(i+Math.floor(d/42))%4===0;
      line(c,a,u,j%5===2?'#e89447':lit?'#73e4fc':'#386f95',r*.022);
      if(lit&&(j===4||j===9))line(c,a,b,'#cd7736',r*.018);
    }
    prev=points;
  }
  c.restore();
}
function chamber(c,t,view={x:0,y:0}){
  const k=s.run.pair?.reactor?.age||0;
  const offset=1-smooth(k/60);
  c.save();c.translate(480+view.x*18+offset*96*Math.cos(t*.006),270+view.y*10+offset*50*Math.sin(t*.006));c.rotate(t*.003);
  rect(c,ink,-660,-660,1320,1320);
  for(let j=0;j<20;j++){
    c.rotate(Math.PI/10);
    poly(c,'#192a42',-27,164,27,164,94,620,-94,620);
    rect(c,'#47526a',-16,180,32,415);
    rect(c,'#111c31',-12,194,24,388);
    for(let i=0;i<8;i++){
      rect(c,'#354961',-26,204+i*45,52,12);
      rect(c,k>72?ice:'#914a33',-7,222+i*45,14,9);
    }
    if(j%4===0){
      rect(c,ink,-42,270,84,128);rect(c,steel,-35,280,70,100);
      for(let i=0;i<6;i++)rect(c,'#10192a',-30,290+i*14,60,7);
    }
  }
  for(const r of [204,252,411,462]){ring(c,0,0,r,ink,18);ring(c,0,0,r,'#496078',3);}
  warpCore(c,k,smooth((k-54)/46));
  c.restore();
}
function hulk(c,t,view){
  const d=s.run.yard?.route??Math.min(3600,t);
  if(d>=2400){
    if(d<3600)tube(c,d-2400,view);
    c.save();c.globalAlpha=smooth((d-3420)/180);
    chamber(c,t,view);c.restore();
    rect(c,'#03091a52',0,0,960,540);return;
  }
  const a=t*.005;
  const path=[[0,0,0,.34,1.29],[230,-80,-280,.32,2.1],[480,0,-772,.54,3.14],
    [660,0,-772,1.76,3.14],[930,136,-260,1.41,3.44],[1190,-120,223,1.6,2.84],
    [1430,55,487,1.14,3.16],[1640,-61,894,1.16,3.36],[1870,70,400,.38,4.5],
    [2110,-92,70,.32,5.48],[2280,0,420,1.04,6.28],[2400,0,420,4.4,6.28]];
  const i=path.findIndex(v=>v[0]>d),lo=path[i-1],hi=path[i];
  const f=smooth((d-lo[0])/(hi[0]-lo[0]));
  const [,x,y,zoom,roll]=lo.map((v,j)=>v+(hi[j]-v)*f);
  const u=d<1100?0:d<1510?1.44+(d-1100)/370:d<1800?.45+(d-1510)/220:4;
  const paint=(...args)=>poly(c,...args);
  const lift=z=>c.translate(z*(.38*Math.cos(a)-x/460),z*(.22-y/1050));
  c.save();c.translate(480+view.x*24,270+view.y*14);c.rotate(roll);c.scale(zoom,zoom);c.translate(-x,-y);
  // Keel, split bow, armoured outriggers and burnt-out engines.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    paint('#060a17',-4,-1100,112,-962,182,-668,284,-540,295,-150,425,320,315,885,163,980,-4,962);
    paint('#2c4055',2,-1088,94,-930,174,-604,254,-521,270,-108,400,343,293,839,128,900,2,921);
    paint('#7f94a5',173,-602,257,-526,274,-108,248,-193,238,-493);
    paint('#0b1628',106,337,425,51,403,392,279,694,164,603);
    paint('#524458',199,311,414,81,370,328,250,436);
    paint('#a34138',183,386,356,214,221,423);
    for(let i=0;i<3;i++){
      const bx=56+i*98,by=865-i*25;
      rect(c,ink,bx-47,by,94,155);
      rect(c,steel,bx-39,by+15,78,112);
      for(let j=0;j<6;j++)rect(c,'#182338',bx-42,by+37+j*13,84,6);
      rect(c,'#090d1c',bx-43,by+112,86,26);
      rect(c,i===1?'#dd6a33':'#406378',bx-34,by+120,68,6);
    }
    for(let i=0;i<13;i++){
      const by=-820+i*132;
      if(Math.abs(by-y)>680/zoom+150)continue;
      const bx=Math.min(224,117+i*24);
      if(side===1&&i===7||side===-1&&i===4)continue;
      rect(c,'#0b1526',bx-113,by,133,126);
      paint('#42526a',bx-110,by+4,bx+12,by+4,bx+12,by+90,bx-12,by+119,bx-110,by+119);
      rect(c,'#728292',bx-110,by+5,115,4);
      rect(c,'#192637',bx-85,by+14,84,47);
      for(let j=0;j<7;j++){
        rect(c,'#324358',bx-81+j*11,by+17,7,38);
        rect(c,(j+i)%4?'#8e551f':'#e1a85a',bx-81+j*11,by+23,6,3);
      }
      for(let j=0;j<3;j++)rect(c,'#182338',bx-78,by+72+j*11,60,6);
      if(i%3===1){
        rect(c,ink,bx-6,by+19,39,102);
        c.save();lift(32);rect(c,'#1d2c40',bx-12,by+12,40,96);
        rect(c,'#9aabba',bx-9,by+14,31,6);
        for(let j=0;j<5;j++)rect(c,'#91c7d7',bx-6,by+30+j*10,16,3);
        c.restore();
      }
    }
    c.restore();
  }
  rect(c,'#111c2d',-107,-831,214,1718);
  for(let i=-7;i<=7;i++){
    const by=i*115;
    if(Math.abs(by-y)>680/zoom+132)continue;
    rect(c,'#253347',-94,by,188,110);
    rect(c,'#080f1e',-56,by+10,112,90);
    for(let j=0;j<7;j++)rect(c,'#182538',-54,by+12+12*j,108,8);
    for(const side of [-1,1]){
      rect(c,'#12182b',side*80-8,by,16,115);
      rect(c,'#546178',side*77,by,3,115);
      rect(c,'#b88544',side*69,by+9,3,60);
      for(let j=0;j<4;j++)rect(c,'#83a5be',side*89,by+j*28+5,3,9);
    }
  }
  for(const [bx,by] of [[-122,-280],[128,140],[-50,632],[40,-695]]){
    if(Math.abs(by-y)>680/zoom+160)continue;
    c.save();c.translate(bx,by);
    for(let j=0;j<14;j++){
      c.rotate(Math.PI/7);
      paint('#090d19',-41,8,-22,-61,9,-88-(j*17%82),20,-35,42,8);
      rect(c,j%2?'#845145':'#b05733',-4,-99,4,59);
    }
    const fire=c.createRadialGradient(0,0,3,0,0,103+9*Math.sin(t*.07));
    fire.addColorStop(0,'#ffce70');fire.addColorStop(.25,'#f84c1b');fire.addColorStop(1,'#db310000');
    rect(c,fire,-115,-115,230,230);
    for(let j=0;j<13;j++){
      const v=(j*31+t*1.2)%176;
      c.fillStyle='#0a102077';c.beginPath();c.arc(v*.34,-v,14+v*.12,0,7);c.fill();
      rect(c,amber,Math.cos(j)*45,-v,3,7);
    }
    c.restore();
  }
  // Paired naval guns and hanging power leads pass over the lower deck.
  for(const side of [-1,1])for(const by of [-510,395]){
    c.save();c.translate(side*172,by);ring(c,4,14,34,ink,25);lift(44);
    ring(c,0,0,33,'#748397',12);rect(c,'#172238',-29,-29,58,58);
    c.rotate(side*.32);
    for(const d of [-12,12]){
      rect(c,'#080e20',d-8,-121,16,133);rect(c,'#536780',d-5,-111,9,110);
      rect(c,'#abc1cf',d-5,-115,9,6);
    }
    c.restore();
  }
  c.save();lift(65);
  for(let j=0;j<4;j++){
    c.beginPath();c.moveTo(-304,78+j*13);c.bezierCurveTo(-93,320+j*12,76,242,206,65+j*12);
    c.lineWidth=5;c.strokeStyle=j%2?'#0e1523':'#674034';c.stroke();
  }
  c.restore();
  abandonShip(c,u);
  bridge(c,t);
  if(d>1800){
    c.save();c.globalAlpha=smooth((d-1800)/100);
    rect(c,ink,-103,294,206,252);
    for(let i=0;i<7;i++){
      rect(c,'#24374a',-99+i*12,301+i*15,198-i*24,238-i*30);
      rect(c,ink,-94+i*12,306+i*15,188-i*24,228-i*30);
      for(const sign of [-1,1])rect(c,ice,sign*(96-i*12)-2,401,4,38);
    }
    c.restore();
  }
  c.restore();
  if(d>2290){
    c.save();c.globalAlpha=smooth((d-2290)/110);tube(c,d-2400,view);c.restore();
  }
  rect(c,'#03091a60',0,0,960,540);
}
export function operatorFace(c,id,color,mood){
  const skin=['#ca835c','#edaa77','#a75f46','#86432f'][id===3?0:id-43];
  const beard=id===3?'#adb8c1':id===45?'#873f26':ink;
  const p=(...v)=>poly(c,...v);
  p(ink,-260,181,-208,76,-118,40,125,40,210,82,260,181);
  p(steel,-224,170,-189,87,-92,57,0,142,104,53,195,93,221,170);
  p(ink,-114,-81,-51,-149,82,-137,110,-68,91,69,21,129,-62,110,-103,54);
  p(skin,-97,-76,65,-103,97,-51,83,56,-6,105,-89,45);
  p('#481c3766',-13,-84,93,-76,82,48,-12,90,15,18);
  p(beard,-99,-35,-69,23,-26,42,20,40,77,12,96,-25,80,73,23,120,-48,108,-92,60);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    p(color,79,109,151,54,192,78,111,160,46,164);
    p(ink,10,-19,79,-44,58,-17,14,-6);
    p('#ffefd9',17,-7,63,-19,49,-2,25,1);
    rect(c,ink,31,-12,11,12);rect(c,color,33,-10,4,5);
    rect(c,ink,90,-47,26,75);rect(c,steel,95,-38,17,49);
    c.restore();
  }
  p('#6a3430',-3,-13,-22,20,16,26,21,18);
  p(ink,-48,61,-17,49,37,52,54,65,0,mood?94:70);
  rect(c,'#fff1cd',-28,55,62,6);
  p(ink,-126,-56,-98,-128,-32,-161,71,-152,106,-110,129,-65);
  p(color,-113,-69,-85,-123,-25,-150,57,-140,101,-83);
  rect(c,steel,-97,-98,199,27);rect(c,ink,-77,-92,145,19);
  rect(c,ice,-70,-89,53,5);rect(c,edge,-21,-145,25,45);
  if(id===3){p(ink,10,-11,70,-30,66,11,30,17);rect(c,'#ff4b24',30,-6,27,5);}
}
// Separate the hull into radial sections around the pilot, then turn the
// same sections inward to form the armoured ring around the cannon.
export function assemblyFrame(c,w,h,pair){
  const t=++pair.assembly.tick;
  const rise=smooth(t/60),split=smooth((t-54)/52),dock=smooth((t-148)/58);
  const zoom=1+rise*2.65-dock*2.65;
  if(t===1)sfx('boost');
  if(t===63)dialogue('Kharn',crewLine);
  if(t===55)sfx('rupture');
  if(t===108)sfx('overdrive');
  if(t===154)sfx('launch');
  if(t===205)sfx('blast');
  c.save();c.scale(w/960,h/540);
  chamber(c,pair.clock+t);
  rect(c,'#020619ad',0,0,960,540);
  c.translate(480,270);
  for(let i=0;i<60;i++){
    c.save();c.rotate(i*2.4);
    const r=120+(i*77+9*t)%470;
    rect(c,i%3?'#71eaff48':'#ffb53980',r,0,40+rise*55,1+i%3);c.restore();
  }
  if(split>0&&dock<1){
    c.save();c.globalAlpha=split*(1-dock);
    flare(c,0,0,320,'#e15a17');
    c.scale(1.05+.19*split-.78*dock,1.05+.19*split-.78*dock);
    operatorFace(c,3,amber,t>120);c.restore();
  }
  if(dock>0&&dock<1){
    c.save();c.globalAlpha=dock*(1-dock);
    const size=.47+.53*dock;
    c.scale(size,size);rig(c,{turret:true,x:0,y:0});c.restore();
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    c.save();c.rotate(a+dock*Math.PI*.5);
    c.translate(split*(330-267*dock),0);c.rotate(split*.85+dock*2.29);
    if(dock<1){
      c.save();c.globalAlpha=1-dock;
      c.scale(zoom,zoom);
      c.beginPath();c.moveTo(0,0);c.arc(0,0,110,-.398,.398);c.closePath();c.clip();
      c.rotate(-a);
      rig(c,{...pair.assembly.hull,heading:Math.PI/2,x:0,y:0,health:0});
      c.restore();
    }
    if(split){
      c.globalAlpha=split;
      poly(c,ink,-18,-24,13,-28,24,0,13,28,-18,24);
      rect(c,steel,-12,-20,24,40);rect(c,ice,-6,-17,5,34);
      rect(c,amber,5,-12,6,24);
    }
    c.restore();
  }
  if(dock){
    c.save();c.globalAlpha=dock;rig(c,{turret:true,x:0,y:0});
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      const x=520-384*dock;
      rect(c,ink,55,-12,x-55,24);rect(c,steel,58,-7,x-58,14);
      ring(c,x,0,27,amber,12);ring(c,x,0,40,ice,4);c.restore();
    }
    c.restore();
  }
  if(t>=55&&t<204){
    const crew=[['RANGI',amber],['USO','#ff6557'],['RAJ','#5cffe2']];
    for(const [i,[name,color]] of crew.entries()){
      const k=smooth((t-55-i*9)/18)*smooth((204-t)/24);
      c.save();c.translate(-190+i*190,300-140*k);
      c.transform(1,0,-.15,1,0,0);
      rect(c,color,-89,-58,178,116);rect(c,ink,-86,-55,172,110);
      c.beginPath();c.rect(-85,-54,170,88);c.clip();
      c.scale(.4,.4);operatorFace(c,44+i,color,false);c.restore();
      c.fillStyle=color;c.textAlign='center';c.font='bold 17px monospace';
      c.fillText(name,-190+i*190,350-140*k);
    }
  }
  rect(c,ink,-480,-270,960,36);rect(c,ink,-480,234,960,36);
  if(t>=63){
    c.fillStyle=ice;c.textAlign='center';c.font='italic 900 20px monospace';
    c.fillText(t<110?'CORE SHIP DESTROYED':t<205?'KHARN   /   '+crewLine:'HULK WARP CANNON   //   DESTROY BOTH ARMS',0,258);
  }
  for(const beat of [55,205])if(t>=beat&&t<beat+10){
    c.globalAlpha=1-(t-beat)/10;rect(c,'#e3faff',-480,-270,960,540);
  }
  c.restore();
  if(t>=252)pair.assembly=null;
}

// A cockpit cut-in tracks the flypast. Pivot the gauntlet at the elbow
// so the knuckles lead each shake and the forearm stays attached.
function defiance(c,t){
  const lift=smooth(t/21),shake=Math.sin(t*.32)*lift;
  c.save();c.translate(-139,146);c.rotate(-.38+.34*lift+.12*shake);
  poly(c,ink,-43,12,-54,-117,42,-125,51,0);
  poly(c,steel,-34,5,-41,-108,34,-110,40,-3);
  poly(c,amber,-32,-14,-40,-87,31,-100,35,-76,-17,-64);
  c.translate(0,-129-8*shake);c.rotate(-.11*shake);
  poly(c,ink,-60,-47,-33,-69,46,-67,67,-38,58,29,22,57,-45,47);
  poly(c,steel,-48,-30,50,-33,49,20,18,44,-36,36);
  for(let j=0;j<4;j++){
    c.save();c.translate(-39+j*26,-48+Math.abs(1-j)*5);
    rect(c,ink,-14,-16,28,52);rect(c,edge,-11,-11,22,39);
    rect(c,steel,-11,4,22,19);rect(c,amber,-8,-7,16,6);c.restore();
  }
  poly(c,ink,60,-30,71,-9,54,24,5,12,-4,-9,15,-27);
  poly(c,edge,54,-23,61,-9,48,13,10,3,8,-7,20,-18);
  rect(c,ink,-46,36,90,23);rect(c,amber,-40,41,79,10);c.restore();
}

export function ejectionFrame(c,w,h,pair){
  const scene=pair.ejection,t=++scene.tick;
  const burst=smooth((t-39)/46),fly=smooth((t-68)/65),exit=smooth((t-180)/46);
  if(t===19)sfx('rupture');
  if(t===41)sfx('blast');
  if(t===78)sfx('launch');
  if(t===112)dialogue('Kharn','You only broke the armour!');
  if(t===188)sfx('boost');
  c.save();c.scale(w/960,h/540);
  wreckage(c,t,1,null);rect(c,'#06061796',0,0,960,540);
  for(let i=0;i<46;i++){
    const x=1150-((i*93+t*(5+i%7*2))%1320);
    rect(c,i%3?'#7bbcff45':'#ffb75688',x,40+i*109%460,18+fly*(i%6)*33,2);
  }
  if(t<94){
    c.save();c.translate(480+burst*66,255+Math.sin(t*2)*5);
    const z=2.35+smooth(t/50)*.87;c.scale(z,z);
    for(const sign of [-1,1]){
      c.save();c.translate(sign*burst*133,burst*55);c.rotate(sign*burst*.8);
      c.beginPath();c.rect(0,-120,sign*122,240);c.clip();
      rig(c,{...scene.hull,heading:Math.PI/2,x:0,y:0,health:0});c.restore();
    }
    c.restore();
    for(let j=0;j<4;j++){
      const age=t-[6,17,27,39][j];
      if(age<0||age>54)continue;
      c.save();c.translate([380,569,483,480][j],[202,295,160,260][j]);
      const zoom=j===3?1.45:.45;c.scale(zoom,zoom);fireball(c,age);c.restore();
    }
  }
  if(t>=68){
    const x=-140+740*fly+(t-68)*.66+520*exit,y=338-83*fly+13*Math.sin(t*.07)-134*exit;
    const z=1.3+3.45*fly-3*exit;
    c.save();c.translate(x,y);c.rotate(-.16+.19*Math.sin(t*.04));c.scale(z,z);
    for(const sign of [-1,1])poly(c,'#62eaffb0',-6,sign*22,-120,sign*20,-7,sign*16);
    rig(c,{coreShip:true,x:0,y:0,heading:0,tick:t});c.restore();
    const open=smooth((t-98)/24)*(1-smooth((t-187)/22));
    if(open){
      c.save();c.translate(-530*(1-open),0);
      poly(c,amber,0,36,521,36,364,500,0,500);
      poly(c,'#371827',0,36,511,36,354,500,0,500);c.clip();
      for(let i=0;i<28;i++)poly(c,'#81342f',0,i*19,279,283,0,i*19+10);
      c.translate(279,252);c.scale(1.12,1.12);operatorFace(c,3,amber,true);
      defiance(c,t-98);c.restore();
    }
  }
  rect(c,ink,0,0,960,38);rect(c,ink,0,488,960,52);
  c.textAlign='center';c.fillStyle=amber;c.font='bold 18px monospace';
  c.fillText(t<76?'01   /   HULL BREACH':'02   /   KHARN   +   CORE FIGHTER',480,26);
  c.fillStyle='#fff6ea';c.font='italic 900 26px sans-serif';
  if(t>=105)c.fillText('“You only broke the armour!”',480,523);
  c.restore();
  if(t>=222){
    pair.ejection=null;pair.fighterStart=pair.clock;
    Object.assign(pair.pilot,{x:w*.82,y:h*.32,releasing:false,heading:Math.PI});
    pair.servos=[-1,1].map(side=>({side,charge:38,reflector:true}));
    s.run.notice='CORE   /   BALLISTIC + ENERGY RESIST   /   SHOT SLOW';
    s.run.until=s.frameCount+160;
  }
}

export function rig(c,e){
  if(e.coreShip){
    const tick=e.tick??s.frameCount;
    c.save();c.translate(e.x,e.y);c.rotate(e.heading-Math.PI/2);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      poly(c,ink,4,12,34,-27,28,12,11,22);
      poly(c,edge,9,12,30,-18,24,9,12,18);
      poly(c,amber,12,10,27,-9,19,10);
      rect(c,ice,18,-9,5,14);c.restore();
    }
    poly(c,ink,-13,-17,0,-26,13,-17,10,15,0,35,-10,15);
    poly(c,steel,-9,-16,0,-22,9,-16,7,14,0,27,-7,14);
    poly(c,ice,-5,-19,0,-34-5*Math.sin(tick*.6),5,-19);
    poly(c,ink,-17,-7,17,-7,13,8,-13,8);
    rect(c,'#77102d',-14,-2,28,4);
    const eye=6*Math.sin(tick*.08);
    flare(c,eye,0,18,'#ff063b');
    ring(c,eye,0,5,'#ff1538',4);ring(c,eye,0,1.6,'#fff0db',3);
    rect(c,'#ff395e',eye-12,-.5,24,1);
    c.restore();return;
  }
  if(e.turret){
    c.save();c.translate(e.x,e.y);
    ring(c,0,0,40,ink,78);ring(c,0,0,68,steel,13);
    for(let j=0;j<16;j++){
      c.rotate(Math.PI/8);
      poly(c,edge,-11,67,11,67,7,43,-7,43);
      rect(c,ink,-6,47,12,14);rect(c,j%2?amber:ice,-4,49,8,8);
    }
    ring(c,0,0,39,ice,4);flare(c,0,0,55,'#54ddff');
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      poly(c,ink,0,-45,41,-29,52,31,19,14,0,60);
      poly(c,steel,5,-38,34,-24,44,19,14,5);
      poly(c,amber,28,-20,33,-18,38,9,31,2);
      rect(c,ice,12,-38,12,7);c.restore();
    }
    poly(c,edge,-14,-26,14,-26,17,9,0,52,-17,9);
    poly(c,ink,-12,-19,12,-19,10,10,0,32,-10,10);
    poly(c,ice,-8,-12,8,-12,6,9,0,19,-6,9);c.restore();
    return;
  }
  const k=e.operator?1:1.33,col=e.color||amber;
  c.save();c.translate(e.x,e.y);c.rotate(e.heading-Math.PI/2);c.scale(k,k);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    poly(c,ink,0,-27,34,-37,45,13,23,43,7,26);
    poly(c,steel,9,-24,31,-31,38,10,23,34,14,13);
    rect(c,col,18,-25,11,40);rect(c,edge,30,-22,3,34);
    for(let j=0;j<4;j++)rect(c,ink,18,-19+j*8,11,4);
    rect(c,ice,14,-34,12,4);c.restore();
  }
  poly(c,ink,-19,-30,15,-30,22,17,0,37,-20,17);
  poly(c,col,-13,-23,11,-23,15,15,0,29,-14,15);
  rect(c,ink,-13,-13,26,16);rect(c,ice,-10,-9,20,6);
  if(e.plates){
    for(const side of [-1,1]){
      c.save();c.translate(side*29,0);
      rect(c,ink,-9,-9,18,46);rect(c,edge,-6,-6,12,37);
      rect(c,steel,-3,-6,6,37);rect(c,ink,-9,21,18,15);
      rect(c,ice,-7,30,14,4);c.restore();
    }
  }
  if(e.id===44){
    rect(c,ink,-16,-8,32,45);rect(c,steel,-11,-5,22,38);
    for(let i=0;i<4;i++)ring(c,0,i*10,7,i%2?amber:edge,4);
    poly(c,amber,-9,36,0,25,9,36,0,50);
  }
  if(e.id===46){
    ring(c,0,3,18,ink,11);ring(c,0,3,17,ice,3);
    for(let i=0;i<3;i++)rect(c,e.collecting?'white':ice,-8,-6+i*7,16,4);
  }
  if(e.id===45){
    c.translate(0,33);c.rotate(s.frameCount*.31);
    for(let i=0;i<14;i++){c.rotate(Math.PI/7);poly(c,edge,-8,-16,5,-25,4,-14);}
    ring(c,0,0,14,steel,7);ring(c,0,0,9,col,3);
  }
  c.restore();
  if(!e.health)return;
  c.save();c.textAlign='center';c.font='bold 14px monospace';
  if(e.operator){
    rect(c,ink,e.x-40,e.y-58,80,20);c.fillStyle=col;c.fillText(e.pilot.toUpperCase(),e.x,e.y-44);
    rect(c,col,e.x-40,e.y-40,80*Math.max(0,e.health/e.maxHealth),3);
  }else if(e.plates){
    for(let j=0;j<e.plates.length;j++){
      ring(c,e.x,e.y,54+j*5,e.exposed?'#8bdfff44':'#ffb751a0',3);
      rect(c,amber,e.x-45+j*31,e.y+52,29*e.plates[j]/[85,110,135][j],5);
    }
    if(e.exposed){c.fillStyle=ice;c.fillText('EXPOSED',e.x,e.y+59);}
  }
  c.restore();
}
function cable(c,a,b){
  line(c,a,b,ink,8);c.setLineDash([7,5]);line(c,a,b,edge,5);c.setLineDash([]);
}
function rebound(c,e){
  if(!e.flash||!e.spark)return;
  const {x,y}=e.spark;
  ring(c,x,y,12+(12-e.flash)*3,'#e1ffff',4);
  c.fillStyle='white';c.fillText('REFLECT',x,y-33);
}
export function yardSignals(c){
  const {yard:y,pair}=s.run;
  if(!y)return;
  c.save();c.textAlign='center';c.font='bold 15px monospace';
  if(pair?.reactor)drawEmitter(c,pair);
  const g=y.gate;
  if(g){
    for(const b of g.plates){
      if(b.hp<=0)continue;
      const x=b.x-b.width/2;
      c.save();c.translate(x,g.y);
      if(g.y<0)rect(c,'#ff664325',0,35,b.width,s.canvas.height);
      rect(c,ink,0,-17,b.width,34);rect(c,b.flash?'white':steel,2,-13,b.width-4,26);
      for(let j=5;j<b.width-12;j+=17)poly(c,b.hp<30?'#ff6144':amber,j,-10,j+6,-10,j+14,9,j+8,9);
      rect(c,edge,3,-15,b.width-6,2);rect(c,ice,0,-14,2,28);
      if(b.hp<30)poly(c,ink,b.width*.4,-17,b.width*.6,-2,b.width*.4,17,b.width*.49,0);
      c.restore();
    }
    if(g.y<0)for(const side of [-1,1])rect(c,ice,g.x+side*g.gap,0,3,s.canvas.height);
  }
  for(const b of y.scrap){
    if(!b.hp)continue;
    const angle=Math.atan2(b.dy,b.dx);
    c.save();c.translate(b.x,b.y);c.rotate(angle);
    for(let j=0;j<6;j++){
      const size=(1-j/7)*b.r*.56;
      ring(c,-b.r*.64-j*6,Math.sin(y.tick*.16+j)*4,size,j<2?'#ff813877':'#9289a333',size);
    }
    c.restore();scrap(c,b);
  }
  for(const b of y.shards||[]){
    c.save();c.translate(b.x,b.y);c.rotate(b.spin);c.globalAlpha=Math.min(1,b.life/12);
    poly(c,b.hot?'#ffbf43':edge,-7,-3,7,-1,1,6);rect(c,steel,-3,-2,6,2);c.restore();
  }
  if(y.crew||pair?.pilot.turret){
    const [leader,saw,cell]=y.crew||[];
    const hook=pair?.pilot.turret?pair.pilot:leader;
    if(y.mist&&(y.mist.radius||y.mist.raj)){
      const m=y.mist,warning=!m.radius;
      c.save();c.translate(m.x,m.y);c.rotate(m.gap);
      const radius=m.raj?Math.max(38,m.radius):m.radius;
      const sector=m.raj?Math.PI:Math.PI*2;
      for(let side=0;side<(m.raj?2:1);side++){
        if(side)c.rotate(Math.PI);
        if(warning)c.globalAlpha=.55+.3*Math.sin(m.age*.25);
        for(const [width,color] of [[m.raj?24:46,'#41f8bd33'],[m.raj?10:22,'#8affdc55'],[3,'#a0ffdc']]){
          c.beginPath();c.arc(0,0,radius,m.halfGap,sector-m.halfGap);
          c.strokeStyle=color;c.lineWidth=width;c.stroke();
        }
        if(warning)continue;
        for(let a=m.halfGap+.04;a<sector-m.halfGap;a+=.085){
          const r=radius+(m.raj?5:13)*Math.sin(a*140+m.age*.2);
          c.fillStyle='#9bffdc47';c.beginPath();c.arc(r*Math.cos(a),r*Math.sin(a),m.raj?6:10,0,7);c.fill();
        }
      }
      c.restore();
    }
    if(y.mistSlow){c.fillStyle=ice;c.fillText('MIST  /  SLOW',s.player.x,s.player.y-46);}
    const reflecting=hook?.health>0&&s.enemies.includes(hook);
    if(reflecting&&hook.absorbing){
      ring(c,hook.x,hook.y,170,'#50ffbd40',48);
      ring(c,hook.x,hook.y,195,ice,2);
      c.fillStyle=ice;c.fillText('ABSORB  '+Math.round(y.energy)+'%',hook.x,hook.y-200);
    }
    if(reflecting)for(const [i,b] of (y.links||[]).entries()){
      c.save();c.translate(b.x,b.y);c.rotate(b.a);
      c.scale(.6,1);ring(c,0,0,8,ink,7);
      ring(c,0,0,8,hook.flash?'white':i%2?ice:amber,4);c.restore();
    }
    if(reflecting)rebound(c,hook);
    if(reflecting&&y.chain){
      const chain=y.chain;
      if(chain.age>=30)for(const path of chain.paths){
        for(let j=1;j<path.length;j++){
          const a=path[j-1],b=path[j];
          line(c,a,b,ink,9);line(c,a,b,j%2?edge:amber,5);line(c,a,b,'#642c28',2);
        }
        const tip=path.at(-1);ring(c,tip.x,tip.y,10,'#ff6638',6);ring(c,tip.x,tip.y,6,'#fff6bd',3);
      }
    }
    for(const b of y.blades||[]){
      c.save();c.translate(b.x,b.y);c.rotate(y.tick*.38);
      for(let i=0;i<10;i++){
        c.rotate(Math.PI/5);poly(c,'#ffbd69',-6,-8,6,-19,6,-6);
      }
      ring(c,0,0,9,ink,9);ring(c,0,0,8,'#ff462c',4);ring(c,0,0,4,'#fff',6);
      c.restore();
    }
    for(const b of y.saws||[]){
      if(b.health<=0)continue;
      c.save();c.translate(b.x,b.y);c.rotate(y.tick*.26*b.side);
      for(let j=0;j<13;j++){
        c.rotate(2*Math.PI/13);poly(c,j%2?'#fff8d8':edge,-5,-13,7,-23,5,-12);
      }
      ring(c,0,0,10,ink,11);ring(c,0,0,13,'#ff6745',3);ring(c,0,0,5,b.rushing?'white':amber,5);
      c.restore();rect(c,'#ff6745',b.x-18,b.y-26,36*b.health/b.maxHealth,3);
    }
    if(cell?.health>0){
      c.beginPath();c.arc(cell.x,cell.y,49,-Math.PI/2,-Math.PI/2+Math.PI*2*
        (cell.remaining??1));
      c.strokeStyle=cell.collecting?ice:amber;c.lineWidth=4;c.stroke();
      if(!cell.collecting){c.fillStyle=amber;c.fillText('CORE OPEN',cell.x,cell.y+61);}
    }
    if(cell?.health>0&&cell.collecting){
      ring(c,cell.x,cell.y,43,cell.flash?'white':ice,4);
      c.fillStyle=ice;c.fillText('ABSORB',cell.x,cell.y+61);
    }
    if(y.age>104&&y.crew.some(e=>e.health>0)){
      rect(c,ink,s.canvas.width/2-95,89,190,22);
      rect(c,'#248296',s.canvas.width/2-95,89,190*(y.power?y.power/150:y.energy/100),22);
      c.fillStyle='white';c.fillText(y.power?'OVERDRIVE':'CREW ENERGY',s.canvas.width/2,105);
    }
    if(y.age<68)for(const [i,e] of y.crew.entries()){
      if(e.health<=0)continue;
      c.save();c.translate(s.canvas.width*(.39+i*.11),s.canvas.height*.592);
      c.scale(.2,.2);operatorFace(c,e.id,e.color);c.restore();
    }
  }
  if(pair?.page.id===3)drawOrdnance(c,pair);
  for(const rock of pair?.salvage||[]){
    scrap(c,{...rock,kind:0,spin:rock.age*.06,r:18,thrown:true});
  }
  if(pair?.freeze||pair?.grab)clawStrike(c,pair);
  if(pair?.freeze){
    const f=pair.freeze;
    if(f.held){
      ring(c,f.x,f.y,43,ice,6);
      for(let i=0;i<8;i++){
        c.save();c.translate(f.x,f.y);c.rotate(i*Math.PI/4);
        poly(c,'#bbffffaa',-10,40,0,61,10,40,0,24);c.restore();
      }
    }
    if(f.held){c.fillStyle='white';c.fillText('FROZEN',f.x,f.y+72);}
  }
  if(pair?.grab){
    const {ai,pilot,grab}=pair;
    cable(c,pilot,ai);
    if(grab.held){ring(c,ai.x,ai.y,82-grab.held,'#ff6735',5);c.fillStyle='white';c.fillText('CRUSHER',ai.x,ai.y+75);}
  }
  c.restore();
}

// The jaws open on approach, close around the fighter, then vent ice.
function clawStrike(c,{ai,freeze,grab}){
  const f=freeze||grab,lock=f.lock||f.held;
  const a=f.angle??Math.atan2(f.y-ai.y,f.x-ai.x),color=freeze?ice:amber;
  const shut=smooth((f.held||0)/5),reach=42+28*(f.wind||0)-34*shut;
  if(f.held&&f.held<13){
    const t=f.held/13;
    c.save();c.globalAlpha=1-t;
    ring(c,f.x,f.y,24+64*t,color,6-4*t);c.restore();
  }
  c.save();c.translate(ai.x,ai.y);c.rotate(a);
  if(lock&&!f.speed){
    ring(c,0,0,31+f.age-18,'#ff783e',4);
    ring(c,0,0,25,'#fff9cb',2);
  }
  if(f.speed&&!f.held)poly(c,color,-20,-9,-20-4*f.speed,0,-20,9);
  // Expose the piston on wind-up and compress it as the jaws take the load.
  const piston=34+30*(f.wind||0)-28*(f.kick||0);
  rect(c,ink,-piston,-10,piston-15,20);
  rect(c,edge,-piston,-5,piston-15,10);
  for(let i=0;i<4;i++)rect(c,i<(f.wind||0)*4?color:steel,-piston+7*i,-8,4,16);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    const elbow={x:-12,y:reach},tip={x:37,y:reach-7};
    for(const [u,v] of [[{x:-31,y:17},elbow],[elbow,tip]]){
      line(c,u,v,ink,17);line(c,u,v,steel,11);line(c,u,v,color,4);
    }
    ring(c,-12,reach,7,amber,5);
    c.translate(tip.x,tip.y);c.rotate(-.84*shut);
    poly(c,ink,-9,10,14,8,22,-8,10,-37,1,-11,-11,-6);
    poly(c,lock?'#ff764d':color,-4,5,10,4,16,-8,10,-30,5,-8,-5,-4);
    c.restore();
  }
  c.restore();
}
function drawEmitter(c,{reactor:r,pilot:p,ai}){
  const k=r.age;
  if(k<=100){
    const tip=ai.health>0?ai:{x:p.x+(r.x-p.x)*smooth(k/59),y:p.y+(r.y-p.y)*smooth(k/59)};
    cable(c,p,tip);
    ring(c,tip.x,tip.y,24,steel,10);
    c.save();c.translate(tip.x,tip.y);c.rotate(k*.05);
    for(let i=0;i<3;i++){
      c.rotate(Math.PI*2/3);
      poly(c,amber,-9,19,9,19,16,47,-2,34,-13,43);
    }
    c.restore();return;
  }
  for(const gun of r.guns||[]){
    c.save();c.translate(gun.x,gun.y);c.rotate(gun.a);
    ring(c,0,0,12,ink,14);ring(c,0,0,12,amber,3);
    rect(c,ink,0,-7,29,14);rect(c,edge,1,-4,25,8);
    rect(c,amber,21,-5,5,10);
    if(gun.fire)flare(c,29,0,34,'#ffdb69');
    c.restore();
  }
  const b=r.ray;
  if(!b)return;
  const firing=b.age>=82;
  if(firing)for(const {root,end} of b.forks||[]){
    c.save();
    line(c,root,end,'#916bff9c',25);
    line(c,root,end,ice,10);
    let u=root;
    for(let j=1;j<=21;j++){
      const v={x:root.x+(end.x-root.x)*j/21+6*Math.sin(j*21+k),
        y:root.y+(end.y-root.y)*j/21+6*Math.cos(j*13+k)};
      line(c,u,v,'white',4);u=v;
    }
    c.restore();
  }
  c.save();c.translate(r.x,r.y);c.rotate(b.angle);
  const len=Math.hypot(s.canvas.width,s.canvas.height);
  const w=b.width;
  if(firing){
    rect(c,'#9c58ff55',0,-w-17,len,2*w+34);
    rect(c,'#625aff',0,-w,len,2*w);
    rect(c,ice,0,-w+6,len,2*w-12);
    rect(c,'#ffffff',0,-24,len,48);
  }
  for(const sign of [-1,1]){
    c.save();c.scale(1,sign);
    poly(c,ink,0,31,147,37,119,69,16,78);
    poly(c,steel,18,41,134,42,110,59,27,70);
    rect(c,ice,15,38,112,4);
    for(let i=0;i<6;i++)rect(c,i*13<b.age?ice:ink,31+i*12,49,7,10);
    c.restore();
  }
  flare(c,0,0,firing?140:30+b.age,'#d8ffff');
  c.restore();
}

function drawOrdnance(c,pair){
  const {pilot:p,ai,clock:t}=pair;
  c.save();
  c.textAlign='center';c.font='bold 13px monospace';
  if(pair.rebuildAt&&p.health>0){
    const label='CLAW  '+Math.ceil((pair.rebuildAt-t)/60)+'s';
    const y=p.y-(p.turret?71:54);
    rect(c,ink,p.x-39,y-13,78,17);c.fillStyle=amber;c.fillText(label,p.x,y);
  }
  if(pair.leech&&t-pair.leech.start<26){
    const f=(t-pair.leech.start)/26;
    c.save();c.globalAlpha=1-f*f;
    function stream(a,b){
      line(c,a,b,'#ff418590',3);
      for(let i=0;i<4;i++){
        const k=(f+i*.25)%1;
        ring(c,a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,3,'#ff91bb',4);
      }
    }
    stream(s.player,p);
    for(const u of pair.leech.targets){
      if(u!==p&&!(u.health<=0))stream(p,u.servo||u===ai||u.sawDrone?u:u.end||p);
    }
    c.fillStyle='#ff91bb';c.fillText('LEECH',p.x,p.y-29);c.restore();
  }
  if(p.coreShip&&p.slowRadius>0){
    const r=p.slowRadius;
    ring(c,p.x,p.y,r,'#ff506b94',1.6);
    for(let j=0;j<3;j++){
      const f=((t+j*22)%66)/66;
      ring(c,p.x,p.y,r*(1-.72*f),'#ff557333',2);
    }
    if(s.frameCount<p.resistUntil)ring(c,p.x,p.y,36,'#ff887a',3);
  }
  if(p.coreShield>0){
    const ratio=p.coreShield/p.maxCoreShield;
    c.beginPath();c.arc(p.x,p.y,p.coreShip?41:84,-Math.PI/2,Math.PI*(2*ratio-.5));
    c.strokeStyle=ice;c.lineWidth=5;c.stroke();
    rect(c,ink,p.x-48,p.y+41,96,17);c.fillStyle=ice;
    c.fillText('SHIELD '+Math.ceil(100*ratio)+'%',p.x,p.y+54);
  }
  if(p.turret&&pair.servos?.some(u=>u.health>0)){
    ring(c,p.x,p.y,87,'#61ffff55',11);ring(c,p.x,p.y,93,ice,2);
  }
  if(!p.coreShip&&pair.servos?.some(u=>!u.servo||u.health>0)&&p.health>0)ring(c,p.x,p.y,228,'#6cfcff38',2);
  for(const unit of pair.servos||[]){
    if(p.health<=0||unit.health<=0)continue;
    const {end:b,close,age=99}=unit.arm||unit;
    if(unit.reflector){
      c.save();c.translate(b.x,b.y);c.rotate(Math.atan2(b.y-p.y,b.x-p.x));
      poly(c,ink,-12,0,0,-29,10,0,0,29);
      poly(c,unit.cool?steel:ice,-7,0,0,-25,6,0,0,25);
      if(!unit.cool){
        ring(c,0,0,28,unit.flash?'white':'#62ffff77',2);
        c.beginPath();c.arc(0,0,26,-Math.PI/2,Math.PI*(unit.charge/19-.5));
        c.strokeStyle=ice;c.lineWidth=3;c.stroke();
      }
      c.restore();rebound(c,unit);continue;
    }
    if(!unit.arm&&!unit.cool){
      ring(c,b.x,b.y,34,unit.flash?'#ddffff9f':'#4efffc45',37);
      ring(c,b.x,b.y,50,'#4efffc88',10);
      ring(c,b.x,b.y,54,unit.flash?'white':ice,2);
      c.beginPath();c.arc(b.x,b.y,48,-Math.PI/2,Math.PI*(unit.charge/19-.5));
      c.strokeStyle=ice;c.lineWidth=4;c.stroke();
    }
    const a=Math.atan2(b.y-p.y,b.x-p.x),col=unit.arm?(close?'#ff7743':'#f685ff'):unit.cool?steel:ice;
    const elbow={x:(b.x+p.x)/2-63*Math.sin(a),y:(b.y+p.y)/2+63*Math.cos(a)};
    for(const [u,v] of [[p,elbow],[elbow,b]]){
      line(c,u,v,ink,19);line(c,u,v,steel,13);line(c,u,v,edge,5);
      ring(c,u.x,u.y,10,ink,9);ring(c,u.x,u.y,8,amber,4);
    }
    c.save();c.translate(b.x,b.y);c.rotate(a);
    const clamp=close&&age>=42&&age<=55;
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      c.translate(0,clamp?0:8);
      poly(c,ink,-12,0,2,19,24,19,34,1,19,9,7,9,0,-4);
      poly(c,amber,-9,1,4,16,22,16,31,5,19,12,6,12);
      c.restore();
    }
    ring(c,0,0,7,col,8);c.restore();
    rebound(c,unit);
    if(unit.servo){
      const x=b.x-39,y=b.y-65;
      rect(c,ink,x-3,y-3,84,13);rect(c,'#713232',x,y,78,7);
      rect(c,amber,x,y,78*unit.health/unit.maxHealth,7);
    }
  }
  for(const b of pair.shells||[]){
    const k=b.age,r=b.radius;
    if(k<52){
      const from=b.start;
      if(from){
        const u=(k-21)/31;
        const x=from.x+(b.x-from.x)*u,y=from.y+(b.y-from.y)*u;
        line(c,{x,y},{x:x-(b.x-from.x)*.1,y:y-(b.y-from.y)*.1},'#61ddff',5);
        ring(c,x,y,8,ink,8);ring(c,x,y,6,ice,6);ring(c,x,y,3,'white',4);
      }
    }else{
      c.save();c.globalAlpha=Math.min(1,(70-k)/10);
      ring(c,b.x,b.y,r*.5,'#30c8ff50',r);
      ring(c,b.x,b.y,r,'#87ffff',4);ring(c,b.x,b.y,(k-51)*4,'#e1ffff',3);
      for(let j=0;j<9;j++){
        const a=j*6.28/9;
        line(c,{x:b.x+r*.55*Math.cos(a+.3),y:b.y+r*.55*Math.sin(a+.3)},
          {x:b.x+r*Math.cos(a),y:b.y+r*Math.sin(a)},'#eaffff',2);
      }
      c.restore();
    }
  }
  for(const b of pair.spikes||[]){
    c.save();c.translate(b.x,b.y);c.rotate(t*.23+b.index);
    for(let j=0;j<3;j++){
      c.rotate(Math.PI*2/3);
      poly(c,ink,-7,3,-8,-17,6,-25,4,-8,9,2);
      poly(c,'#ff773d',-5,1,-6,-15,4,-22,0,-8,6,2);
      poly(c,'#fff8bf',-4,-12,4,-22,-1,-9);
    }
    ring(c,0,0,5,ink,5);ring(c,0,0,4,amber,3);c.restore();
  }
  if(ai.health>0&&ai.parryUntil>s.frameCount){
    ring(c,ai.x,ai.y,41,ice,4);c.fillStyle=ice;c.fillText('DEFLECT',ai.x,ai.y-48);
  }
  if(s.run.empUntil>s.frameCount){
    const stunned=pair.stunUntil>s.frameCount;
    if(stunned)ring(c,s.player.x,s.player.y,27+Math.sin(t)*4,ice,3);
    rect(c,ink,s.canvas.width/2-111,112,222,22);c.fillStyle=ice;
    c.fillText(stunned?'STUNNED':'EMP  /  MASK OFFLINE '+((s.run.empUntil-s.frameCount)/60).toFixed(1),s.canvas.width/2,128);
  }
  c.restore();
}
