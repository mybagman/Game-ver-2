import {goliathFlyby} from './drawing/nightShips.js';
import {jackieFlyby} from './drawing/prism.js';
import {operatorFace} from './drawing/graveyard.js';
import {lunarFace} from './drawing/lunar.js';
// Page, pilot, birth AI, signature, opening panel, challenge, counter, aftermath.
export const pages=[
['The King’s gambit','Julius “The King” Alexander','Pawn','Checkmate','Julius taught these pilots chess in the evacuation camps. They still play for him.','This is where your luck runs out!','Lure Pawn away from Julius to stop its shield recharging.','Julius is down. We have a clear route to Vesper.'],
['Blind spot','Brock “The Chameleon” Callous','Glasses','Magnifier','Brock guards the relay. His glasses turn sunlight into a weapon.','I can feel the evil in my heart awakening.','Glasses protects Brock. Take out the lenses.','The glare fades. A hidden relay comes into view.'],
['Threads of home','H','Pin','Denial','H and her friends guard the route to the Moon. Release thrust early to coast.','Who invades my fortress!','Break Pin’s threads. Fire when the red field falls.','Pin caught a transmission. A girl counting to nine.'],
['Spacecraft Graveyard','Kharn','Claw','Crusher','We are entering a ship graveyard. Watch out for floating debris.','I know every inch of this wreck.','Keep clear of Claw. Break the plates between throws.','Beneath the armour we find a lifeboat beacon. Dock Nine.'],
['Journey through the Asteroid','Lang','Smoke screen','Ghost wing','Lang trained these pirates to hate AI. They fly by hand, in formation.','I am unrelenting.','Destroy both blue clones to break Lang’s protection.','Get my people out. Leave me the sky.'],
['The Dark Side of the Moon','Jackie','Tooth','Prism cannon','We cleared the pirates. Lunar mascons will pull us down. Thrust up to escape.','Three lights. One shot. Nowhere to hide.','Homing locks onto Tooth. Dodge after the third beacon lights.','We found Jackie’s flight recorder. Elias lost his daughter at Dock Nine.'],
['Fire in the Night Sky','Goliath','Raptor','Quad barrage','Jackie’s hideout holds Elias’s plans. He used the Moon to ambush the Federation.','One bridge. One ship. How many will you sacrifice to save it?','Goliath is in Elias’s inner circle. Break the shield destroyers. Watch the bird.','The Earth Federation is still fighting. We follow Elias through the breach.'],
['Borrowed faces','Asha Noor','Echo Prism','Triplicate','Three identical ships answer our hail in one voice.','This prism remembers Mum. Can your mask do that?','Shoot the solid prism among the echoes.','Two faces fade. Asha transmits a family photo.'],
['The ferryman','Tane Vale','Tide Compass','Tidal gap','A tugboat captain steers the gun line like a river.','I taught my sister to sail here. Turn back.','Follow the moving green gap.','His sister commands Vesper. He asks us to spare her.'],
['Signal fever','Liv Soto','Choir pin','Resonance','Elias repeats one order. Even the breath between words is identical.','I sang in his choir. I know a false note.','Cut inside the expanding double chorus.','Liv hears the loop too. She gives us a launch code.'],
['The empty throne','Iona Vale','Bridge signet','Fleet mantle','Vesper fills the sky. There is no life sign on the bridge.','I grew up on these decks. My crew leaves first.','Break both batteries. Strike after the escort launch.','Iona ejects. The admiral’s chair is cold.'],
['Falling stars','Sol Baird','Flare goggles','Starfall','Elias dives for Earth through a rain of escape pods.','I caught falling pilots for years. Stay out of my sky.','Move sideways through the falling tracer lanes.','The pods open their chutes. One is a decoy.'],
['Whiteout','Aya Lin','Storm scarf','Thunder fork','A break in the cloud reveals a shuttle bound for New Zealand.','I grew up chasing storms. This one is mine.','Escape the fork before its two arms meet.','Below us, the desert glows with landing lights.'],
['Salt runner','Kiri Bell','Sun dial','Heat mirage','Boot prints cross the salt flats. Their owner walks beside two shadows.','I ran this road to school. Can you outrun my shadow?','Watch for the mirrored firing position.','The tracks end at a buried convoy.'],
['Iron orchard','Pavel Ro','Seed locket','Scatter bloom','Gun towers rise among the ruined wind farms.','I planted these fields with Dad. I know every furrow.','Clear the marked seed before it bursts.','A surviving turbine powers our relay.'],
['The last broadcast','Dara Wu','Tuning fork','Feedback','Hold the relay. The survivors are trying to get a message out.','I fixed radios as a kid. Silence is harder to build.','Dodge the relay echo at the centre.','A survivor names the officer who signed the order.'],
['Countermarch','Ben Iri','Drum buckle','March beat','Earth calls the Hollow invaders. Their pilots carry Earth passports.','I marched for your flag once. Count with me.','Three quick beats, then a long rest.','Ben leaves his old service number on our channel.'],
['No retreat','Nell Cross','Survey ruler','Rail fence','A survey crew has drawn a border through a hospital.','I measured every wall. You have one way out.','Find the opening in each horizontal fence.','The medics cross before the line closes.'],
['The gatehouse','Sato Tei','Gate key','Keyturn','A prison gate stands between us and the dock archives.','I learnt the locks by touch. I was inside too.','Circle around the rotating four-way lock.','Sato drops the master key into our channel.'],
['The witness','Rae Mako','Court seal','Redaction','Every name in the manifest has been erased except one.','I copied those lists by hand. You missed a page.','Move off the stamped cross before impact.','The missing page lists children as enemy cargo.'],
['Relief column','Idris Stone','Field whistle','Flanking call','A relief convoy mistakes us for the officers who closed the dock.','My first patrol was a rescue. So is this one.','Turn between alternating attacks from both flanks.','Idris sends food trucks through the breach.'],
['Twins at dusk','Uma Shah','Twin bangles','Scissor wake','Two sisters guard the last lift to the command deck.','We shared a cradle. We share a trigger.','Move perpendicular to the paired streams.','The sisters cut the lift free. We ride it up.'],
['The false peace','Marshal Venn','Treaty pen','Execution order','The man who sealed Dock Nine now flies under Hollow colours.','I signed a thousand orders. You remember one.','Dodge the firing squad. Break the fleet shield.','Venn confesses. He sold the evacuation fuel.'],
['Mother tongue','Dr Nara Yun','Cradle bell','Nursery shield','A nursery AI guards the route beneath the city.','I raised those voices. I will hear them again.','Destroy the orbiting cores to reach the bell.','Glitch hears the girl counting beneath the rock.'],
['Under the city','Enzo Pike','Miner lamp','Afterglow','We follow the voice into an abandoned rescue shaft.','I mapped these tunnels blind. Follow the light.','Delayed bursts follow your old position.','A child’s chalk arrow points deeper.'],
['Stone music','Mei Rivers','Bone flute','Cavern echo','The walls sing the same nine notes as the black box.','I practised here alone. The stone sang back.','Watch both walls for the returning chorus.','The ninth note opens a vein of blue crystal.'],
['Fault line','Ari Moss','Plumb bob','Ground shear','A drilling squad cuts across our path to the vault.','My first toy was a drill. Hold still.','Cross the diagonal seam before it splits.','The drill uncovers a buried escape capsule.'],
['The fossil lake','Theo Lux','Amber tooth','Fang spiral','Ancient shapes swim beneath the glass. The capsule is empty.','I studied their bones. Now watch them hunt.','Orbit the spiral in the direction it turns.','The capsule’s AI woke up without its pilot.'],
['Sanctuary','Hana Rook','Nest pendant','Sanctuary ring','Families live below the battlefield. A pilot refuses the order to fire down.','I built this shelter. Prove you can steer.','Stay between the inward streams.','Hana opens the shelter doors for the wounded.'],
['The old guard','Otis Grey','Veteran medal','Rear guard','Elias’s oldest friend guards the final rescue log.','I have covered his back since flight school.','Keep moving when the shots come from behind.','The log says his daughter gave up her seat.'],
['Nine lights','Luz Mora','Prayer beads','Ninefold wheel','Nine beacons mark the children she guided to safety.','I learnt their names by heart. All nine.','Turn with the nine spokes.','Glitch decodes the beacons. They are still alive.'],
['Magma tide','Ravi Gale','Kiln glove','Updraft','Elias starts the mantle engine. Heat climbs through the shelters.','I fired my first kiln at six. Feel it rise.','Weave across the rising columns.','The engine vents. We have one chance to speak.'],
['Before the door','Captain Sena','Door hinge','Closing jaws','The last guard recognises the little girl on the tape.','I was the ninth child. I owe her this life.','Slip past the closing jaws on the vertical axis.','Sena hands over the last seconds of the recording.'],
['The tenth voice','Admiral Elias Kestrel','Daughter’s music box','Heart of the mantle','We play her message. Dad, I got them all out. Now come home.','I taught her that tune. Why can’t I let it end?','Destroy four satellites, then silence the engine.','The music stops. For once, Elias listens.']
].map(([title,name,item,power,opening,line,hint,end],id)=>({id,title,name,item,power,opening,line,hint,end,
  color:id===5?'#89ebff':id===3?'#ffa246':id===2?'#ff596d':id===0?'#ffcc58':['#ff7351','#61ecff','#ffcb52','#ea89ff','#5cfcbb'][id%5]}));

