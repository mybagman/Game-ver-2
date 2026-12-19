// Shared cel artwork for the pilot, the small AI projection and the sortie panels.
const ink='#100f21', amber='#ffaf24',cream='#fff0bd',red='#b12031';
export function shape(c,color,...p){
  c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);
  for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);
  c.closePath();c.fill();
}
function mirror(c,fn){
  for(const side of [-1,1]){ c.save();c.scale(side,1);fn(side);c.restore(); }
}
export function mask(c,x,y,size,detail=false,blink=1){
  c.save();c.translate(x,y);c.scale(size/200,size/200);
  mirror(c,side=>{
    const p=(color,...v)=>shape(c,color,...v);
    p(ink,-1,-72,47,-59,96,-86,91,-27,100,-18,75,41,38,66,0,84);
    p('#944122',0,-60,48,-52,89,-75,80,-22,92,-16,66,37,23,62,0,72);
    p(side<0?'#ffcb41':amber,0,-68,51,-50,89,-75,74,-34,86,-21,48,-6,8,2);
    p(cream,0,-68,52,-51,89,-75,53,-43,21,-56);
    p(ink,59,-42,82,-64,70,-36);
    p(amber,87,-12,69,28,34,54,26,16);
    p(cream,76,8,50,47,30,60,38,31);
    p(ink,5,-4,32,-17,88,-27,67,0,42,13,56,38,36,25,24,12);
    p(ink,28,9,38,12,58,53,35,44);
    p('#6efeff',14,-2,72,-18,52,-5+9*blink,30,5*blink);
    p('#fff',24,-2,64,-14,44,-4+6*blink);
    if(detail){
      p('#06727a',40,-6,46,-8,43,2);
      p('#ea6814',8,-13,31,-33,69,-30,33,-26);
      p('#fff6c0',16,-13,69,-30,33,-23);
      for(const [a,b,r] of [[18,-43,6],[35,-38,4],[49,-35,3],[13,-28,3],[61,15,4],[70,6,3],[59,26,2]]){
        p(ink,a-r,b,a-2,b-r,a+r,b-1,a+r-1,b+3,a-1,b+r);
      }
      p('#86321c',16,19,26,22,31,50,15,66);
      p(cream,66,30,82,16,67,37,45,51);
    }
  });
  shape(c,ink,0,-35,15,-5,26,24,0,84,-26,24,-15,-5);
  shape(c,cream,0,-25,19,23,0,72,-19,23);
  shape(c,'#c25b15',0,-25,19,23,0,72);
  shape(c,amber,0,-25,-19,23,0,12);
  shape(c,ink,-14,21,-3,15,-6,25);
  shape(c,ink,14,21,3,15,6,25);
  shape(c,ink,0,-65,10,-49,0,-31,-10,-49);
  shape(c,'#bcffff',0,-62,5,-50,0,-37,-5,-50);
  c.restore();
}
export function ronin(c,x,y,scale,t){
  c.save();c.translate(x,y);c.scale(scale,scale);
  const p=(color,...v)=>shape(c,color,...v);
  // Layered shoulder plates, lacquer cords and a windblown red sash.
  for(let j=0;j<3;j++){
    const dy=Math.sin(t*.053+j)*14;
    p(j===1?'#ff5032':red,-38,90,-160,127+j*10,-305,105+dy+j*21,-485,160+dy+j*10,-296,82+dy+j*24);
  }
  mirror(c,side=>{
    p(ink,-1,67,82,80,204,145,260,283,-1,283);
    for(let j=0;j<4;j++){
      const y=105+j*31;
      p('#302943',42,y,136+j*15,y-6,201+j*14,y+39,112,y+21,53,y+36);
      p('#675065',66,y,135+j*15,y-6,194+j*14,y+34,136+j*15,y+3);
      p(amber,100,y,135+j*15,y-7,156+j*15,y+6,135+j*15,y-2);
      p(red,80,y,95,y,84,y+23,74,y+23);
    }
    // White lion mane in overlapping banks of hair.
    for(let i=7;i>=0;i--){
      const v=i*23-101, d=155+24*Math.cos(i*1.4)+Math.sin(t*.069+i)*6;
      p(ink,45,v-25,d+9,v-24,125,v+5,d+20,v+36,72,v+25);
      p(side===1?'#b2a39b':'#ece2ce',58,v-23,d,v-20,114,v+2,d+12,v+28,116,v+20,74,v+28);
      p('#756479',74,v-9,d-15,v-16,104,v+5,d,v+24,88,v+14);
      p('#ffebc5',95,v-18,d,v-20,116,v-14);
    }
  });
  p(ink,-91,56,0,121,103,45,85,133,2,201,-101,113);
  p(red,-90,71,0,130,91,65,78,119,-4,189,-97,108);
  p('#f14e35',-81,77,3,136,78,81,17,146,-21,138);
  p('#5b142b',-68,118,11,151,70,117,-4,177);
  p(ink,-81,-48,73,-55,63,68,23,106,0,113,-29,105,-67,65);
  p('#a25039',-64,-32,65,-44,48,65,16,98,-23,91,-56,55);
  p('#ef9662',-58,29,0,47,-4,85,-32,73);
  p(ink,-48,55,-23,72,0,67,27,72,52,51,29,96,0,114,-34,91);
  p('#d67d54',-22,78,0,74,21,78,0,80);
  p('#55404a',-12,90,0,97,16,87,0,107);
  // Swept pompadour.
  p(ink,-82,-45,-122,-115,-95,-107,-117,-143,-47,-134,-74,-163,36,-145,92,-116,110,-90,83,-36);
  p('#34334b',-74,-84,-104,-132,-39,-117,-54,-142,42,-131,90,-101,33,-110);
  p('#77718a',-81,-123,-34,-112,25,-124,67,-114,25,-116,-42,-100);
  mask(c,0,-11,199,true,1-.13*Math.sin(t*.07));
  c.restore();
}
export function hollow(c,x,y,r,t){
  c.save();c.translate(x,y);c.scale(r/100,r/100);
  const p=(color,...v)=>shape(c,color,...v);
  for(let j=0;j<12;j++){
    c.save();c.rotate(j*Math.PI/6+t*.002);
    p('#080819',48,-17,105,-24,144,-57,113,4,52,31);
    p('#482349',62,-8,104,-18,136,-47,100,-1);
    p('#ff3158',72,15,110,1,85,16);
    c.restore();
  }
  p(ink,-105,-24,0,-80,102,-21,58,43,0,95,-54,47);
  const open=22+Math.sin(t*.04)*6;
  p('#fc295b',-90,-13,0,-open,90,-13,0,open+10);
  p('#ffb556',-72,-10,0,-open+6,72,-10,0,open);
  p(ink,0,-open-2,12,0,0,open+6,-12,0);
  p(cream,-18,-10,-12,-17,-5,-10,-12,-5);
  c.restore();
}
