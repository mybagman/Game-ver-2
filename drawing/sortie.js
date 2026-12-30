// Simulation ticks shared with the recording tool. Captions follow the real inputs.
export const deploy=[42,42,65,42,42],recall=[223,268,158,108,228];
const captions=[
  ['Attack from the side','Dock for ammo'],
  ['Full charge','Recall for 50 boost'],
  ['Send Glitch ahead','Smash through!'],
  ['Decoy draws fire','Switch and shoot faster!'],
  ['Hunters attack','Recall hunters']
];
export function caption(id,seconds){
  const tick=seconds*60;
  if(id===3){
    if(tick<deploy[id])return 'Docked • Fake ship';
    if(tick>=338)return 'Return • Stun nearby foes';
    if(tick>=292)return 'Leave another decoy';
  }
  if(id===2){
    if(tick<deploy[id])return 'Ram and torpedoes';
    if(tick<recall[id])return 'Drill through ships';
    return tick<recall[id]+38?'Tow and blast both sides!':'Ram back on the nose';
  }
  if(id===4){
    if(tick<deploy[id])return 'Glitch circles you';
    if(tick<deploy[id]+22)return 'Dock drones';
    if(tick>recall[id]+42)return 'Your drones return';
  }
  if(id===1&&tick<deploy[id]+90)return tick<deploy[id]?'Shield up':'Charge panels';
  if(tick<deploy[id])return id===0?'Block shots':'Stay close';
  return captions[id][Number(tick>=recall[id])];
}