import {shape} from './drawing/ronin.js';
import {heirloom} from './drawing/heirlooms.js';
import {langFlyby} from './drawing/asteroid.js';
import {admiral} from './openingCinematic.js';

// Julius Alexander, high and tight with silver temples and a cropped beard.
function julius(c,color,mood){
  const p=(...v)=>shape(c,...v),ink='#110f20',hair='#262332',light='#edaa79',shade='#a75742';
  const shout=mood==='shout',grief=mood==='grief';
  p(ink,-258,182,-202,98,-105,76,-85,19,85,19,105,76,202,98,258,182);
  p('#723338',-83,46,81,39,93,99,0,172,-91,93);
  p(ink,-119,-49,-112,-119,-88,-148,-55,-158,60,-158,99,-141,116,-113,118,-44,107,59,56,117,30,127,-36,127,-63,114,-108,58);
  p(light,-103,-95,-62,-132,61,-132,105,-95,98,49,47,105,-41,108,-96,56);
  p(shade,6,-123,97,-104,104,-47,97,60,42,109,4,100,27,42,9,18,20,-29);
  p('#ffce94',-94,-83,-63,-115,27,-112,-1,-91,-48,-85,-76,-53);
  p(hair,-114,-44,-103,-120,-81,-143,-47,-150,55,-150,94,-133,110,-107,112,-43,95,-49,87,-92,59,-113,31,-108,-37,-108,-66,-114,-91,-91,-98,-43);
  p('#514756',-102,-118,-74,-142,39,-147,83,-135,26,-134,-65,-130);
  for(let i=-8;i<=8;i++)p('#796776',i*10,-133+Math.abs(i),i*10+4,-142+Math.abs(i),i*10+4,-135+Math.abs(i));
  p('#aa5d46',-58,-77,-11,-82,48,-76,0,-78);
  p('#aa5d46',-43,-64,0,-69,52,-64,-5,-65);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    p('#2b3248',-3,179,84,97,116,52,119,91,193,110,231,179);
    p(color,59,141,111,70,111,82,67,144);
    p('#a69273',145,110,191,122,200,133,143,119);
    p(ink,104,-43,125,-51,134,-37,122,11,102,29);
    p(side>0?shade:light,103,-33,121,-42,124,-29,114,5,101,15);
    p('#867c80',91,-95,110,-114,109,-50,100,-18);
    p('#534752',99,-79,111,-99,105,-52);
    p('#6e3234',10,-20,75,-45,97,-36,75,-5,35,0);
    p(ink,11,-20,75,-34,61,-8,28,-6);
    p('#fff4d8',20,-19,68,-28,55,-13,29,-11);
    c.fillStyle=ink;c.beginPath();c.arc(41,-20,8,0,7);c.fill();
    c.fillStyle='#e9b764';c.fillRect(38,-22,4,5);
    if(grief)p(ink,6,-54,60,-41,81,-33,55,-32,10,-41);
    else p(ink,6,-23,57,-48,82,-44,70,-37,56,-38,10,-14);
    p('#713b39',23,-3,66,-6,77,-13,62,-2,38,2);
    p('#853e36',26,22,45,32,57,60,41,39);
    p('#663c39',98,-5,99,53,48,112,0,118,0,88,34,86,69,55);
    for(let j=0;j<5;j++)for(let i=0;i<7;i++){
      const x=6+i*12+j%2*5+2*Math.cos(i*13+j*7),y=94+j*4-i*i*1.3+2*Math.sin(i*4+j*9);
      p(j%2?ink:'#bc9076',x,y,x+1-i*.45,y+3,x+2,y-1);
    }
    c.restore();
  }
  p('#7a3834',0,-18,-19,16,-26,21,-10,28,17,25,26,17,9,3,13,17,-9,17);
  p('#ffcf9b',-6,-11,-14,14,3,12);
  p(ink,-23,19,-7,21,-14,25);
  p(ink,6,21,21,18,13,25);
  p('#613333',-43,53,-23,34,-3,36,1,40,5,36,28,35,46,54,23,46,-23,46);
  if(shout){
    p(ink,-43,62,-26,47,28,47,44,64,32,96,-26,96);
    p('#ffebd5',-36,61,-23,50,25,50,38,61);
    p('#cc5055',-25,88,-8,73,17,76,29,88);
  }else{
    p(ink,-39,60,-25,51,20,50,40,59,18,56,-24,56);
    p('#874137',-20,66,24,65,10,73,-8,74);
  }
}

