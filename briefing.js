import {orders} from './glitch.js';
import {sortie} from './drawing/sortie.js';
import {progress} from './mastery.js';

// Keep the instructions onscreen even when a browser blocks autoplay.
const lessons=[
  ['Glitch flanks at 90°. Fire together for seven volleys.',
   'When the ammo trailer appears, finish a reload or add eight rounds.'],
  ['Fly 60–340 px from Glitch. Sweep the tether through up to four shots.',
   'Each catch gives 7 boost. The glow strengthens with each shot and pulses at full charge.'],
  ['Send Glitch 235 px ahead. Blue arrows mark a ready tow.',
   'Rush to Glitch through gunfire. Hit each enemy for 25 damage. Cooldown 4.5s.'],
  ['Glitch draws aimed fire for 2.5s. Each orbiting light holds a shot.',
   'Return up to six shots as seekers for 12 damage each. Cooldown 3s.'],
  ['All drones focus fire. No speed bonuses for Glitch or drones. Rebuilds pause.',
   'Resume support and rebuilds. Recall on the green kill ring to clear shots within 100 px.']
];
export const tabs=['Tactics','Upgrades','Stats'];
export function notes(item,tab){
  const id=item.classId,order=orders[id];
  if(tab===1)return order.nodes.map(([name,desc],i)=>[name+'  ×'+(i?3:2),desc+' per rank.']);
  return [['Deploy',lessons[id][0]],['Recall',lessons[id][1]]];
}
let player,selected=-1,start=0;
export function stopFilm(){
  player?.pause();player=null;selected=-1;
}
function film(c,id,x,y,w){
  const now=performance.now();
  if(id!==selected){
    stopFilm();selected=id;start=now;
    if(typeof document!=='undefined'&&document.createElement){
      const v=document.createElement('video');
      if(v.canPlayType?.('video/mp4')){
        player=v;v.muted=true;v.playsInline=true;v.loop=true;
        v.src=new URL('./clips/'+id+'.mp4',import.meta.url).href;
        v.play().catch(()=>{}); // Fall back to drawing the same sequence.
      }
    }
  }
  const playing=player?.readyState>=2&&!player.paused&&!player.error;
  const t=playing?player.currentTime:((now-start)/1000)%6;
  c.save();c.translate(x,y);c.scale(w/480,w/480);
  c.beginPath();c.rect(0,0,480,270);c.clip();
  if(playing)c.drawImage(player,0,0,480,270);
  else sortie(c,id,t);
  c.fillStyle='#040c1eed';c.fillRect(0,227,480,43);
  c.fillStyle=orders[id].color;c.fillRect(0,266,480*t/6,4);
  c.font='bold 21px monospace';c.textAlign='left';
  c.fillText(t<.65?'01  HOLD':t<4?'02  DEPLOY  /  '+orders[id].name.toUpperCase():'03  RECALL',15,254);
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
    film(c,id,20,36,960);return;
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
  text('GLITCH   /   '+name.toUpperCase(),518,116,25,color,360,'left');
  film(c,id,118,135,378);
  paragraph(item.desc,118,377,20,368);
  text(item.hint,118,479,18,color,371,'left');
  if(tab===2){
    c.save();c.translate(40,54);stats(c,id,color);c.restore();
    text('Starting ratings out of 5',699,452,19,dim,360);
  }else{
    let y=156;
    for(const [heading,body] of notes(item,tab)){
      text(heading.toUpperCase(),518,y,19,color,362,'left');
      y=paragraph(body,518,y+27,20,362)+36;
    }
    const hint=tab===1?'Buy the first node to unlock both branches. Ranks cost 15 / 30 / 45 salvage.':
      (touch?'Tap Glitch':'Press Q')+' to deploy or recall. Hold keeps Glitch close for fusion.';
    paragraph(hint,518,Math.max(y,419),17,362);
  }
  tabs.forEach((label,i)=>{
    rect(100+135*i,510,130,86,tab===i?color:'#193150');
    text(label,165+135*i,558,20,tab===i?'#07132a':white,121);
  });
  rect(518,510,382,86,'#ffcd61');text('Choose '+item.name,709,559,25,'#08142d',356);
  if(!touch)text('← →   Ship          G   Cycle guide          Enter   Select',500,615,15,dim,790);
}
