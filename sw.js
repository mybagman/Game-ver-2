// Activate only after the complete build is cached. Open games keep running
// and get the new screen layout on their next navigation.
const prefix='soul-circuit-'+self.registration.scope+'-';
const version=prefix+'86';
const files=[
  './ascent.mp3',
  './crown-of-iron.mp3',
  './break-the-limit.mp3',
  './threadbare-sky.mp3',
  './salvage-heart.mp3',
  './midnight-vector.mp3',
  './redline-orbit.mp3',
  './afterburn.mp3',
  './pacific-afterglow.mp3',
  './blackout-signal.mp3',
  './fate-engine.mp3',
  './sky-breaker.mp3',
  './low-tide-at-dock-nine.mp3',
  './quiet-orbit.mp3',
  './commander.js',
  './boids.js',
  './patrol.js',
  './encounter.js',
  './specialty.js',
  './arsenal.js',
  './ballistics.js',
  './drawing/descent.js',
  './progression.js',
  './kharn.mp3',
  './graveyard.js',
  './drawing/graveyard.js',
  './ranks.js',
  './lunar.js',
  './drawing/lunar.js',
  './drawing/defeat.js',
  './drawing/transit.js',
  './chameleon.js',
  './goody.js',
  './drawing/arrival.js',
  './drawing/loss.js',
  './king.js',
  './drawing/scroll.js',
  './stages.js',
  './bonds.js',
  './drawing/pair.js',
  './drawing/heirlooms.js',
  './story.js',
  './pilots.js',
  './aura.js',
  './campaign.js',
  './collisions.js',
  './command.js',
  './drawing/Effects.js',
  './drawing/Enemies.js',
  './drawing/UI.js',
  './drawing/armada.js',
  './drawing/background.js',
  './drawing/bullets.js',
  './drawing/goldstar.js',
  './drawing/player.js',
  './drawing/powerups.js',
  './drawing/ronin.js',
  './enemies.js',
  './fleet.js',
  './flight.css',
  './game.js',
  './goldstar.js',
  './homingMissiles.js',
  './icon192.png',
  './icon512.png',
  './index.html',
  './index.js',
  './input.js',
  './manifest.webmanifest',
  './mastery.js',
  './minidrones.js',
  './openingCinematic.js',
  './railgun.js',
  './showcase.js',
  './sound.js',
  './voices.bin',
  './state.js',
  './touch.js',
  './updates.js',
  './utils.js',
  './voltron.js',
  './waveManager.js',
  './waves.js',
];
self.addEventListener('install',e=>e.waitUntil(
  caches.open(version).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  if(e.request.mode==='navigate'&&url.pathname===new URL(self.registration.scope).pathname)
    url.pathname+='index.html';
  e.respondWith(caches.open(version).then(async cache=>(await cache.match(url.href,{ignoreSearch:true}))||fetch(e.request)));
});
