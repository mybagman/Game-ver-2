// Simulation ticks shared with the recording tool. Captions follow the real inputs.
export const deploy=[42,42,65,42,42],recall=[223,268,158,189,228];
const captions=[
  ['Attack from the side','Dock for ammo'],
  ['Zap nearby ships','Boost + shield'],
  ['Send Glitch ahead','Smash through!'],
  ['Draw enemy fire','Fire back!'],
  ['Attack one ship','Come home']
];
export function caption(id,seconds){
  const tick=seconds*60;
  if(id===1&&tick<deploy[id]+90)return tick<deploy[id]?'Shield up':'Charge panels';
  if(tick<deploy[id])return id===0?'Block shots':'Stay close';
  return captions[id][Number(tick>=recall[id])];
}
