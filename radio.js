// Synchronous caption and recorded comms use the same line as the bank key.
import * as s from './state.js';
import {dialogue} from './sound.js';

export function radio(actor,line,frames=195){
  s.run.radio=actor+'   /   '+line;
  s.run.radioUntil=s.frameCount+frames;
  if(actor!=='SAX'&&actor!=='CREW')dialogue(actor,line,true);
}
