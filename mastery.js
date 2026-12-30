// Per-class mission clears. No dependency on combat state or its random stream.
const schemes=[
  {key:'ballistics',name:'Copperhead',trail:'#ff923d',paint:'#e85c24',shade:'#902d22',trim:'#ffe596'},
  {key:'energy',name:'Aurora',trail:'#54ffd9',paint:'#00bda9',shade:'#11528c',trim:'#c5fff6'},
  {key:'heavy',name:'Cobalt',trail:'#62baff',paint:'#3660ba',shade:'#142e64',trim:'#c7e5ff'},
  {key:'evasion',name:'Mirage',trail:'#c699ff',paint:'#8e54e7',shade:'#4d247d',trim:'#ffe2ff'},
  {key:'commander',name:'Orchid',trail:'#ff78cb',paint:'#ce398c',shade:'#741857',trim:'#fff0b4'}
];
const rewards=[[1,'Trail'],[5,'Livery'],[10,'Fusion wings']];
const prefix='soul-mastery-v1-';
let temporary=false;
function read(key){
  try{return localStorage.getItem(prefix+key);}
  catch{temporary=true;return null;}
}
function write(key,value){
  try{localStorage.setItem(prefix+key,String(value));}
  catch{temporary=true;}
}
function clears(key){
  const n=Number(read(key));
  return Number.isSafeInteger(n)&&n>0?Math.min(n,10):0;
}
for(const scheme of schemes)scheme.count=clears(scheme.key);
export let cosmeticsOn=read('display')!=='off';
export function toggleCosmetics(){
  cosmeticsOn=!cosmeticsOn;
  write('display',cosmeticsOn?'on':'off');
}
export function appearance(id){
  const scheme=schemes[id];
  return cosmeticsOn&&scheme?.count?scheme:null;
}
export function progress(id){
  const scheme=schemes[id];
  if(!scheme)return '';
  const next=rewards.find(([goal])=>scheme.count<goal);
  const status=next?next[1]+' '+scheme.count+'/'+next[0]:'All 3 unlocked';
  return scheme.name+' • '+status+(temporary?' • Session only':'');
}
// Called once by the guarded mission-clear path, including the final mission.
export function reward(id){
  const scheme=schemes[id];
  if(!scheme)return '';
  const before=Math.max(scheme.count,clears(scheme.key));
  scheme.count=Math.min(before+1,10);
  if(before===10)return progress(id);
  write(scheme.key,scheme.count);
  const unlock=rewards.find(([goal])=>goal===scheme.count);
  return unlock?'Unlocked '+scheme.name+' '+unlock[1]+(temporary?' • Session only':''):progress(id);
}
