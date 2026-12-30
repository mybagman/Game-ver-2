// Simulation ticks shared with the recording tool. Captions follow the real inputs.
export const deploy=[42,42,65,42,42],recall=[223,268,158,189,228];
const captions=[
  ['Attack from the side','Dock for ammo'],
  ['Zap nearby ships','Boost + shield'],
  ['Send Glitch ahead','Smash through!'],
  ['Draw enemy fire','Fire back!'],
  ['Hunters attack','Recall hunters']
];
export function caption(id,seconds){
  const tick=seconds*60;
  if(id===4){
    if(tick<deploy[id])return 'Your drones';
    if(tick<deploy[id]+22)return 'Dock drones';
    if(tick>recall[id]+42)return 'Your drones return';
  }
  if(id===1&&tick<deploy[id]+90)return tick<deploy[id]?'Shield up':'Charge panels';
  if(tick<deploy[id])return id===0?'Block shots':'Stay close';
  return captions[id][Number(tick>=recall[id])];
}
