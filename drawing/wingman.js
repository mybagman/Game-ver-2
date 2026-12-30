// Five independent fittings per airframe, in the same order as the upgrade tree.
// All coordinates are local to the mount, with the nose pointing upwards.
import {mask,shape} from './ronin.js';

const ink='#070e21',steel='#627b9e',silver='#c0d9ef',white='#f3fbff',
  amber='#ffad39',hot='#ff592d',ice='#75fbff',pink='#ff83c2',violet='#bf92ff';
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function arc(c,x,y,r,a,b,color,width){
  c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(x,y,r,a,b);c.stroke();
}
function rectangle(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h);}
function mirror(c,draw){
  for(const sign of [-1,1]){c.save();c.scale(sign,1);draw(sign);c.restore();}
}
function jet(c,x,y,color,t){
  const len=6+1.5*Math.sin(t*.27);
  shape(c,color,x-3,y,x+3,y,x,y+len);
  shape(c,white,x-1.6,y,x+1.6,y,x,y+len*.58);
}
function port(c,x,y,color){
  dot(c,x,y,2.55,ink);dot(c,x,y,1.85,color);dot(c,x-.4,y-.4,.75,white);
}
function striker(c,[gun,rack,belt,engine,defence],t){
  // Armoured gunship with a centreline gun, swept ammo panniers and chaff pods.
  rectangle(c,ink,-2,-19,4,14);rectangle(c,silver,-1,-18,2,11);
  mirror(c,()=>{
    shape(c,ink,0,-15,7,-10,17,-6,22,7,12,14,4,12,0,16);
    shape(c,'#a83226',1,-12,7,-8,16,-4,20,6,11,11,3,9);
    shape(c,hot,3,-11,15,-4,18,2,10,-1);
    shape(c,silver,6,-7,12,-5,16,5,11,3);
    rectangle(c,ink,5,7,8,8);rectangle(c,steel,6,9,6,4);
    jet(c,9,14,hot,t);
    for(let i=0;i<gun;i++){
      const x=3+i*4,y=-20+i*3;
      rectangle(c,ink,x-1,y,4,13);rectangle(c,silver,x,y,2,11);
      rectangle(c,amber,x-1,y,4,2);
    }
    for(let i=0;i<rack;i++){
      const x=12+i*4,y=-12+i*3;
      rectangle(c,ink,x-2,y,4,10);rectangle(c,white,x-1.4,y,2.8,7);
      shape(c,hot,x-1.6,y+2,x,y-3,x+1.6,y+2);
    }
    for(let i=0;i<belt;i++)rectangle(c,amber,10+i*3,1+i,2,5);
    for(let i=0;i<engine;i++)rectangle(c,ice,4+4*i,11,2,5);
    for(let i=0;i<defence;i++)port(c,16+3*i,10-3*i,hot);
  });
}
function reactor(c,[range,efficiency,arcs,harvest,shield],t){
  // Split capacitor with an induction mast, segmented cells and field vanes.
  mirror(c,()=>{
    shape(c,ink,0,-16,11,-12,17,-4,16,8,7,17,0,14);
    shape(c,'#138aa9',0,-13,9,-10,15,-3,13,7,6,14,0,11);
    shape(c,white,8,-11,16,-5,14,4,11,-3);
    shape(c,'#27478b',10,-4,14,1,11,9,7,11);
    jet(c,5,13,ice,t);
    for(let i=0;i<efficiency;i++)rectangle(c,ice,10,5-i*4,4,2);
    for(let i=0;i<arcs;i++){
      const x=6+i*4,y=-16+i*3;
      rectangle(c,silver,x-1,y,2,7);port(c,x,y,ice);
    }
    for(let i=0;i<harvest;i++){
      const x=7+i*4;
      rectangle(c,ink,x,9,4,7);rectangle(c,'#339bff',x+.5,9.5,3,6);
      rectangle(c,white,x+.5,12,3,1);
    }
    for(let i=0;i<shield;i++)arc(c,0,0,18+i*3,-.38,.35,ice,1.7);
  });
  for(let i=0;i<range;i++){
    rectangle(c,silver,-1,-18-i*4,2,6);
    rectangle(c,ice,-4+i,-19-i*4,8-i*2,2);
  }
  dot(c,0,0,10,'#062741');arc(c,0,0,9,0,Math.PI*2,ice,1.5);
}
function tug(c,[cable,bore,pistons,armour,tubes],t){
  // Blunt prow, exposed winch drum, telescoping rams and twin torpedo banks.
  mirror(c,()=>{
    shape(c,ink,0,-19,17,-10,18,9,10,15,0,12);
    shape(c,steel,0,-16,15,-9,15,8,9,12,0,9);
    shape(c,silver,0,-16,15,-9,14,-5,0,-11);
    shape(c,'#243a58',0,-11,14,-4,13,8,0,10);
    rectangle(c,ice,8,8,6,3);jet(c,10,11,'#3ea6ff',t);
    for(let i=0;i<bore;i++){
      const x=i*4;
      shape(c,amber,x,-14+i*2,x+1,-24+i*3,x+4,-12+i*2);
    }
    for(let i=0;i<pistons;i++){
      const y=-4+i*5;
      rectangle(c,ink,13,y-1,10,5);rectangle(c,silver,13,y,8,3);
      rectangle(c,amber,19,y-1,3,5);
    }
    for(let i=0;i<armour;i++){
      const x=14+i*4;
      shape(c,ink,x,9,x+5,8,x+5,14,x,18);
      shape(c,silver,x+1,10,x+4,9,x+4,13,x+1,16);
    }
    for(let i=0;i<tubes;i++)port(c,7+i*4,-10+i*2,hot);
  });
  rectangle(c,ink,-7,8,14,7);
  for(let i=0;i<cable;i++)rectangle(c,amber,-6,9+i*3,12,2);
}
function phantom(c,[cyber,flag,bombs,spoof,camo],t){
  mirror(c,()=>{
    shape(c,ink,0,-16,26,7,24,12,13,8,9,15,0,10);
    shape(c,'#665594',0,-13,23,7,13,4,9,12,0,7);
    shape(c,'#b5c4eb',0,-13,18,2,9,-1);
    shape(c,'#313962',0,-9,14,5,3,3);
    jet(c,6,10,violet,t);
    for(let i=0;i<flag;i++){
      const x=5+4*i;
      shape(c,pink,x,-10+i*3,x+3,-15+i*3,x+4,-6+i*3);
    }
    for(let i=0;i<bombs;i++)port(c,10+i*5,9-i,amber);
    for(let i=0;i<spoof;i++)arc(c,0,2,12+3*i,1.01,1.48,violet,1.6);
    for(let i=0;i<camo;i++){
      const x=9+4*i,y=-3+i*3;
      shape(c,ice,x,y,x+3,y+1,x+6,y+6,x+3,y+5);
    }
  });
  for(let i=0;i<cyber;i++)arc(c,0,-6,10+3*i,-2.12,-1.02,ice,1.8);
}
function carrier(c,[pods,command,hunt,uplink,master],t){
  mirror(c,()=>{
    shape(c,ink,0,-12,8,-18,16,-14,19,10,11,16,0,11);
    shape(c,'#934567',0,-10,8,-15,14,-12,16,9,10,13,0,9);
    rectangle(c,ink,8,-13,7,24);
    rectangle(c,silver,9,-12,2,22);rectangle(c,pink,13,-11,1,20);
    jet(c,9,12,pink,t);
    for(let i=0;i<pods;i++){
      const y=-10+i*8;
      rectangle(c,ink,15,y-2,7,8);rectangle(c,silver,16,y-1,5,6);
      rectangle(c,pink,17,y,3,4);
    }
    for(let i=0;i<hunt;i++){
      const y=-8+i*7;
      shape(c,amber,8,y+3,11,y-2,14,y+3,11,y+2);
    }
    for(let i=0;i<uplink;i++)arc(c,0,2,11+i*3,.94,1.5,ice,1.5);
  });
  for(let i=0;i<command;i++)arc(c,0,-5,11+i*3,-2.04,-1.1,pink,1.7);
  for(let i=0;i<master;i++)port(c,(i-(master-1)/2)*5,-9,ice);
}
const frames=[striker,reactor,tug,phantom,carrier];
export function drawWingman(c,id,ranks,x,y,scale,t=0,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);c.lineJoin='round';
  frames[id](c,ranks||[],t);
  mask(c,0,0,16,false,1,[],{},0);
  c.restore();
}