function goody(c,mood){
  const p=(...a)=>shape(c,...a),ink='#1b1426';
  p(ink,-205,180,-149,83,-68,64,69,64,160,87,207,180);
  p('#a03932',-181,165,-133,97,0,144,137,96,180,165);
  p(ink,-114,-72,-73,-135,55,-141,108,-98,129,22,104,92,45,135,-55,135,-113,83,-136,25);
  p('#efac83',-104,-67,-65,-126,57,-130,98,-85,120,22,97,84,39,126,-49,123,-104,78,-125,21);
  p('#ffd6b1',-89,-54,-44,-113,55,-112,78,-52,92,15,66,58,21,96,-34,92,-90,54,-117,19);
  p(ink,-114,-21,-137,-100,-57,-150,91,-144,126,-98,105,-20,78,-78,-68,-72);
  p('#ad5934',-115,-92,-57,-141,78,-137,111,-102,54,-116,-66,-94);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    p(ink,11,-21,72,-45,87,-36,19,-10);
    p(ink,18,-4,76,-17,57,4,31,6);
    p('#fff',28,-3,66,-11,48,2);
    c.fillStyle=ink;c.fillRect(39,-7,12,10);
    p('#e69673',35,18,84,7,96,25,56,34);
    p(ink,101,-42,132,-47,142,35,108,52);
    p('#ffb83c',111,-30,127,-33,131,29,113,38);
    c.restore();
  }
  p('#bb5c44',-24,24,18,25,0,35);
  if(mood==='grief'){
    p(ink,-48,66,-28,45,19,44,46,63,21,83,-23,80);
    p('#fff',-34,59,-25,50,16,49,32,57);
    p('#ba4c51',-22,74,2,66,23,76);
  }else{
    p(ink,-60,42,15,52,58,36,38,66,-27,70);
    p('#fff',-44,49,14,56,45,46,30,57,-20,61);
  }
  p('#ab5c4b',-47,94,14,108,59,86,23,114,-20,113);
}

