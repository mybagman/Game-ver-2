import * as s from './state.js';
import {craft,ring} from './drawing/armada.js';
import {shape} from './drawing/ronin.js';
import {sfx} from './sound.js';

const tau=2*Math.PI;
const clamp=(v,max)=>Math.max(40,Math.min(max-40,v));
const aim=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
export function deployPilot(page){
  const {width:w,height:h}=s.canvas;
  const e={x:w/2,y:h*.25,size:72,type:'mini-boss',health:260+page.id*30,
    leader:true,heading:Math.PI/2};
  s.pushEnemy(e);
  return e;
}

// Existing carriers keep their ship AI. Only their ranking officer casts a signature.
export function signature(e,hurt){
  const {width:w,height:h}=s.canvas,p=s.player,id=e.page.id;
  const t=e.beat=(e.beat??-1)+1;
  // Preserve a wind-up through a phase break. Speed up on the next cycle.
  const f=e.phaseBeat=(e.phaseBeat??-1)+1;
  if(f===0)e.period=200-12*e.stage;
  if(f===e.period-1)e.phaseBeat=-1;
  const centre={x:w/2,y:h/2};
  const shot=(o,a,v=4)=>s.pushLightning({x:o.x,y:o.y,dx:v*Math.cos(a),dy:v*Math.sin(a),size:8,damage:9+e.stage});
  function spread(o,a,n=3,step=.25,speed=4){
    for(let i=0;i<n;i++)shot(o,a+(i-(n-1)/2)*step,speed);
  }
  function radial(o,n,offset=0,v=3){
    for(let i=0;i<n;i++)shot(o,offset+tau*i/n,v);
  }
  if(e.leader){
    const slow=e.slowTimer>0?1-e.slowedBy:1;
    if(e.slowTimer>0)e.slowTimer--;
    if(f<32||f>121){
      e.x+=(w*(.5+.34*Math.sin(t*.018+id))-e.x)*.034*slow;
      e.y+=(h*(.34+.19*Math.cos(t*.024+id))-e.y)*.038*slow;
    }
    e.heading=aim(e,p);
    if(f===14&&id)spread(e,e.heading,e.stage*2-1);
  }
  if(!f){e.mark=null;e.hit=false;}
  if(f===32){
    const lead=id===1?23:0;
    e.mark={x:clamp(p.x+lead*(p.x-(e.lastX??p.x)),w),y:clamp(p.y+lead*(p.y-(e.lastY??p.y)),h)};
    e.lock=aim(e,e.mark);
    if(id===0)sfx('alarm');
  }
  e.lastX=p.x;e.lastY=p.y;
  const m=e.mark;
  if(!m)return;
  const a=e.lock, fire=f===82;
  const side=x=>({x,y:m.y});
  const mirror={x:w-e.x,y:e.y};
  const burst=o=>spread(o,aim(o,m),3+2*e.stage,.2);
  if(fire)sfx('launch');
  switch(id){
    case 0: {
      // Hour Zero slows time locally, then skips the rammer along the locked line.
      e.heading=a;
      if(f>=52&&f<82&&Math.hypot(p.x-m.x,p.y-m.y)<83){
        p.slowTimer=2;p.slowedBy=.55;
      }
      if(f>=82&&f<107){
        const stride=16+e.stage*3;
        e.x=clamp(e.x+stride*Math.cos(a),w);e.y=clamp(e.y+stride*Math.sin(a),h);
        if(!e.hit&&Math.hypot(e.x-p.x,e.y-p.y)<48){hurt(22);e.hit=true;}
      }
      if(f===113)radial(e,4+2*e.stage,a);
      break;
    }
    case 1: if([82,90,98].includes(f))spread(e,a,3,.12,7);break;
    case 2: if(fire)for(const x of [0,w])for(const y of [0,h])burst({x,y});break;
    case 3: if(fire)for(const x of [0,w])spread(side(x),x?Math.PI:0,7,.22);break;
    case 4:
      if(f>=45&&f<82&&!p.dashing){p.x+=(e.x-p.x)*.009;p.y+=(e.y-p.y)*.009;}
      if(fire)radial(e,16);break;
    case 6: if(fire||f===120)spread(e,a,7,.16,5);break;
    case 9: if(fire||f===103)radial(e,16,f===82?0:.2);break;
    case 11: if(fire||f===106)for(let x=f===82?20:56;x<w;x+=72)shot({x,y:0},Math.PI/2,5);break;
    case 12: if(fire)for(const dir of [-1,1])burst({x:m.x+dir*Math.min(135,m.x,w-m.x),y:0});break;
    case 13: if(fire){burst(e);burst(mirror);}break;
    case 14: if(fire)radial(m,14);break;
    case 15: if(fire||f===113)radial(centre,12,f*.012);break;
    case 16: if([82,96,110].includes(f))spread(e,aim(e,p),5,.23,5);break;
    case 17: if(fire)for(let y=12;y<h;y+=38)if(Math.abs(y-m.y)>52)shot({x:0,y},0,5);break;
    case 18: if(f>=82&&f<136&&f%6===0)radial(e,4,f*.032);break;
    case 19: if(fire)for(let i=-2;i<=2;i++)for(const x of [0,w])shot({x,y:m.y+i*32},x?Math.PI:0,6);
      if(f===109)for(const y of [0,h])burst({x:m.x,y});break;
    case 20: if(fire)burst(side(0));if(f===116)burst(side(w));break;
    case 21: if(f>=82&&f<130&&f%6===0)for(const o of s.enemies.filter(b=>b.stage))shot(o,aim(o,m),6);break;
    case 22: if(fire)for(const o of s.enemies.filter(b=>b.stage))burst(o);break;
    case 24: if(fire||f===115)radial(m,10,f*.04,4);break;
    case 25: if(fire||f===123)for(const x of [0,w])burst({x,y:fire?h*.25:h*.75});break;
    case 26: if(fire)for(let i=-4;i<=4;i++)for(const angle of [-Math.PI/4,3*Math.PI/4])shot({x:m.x+i*39,y:m.y+i*39},angle);break;
    case 27: if(f>=82&&f<148&&f%4===0)radial(e,3,f*.055,4);break;
    case 28: if(fire)for(let i=0;i<14;i++){
      const b=i*tau/14;shot({x:w/2+w*.47*Math.cos(b),y:h/2+h*.47*Math.sin(b)},b+Math.PI,3);
    }break;
    case 29: if(fire)burst({x:m.x,y:h});break;
    case 30: if(fire||f===104||f===126)radial(e,9,f*.01,4);break;
    case 31: if(fire||f===111)for(let x=fire?0:42;x<w;x+=84)spread({x,y:h},-Math.PI/2,2,.13);break;
    case 32: if(fire)for(let i=-3;i<=3;i++)for(const x of [0,w])shot({x,y:m.y+i*43},x?Math.PI:0,5);break;
  }
}

