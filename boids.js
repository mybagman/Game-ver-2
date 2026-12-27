// Steering targets come from combat AI. Neighbours influence movement only.
export function steer(d,x,y,speed,leader){
  d.goalX=x;d.goalY=y;d.flockSpeed=speed;d.leader=leader;
}

const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function flock(drones,arena,spacing){
  const {width:w,height:h}=arena;
  const margin=spacing*.49,range=spacing*3.2;
  // Compute every velocity before committing positions so other birds
  // see the same snapshot. No per-frame neighbour lists for mobile.
  for(const d of drones){
    const vx=d.flockX||0,vy=d.flockY||0;
    const speed=d.flockSpeed;
    let sx=0,sy=0,cx=0,cy=0,ax=0,ay=0,weight=0;
    for(const q of drones){
      if(q===d)continue;
      const dx=q.x-d.x,dy=q.y-d.y,r2=dx*dx+dy*dy;
      if(r2>=range*range)continue;
      const r=Math.sqrt(r2);
      // All squads avoid one another, but turn and regroup with wingmates.
      // Start braking before fast crossings, while there is room to turn.
      const closing=((vx-(q.flockX||0))*dx+(vy-(q.flockY||0))*dy)/Math.max(1,r);
      const gap=r-2.6*Math.max(0,closing);
      if(gap<spacing){
        const strength=(1-gap/spacing)*speed*4.2;
        if(r>.001){
          sx-=dx/r*strength;sy-=dy/r*strength;
        }else{
          const diff=(d.index??d.slot)-(q.index??q.slot);
          sx+=Math.sign(diff)*strength;sy+=Math.sin(diff*2)*strength;
        }
      }
      if(d.team!==q.team)continue;
      const k=1-r/range;
      weight+=k;
      cx+=dx*k;cy+=dy*k;
      ax+=((q.flockX||0)-vx)*k;ay+=((q.flockY||0)-vy)*k;
    }
    if(weight){
      const k=Math.max(1,weight);
      sx+=(cx*.018+ax*.55)/k;
      sy+=(cy*.018+ay*.55)/k;
    }
    const leader=d.leader;
    if(leader){
      const x=d.x-leader.x,y=d.y-leader.y;
      const r=Math.hypot(x,y),clearance=(leader.size||64)*.5+margin+12;
      if(r>.001&&r<clearance){
        const push=speed*2*(1-r/clearance)/r;
        sx+=x*push;sy+=y*push;
      }
    }
    const dx=clamp(d.goalX,margin,w-margin)-d.x;
    const dy=clamp(d.goalY,margin,h-margin)-d.y;
    const seek=Math.min(.095,speed/Math.max(1,Math.hypot(dx,dy)));
    // Brake before reaching the edge and cap turning acceleration.
    const edge=margin+18;
    sx+=(Math.max(0,edge-d.x)-Math.max(0,d.x-w+edge))*.22;
    sy+=(Math.max(0,edge-d.y)-Math.max(0,d.y-h+edge))*.22;
    const fx=dx*seek+sx-vx,fy=dy*seek+sy-vy;
    const turn=Math.min(.24,1.24/Math.max(.001,Math.hypot(fx,fy)));
    const x=vx+fx*turn,y=vy+fy*turn;
    const cap=Math.min(1,speed/Math.max(.001,Math.hypot(x,y)));
    d.nextFlockX=x*cap;d.nextFlockY=y*cap;
  }
  for(const d of drones){
    const x=clamp(d.x+d.nextFlockX,margin,w-margin);
    const y=clamp(d.y+d.nextFlockY,margin,h-margin);
    d.flockX=x-d.x;d.flockY=y-d.y;d.x=x;d.y=y;
  }
}