function brockPortrait(c,color,mood){
  const p=(...a)=>shape(c,...a),ink='#0a1226';
  p(ink,-205,174,-157,110,-67,66,-51,5,48,8,63,72,152,101,212,174);
  p('#994e43',-44,26,44,24,54,86,8,151,-49,106);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    p('#264760',10,165,63,50,77,76,156,113,190,165);
    p(color,14,151,64,64,57,94);
    c.restore();
  }
  p(ink,-87,-104,-48,-147,59,-131,91,-87,74,14,53,65,7,108,-13,105,-62,57);
  p('#ffdbbc',-75,-83,21,-120,79,-76,65,11,46,63,3,98,-12,95,-52,53);
  p('#c27b68',4,-102,81,-79,61,26,40,65,4,97,17,57,1,26);
  p(ink,-76,-8,-102,-93,-74,-81,-99,-142,-53,-125,-65,-171,53,-144,93,-110,101,-66,75,-10,56,-82,29,-91,-67,-52);
  p('#805346',-83,-124,-36,-98,-49,-151,62,-126,84,-86,50,-100,-57,-72);
  p('#d49c67',-36,-140,42,-123,-30,-113);
  p(ink,-8,-84,-29,-34,46,-98);
  for(const d of [-1,1]){
    c.save();c.scale(d,1);
    p(ink,5,-22,83,-32,66,7,24,13,10,3);
    p('#155477',11,-18,73,-26,60,1,26,7,16,-1);
    p(color,13,-17,69,-24,49,-12,17,1);
    p('#ffffff',45,-21,57,-22,31,3,22,4);
    c.restore();
  }
  p(ink,-10,-22,11,-22,11,-14,-10,-14);
  p('#894038',-3,1,-14,31,4,36,-6,28);
  if(mood==='grief'){
    p(ink,-26,59,-10,46,20,48,29,59,5,54);
    p('#fff',63,-26,45,-13,53,-9,27,5,46,-9,40,-13);
    p('#fff',41,-13,28,-17,37,-12);
  }else p(ink,-26,51,10,49,33,42,17,53,-8,56);
}
export function portrait(c,{id,color},t,mood){
  if(id===3||id>=44&&id<=46)return operatorFace(c,id,color,mood);
  if(id===2||id>=40&&id<=43)return lunarFace(c,id,t,mood);
  if(id===-1)return goody(c,mood);
  if(id===1)return brockPortrait(c,color,mood);
  if(id===0)return julius(c,color,mood);
  if(id===33){c.translate(-480,-215);admiral(c,t);return;}
  const ink='#100e22',skin=['#f6ab77','#bd684c','#904e44','#ffd6af'][id%4];
  const hair=id===4?'#c5cbd2':['#392848','#cf5342','#222543','#a7c8df','#5a3143','#18465c'][id%6];
  const p=(...v)=>shape(c,...v);
  p(ink,-235,180,-185,96,-70,62,60,60,214,99,264,180);
  p('#30344e',-230,176,-170,104,-86,80,-16,156,105,71,193,105,245,176);
  p(color,-192,114,-90,77,-42,142,-100,95);
  p(color,171,96,86,70,-10,160,96,89);
  p(ink,-99,-84,-60,-144,54,-149,106,-99,81,34,14,106,-27,108,-78,58);
  p(skin,-86,-90,65,-103,80,26,9,97,-27,98,-71,46);
  p('#551e3b77',0,-98,78,-84,79,29,7,97,-23,97,2,67,-12,30);
  p('#79243799',-86,-54,84,-68,79,-6,0,10,-81,-1);
  p(ink,-9,-5,-24,36,-5,42,-15,34);
  p(ink,-36,58,-7,51,28,52,0,60+6*Math.sin(t*.25));
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    p(ink,8,-7,70,-32,54,1,16,6);
    p('#fff4d3',14,-6,61,-23,51,-2,21,2);
    c.fillStyle=ink;c.beginPath();c.arc(34,-9,9,0,7);c.fill();
    c.fillStyle=color;c.fillRect(31,-14,5,10);
    p(ink,4,-12,59,-41,76,-39,58,-34,7,-7);
    p(ink,78,-64,116,-42,104,48,58,74,80,19);
    p(color,84,-50,108,-37,96,37,72,55,88,16);
    c.restore();
  }
  p(hair,-107,-25,-132,-110,-101,-91,-127,-170,57,-158,140,-116,105,-101,123,-62,68,-34,15,-68,-60,-52);
  for(let i=0;i<5;i++){
    const x=-98+i*40,y=-56+42*Math.cos(id+i*1.7),dx=id%2?42:-37;
    p(ink,x,-100,x+dx,y+5,x+47,-95);
    p(hair,x,-109,x+dx,y,x+44,-99);
    p('#ffffff55',x,-101,x+dx*.65,y-19,x+18,-98);
  }
  if(id%4===1){
    p(ink,-121,-59,-109,-145,-18,-169,110,-136,125,-51,63,-107,-35,-117);
    p(color,-122,-64,-102,-141,-19,-162,80,-140,-74,-121);
    p(ink,-12,-120,12,-144,35,-112,8,-84);
    p(color,-4,-117,11,-134,26,-114,9,-94);
  }
  if(id%4===2){
    p(ink,-75,8,-44,27,23,22,73,12,54,85,-4,122,-59,78);
    for(let j=0;j<4;j++)p(color,-42+j*17,43,-32+j*17,40,-28+j*17,77);
  }
  if(id%4===3){
    for(const x of [-1,1]){
      c.save();c.scale(x,1);p(hair,80,-98,151,-52,128,18,181,105,106,49,89,80);
      p(color,90,-66,134,-41,110,26);c.restore();
    }
  }
  if(id===4){
    p('#818a99',-79,9,-44,57,-6,75,51,45,76,9,63,72,5,129,-56,94);
    p(hair,-68,39,-8,82,59,46,31,99,1,128,-41,92);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      p('#ecedf0',0,36,37,45,56,69,9,52,0,46);
      p('#f6f1dd',7,-16,55,-43,79,-40,21,-12);
      p('#854845',18,13,68,0,51,12);
      p('#854845',8,-43,52,-56,14,-49);
      c.restore();
    }
  }
  if(id%3===0)p('#932e47',-57,-54,-35,13,-21,49,-28,45);
  if(id%3===2)p(color+'88',-80,-32,86,-37,69,7,-75,10);
}

