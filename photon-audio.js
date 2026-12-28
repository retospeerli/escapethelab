// Short, tonal photon detector sonification. No music or continuous pitched note.
// 700 nm -> 200 Hz; 400 nm -> 1200 Hz, linear in photon energy.
export const HC_EV_NM=1239.841984;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function photonEnergyEV(nm){if(!Number.isFinite(nm)||nm<=0)throw new RangeError('Wellenlänge muss positiv sein');return HC_EV_NM/nm;}
export function energyToFrequency(eV){return clamp(200+1000*(eV-HC_EV_NM/700)/(HC_EV_NM/400-HC_EV_NM/700),90,2600);}
export function wavelengthToFrequency(nm){return energyToFrequency(photonEnergyEV(nm));}
export function exponentialInterval(random=Math.random){return -Math.log(Math.max(1e-12,1-random()));}
// Integrated hazard keeps the exponential waiting-time distribution valid
// when the user changes the detection rate, or the frame duration varies.
export class PoissonClock{
 constructor(random=Math.random){this.random=random;this.reset();}
 reset(){this.remaining=Math.max(1e-8,exponentialInterval(this.random));}
 advance(dt,rate,callback){if(!(dt>0&&rate>0))return 0;let budget=dt*rate,count=0,elapsed=0;
  while(budget>=this.remaining&&count<10000){elapsed+=this.remaining/rate;budget-=this.remaining;this.reset();callback(elapsed);count++;}
  this.remaining=Math.max(1e-8,this.remaining-budget);return count;
 }
}
export class PhotonAudio{
 constructor({getContext=null,volume=.62,noise=true}={}){this.getContext=getContext;this.volume=volume;this.noise=noise;this.context=null;this.ownsContext=false;this.output=null;this.nodes=new Set();this.disposed=false;}
 prepare(){
  if(this.disposed)return null;let ctx=this.getContext?.()||this.context;if(!ctx||ctx.state==='closed')return null;
  if(this.context===ctx&&this.output)return ctx;
  this.context=ctx;const input=ctx.createGain(),compressor=ctx.createDynamicsCompressor(),out=ctx.createGain();
  input.gain.value=.75;compressor.threshold.value=-20;compressor.knee.value=12;compressor.ratio.value=12;compressor.attack.value=.001;compressor.release.value=.065;out.gain.value=this.volume;
  input.connect(compressor);compressor.connect(out);out.connect(ctx.destination);this.output=input;this.compressor=compressor;this.master=out;
  const n=Math.ceil(ctx.sampleRate*.008);this.noiseBuffer=ctx.createBuffer(1,n,ctx.sampleRate);const d=this.noiseBuffer.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n*.16));return ctx;
 }
 // Call from the user's button press; the game reuses its unlocked AudioContext.
 async unlock(){if(this.disposed)return false;
  if(!this.getContext&&!this.context){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return false;this.context=new C();this.ownsContext=true;}
  const c=this.prepare();if(!c)return false;try{if(c.state==='suspended')await c.resume();}catch{return false;}return c.state==='running';
 }
 detect(nm,{gain=1,when=null}={}){return this.detectEnergy(photonEnergyEV(nm),{gain,when});}
 detectEnergy(eV,{gain=1,when=null}={}){
  const c=this.prepare();if(!c||c.state!=='running'||gain<=0)return false;const t=Math.max(c.currentTime,when??c.currentTime),f=energyToFrequency(eV),duration=.020,vol=.083*clamp(gain,0,1);
  const osc=c.createOscillator(),env=c.createGain();osc.type='triangle';osc.frequency.setValueAtTime(f,t);
  // Immediate 0 ms attack, exponential decay to -80 dB in 20 ms.
  env.gain.setValueAtTime(Math.max(.0001,vol),t);env.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(env);env.connect(this.output);this.nodes.add(osc);osc.onended=()=>{osc.disconnect();env.disconnect();this.nodes.delete(osc);};osc.start(t);osc.stop(t+duration+.001);
  if(this.noise){const src=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();src.buffer=this.noiseBuffer;filter.type='bandpass';filter.frequency.value=clamp(f*2.4,400,5600);filter.Q.value=.8;g.gain.setValueAtTime(vol*.23,t);g.gain.exponentialRampToValueAtTime(.0001,t+.008);src.connect(filter);filter.connect(g);g.connect(this.output);src.onended=()=>{src.disconnect();filter.disconnect();g.disconnect();this.nodes.delete(src);};this.nodes.add(src);src.start(t);src.stop(t+.009);}
  return true;
 }
 dispose(){this.disposed=true;for(const node of this.nodes){try{node.stop();}catch{}}this.nodes.clear();for(const n of [this.output,this.compressor,this.master])n?.disconnect();if(this.ownsContext&&this.context?.state!=='closed')this.context.close().catch(()=>{});this.output=null;}
}
