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
  const rim=distant?steel:b.thrown?'#ff6449':'#ffcb76';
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
export function wreckage(c,t,p,boss){
  const sky=c.createLinearGradient(0,0,820,540);
  sky.addColorStop(0,'#030c20');sky.addColorStop(.55,'#36243b');sky.addColorStop(1,'#0a1828');
  rect(c,sky,0,0,960,540);
  for(let i=0;i<145;i++)rect(c,i%3?'#c1eeff80':amber,i*337%960,(i*1234+t*(1+i%3)*.39)%540,1,boss==null?2:6);
  for(let i=0;i<22;i++){
    const y=((i*137+t*(.61+i%4*.32))%780+780)%780-120;
    c.save();c.globalAlpha=.6;c.translate(i*423%1000,y);c.rotate(i+t*.002);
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
  const f=boss==null?0:boss%330;
  const zoom=boss==null?p*p:1+Math.min(1,f/120)*3;
  c.save();c.globalAlpha=.61-Math.min(1,f/120)*.34;c.translate(480+110*Math.sin(t*.007),boss==null?-120+260*p:120+f*1.6);
  c.rotate(-.44);carrier(c,0,0,130+850*zoom,t,[-1,1]);c.restore();
  if(boss==null)return;
  // Crossing the exposed gun decks. Sliding ribs and torn power cables
  // frame a clear central flight lane between the two halves of the wreck.
  c.save();c.globalAlpha=Math.min(1,f/95,(330-f)/44);
  for(const d of [-1,1]){
    c.save();c.translate(480+85*Math.sin(f*.021),0);c.scale(d,1);
    for(let i=-1;i<5;i++){
      const y=i*136+(f*6)%136;
      const x=240+55*Math.cos(i*7+Math.floor(f*6/136)*2);
      poly(c,ink,x,y+9,x+48,y,700,y,700,y+136,x+60,y+136,x-30,y+95);
      poly(c,'#263046',x+15,y+11,x+155,y+4,x+144,y+93,x+42,y+120);
      rect(c,steel,x+12,y+8,240,6);rect(c,'#101825',x+56,y+30,95,48);
      for(let j=0;j<7;j++)rect(c,j%3?'#995444':'#ff9e47',x+62+j*12,y+42,5,7);
      for(let j=0;j<3;j++)rect(c,steel,x+45,y+86+j*7,110,3);
      c.strokeStyle='#98533b';c.lineWidth=3;c.beginPath();c.moveTo(x,y+56);
      c.quadraticCurveTo(x-90,y+131,x-20,y+196);c.stroke();
    }
    c.restore();
  }
  c.restore();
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
export function rig(c,e){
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
function target(c,a,b,col){
  c.setLineDash([8,6]);line(c,a,b,col);c.setLineDash([]);
  ring(c,b.x,b.y,24,col,2);
}
export function yardSignals(c){
  const {yard:y,pair}=s.run;
  if(!y)return;
  c.save();c.textAlign='center';c.font='bold 15px monospace';
  const g=y.gate;
  if(g){
    for(const d of [-1,1]){
      c.save();c.translate(g.x+d*g.gap,g.y);c.scale(d,1);
      rect(c,ink,0,-17,960,34);rect(c,steel,0,-12,960,21);
      for(let i=0;i<960;i+=32)poly(c,amber,i,-10,i+12,-10,i+24,9,i+12,9);
      rect(c,ice,0,-21,6,42);
      if(g.y<0){rect(c,'#ff66432d',0,35,960,s.canvas.height);rect(c,ice,0,45,3,s.canvas.height);}
      c.restore();
    }
  }
  for(const b of y.scrap)scrap(c,b);
  if(y.crew){
    const [hook,saw,cell]=y.crew;
    if(y.chain){
      if(y.chain.age<32)target(c,hook,y.chain,amber);
      else cable(c,hook,y.chain.caught?s.player:y.chain.tip);
    }
    if(saw.health>0&&saw.cut&&saw.cut.age<32)target(c,saw,saw.cut,'#ff7053');
    if(cell.health>0&&cell.collecting){
      ring(c,cell.x,cell.y,43,cell.flash?'white':ice,4);
      c.fillStyle=ice;c.fillText('ABSORB',cell.x,cell.y+61);
    }
    if(y.age>104&&y.crew.some(e=>e.health>0)){
      rect(c,ink,s.canvas.width/2-95,115,190,22);
      rect(c,'#248296',s.canvas.width/2-95,115,190*(y.power?y.power/150:y.energy/100),22);
      c.fillStyle='white';c.fillText(y.power?'OVERDRIVE':'CREW ENERGY',s.canvas.width/2,131);
    }
    if(y.age<68)for(const [i,e] of y.crew.entries()){
      if(e.health<=0)continue;
      c.save();c.translate(s.canvas.width*(.39+i*.11),s.canvas.height*.592);
      c.scale(.2,.2);operatorFace(c,e.id,e.color);c.restore();
    }
  }
  for(const rock of pair?.salvage||[]){
    const a=rock.a;
    target(c,rock,{x:rock.x+400*Math.cos(a),y:rock.y+400*Math.sin(a)},'#ffa368a0');
    scrap(c,{...rock,kind:0,spin:rock.age*.06,r:18,thrown:true});
  }
  if(pair?.grab){
    const {ai,pilot,grab}=pair;
    cable(c,pilot,ai);
    if(!grab.held)target(c,ai,grab,'#ff6b51');
    else{ring(c,ai.x,ai.y,82-grab.held,'#ff6735',5);c.fillStyle='white';c.fillText('CRUSHER',ai.x,ai.y+75);}
  }
  c.restore();
}
