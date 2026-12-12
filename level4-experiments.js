// Level 4: unabhängige Experimentierstationen. Alle Abmessungen in Metern.
import {THREE,TABLE,box,createLabFlashlight,createShadowSpotLight} from './engine.js';
const PI=Math.PI, V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.68,...extra});
const basic=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
const channels=[0xff0000,0x00ff00,0x0000ff];
const samples=[['Rot',0xff0000],['Grün',0x00ff00],['Blau',0x0000ff],['Gelb',0xffff00],['Magenta',0xff00ff],['Cyan',0x00ffff],['Weiss',0xffffff],['Schwarz',0x000000]];
function texture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function panel(w,h,paint){const c=document.createElement('canvas');c.width=1400;c.height=Math.round(1400*h/w);const ctx=c.getContext('2d');paint(ctx,c.width,c.height);return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture(c),toneMapped:false}));}
function text(c,s,x,y,size=40,color='#edf3f5',align='left'){c.font=`600 ${size}px system-ui`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function board(engine,x,y,z,yaw,w,h,paint){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;g.add(box(w+.08,h+.08,.045,M(0x43515b),0,0,-.025));g.add(panel(w,h,paint));engine.add(g,{solid:false});return g;}
function bench(engine,x,z,w=2.5,d=1.0,yaw=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;const metal=M(0x48565d,{metalness:.4});g.add(box(w,.10,d,M(0x7a746a),0,.75,0));for(const a of [-w/2+.13,w/2-.13])for(const b of [-d/2+.13,d/2-.13])g.add(box(.10,.70,.10,metal,a,.35,b));g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return g;}
function key(engine,parent,x,z,caption,action,{w=.35,d=.15,color=0x34444e}={}){const g=new THREE.Group();g.position.set(x,TABLE.y,z);g.name=caption;const mat=M(color,{emissive:0x354c56,emissiveIntensity:.25});g.add(box(w,.011,d,mat,0,.0055,0));const f=panel(w-.016,d-.012,(c,W,H)=>{c.fillStyle='#24343d';c.fillRect(0,0,W,H);text(c,caption,W/2,H/2,Math.min(H*.43,W/(caption.length*.62)), '#e6f0f3','center');});f.rotation.x=-PI/2;f.position.y=.012;g.add(f);parent.add(g);engine.register(g,{solid:false,interactive:true,hoverHint:caption,onClick:action});return mat;}
function rayLine(parent,points,color,opacity=.8){const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));o.raycast=()=>{};o.renderOrder=3;parent.add(o);return o;}
// Spektrale Brechung an zwei Grenzflächen eines Glasprismas. Cauchy-Modell für Kronglas.
export const PRISM_TRI=[[-.23,.24],[0,-.22],[.23,.24]];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);};
const add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]);
function hitTriangle(p,d){let best=null;for(let i=0;i<3;i++){const a=PRISM_TRI[i],b=PRISM_TRI[(i+1)%3],e=add(b,a,-1),q=add(a,p,-1),den=cross(d,e);if(Math.abs(den)<1e-10)continue;const t=cross(q,e)/den,u=cross(q,d)/den;if(t>1e-5&&u>=0&&u<=1&&(!best||t<best.t)){let n=norm([e[1],-e[0]]);if(n[0]*d[0]+n[1]*d[1]>0)n=n.map(x=>-x);best={p:add(p,d,t),n,t};}}return best;}
function refract(d,n,ratio){const cos=-(d[0]*n[0]+d[1]*n[1]),k=1-ratio*ratio*(1-cos*cos);return k<0?null:norm(add(d.map(x=>ratio*x),n,ratio*cos-Math.sqrt(k)));}
export function prismRay(wavelength){const start=[-1.22,-.05],d=[1,0],n=1.504+.0042/(wavelength/1000)**2,a=hitTriangle(start,d);if(!a)return null;const inside=refract(d,a.n,1/n);if(!inside)return null;const b=hitTriangle(a.p,inside);if(!b)return null;const out=refract(inside,b.n,n);if(!out||out[0]<=0)return null;return [start,a.p,b.p,add(b.p,out,(.99-b.p[0])/out[0])];}
function spectralColor(w){let r=0,g=0,b=0;if(w<440){r=(440-w)/60;b=1;}else if(w<490){g=(w-440)/50;b=1;}else if(w<510){g=1;b=(510-w)/20;}else if(w<580){r=(w-510)/70;g=1;}else if(w<645){r=1;g=(645-w)/65;}else r=1;const f=w<420?.55+.45*(w-380)/40:w>700?.55+.45*(740-w)/40:1;return new THREE.Color().setRGB(r*f,g*f,b*f,THREE.SRGBColorSpace);}
function prismStation(engine){
 const t=bench(engine,-5.25,-3.65,3.25,2.05,PI/2),y=1.07;
 const g=new THREE.Group();t.add(g);
 g.add(box(.34,.32,.29,M(0x3d4850),-1.43,1.00,-.05),box(.045,.105,.105,basic(0xffffff),-1.249,y,-.05));
 const shape=new THREE.Shape();PRISM_TRI.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const geom=new THREE.ExtrudeGeometry(shape,{depth:.31,bevelEnabled:false});geom.rotateX(-PI/2);geom.translate(0,.86,0);
 const prism=new THREE.Mesh(geom,new THREE.MeshPhysicalMaterial({color:0xcde9f1,transparent:true,opacity:.23,roughness:.12,metalness:0,side:THREE.DoubleSide,depthWrite:false}));g.add(prism);
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geom),new THREE.LineBasicMaterial({color:0x8bb8c6,transparent:true,opacity:.7}));g.add(edges);
 g.add(box(.58,.055,.64,M(0x34444c),0,.8275,.02));
 // Empfängerfläche entlang der tatsächlichen Austrittspositionen.
 const wavelengths=Array.from({length:61},(_,i)=>400+5*i),paths=wavelengths.map(prismRay).filter(Boolean);
 const zs=paths.map(p=>p[3][1]),lo=-.14,hi=Math.max(...zs)+.055;
 const screen=box(.035,.54,hi-lo,M(0xe3e5e4,{roughness:1}),1.015,1.12,(lo+hi)/2);g.add(screen,box(.12,.05,hi-lo+.04,M(0x43515a),1.015,.825,(lo+hi)/2));
 const source=new THREE.SpotLight(0xffffff,0,1.22,.055,.08,1);source.position.set(-1.22,y,-.05);source.target.position.set(0,y,-.05);g.add(source,source.target);
 const light=new THREE.Group();g.add(light);const first=paths[0];if(first)rayLine(light,[V(first[0][0],y,first[0][1]),V(first[1][0],y,first[1][1])],0xffffff,.85);
 wavelengths.filter((_,i)=>i%10===0).forEach(w=>{const p=prismRay(w);if(!p)return;rayLine(light,p.slice(1).map(([x,z])=>V(x,y,z)),spectralColor(w),.80);});
 const spec=document.createElement('canvas');spec.width=1024;spec.height=64;const sc=spec.getContext('2d'),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 for(let i=0;i<1024;i++){const z=minZ+(maxZ-minZ)*(i+.5)/1024;let j=0;while(j<zs.length-2&&zs[j+1]>z)j++;const f=(zs[j]-z)/(zs[j]-zs[j+1]);sc.fillStyle='#'+spectralColor(wavelengths[j]+5*f).getHexString();sc.fillRect(i,0,1,64);}
 const spectrum=new THREE.Mesh(new THREE.PlaneGeometry(maxZ-minZ,.065),new THREE.MeshBasicMaterial({map:texture(spec),toneMapped:false,side:THREE.DoubleSide}));spectrum.rotation.y=-PI/2;spectrum.position.set(.996,y,(maxZ+minZ)/2);light.add(spectrum);
 const straight=new THREE.Group();g.add(straight);rayLine(straight,[V(-1.22,y,-.05),V(.996,y,-.05)],0xffffff,.95);
 const spot=new THREE.Mesh(new THREE.CircleGeometry(.035,32),basic(0xffffff));spot.rotation.y=-PI/2;spot.position.set(.996,y,-.05);straight.add(spot);
 let on=false,inserted=true;const lens=g.children[1];
 function sync(){light.visible=on&&inserted;straight.visible=on&&!inserted;source.intensity=on?2:0;lens.material.color.setHex(on?0xffffff:0x34434b);prism.position.z=edges.position.z=inserted?0:-.55;btn.color.setHex(on?0x406b65:0x34444e);}
 const btn=key(engine,t,-1.20,.82,'Weisslicht schalten',()=>{on=!on;sync();},{w:.48});
 key(engine,t,-.56,.82,'Prisma einsetzen / entfernen',()=>{inserted=!inserted;sync();},{w:.68});sync();
 board(engine,-8.34,2.1,-3.65,PI/2,2.7,1.08,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'Weisslicht und Prisma',50,68,60);text(c,'Weisses Licht enthält verschiedene Wellenlängen.',50,144,37);const cy=H*.56; c.strokeStyle='#b3d6e5';c.lineWidth=5;c.beginPath();c.moveTo(490,cy-110);c.lineTo(390,cy+105);c.lineTo(650,cy+105);c.closePath();c.stroke();c.strokeStyle='#fff';c.beginPath();c.moveTo(100,cy);c.lineTo(445,cy);c.stroke();for(let i=0;i<7;i++){c.strokeStyle=['#f44','#f90','#ff0','#4f4','#0cf','#45f','#b7f'][i];c.beginPath();c.moveTo(575,cy+22);c.lineTo(1150,cy-40+i*32);c.stroke();}text(c,'Unterschiedliche Brechung trennt die Farben.',50,H-43,38);});
}
export function reflectedRGB(reflectance,illumination){return reflectance.map((r,i)=>r*illumination[i]);}
function absorptionStation(engine){
 const t=bench(engine,5.5,-4.75,3.4,1.20,-PI/2),g=new THREE.Group();t.add(g);
 const backdrop=M(0x14191e);g.add(box(3.26,.66,.05,backdrop,0,1.13,-.48),box(.045,.66,.96,backdrop,-1.64,1.13,0),box(.045,.66,.96,backdrop,1.64,1.13,0));
 const state=[1,1,1],objects=[];
 samples.forEach(([name,hex],i)=>{const x=(i-3.5)*.38;const c=new THREE.Color(hex),reflectance=[c.r,c.g,c.b];
  const material=basic(hex),shape=i%2?new THREE.BoxGeometry(.24,.25,.24):new THREE.SphereGeometry(.135,40,24),obj=new THREE.Mesh(shape,material);obj.position.set(x,.95,-.15);g.add(obj,box(.29,.03,.28,M(0x68727a),x,.815,-.15));objects.push({material,reflectance});
  const p=panel(.33,.075,(c,W,H)=>{c.fillStyle='#273039';c.fillRect(0,0,W,H);text(c,name,W/2,H/2,H*.61,'#e5edf0','center');});p.rotation.x=-PI/2;p.position.set(x,.805,.075);g.add(p);
 });
 const lamp=box(.46,.16,.20,M(0x46535b),0,1.51,.39);g.add(lamp,box(.05,.70,.05,M(0x45535e),-.20,1.15,.39),box(.05,.70,.05,M(0x45535e),.20,1.15,.39));const lens=box(.36,.025,.15,basic(0xffffff),0,1.419,.39);g.add(lens);
 const light=new THREE.SpotLight(0xffffff,5,2.2,PI/3,.30,1.5);light.position.set(0,1.42,.39);light.target.position.set(0,.90,-.15);g.add(light,light.target);
 const keys=[];function sync(){light.color.setRGB(...state);light.intensity=state.some(Boolean)?5:0;objects.forEach(({material,reflectance})=>material.color.setRGB(...reflectedRGB(reflectance,state)));lens.material.color.setRGB(...state);keys.forEach((m,i)=>m.color.setHex(state[i]?channels[i]:0x34444e));}
 ['Rot','Grün','Blau'].forEach((name,i)=>keys.push(key(engine,t,-.63+i*.42,.43,name+' schalten',()=>{state[i]=1-state[i];sync();},{w:.39})));key(engine,t,.77,.43,'Weisslicht',()=>{state.fill(1);sync();},{w:.45});sync();
 board(engine,8.34,2.1,-4.75,-PI/2,3.0,1.0,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'Reflexion und Absorption',50,66,58);text(c,'Ein Körper reflektiert nur einen Teil des einfallenden Lichts.',50,140,35);const cy=H*.60;for(let i=0;i<3;i++){c.strokeStyle=['#ff4444','#44ff66','#4488ff'][i];c.lineWidth=10;c.beginPath();c.moveTo(80,cy-80+i*45);c.lineTo(460,cy);c.stroke();}c.fillStyle='#f33';c.fillRect(460,cy-68,180,136);c.strokeStyle='#ff4444';c.beginPath();c.moveTo(550,cy-60);c.lineTo(900,cy-112);c.stroke();text(c,'reflektiert',930,cy-110,34,'#ff7777');text(c,'absorbiert',930,cy+30,34,'#a8b4ba');text(c,'Die Farbe hängt vom Licht und vom Gegenstand ab.',50,H-40,38);});
}
// Additive Komplementärfarben: nur volle Kanäle (0/255), Summe = Weiss.
export const complement=levels=>levels.map(n=>2-n);
export function complementTargets(random=Math.random){return [[2,0,0],[0,2,0],[0,0,2]].map(a=>random()<.5?a:complement(a));}
function complementStation(engine,onSolved){
 const t=bench(engine,-5.15,.10,2.65,1.00,PI/2);
 const target=complementTargets(),entries=target.map(()=>[0,0,0]);let done=false;
 const root=new THREE.Group();root.position.set(-5.60,1.49,.10);root.rotation.y=PI/2;engine.add(root,{solid:false});
 const rim=M(0x475762);root.add(box(2.51,1.16,.06,rim,0,0,-.04),box(2.42,1.08,.04,M(0x26343e),0,0,0));
 const header=panel(2.35,.14,(c,W,H)=>{c.fillStyle='#253640';c.fillRect(0,0,W,H);text(c,'Komplementärfarben · Ergänze zu Weiss',W/2,H/2,H*.62,'#eaf0f2','center');});header.position.set(0,.44,.025);root.add(header);
 const swatch=(levels,x,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.27,.23),basic(0));m.position.set(x,y,.029);root.add(m);m.material.color.setRGB(...levels.map(n=>n/2),THREE.SRGBColorSpace);return m;};
 
 target.forEach((a,i)=>{const x=(i-1)*.78;swatch(a,x-.19,.20);const mix=swatch(entries[i],x+.19,.20);
  const plus=panel(.09,.12,(c,W,H)=>{c.fillStyle='#26343e';c.fillRect(0,0,W,H);text(c,'+',W/2,H/2,H*.8,'#fff','center');});plus.position.set(x,.20,.032);root.add(plus);
  // Die gewählte Farbe ist sichtbar; richtig/falsch erst nach Gesamtprüfung.
  for(let j=0;j<3;j++){const k=new THREE.Group();k.position.set(x+(j-1)*.19,-.09,.05);k.name=`Komplementärfarbe ${i+1} ${['R','G','B'][j]}`;const body=box(.15,.18,.04,M(0x42535e));k.add(body);const number=panel(.13,.14,(c,W,H)=>{c.fillStyle='#24313a';c.fillRect(0,0,W,H);text(c,['R','G','B'][j]+' 0',W/2,H/2,H*.45,['#ff7777','#75ef93','#8fb8ff'][j],'center');});number.position.z=.023;k.add(number);root.add(k);engine.register(k,{solid:false,interactive:true,hoverHint:k.name,onClick(){if(done)return;entries[i][j]=2-entries[i][j];const cv=number.material.map.image,c=cv.getContext('2d');c.fillStyle='#24313a';c.fillRect(0,0,cv.width,cv.height);text(c,['R','G','B'][j]+' '+entries[i][j],cv.width/2,cv.height/2,cv.height*.45,['#ff7777','#75ef93','#8fb8ff'][j],'center');number.material.map.needsUpdate=true;mix.material.color.setRGB(...entries[i].map(n=>n/2),THREE.SRGBColorSpace);}});}
 });
 const check=new THREE.Group();check.position.set(0,-.39,.052);check.add(box(.68,.17,.04,M(0x43545e)));const p=panel(.64,.14,(c,W,H)=>{c.fillStyle='#263c45';c.fillRect(0,0,W,H);text(c,'Farben prüfen',W/2,H/2,H*.64,'#edf5f6','center');});p.position.z=.023;check.add(p);root.add(check);engine.register(check,{solid:false,interactive:true,hoverHint:'Komplementärfarben prüfen',onClick(){if(done)return;if(!target.every((a,i)=>complement(a).every((n,j)=>n===entries[i][j]))){engine.audio.play('error');engine.showInteractionNotice('Noch nicht richtig.');return;}done=true;rim.color.setHex(0x22865a);rim.emissive.setHex(0x1ccd73);rim.emissiveIntensity=.7;engine.audio.play('confirm');onSolved();}});
 board(engine,-8.34,2.85,.10,PI/2,2.6,.95,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'Additive Komplementärfarben',50,63,54);text(c,'Zwei Lichtfarben ergänzen sich zu weissem Licht.',50,139,36);const cy=H*.62;for(const [x,s,col] of [[W*.17,'A','#888'],[W*.42,'B','#888'],[W*.78,'Weiss','#fff']]){c.fillStyle=col;c.fillRect(x-85,cy-60,170,120);text(c,s,x,cy,39,'#17232c','center');}text(c,'+',W*.295,cy,70,'#fff','center');text(c,'=',W*.60,cy,70,'#fff','center');});
}
function uvStation(engine){
 const t=bench(engine,-5.35,5.0,3.15,1.15,PI/2);
 createLabFlashlight(engine,-5.30,5.95,PI/2);createLabFlashlight(engine,-5.30,5.45,PI/2);
 const lamp=new THREE.Group();lamp.name='UV-Taschenlampe';lamp.position.set(-5.3,.878,4.90);lamp.rotation.y=-PI/2;
 const metal=M(0x434750,{metalness:.55}),dark=M(0x262b32),lensMat=M(0x312a48,{emissive:0x743bff,emissiveIntensity:0});
 function tube(r,h,z,mat){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat);o.rotation.x=PI/2;o.position.z=z;o.castShadow=o.receiveShadow=true;lamp.add(o);}
 tube(.055,.26,-.205,metal);tube(.078,.075,-.0395,dark);tube(.06,.006,-.003,lensMat);
 const beam=createShadowSpotLight(lamp,{color:0x7750ff,intensity:.65,distance:5,decay:1,angle:PI/8,penumbra:.18,near:.04,far:5});let on=false;
 engine.register(lamp,{draggable:true,rotatable:true,interactive:true,compoundCollider:true,rotationStep:15,hoverHint:'UV-Taschenlampe · Rechtsklick: schalten',onRightClick(){on=!on;beam.setOn(on);lensMat.emissiveIntensity=on?.55:0;}});engine.trackSpotLight(beam.light,null);
 const items=[];for(const [i,color,fluor] of [[0,0x45664c,0x6cff37],[1,0x756347,0xffb72d],[2,0x65516a,0xff42cf],[3,0x9e9fa2,0]]){const mat=M(color,{emissive:fluor,emissiveIntensity:0});const o=new THREE.Mesh(i%2?new THREE.BoxGeometry(.18,.17,.18):new THREE.SphereGeometry(.095,32,20),mat);o.position.set(-5.42,.8+(i%2?.085:.095),4.42-i*.25);o.castShadow=o.receiveShadow=true;engine.register(o,{draggable:true,rotatable:true,surface:'both',hoverHint:'Materialprobe'});items.push({o,mat,fluor});}
 // UV-Tinte: keine sichtbare Fläche und kein Hover im normalen Licht. Fragmentgenaue Kegelmaske.
 const c=document.createElement('canvas');c.width=1536;c.height=384;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.font='600 170px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText('für Carmen',768,192);
 const tex=texture(c),origin=V(),direction=V(0,0,1),uniforms={ink:{value:tex},lampOrigin:{value:origin},lampDirection:{value:direction},enabled:{value:0},blocked:{value:0}};
 const ink=new THREE.Mesh(new THREE.PlaneGeometry(2.30,.575),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 vUv; varying vec3 vP; void main(){vUv=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D ink; uniform vec3 lampOrigin,lampDirection; uniform float enabled,blocked; varying vec2 vUv; varying vec3 vP; void main(){vec3 d=vP-lampOrigin;float l=length(d);float cone=smoothstep(0.92388,0.95106,dot(normalize(d),lampDirection));float a=texture2D(ink,vUv).a*cone*(1.-smoothstep(4.,5.,l))*enabled*(1.-blocked);if(a<0.005)discard;gl_FragColor=vec4(0.45,1.,0.54,a);}' }));ink.position.set(-8.375,1.65,5.35);ink.rotation.y=PI/2;ink.raycast=()=>{};ink.visible=false;engine.add(ink,{solid:false});
 const cone=new THREE.Mesh(new THREE.ConeGeometry(Math.tan(PI/8)*5,5,48,1,true),new THREE.MeshBasicMaterial({color:0x7854ed,transparent:true,opacity:.012,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));cone.raycast=()=>{};cone.visible=false;engine.add(cone,{solid:false});
 const ray=new THREE.Raycaster(),up=V(0,1,0);function clearTo(p,target){const delta=p.clone().sub(origin),distance=delta.length();if(distance<.04)return true;ray.set(origin,delta.normalize());ray.near=.025;ray.far=Math.max(.025,distance-.025);for(const h of ray.intersectObjects(engine.scene.children,true)){if(!h.object.isMesh)continue;let skip=false;for(let n=h.object;n;n=n.parent){if(!n.visible||n===lamp||n===cone||n===ink||n===target){skip=true;break;}}if(!skip&&h.object.material?.transparent!==true)return false;}return true;}
 function update(){lamp.updateWorldMatrix(true,true);lamp.getWorldPosition(origin);direction.set(0,0,1).applyQuaternion(lamp.getWorldQuaternion(new THREE.Quaternion())).normalize();uniforms.enabled.value=on?1:0;ink.visible=on;cone.visible=on;if(on){cone.position.copy(origin).addScaledVector(direction,2.5);cone.quaternion.setFromUnitVectors(up,direction.clone().negate());uniforms.blocked.value=clearTo(ink.position,ink)?0:1;}for(const {o,mat,fluor} of items){const p=o.getWorldPosition(V()),delta=p.clone().sub(origin),dist=delta.length(),dot=dist>0?delta.dot(direction)/dist:1;const strength=on&&fluor&&dist<5&&dot>Math.cos(PI/8)&&clearTo(p,o)?Math.min(1,Math.max(0,(dot-Math.cos(PI/8))/.06))*(1-dist/5):0;mat.emissiveIntensity=2.2*strength;}}
 return update;
}
function materialTable(engine){
 const t=bench(engine,5.45,5.10,2.85,1.15,-PI/2);
 createLabFlashlight(engine,5.52,6.20,-PI/2);
 const colors=[0xb81919,0x22943a,0x2059b9,0xf3d322,0xf1f1ed,0x181a1d];
 colors.forEach((color,i)=>{const g=new THREE.Mesh(i%2?new THREE.BoxGeometry(.20,.19,.20):new THREE.SphereGeometry(.10,32,24),M(color));g.position.set(5.30,.8+(i%2?.095:.10),4.0+i*.32);g.castShadow=g.receiveShadow=true;engine.register(g,{draggable:true,rotatable:true,surface:'both',hoverHint:'Farbprobe'});});
 board(engine,8.34,2.1,5.10,-PI/2,2.75,1.15,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'Additive Farbmischung',50,66,59);text(c,'Lichtfarben überlagern sich.',50,142,38);c.fillStyle='#000';c.fillRect(450,188,500,H-235);c.globalCompositeOperation='lighter';const r=H*.205;for(const [x,y,col] of [[700,H*.49,'#f00'],[700-r*.55,H*.49+r*.85,'#0f0'],[700+r*.55,H*.49+r*.85,'#00f']]){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();}c.globalCompositeOperation='source-over';text(c,'Rot, Grün und Blau',50,H-41,36);});
}
export function installExperiments(engine,onComplementSolved){prismStation(engine);absorptionStation(engine);complementStation(engine,onComplementSolved);materialTable(engine);return uvStation(engine);}
