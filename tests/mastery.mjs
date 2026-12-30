import assert from 'node:assert/strict';
const saved=new Map();
globalThis.localStorage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)};
const s=await import('../state.js');
const {specialtyItems}=await import('../specialty.js');
const {cleared}=await import('../campaign.js');
const {appearance,progress}=await import('../mastery.js');
const {openingCinematicState:menu,titleKey}=await import('../openingCinematic.js');
const {drawPlayer8Bit}=await import('../drawing/player.js');
const {apex}=await import('../voltron.js');
s.setCanvas({width:960,height:540});
function start(id){
  s.resetGame();s.setWave(0);
  s.run.chapter={id:0};
  specialtyItems()[id].install();
}
function render(fused){
  const colors=[];
  const c=new Proxy({},{get:()=>()=>{},set:(_,k,v)=>{
    if(k==='fillStyle')colors.push(v);
    return true;
  }});
  if(fused)apex(c,0,0,1,42);
  else drawPlayer8Bit(c,{...s.player,vy:1});
  return colors;
}
const palettes=new Set();
for(let id=0;id<5;id++){
  start(id);
  const stock=render(false),originalWings=render(true);
  assert.equal(appearance(id),null);
  s.player.health=0;cleared();assert.equal(appearance(id),null);
  s.player.health=s.player.maxHealth;
  cleared();cleared();
  assert.equal(appearance(id).count,1);
  assert.match(s.run.mastery,/Unlocked .* Trail/);
  assert.notDeepEqual(render(false),stock);
  assert(!render(false).includes(appearance(id).paint));
  start(id);
  for(let i=0;i<9;i++){
    s.setWave(i);cleared();
    assert.equal(appearance(id).count,i+2);
    if(i===3){
      assert.match(s.run.mastery,/Unlocked .* Livery/);
      assert(render(false).includes(appearance(id).paint));
    }
    if(i<8)assert.deepEqual(render(true),originalWings);
  }
  palettes.add(appearance(id).paint);
  assert.match(s.run.mastery,/Unlocked .* Fusion wings/);
  assert.notDeepEqual(render(true),originalWings);
  s.setWave(9);cleared();assert.match(progress(id),/All 3 unlocked/);
  assert.equal(s.run.cash,150);
  Object.assign(menu,{menu:'options',cursor:4,demo:-1});
  titleKey('enter');
  assert.deepEqual(render(false),stock);
  assert.deepEqual(render(true),originalWings);
  titleKey('enter');
  assert.equal(appearance(id).count,10);
}
assert.equal(palettes.size,5);
const reload=await import('../mastery.js?reload');
for(let id=0;id<5;id++)assert.equal(reload.appearance(id).count,10);
globalThis.localStorage={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
const session=await import('../mastery.js?session');
assert.match(session.reward(0),/Session only/);
assert.equal(session.appearance(0).count,1);
console.log('PASS independent mastery, clear guard, unlocks, display toggle, reload and session fallback');
