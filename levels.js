// Zentrale Registrierung; weiterhin genau eine Quelldatei pro Level.
import {installRoomUV} from './engine.js?v=5.32';
import * as level0 from './level0.js?v=5.33';
import * as level1 from './level1.js?v=5.32';
import * as level2 from './level2.js?v=5.32';
import * as level3 from './level3.js?v=5.32';
import * as level4 from './level4.js?v=5.32';
import * as level5 from './level5.js?v=5.32';
export const levelModules=Object.freeze([level0,level1,level2,level3,level4,level5]);
export function loadLevel(number,engine){
 if(!Number.isInteger(number)||typeof levelModules[number]?.buildLevel!=='function')throw new Error(`Unbekanntes Level: ${number}`);
 engine.clearLevel();engine.setLevelNumber(number);
 levelModules[number].buildLevel(engine);
 engine.sharedUV=installRoomUV(engine,number);
}
