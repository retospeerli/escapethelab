import {APOLLO_EXHIBITS} from './exhibits.js?v=1.09';
import {lunarFootprints} from './surface-world.js?v=1.17';
import {buildHabitatLevel} from './habitat-level.js?v=1.17';
import {BASE} from './habitat-base.js?v=1.17';
import {createMoonNarration,touchesMoonSoil} from './moon-audio.js?v=1.19';
export const INSTRUCTIONS='Verlasse die Mondbasis durch die Luftschleuse. Erkunde die Landefähre und sammle Gesteinsproben für das Labor. Die übrigen Modelle befinden sich in der Basis. Leertaste: Mond-Sprung.';
export const PLACEHOLDER=false;
export const MOON_HALF=56;
// Apollo 11 press kit: 22 ft 11 in (6.985 m) tall with landing gear.
// Uniform scaling preserves the original GLB's geometry and proportions.
export const LUNAR_MODULE_HEIGHT=22*.3048+11*.0254;
const lander=APOLLO_EXHIBITS.find(m=>m.name==='Apollo-Mondlandefähre');
const secondary=APOLLO_EXHIBITS.filter(m=>m!==lander);
export function buildLevel(engine){
 const level=buildHabitatLevel(engine,{kind:'moon',half:MOON_HALF,
  ground:[{...lander,x:0,z:0,yaw:0,lifeSize:true,fit:'height',size:LUNAR_MODULE_HEIGHT,clearRadius:5.2,collisionCore:[4.6,4.6],kind:'Apollo-Mondlandefähre · Originalgrösse nach Höhe',credit:'Courtesy: NASA · Höhe rund 7 m'}],
  secondary,decorate:lunarFootprints,
  excluded:(x,z)=>z>3.5&&z<14&&Math.abs(x)<4,
  exitTask:{prompt:'Womit landeten Menschen auf dem Mond?',answers:['Mondlandefähre','Marsrover'],correct:0}});
 // Only the moon level adds historical audio. Preserve the habitat's
 // existing per-frame updates and cleanup; other levels need no changes.
 const narration=createMoonNarration(engine.audio.ctx);
 const habitatFrame=engine.surfaceFrame,habitatCleanup=engine.levelCleanup;
 engine.surfaceFrame=dt=>{
  habitatFrame?.(dt);
  const active=engine.state==='playing'||engine.state==='escaping';
  const p=engine.camera.position;
  narration.update(active,active&&touchesMoonSoil(p,level.physics.feet,level.world.height(p.x,p.z),BASE.airlock));
 };
 engine.setCleanup(()=>{narration.dispose();habitatCleanup?.();});
 return level;
}
