import * as state from '../state.js';
import {colors} from '../progression.js';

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
// A matched set of weapon markings for the ship and the mask.
export function armament(c,gear=state.run,aura=state.goldStarAura.level){
  const type=gear.twin?0:gear.triple?1:gear.quad?2:-1;
  if(type>=0){
    const rank=gear.twin||gear.triple||gear.quad;
    c.fillStyle=colors[type];
    for(let j=0;j<type+2;j++)c.fillRect(j*2.4-(type+1)*1.2-.8,-2-rank,1.6,2+rank);
  }
  const ranks=[gear.seeker,gear.arc,gear.plasma,aura,gear.repulsor,gear.velocity,gear.fusion];
  for(let i=0;i<ranks.length;i++){
    if(!ranks[i])continue;
    c.fillStyle=i===6?'#fff59d':colors[i%3];
    c.fillRect((i-3)*1.85-.7,.5,1.4,.6+ranks[i]*.6);
  }
}
export function mask(c,x,y,size,detail=false,blink=1,path=state.run.path,gear,aura){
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
  if(path.length)maskTrim(c,path);
  c.save();c.translate(0,39);c.scale(2,2);armament(c,gear,aura);c.restore();
  c.restore();
}
// Glitch echoes the craft's fittings in the same colours. The seven zones
// stay separate so adding a module never removes an earlier inscription.
function maskTrim(c,path){
  const p=(color,...v)=>shape(c,color,...v);
  mirror(c,()=>{
    for(const {id,lane,rank:n} of path){
      const color=colors[lane];
      switch(id){
        case 0: { // Ear caps
          const x=94+3*n,y=-82-4*n;
          p(ink,61,-60,x+3,y-4,89,-34,75,-27);
          p(color,69,-61,x,y,85,-42,80,-40);
          if(lane===0)p(cream,84,-65,x,y,88,-61);
          if(lane===1)p(cream,83,-61,92,-70,87,-52);
          if(lane===2)p(cream,84,-72,90,-66,84,-60,78,-66);
          break;
        }
        case 1: // Brow markings
          p(ink,14,-14,32,-34,71,-31,34,-22);
          p(color,17,-16,33,-31,56+n*3,-30,33,-25);
          for(let i=0;i<n;i++)p(color,21+i*8,-38,19+i*8,-47,26+i*8,-40);
          break;
        case 2: { // Layered cheek guards
          const x=74+4*n;
          p(ink,58,16,x,-7,x-7,28,54,52);
          p(color,63,18,x-5,2,x-11,26,60,44);
          p(cream,64,22,x-8,7,67,28);
          break;
        }
        case 3: { // Rising centre crest
          const y=-70-2.5*n;
          p(ink,0,y-5,16,-53,0,-28);
          p(color,0,y,11,-52,0,-36);
          p('#fff',0,y+6,4,-53,0,-47);
          break;
        }
        case 4: // Lens and lower eye line
          p(color,14,-2,72,-18,52,4,30,5);
          p('#fff',23,-2,45+5*n,-9-n,44,2);
          p(color,52,6,66,0,54,5+4*n);
          p(color,45,12,60,-1,50,12+3*n);
          break;
        case 5: { // Chin blade
          const y=78+n*6;
          p(ink,0,55,20,39,13,69,0,y);
          p(color,0,63,15,49,10,67,0,y-6);
          break;
        }
        case 6: { // Whisker blades
          const x=98+n*2;
          p(ink,83,-12,x+5,-23,92,6,81,11);
          p(color,87,-9,x,-18,91,1,86,3);
          for(let i=0;i<Math.ceil(n/3);i++)p(color,90,7+i*6,x-i*3,2+i*6,88,10+i*6);
          break;
        }
      }
    }
  });
}
export function ronin(c,x,y,scale,t,bare=false,lift=1,talk=false){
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
  c.save();c.translate(0,28*(1-lift));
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
  if(!bare)mask(c,0,-11,199,true,1-.13*Math.sin(t*.07));
  else{
    p('#c8754f',-68,-64,63,-61,59,17,32,56,-10,72,-59,32);
    p('#f4a66a',-65,-51,3,-46,-12,17,-5,32,-32,53,-58,28);
    p('#843c37',-68,-58,65,-58,59,-29,10,-12,-8,-16,-55,-29);
    p(ink,-81,-42,-88,-106,31,-90,81,-63,64,-39,18,-61,-15,-48,-4,-61);
    p('#813633',-2,-9,1,12,14,30,-6,34,-12,27);
    p('#ffd795',-3,-5,-8,26,-2,29);
    p(ink,-10,30,1,34,14,27,4,36);
    p('#762639',-48,-59,-34,-11,-19,44,-26,40,-49,-31);
    p('#ffbc91',-49,-51,-32,12,-21,42,-29,13);
    mirror(c,side=>{
      p(ink,6,-7,61,-26,48,-10,17,1);
      c.save();c.scale(1,.08+.92*lift);
      p(ink,10,2,54,-10,45,9,23,13);
      p('#fff4da',14,3,51,-7,43,6,25,10);
      p('#a64713',24,1,37,-3,35,7,29,9,24,6);
      p(ink,27,0,34,-2,32,7,28,7);
      p(cream,26,1,30,0,29,4,26,4);
      c.restore();
      p('#6b3232',24,16,53,7,41,15);
    });
    p(ink,-27,57,-3,51,24,54,4,56,0,talk?64+4*Math.sin(t*.46):56);
    p('#ffd99e',-17,58,6,57,-4,60);
    if(lift<1){c.fillStyle='rgba(13,9,32,'+(.72*(1-lift))+')';c.fillRect(-65,-46,130,70);}
  }
  c.restore();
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