export function cutIn(c,w,h,page,t){
  const {id,color,name,item,power,line}=page;
  const ink='#08091b',slide=Math.max(0,1-t/21)**3;
  c.save();c.scale(w/960,h/540);
  c.fillStyle=ink;c.fillRect(0,0,960,540);
  c.save();c.translate(-slide*600,0);
  c.beginPath();c.moveTo(0,0);c.lineTo(585,0);c.lineTo(433,441);c.lineTo(0,441);c.closePath();c.clip();
  c.fillStyle=color;c.fillRect(0,0,590,441);
  c.fillStyle='#18133977';
  for(let y=0;y<441;y+=12)for(let x=y%24;x<585;x+=18)c.fillRect(x,y,5,5);
  for(let i=0;i<48;i++){
    const y=i*10;
    shape(c,ink,0,y,160+(t*8+i*73)%260,205+(y-205)*.4,0,y+5);
  }
  c.translate(246,id===0?226:195);const zoom=id===0?1.11+t*.0003:1.31+t*.0006;c.scale(zoom,zoom);portrait(c,page,t);
  c.restore();
  c.save();c.translate(739+slide*540,184);
  const halo=c.createRadialGradient(0,0,15,0,0,209);
  halo.addColorStop(0,color+'ab');halo.addColorStop(1,color+'00');
  c.fillStyle=halo;c.fillRect(-210,-210,420,420);
  c.save();c.rotate(t*.004);
  for(let i=0;i<60;i++){
    c.rotate(Math.PI/30);c.fillStyle=i%5?color+'66':color;
    c.fillRect(-2,151,4,i%5?8:25);
  }
  c.restore();
  const k=1+.04*Math.sin(t*.043);c.scale(k,k);
  if(id===4)langFlyby(c,t);
  else if(id===5)jackieFlyby(c,t);
  else if(id===6)goliathFlyby(c,t);
  else heirloom(c,page,t);
  c.restore();
  shape(c,'#fff9dc',579,0,591,0,439,441,427,441);
  if(t>=15){
    shape(c,color,0,361,462,361,434,442,0,442);
    c.textAlign='center';
    function caption(text,x,y,size,fill,max){
      c.font='italic 900 '+size+'px sans-serif';c.fillStyle=fill;c.fillText(text,x,y,max);
    }
    caption(name.toUpperCase(),215,419,48,ink,402);
    caption(item.toUpperCase(),712,id<3?410:390,38,'#fff',445);
    if(id>=3)caption(power.toUpperCase(),712,428,27,color,435);
    caption('“'+line+'”',480,507,32,'#fff',895);
  }
  c.restore();
}