export function watch(c,x,y,r,t,ink){
  c.save();c.translate(x,y);
  ring(c,0,0,r,ink,3);ring(c,0,0,r*.9,ink,1);
  c.fillStyle=ink;
  for(let i=0;i<12;i++){c.rotate(tau/12);c.fillRect(-2,-r*.88,4,r*.12);}
  c.rotate(t*.08);c.fillRect(-2,-r*.72,4,r*.72);
  c.rotate(2);c.fillRect(-3,-r*.5,6,r*.5);c.restore();
}
export function signal(c,e){
  const {id,color}=e.page,f=e.phaseBeat,m=e.mark;
  c.save();
  if(m&&f<82&&!e.shift){
    c.strokeStyle=color;c.lineWidth=2;c.setLineDash([9,6]);
    c.beginPath();c.moveTo(e.x,e.y);c.lineTo(m.x,m.y);c.stroke();c.setLineDash([]);
    ring(c,m.x,m.y,12+(82-f),color);
    if(!id)watch(c,m.x,m.y,83,f,color);
    if(id===26||id===32||id===19||id===17){
      const slope=id===26?1:0;
      c.beginPath();c.moveTo(0,m.y-slope*m.x);c.lineTo(s.canvas.width,m.y+slope*(s.canvas.width-m.x));c.stroke();
    }
    if(id===13){c.globalAlpha=.5;craft(c,{x:s.canvas.width-e.x,y:e.y,type:'triangle'},f);c.globalAlpha=1;}
    c.textAlign='center';c.fillStyle='#080e1f';c.fillRect(m.x-66,m.y-47,132,20);
    c.fillStyle=color;c.font='bold 14px monospace';c.fillText(e.page.power.toUpperCase(),m.x,m.y-32,128);
  }
  c.restore();
}
export function drawLeader(c,e){
  const {id,color}=e.page;
  c.save();c.translate(e.x,e.y);c.scale(1.48,1.48);
  c.save();c.rotate(e.heading-Math.PI/2);
  for(const side of [-1,1]){
    c.scale(side,1);
    const tip=id?5+id%6*4:35;
    shape(c,'#131729',9,-18,26,-25,31,tip,12,8);
    shape(c,color,14,-15,24,-22,29,tip-5,19,0);
    shape(c,'#fff',23,-18,24,-22,29,tip-5);
  }
  c.restore();
  craft(c,{type:id%3===0?'red-square':id%3===1?'triangle':'reflector',x:0,y:0,heading:e.heading},e.beat);
  if(!id)watch(c,0,0,17,e.beat,'#ffda83');
  c.restore();
}
