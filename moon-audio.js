// Historical Apollo recordings, local MP3s. The existing user-unlocked
// LabAudio context is shared; no separate autoplay permission is needed.
export const MOON_AUDIO=Object.freeze({
 kennedy:'./assets/audio/586447main_JFKwechoosemoonspeech.mp3',
 armstrong:'./assets/audio/590331main_ringtone_smallStep.mp3'
});

// Trigger on soil contact, not when opening the hatch or standing on the ramp.
// Thresholds follow the existing BASE geometry in habitat-base.js.
export function touchesMoonSoil(pos,feet,ground,airlockZ=16){
 return pos.z<airlockZ&&(pos.z<=13.25||Math.abs(pos.x)>=1.31)&&Math.abs(feet-ground)<=.025;
}

async function loadClip(ctx,path,signal){
 const response=await fetch(path,{signal});
 if(!response.ok)throw new Error(`HTTP ${response.status}: ${path}`);
 return ctx.decodeAudioData(await response.arrayBuffer());
}

export function createMoonNarration(ctx,{load=loadClip}={}){
 if(!ctx)return {update(){},dispose(){}};
 const aborter=new AbortController(),buffers=new Map(),failed=new Set();
 let disposed=false,introRequested=false,stepRequested=false,pending=null,current=null;
 const stopCurrent=()=>{
  if(!current)return;
  const source=current;current=null;
  source.onended=null;
  try{source.stop();}catch{/* Already ended. */}
  source.disconnect();
 };
 function request(name){stopCurrent();pending=name;}
 // Decode both recordings concurrently as soon as Level 4 is being built.
 for(const [name,path] of Object.entries(MOON_AUDIO)){
  Promise.resolve().then(()=>load(ctx,path,aborter.signal)).then(buffer=>{
   if(!disposed)buffers.set(name,buffer);
  }).catch(error=>{
   if(!disposed){failed.add(name);console.error('Mond-Aufnahme konnte nicht geladen werden:',path,error);}
  });
 }
 return {
  update(active,onSoil){
   if(disposed)return;
   if(!active){pending=null;stopCurrent();return;}
   if(!introRequested){introRequested=true;request('kennedy');}
   // The first actual moon step has priority over the introductory speech.
   // The recording never repeats during the same visit to the moon level.
   if(onSoil&&!stepRequested){stepRequested=true;request('armstrong');}
   if(!pending)return;
   if(failed.has(pending)){pending=null;return;}
   // In browsers that suspend audio, retry on the next frame after the
   // engine's existing input handler has resumed the context.
   if(ctx.state!=='running'||!buffers.has(pending))return;
   const name=pending;pending=null;
   try{
    const source=ctx.createBufferSource();source.buffer=buffers.get(name);
    source.connect(ctx.destination);current=source;
    source.onended=()=>{if(current===source)current=null;source.disconnect();};
    source.start();
   }catch(error){stopCurrent();console.error('Mond-Aufnahme konnte nicht abgespielt werden:',MOON_AUDIO[name],error);}
  },
  dispose(){
   if(disposed)return;disposed=true;pending=null;
   aborter.abort();stopCurrent();buffers.clear();
  }
 };
}
