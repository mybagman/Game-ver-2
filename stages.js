// A flight is a formation on the route. The lead crosses the edge first.
const craft={r:'red-square',g:'triangle',s:'reflector'};
const climb=['rr','rr','rrr','rg','rr','grr','gg','rrr','rg','grg','rr','gg','rrg','grr','gg','rrgr'];
const patrols=[
  ['rr','gr','rrr','gg','grr','rgr','gg','grg'],
  ['grr','gg','rsr','grg','rrr','sgg','rgr','grrg'],
  ['ggr','rrr','gr','sgg','rrg','gg','rgr','gsr'],
  ['rr','grg','gg','rrr','sgg','gr','rrg','grr']
];
export function planStage(index,wave){
  const commands=[],units=[];
  for(const group of wave.enemies){
    if(/boss|core|diamond/.test(group.type))commands.push(group);
    else for(let i=0;i<group.count;i++)units.push(group.type);
  }
  const count=index===5?19:index===0?climb.length:16+Math.floor(index/6);
  const flights=Array.from({length:count},()=>[]);
  // Spread the authored units (including walkers, mechs and cave fauna)
  // across the whole route, then fill gaps with the local air patrol.
  units.forEach((type,i)=>flights[Math.floor(i*count/units.length)].push(type));
  const deck=patrols[index<3?0:index<11?1:index<24?2:3];
  flights.forEach((flight,i)=>{
    const code=index===0?climb[i]:index===15?(i%2?'gg':'rrr'):deck[(i+index+Math.floor(i/8)*3)%deck.length];
    if(index===0||index===15)flight.length=0;
    for(const letter of code){
      if(flight.length>=code.length)break;
      flight.push(craft[letter]);
    }
    if(flight.includes('reflector')&&!flight.some(t=>t==='red-square'||t==='triangle'))flight.push('triangle');
  });
  const spacing=index===0?240:252;
  const schedule=[];
  if(index<=5){
    // Keep the original route, captain lessons and mid-boss beats. Fold the
    // other scheduled craft into the escort wing and retain their drop slots.
    flights.forEach((flight,i)=>{
      const type=flight.includes('reflector')?'reflector':flight[i%flight.length];
      const escorts=4+index+i%3;
      schedule.push({delay:i*spacing,group:{type,count:1,slot:0,total:1,
        shape:(index+i)%5,flight:i,escorts,rewards:flight.length}});
    });
  }else flights.forEach((flight,i)=>flight.forEach((type,j)=>{
    const shape=(index+i)%5;
    schedule.push({delay:i*spacing+j*(shape===2?34:16),group:{type,count:1,slot:j,total:flight.length,shape,flight:i}});
  }));
  return {commands,schedule,length:schedule.at(-1).delay,count};
}

export function enterFlight(e,group,w,h,index){
  if(!['red-square','triangle','reflector'].includes(e.type))return;
  const {shape,slot,total}=group;
  const lane=slot-(total-1)/2;
  const across=index>=11||group.sidePass;
  const u=across?h:w,v=across?w:h;
  const centre=[.5,.27,.73,.5,.5][shape];
  const edge=shape===3||shape===4;
  const start=edge?((slot+shape)%2?-.035:1.035):centre+lane*.115;
  const end=edge?(start<0?.23:.77):centre+lane*.16;
  const x0=start*u,y0=edge?v*(.15+.09*slot):-32;
  const x1=end*u,y1=v*(.22+.075*Math.abs(lane));
  const pos=(x,y)=>across?{x:w-y,y:x}:{x,y};
  const a=pos(x0,y0),b=pos(x1,y1);
  Object.assign(e,a,{entry:{a,b,age:0,bend:(shape===1?1:shape===2?-1:0)*u*.09,across},
    heading:Math.atan2(b.y-a.y,b.x-a.x)});
}

// Fly in along a curved path before turning over to the pilot's combat AI.
export function flyIn(e){
  const {a,b,bend,across}=e.entry;
  const u=++e.entry.age/54,offset=bend*Math.sin(Math.PI*u);
  const x=a.x+(b.x-a.x)*u+(across?0:offset),y=a.y+(b.y-a.y)*u+(across?offset:0);
  e.heading=Math.atan2(y-e.y,x-e.x);e.x=x;e.y=y;
  if(u>=1)delete e.entry;
}
