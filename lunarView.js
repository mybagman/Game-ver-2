import {shape} from './drawing/ronin.js';
const metal=['#70879e','#253d59','#122238'];
// A continuous orthographic camera. At full lift the three world axes
// have equal projected lengths, with the flight path heading up and right.
export function camera(w,h,ground,lift){
  const yaw=lift*Math.PI/4,pitch=lift*Math.asin(1/Math.sqrt(3));
  const k=1-lift*(1-Math.min(.67,1.2*h/w));
  const a=k*Math.cos(yaw),b=-k*Math.sin(yaw)*Math.sin(pitch);
  const u=k*Math.sin(yaw),v=k*Math.cos(yaw)*Math.sin(pitch),up=k*Math.cos(pitch);
  const cx=w*.5,cy=ground-lift*h*.305;
  const xy=(x,d,z=0)=>[cx+x*a+d*u,cy+x*b+d*v-z*up];
  // The three local drawing planes take dimensions in world units.
  function top(c,x,d,z){c.transform(a,b,u,v,...xy(x,d,z));}
  function front(c,x,d,z){c.transform(a,b,0,up,...xy(x,d,z));}
  function block(c,x,d,z,width,depth,height,palette=metal){
    const y=d+depth,r=x+width,t=z+height;
    const A=xy(x,d,t),B=xy(x,y,t),C=xy(r,y,t);
    if(lift>0){
      shape(c,palette[2],...A,...B,...xy(x,y,z),...xy(x,d,z));
      shape(c,palette[0],...A,...B,...C,...xy(r,d,t));
    }
    shape(c,palette[1],...B,...C,...xy(r,y,z),...xy(x,y,z));
  }
  function visible(x,d,r){
    const [px,py]=xy(x,d);
    return px>=-r*k&&px<=w+r*k&&py>=-r*k&&py<=h+r*k;
  }
  return {xy,front,top,block,visible,k,lift};
}

