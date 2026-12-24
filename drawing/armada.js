// The flagship uses the same hardpoints in the valley, on approach and in combat.
import {shape} from './ronin.js';
const tau=2*Math.PI;
const noise=i=>{const n=Math.sin(i*181.34)*4338;return n-Math.floor(n);};
export function ring(c,x,y,r,ink,line=2){
  c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=ink;c.lineWidth=line;c.stroke();
}
function disc(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
export function carrier(c,x,y,width,t,wreck=[]){
  c.save();c.translate(x,y);c.scale(width/1000,width/1000);
  const p=(...args)=>shape(c,...args),ink='#060b1b',edge='#98b1cf',gold='#ffb358';
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    // Swept flight decks, ribbed armour, engine bells and command spires.
    for(let i=0;i<5;i++){
      const a=84+i*77;
      p(ink,a-32,-11,a-23,-88+i*10,a+7,-125+i*14,a+39,-29);
      p('#426089',a-19,-83+i*10,a+3,-115+i*14,a+15,-59);
      p('#59dbff',a-12,-72,a,-160+Math.sin(t*.12+i)*14,a+9,-72);
    }
    p(ink,-2,-68,158,-86,273,-46,427,-58,500,-86,465,6,342,61,207,82,149,111,0,131);
    p('#536080',6,-61,142,-79,271,-38,421,-50,480,-70,435,-28,82,20);
    p(edge,30,-54,147,-77,248,-40,145,-64);
    p('#26304b',33,-19,462,-51,420,-11,330,21,95,44);
    p('#97283b',217,-16,466,-49,403,-19);
    p(gold,372,-17,461,-48,445,-35);
    for(let j=0;j<9;j++){
      const a=97+37*j,b=22-j*5;
      p('#394461',a,b,a+31,b-6,a+19,b+27,a-9,b+31);
      p('#74839e',a,b,a+31,b-6,a+25,b+1,a-2,b+6);
      c.fillStyle=j%3?'#6bdcfb':'#ff9c54';c.fillRect(a,b+13,13,3);
    }
    p(ink,20,-68,38,-153,47,-84,98,-119,76,-36);
    p('#8999bb',38,-139,45,-70,33,-75);
    p('#2b3856',0,-85,110,-47,91,80,52,137,0,173);
    p(edge,0,-85,82,-55,44,-38);
    p('#a42e40',15,92,101,16,62,107,4,157);
    p(gold,4,149,60,95,10,124);
    if(!wreck.includes(side)){
      c.save();c.translate(282,29);
      p(ink,-60,-56,46,-66,74,-20,38,68,9,97,-22,53,-65,24);
      p('#657597',-52,-48,39,-56,62,-22,28,-8,-29,1);
      p('#ae344b',-41,-38,-9,-39,13,71,-20,43);
      p('#344663',12,1,57,-11,15,81);
      for(const dx of [-15,13]){
        c.fillStyle='#11162a';c.fillRect(dx-6,20,14,81);
        c.fillStyle='#8a99b1';c.fillRect(dx-4,23,4,70);
        c.fillStyle='#ff653e';c.fillRect(dx-3,92,9,5);
      }
      disc(c,0,0,31,ink);ring(c,0,0,24,'#fe5937',5);disc(c,0,0,12,'#ffdf73');
      c.restore();
    }else{
      for(let j=0;j<10;j++)disc(c,265+noise(j)*47,22+noise(t*.01+j)*34,6+j%5,j%2?'#ff6326':'#240e27');
    }
    c.restore();
  }
  p(ink,-49,-95,0,-176,49,-95,59,23,0,105,-59,23);
  p('#636e93',-40,-90,0,-158,39,-90,0,-58);
  p('#d1eaff',-34,-87,0,-152,-16,-90);
  p('#ef3947',-50,-43,0,-28,50,-43,32,-12,0,0,-32,-12);
  p(gold,-42,-37,0,-23,41,-37,0,-12);
  p('#df5142',0,3,25,28,0,84,-25,28);
  p('#fff3bd',0,13,11,32,0,59,-11,32);
  c.restore();
}
export function approach(c,w,h,wave,t,progress=0,view={x:0,y:0}){
  c.save();
  const depth=(wave+progress)/10;
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#040719');g.addColorStop(.62,wave<4?'#18295b':wave<8?'#221c40':'#17132c');
  g.addColorStop(1,wave<3?'#c45543':wave<7?'#544579':'#431930');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<155;i++){
    const z=noise(i+18);
    c.fillStyle=i%6?'#bbd9ec':'#ffdcbd';
    c.fillRect((w*(1+noise(i))+view.x*(2+z*8))%w,((h*(2+noise(i+76))+t*(.1+z*.44)+view.y*(1+z*5))%h),1+z,1+z*2);
  }
  const r=Math.max(w,h)*.88,cy=h*(.63+depth*.97)+r;
  if(wave!==1&&cy-r<h){
    const earth=c.createRadialGradient(w*.4,cy,0,w*.4,cy,r);
    earth.addColorStop(0,'#130d20');earth.addColorStop(.86,'#1a1e3c');earth.addColorStop(.97,'#bd5039');earth.addColorStop(1,'#ffce89');
    disc(c,w*.4,cy,r,earth);
    for(let i=0;i<75;i++){
      const x=w*noise(i),y=cy-Math.sqrt(r*r-(x-w*.4)**2)+noise(i+77)*h*.38;
      c.fillStyle=i%3?'#f47a4366':'#200e3555';c.fillRect(x,y,noise(i+16)*w*.18,1+i%4);
    }
  }
  if(wave<10){
    const sizes=[.085,.115,.16,.22,.29,.36,.42,.5,.59,.71,.94];
    const width=Math.min(w,h*1.95)*(sizes[wave]+progress*(sizes[wave+1]-sizes[wave]));
    c.save();c.globalAlpha=.56+depth*.29;
    carrier(c,w*.5+view.x*(8+depth*18),h*(.18+depth*.12)+Math.sin(t*.013)*4+view.y*(4+depth*10),width,t);c.restore();
  }
  if(wave>=3)for(let i=0;i<26;i++){
    const side=i%2?1:-1,a=noise(i)*.24;
    const x=w*(.5+side*(.45-a)),y=(noise(i+23)*h+t*(.32+a*4))%(h+100)-50;
    c.save();c.translate(x+view.x*(16+a*90),y+view.y*(9+a*47));c.rotate(i+t*.003);
    const k=depth*(.3+noise(i+34));c.scale(k,k);
    shape(c,'#10162b',-19,-9,23,-5,7,9,-13,6);
    shape(c,'#575471',-19,-9,23,-5,-9,-4);c.restore();
  }
  if(wave>=7)for(const side of [-1,1]){
    c.save();c.translate(side===1?0:w,0);c.scale(side,1);
    shape(c,'#0c0f20',0,0,w*.17,0,w*.06,h*.34,w*.025,h,0,h);
    for(let j=0;j<12;j++){
      const y=((j/12)*h+t*1.5)%h;
      c.fillStyle=j%3?'#3e4669':'#dd5340';c.fillRect(0,y,Math.max(6,w*(.13-y/h*.29)),4);
    }c.restore();
  }
  c.restore();
}
export function crest(c,item,x,y,size,color){
  c.save();c.translate(x,y);c.scale(size/24,size/24);
  disc(c,0,0,13,'#0c0e22');ring(c,0,0,12,color,1.5);
  if(item==='gauntlet')shape(c,color,-8,-6,-3,-2,0,-10,3,-2,8,-6,5,6,0,10,-5,6);
  else if(item==='prism'){
    shape(c,color,0,-10,8,0,0,10,-8,0);shape(c,'#141830',0,-5,4,0,0,5,-4,0);
  }else if(item==='compass'){
    ring(c,0,0,7,color);shape(c,color,5,-10,1,1,-5,10,-1,-1);
  }else if(item==='spur')shape(c,color,-9,-5,0,1,9,-5,0,10);
  else if(item==='lens'){ring(c,0,0,6,color);disc(c,0,0,2,'white');}
  else shape(c,color,0,-8,9,-5,7,4,0,10,-7,4,-9,-5);
  c.restore();
}
export function craft(c,e,t){
  const red=e.type==='red-square',blue=e.type==='triangle',ace=e.ace;
  const color=e.rook?'#ffc85e':ace?.color||(red?'#ff5d45':blue?'#45eaff':'#df92ff');
  const shell=e.rook?'#a74b22':ace?({gauntlet:'#b93929',prism:'#8065cb',compass:'#138f94'})[ace.item]:red?'#d33b39':blue?'#3185db':'#9956d8';
  const spread=ace?34:red?16:blue?24:28;
  const k=e.rook?1.67:ace?1.64:e.elite?1.25:1;
  c.save();c.translate(e.x,e.y);
  c.rotate((e.windup||e.rush?e.aim:e.heading??Math.PI/2)-Math.PI/2);c.scale(k,k);
  const p=(...args)=>shape(c,...args);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    const tip=red?13:blue?-18:4;
    p('#070d1f',2,-13,spread,-19,spread+3,tip,7,15,0,23);
    p(shell,4,-6,spread-1,-15,spread,tip,6,11);
    p('#f2f3fa',6,-6,spread-1,-15,spread-5,-8,6,-1);
    p('#221c37',6,3,spread-3,tip,7,12);
    if(ace?.item==='gauntlet'){
      p('#51243b',9,-6,29,0,26,21,17,33,10,18);
      p(color,15,3,28,4,19,26);p('#ffeaaf',12,9,23,10,16,19);
    }
    if(ace?.item==='prism'){
      p(color,12,-3,33,-28,27,-6,16,4);
      p('#efdbff',27,3,40,13,28,26,22,13);
    }
    if(ace?.item==='compass'){
      ring(c,22,1,12,color,2);
      p(color,16,1,22,-18,26,1,22,19);
    }
    if(!red&&!blue&&!ace)ring(c,19,0,7,color);
    p(color,4,-10,10,-10,6,-21-4*Math.sin(t*.41));
    if(blue)p('#c9faff',8,2,13,4,10,19);
    c.restore();
  }
  p('#151426',-9,-14,9,-14,10,8,0,24,-10,8);
  p('#f1c4a0',-5,4,5,4,0,15);
  p(color,-5,7,0,9,5,7,0,13);
  crest(c,ace?.item||e.relic,0,-4,ace?17:14,color);
  c.restore();
}
