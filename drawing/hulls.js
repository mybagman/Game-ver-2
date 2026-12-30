import {shape} from './ronin.js';

const dark='#050c20',steel='#627d9a',light='#ccdfee',white='#fff9dd',glass='#63f9ff';
const paint=['#f24433','#1dc7e8','#476781','#51516e','#ac4d68'];
const accent=['#ffbc48','#8fffe1','#ffc343','#bdbfff','#ffbd41'];

// Local coordinates point toward -Y. All hulls keep the same centre and collision radius.
export function hull(c,id,livery,t,rank,moving,boost,preview){
  const base=livery?.paint||paint[id],edge=livery?.trim||accent[id],shade=livery?.shade||'#253653';
  const p=(color,...v)=>shape(c,color,...v);
  const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const disc=(color,x,y,r)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  function mirror(draw){
    c.save();draw();c.scale(-1,1);draw();c.restore();
  }
  function jet(x,y,w){
    const length=(preview?4:boost?17:moving?10:3)+Math.sin(t*3+x)*1.6;
    rect(dark,x-w,y-4,w*2,5);
    rect(steel,x-w+.6,y-3,w*2-1.2,1.5);
    p(boost?'#ff9745':'#41ddff',x-w+.5,y,x+w-.5,y,x,y+length);
    p(white,x-w*.55,y,x+w*.55,y,x,y+length*.63);
  }
  function cockpit(y,w,h){
    p(dark,0,y-2,w+1,y+3,w,y+h+1,-w,y+h+1,-w-1,y+3);
    p('#187297',0,y,w,y+4,w-1,y+h,1-w,y+h,-w,y+4);
    p(glass,0,y,w,y+4,1,y+h-2,-w,y+4);
    p(white,0,y,w,y+4,0,y+3,-w,y+4);
  }
  if(id===0){
    // Swept fighter. Two armoured magazines feed the forward rotary cannons.
    mirror(()=>{
      p(dark,1,-16,9,-7,24,7,24,13,10,9,10,19,0,15);
      p(base,3,-9,22,7,22,10,4,5);
      p(white,6,-4,20,7,17,7,6,1);
      p(shade,5,0,9,5,9,17,3,14);
      rect(dark,12,-20,3.5,15);rect(light,12.5,-19,1.4,10);
      rect(edge,12,-18,3.5,2);
      p(dark,8,-10,11,-13,16,-13,19,-7,19,11,16,15,8,12);
      p(steel,9,-8,12,-11,16,-11,17,-7,17,10,15,13,9,10);
      rect(dark,10,-7,6,16);
      for(let j=0;j<5;j++){
        const y=-6+j*3;
        rect('#ef8125',10,y,6,2.2);rect('#ffe090',10,y,4,1.1);
      }
      rect(light,8.8,-8,1,17);rect(base,11,10,5,1.8);
      jet(5,16,3.7);
    });
    p(dark,0,-26,6,-12,8,8,0,15,-8,8,-6,-12);
    p(base,0,-23,5,-10,6,7,0,13,-6,7,-5,-10);
    p(white,0,-21,2,-8,-2,-8);
    cockpit(-10,3.7,10);
    mirror(()=>p(edge,1,3,5,1,4,9,1,11));
  }else if(id===1){
    // Hinged photovoltaic arrays and twin exposed reactor rings.
    mirror(()=>{
      p(dark,2,-16,11,-5,24,-8,23,11,7,8,7,16,0,15);
      rect(light,6,-3,12,6);
      p(edge,11,-10,24,-14,24,11,11,8);
      p('#172d6a',12,-9,23,-12.4,23,9.5,12,7);
      for(let j=0;j<4;j++){
        const x=12+2.8*j;
        rect('#4b6acf',x,-9-j*.68,2.15,16+j*1.22);
        rect('#8ecff4',x,-9-j*.68,.55,16+j*1.22);
      }
      for(let j=0;j<5;j++)rect('#152b63',12,-8+j*4,11,1);
      p('#b7faff66',12,-8,23,-12,18,1,12,4);
      p(dark,3,-1,10,-4,11,13,6,18,2,12);
      jet(6,16,3);
      disc(shade,7,6,5.4);disc(base,7,6,4.6);disc(dark,7,6,3.5);
      disc(edge,7,6,2.6+.55*Math.sin(t*2));disc(white,7,6,1.4);
    });
    p(dark,0,-27,7,-10,4,2,0,13,-4,2,-7,-10);
    p(light,0,-23,5,-10,0,10,-5,-10);
    p(base,0,-21,3,-10,0,5,-3,-10);
    cockpit(-12,3.2,9);
  }else if(id===2){
    // Layered bow, staggered broadside turrets, armoured bridge and four drives.
    mirror(()=>{
      p(dark,0,-31,12,-20,14,-11,20,-8,22,9,17,22,6,24,0,20);
      p(base,0,-28,10,-19,13,-7,13,17,0,21);
      p(light,0,-28,10,-19,12,-9,6,-15);
      p(shade,0,-25,6,-13,8,15,0,19);
      p(steel,13,-10,18,-6,20,9,16,19,11,15);
      p(edge,16,-6,18,-4,19,7,17,5);
      for(let j=0;j<3;j++){
        const y=-9+9*j,x=j?12:9;
        rect(dark,x-2,y-5,1.7,6);rect(dark,x+1,y-5,1.7,6);
        disc(dark,x,y,4);disc(light,x,y,3);disc(shade,x,y+1,2.2);
      }
      jet(5,21,4);jet(14,19,3);
    });
    p(dark,-6,-10,0,-18,6,-10,6,12,0,18,-6,12);
    rect(base,-4,-9,8,22);rect(edge,-1,-15,2,11);
    rect(dark,-7,-3,14,9);rect(light,-6,-3,12,2);rect(glass,-5,0,10,2);
    for(let i=0;i<3;i++)rect(steel,-3,6+3*i,6,1.6);
  }else if(id===3){
    // Cranked flying wing. Highlight the individual facets as the hull banks.
    mirror(()=>{
      p(dark,0,-20,32,8,31,13,18,9,15,15,9,11,5,17,0,12);
      p(shade,0,-17,29,8,17,6,15,12,8,8,5,14,0,9);
      p(base,0,-17,29,8,13,3);
      p('#8796be',0,-17,23,3,9,-4);
      p('#101b3b',0,-13,13,3,5,9);
      p(edge,11,-6,29,8,24,7);
      p('#19264a',13,3,26,8,16,6);
      c.save();c.globalAlpha=.2+.65*Math.pow(Math.cos(t*.38),8);
      p('#deffff',3,-12,13,3,23,6);c.restore();
      jet(6,12,2.5);
    });
    cockpit(-11,3.5,8);
  }else{
    // Offset island, landing strip, lift pads and six launch bays.
    mirror(()=>{
      p(dark,0,-29,10,-26,13,-16,20,-12,20,17,13,21,9,24,0,24);
      p(base,0,-26,9,-24,12,-13,12,19,7,22,0,22);
      rect(shade,11,-12,8,29);
      for(let j=0;j<3;j++){
        const y=j*10-8;
        p(steel,11,y-4,16,y-5,19,y-2,19,y+4,11,y+4);
        rect(dark,12,y-3,6,6);
        p(edge,15,y-3,18,y+2,15,y+1,12,y+2);
        rect(j===Math.floor(t*.6)%3?white:base,13,y+2,4,1);
      }
      jet(6,22,4);jet(15,17,2.5);
    });
    p(dark,-9,-21,7,-24,10,-14,9,20,-9,20);
    rect(steel,-8,-19,15,37);rect(shade,-7,-18,12,35);
    rect(white,-7,-19,1,36);rect(edge,4,-19,1,36);
    for(let j=-16;j<15;j+=5)rect(white,-1.5,j,1,3);
    for(let j=0;j<3;j++)rect(white,-5+j*3,13,2,3);
    p(dark,4,-11,9,-13,12,-6,11,7,4,5);
    rect(light,6,-8,4,12);rect(glass,5,-6,6,2);rect(base,6,-2,4,5);
    p(edge,-5,-11,-1,-16,3,-11,-1,-13);
  }
  // A service stripe for each acquired ship upgrade, independent of mastery.
  for(let i=0;i<rank;i++)rect(i%2?white:edge,-rank*1.5+3*i,8,2,1.6);
}
