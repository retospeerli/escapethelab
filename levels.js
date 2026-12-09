// Einziger Ort für die späteren fünf echten Optik-Rätsel.
import {THREE, TABLE, box} from './engine.js';

const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,...extra});

/** Entfernt das vorherige Level, dann baut die ausgewählte Funktion das neue auf. */
export function loadLevel(levelNumber,engine) {
  const build=LEVEL_BUILDERS[levelNumber];
  if(!build)throw new Error(`Unbekanntes Level: ${levelNumber}`);
  engine.clearLevel();engine.setLevelNumber(levelNumber);build(engine);
}

// Später durch buildReflection, buildSpectrum, usw. ersetzen.
const LEVEL_BUILDERS=Object.freeze({
  1: engine=>buildTestLevel(engine,1),
  2: engine=>buildTestLevel(engine,2),
  3: engine=>buildTestLevel(engine,3),
  4: engine=>buildTestLevel(engine,4),
  5: engine=>buildTestLevel(engine,5)
});

function makeLabel(text) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#17252d';ctx.fillRect(0,0,1024,256);
  ctx.fillStyle='#edf5f2';ctx.font='bold 55px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,128,960);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.7),new THREE.MeshBasicMaterial({map:texture}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,TABLE.y+.009,.95);return mesh;
}

function buildTestLevel(engine,number) {
  const side=number%2===1?1:-1;
  const targetX=1.2*side,targetZ=-.30;
  // Ziel-Pad: nahezu bündig zur Tischplatte, ohne störende Physik.
  const padMat=material(0x25ad68,{emissive:0x116333,emissiveIntensity:.7});
  const pad=box(.98,.035,.98,padMat,targetX,TABLE.y+.0175,targetZ);
  pad.name='Ziel-Pad';engine.add(pad);
  const border=new THREE.LineSegments(new THREE.EdgesGeometry(pad.geometry),new THREE.LineBasicMaterial({color:0xa5ffd0}));pad.add(border);
  engine.add(makeLabel('TEST: ROTEN WÜRFEL AUF GRÜN SETZEN'));
  // Bewegliche Wurzel am unteren Mittelpunkt. Mesh selbst liegt darüber.
  const cube=new THREE.Group();cube.name='Roter Testwürfel';
  cube.position.set(-1.2*side,TABLE.y,-.18);
  cube.add(box(.58,.58,.58,material(0xe22f38,{roughness:.38}),0,.29,0));
  engine.register(cube,{
    draggable:true,rotatable:true,radius:.42,surface:'both',
    onDrop(obj,lab){
      const bounds=lab.bounds(obj),center=bounds.getCenter(new THREE.Vector3());
      if(Math.abs(bounds.min.y-TABLE.y)<.04 && Math.abs(center.x-targetX)<.24 && Math.abs(center.z-targetZ)<.24){
        obj.position.x+=targetX-center.x;obj.position.z+=targetZ-center.z;
        obj.position.y+=TABLE.y+.035-bounds.min.y;
        padMat.emissiveIntensity=2.8;lab.completeLevel();
      }
    }
  });
  buildLamp(engine);
}

/** Funktionale Deko: Lampe lässt sich schalten, drehen und inspizieren. */
function buildLamp(engine) {
  const lamp=new THREE.Group();lamp.name='Laborlampe';lamp.position.set(2.03,TABLE.y,-1.06);
  const metal=material(0x273a46,{metalness:.65,roughness:.35});
  const shadeMat=material(0x355f73,{metalness:.45});
  const bulbMat=material(0xffe5b1,{emissive:0xffcc72,emissiveIntensity:0});
  const cylinder=(r1,r2,h,m,x,y,z)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,28),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;return mesh;
  };
  lamp.add(cylinder(.29,.33,.10,metal,0,.05,0));
  lamp.add(cylinder(.045,.045,.73,metal,0,.455,0));
  lamp.add(box(.075,.075,.42,metal,0,.82,.16));
  const shade=cylinder(.10,.24,.23,shadeMat,0,.73,.38);lamp.add(shade);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.09,20,12),bulbMat);bulb.position.set(0,.60,.38);lamp.add(bulb);
  const light=new THREE.SpotLight(0xffd99b,0,5,Math.PI/4,.45,1.6);light.position.set(0,.59,.38);
  light.target.position.set(0,.02,.78);lamp.add(light,light.target);
  const switchMat=material(0x7c2626,{emissive:0x9a1616,emissiveIntensity:.2});
  lamp.add(box(.10,.06,.12,switchMat,.12,.13,.13));
  let on=false;
  engine.register(lamp,{draggable:true,rotatable:true,interactive:true,radius:.34,
    onClick(){on=!on;light.intensity=on?18:0;bulbMat.emissiveIntensity=on?3:0;switchMat.color.setHex(on?0x21a75d:0x7c2626);switchMat.emissive.setHex(on?0x1bb65c:0x9a1616);}
  });
}
