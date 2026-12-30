import {orders,maxRank} from './glitch.js';
import {drawPlayer8Bit} from './drawing/player.js';
import {caption} from './drawing/sortie.js';
import {progress} from './mastery.js';

// Keep the instructions onscreen even when a browser blocks autoplay.
const lessons=[
  ['Glitch fires from the side. Upgrade its guns and rockets.',
   'Dock to refill ammo, fly faster and block shots.'],
  ['Panels charge up, then zap nearby ships. Shots add time.',
   'Closed panels? Recall for 50 boost. Dock for a shield.'],
  ['Launch Glitch. Protect the cable or lose the tow!',
   'Dock to ram! Orange darts skip shields.'],
  ['Leave Glitch as bait. Fly away while foes aim at it.',
   'Return calls Glitch back. Switch jumps you to Glitch.'],
  ['Each living drone swaps for one hunter.',
   'Only survivors fly back. Lost drones need time and boost.']
];
export const tips=id=>id===3?'Cyber Attack only works on Return. False Flag only works on Switch.':id===2?'Dock to take 10% less damage from the front.':id===4?'After docking, Glitch stays close and blocks shots.':id===1?'Dock for 20% more boost and 20% faster recharge.':id===0?'Dock: 20% less reload time. 10% faster flight and shots. 10% less drift.':'Buy the first upgrade to unlock the next two. Each level costs 15, 30 or 45 salvage.';
export const tabs=['How to play','Upgrades','Stats'];
export function notes(item,tab){
  const id=item.classId,order=orders[id];
  if(id===3&&tab===0)return [['Decoy',lessons[3][0]],['Return or Switch',lessons[3][1]]];
  if(tab===1)return order.nodes.map(([name,desc],i)=>[name+'  ×'+maxRank(id,i),desc+'.']);
  return [['Send out',lessons[id][0]],['Call back',lessons[id][1]]];
}
let player,selected=-1;
export function stopFilm(){
  player?.pause();player=null;selected=-1;
}
function film(c,id,x,y,w){
  if(id!==selected){
    stopFilm();selected=id;
    if(typeof document!=='undefined'&&document.createElement){
      const v=document.createElement('video');
      if(v.canPlayType?.('video/mp4')){
        player=v;v.muted=true;v.playsInline=true;v.loop=true;
        v.src=new URL('./clips/'+id+'.mp4?v='+(id===3?109:id===2?106:id===4?105:id===1?100:id===0?93:91),import.meta.url).href;
        v.play().catch(()=>{}); // A paused video can still display its frames.
      }
    }
  }
  const loaded=player?.readyState>=2&&!player.error;
  c.save();c.translate(x,y);c.scale(w/480,w/480);
  c.beginPath();c.rect(0,0,480,306);c.clip();
  c.fillStyle='#040c1e';c.fillRect(0,0,480,306);
  if(loaded){
    const t=player.currentTime;
    c.drawImage(player,0,0,480,270);
    c.fillStyle=orders[id].color;c.fillRect(0,270,480*t/(id===3?7:6),3);
    c.font='bold 22px system-ui, sans-serif';c.textAlign='center';
    c.fillText(caption(id,t),240,298);
    if(player.paused&&!player.seeking&&Number.isFinite(player.duration))
      player.currentTime=(performance.now()/1000)%(id===3?7:6);
  }else{
    // Keep an accurate hull preview offline and during buffering.
    drawPlayer8Bit(c,{x:240,y:145,rotation:-Math.PI/2,size:106,classId:id,preview:[{lane:[0,0,1,1,2][id],rank:1}]});
  }
  c.restore();
}
export function briefing(c,item,tab,touch,portrait,stats){
  const id=item.classId,{name,color}=orders[id],white='#f6fbff',dim='#b9cfe4';
  const rect=(x,y,w,h,ink)=>{c.fillStyle=ink;c.fillRect(x,y,w,h);};
  function text(str,x,y,size,ink,width,align='center'){
    c.fillStyle=ink;c.textAlign=align;c.font='bold '+size+'px system-ui, sans-serif';c.fillText(str,x,y,width);
  }
  function paragraph(str,x,y,size,w){
    c.font='bold '+size+'px system-ui, sans-serif';
    let line='';
    for(const word of str.split(' ')){
      const next=line?line+' '+word:word;
      if(c.measureText(next).width>w&&line){text(line,x,y,size,white,w,'left');line=word;y+=size+5;}
      else line=next;
    }
    text(line,x,y,size,white,w,'left');
    return y;
  }
  if(portrait){
    film(c,id,20,4,960);return;
  }
  text('CHOOSE YOUR SHIP   /   '+(id+1)+' OF 5',106,44,22,dim,405,'left');
  text(progress(id),891,44,20,color,370,'right');
  for(const side of [-1,1]){
    const x=500+side*450;
    rect(x-40,72,80,422,'#122641');
    text(side<0?'‹':'›',x,301,74,color,58);
  }
  rect(100,72,800,422,'#101e35');rect(100,72,800,4,color);
  text(item.name,119,117,32,white,369,'left');
  text('GLITCH   /   '+name.toUpperCase(),591,116,24,color,294,'left');
  film(c,id,118,132,452);
  paragraph(item.desc,118,447,19,453);

  if(tab===2){
    c.save();c.translate(735,269);c.scale(.81,.81);c.translate(-659,-225);stats(c,id,color);c.restore();
    text('Starting ratings out of 5',736,405,18,dim,290);
    text(item.hint,736,454,18,color,290);
  }else{
    const compact=orders[id].nodes.length>3&&tab===1;
    let y=156;
    for(const [heading,body] of notes(item,tab)){
      text(heading.toUpperCase(),591,y,18,color,287,'left');
      if(compact){text(body,591,y+21,17,white,287,'left');y+=49;}
      else y=paragraph(body,591,y+25,tab===1?18:20,287)+32;
    }
    const hint=tab===1?tips(id):id===3?(touch?'Tap Decoy, then Return or Switch.':'Q Decoy / Return    X Switch'):
      (touch?'Tap Glitch':'Press Q')+' once to send out. Again to call back.';
    paragraph(hint,591,Math.max(y,406),16,288);
  }
  tabs.forEach((label,i)=>{
    rect(100+135*i,510,130,86,tab===i?color:'#193150');
    text(label,165+135*i,558,20,tab===i?'#07132a':white,121);
  });
  rect(518,510,382,86,'#ffcd61');text('Choose '+item.name,709,559,25,'#08142d',356);
  if(!touch)text('← →   Ship          G   Change tab          Enter   Select',500,615,15,dim,790);
}
