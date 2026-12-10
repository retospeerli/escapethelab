// LABOR 1 – DAS 3D-SCHATTENSPIEL
// Eigenständiges Modul für V5.1. Keine Codebilder: alle Schatten entstehen
// durch tatsächliche, perspektivisch konstruierte 3D-Körper und SpotLights.
import {THREE,TABLE,box,glassMaterial} from './engine.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.55,...extra});
const Y=V(0,1,0), X=V(1,0,0), FORWARD=V(0,0,-1);
const rad=THREE.MathUtils.degToRad;
const SEGMENTS={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
const DIGITS='23456789';
let previousCode='';
function randomCode(){let code;do{const bytes=new Uint32Array(4);crypto.getRandomValues(bytes);code=Array.from(bytes,n=>DIGITS[n%DIGITS.length]).join('');}while(code===previousCode);previousCode=code;return code;}
function cylinder(r1,r2,h,m,x=0,y=0,z=0,n=28){const a=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a;}
function rod(a,b,r,m){const d=b.clone().sub(a),mesh=cylinder(r,r,d.length(),m);mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(Y,d.normalize());return mesh;}
function sphere(r,m,p){const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);mesh.position.copy(p);mesh.castShadow=mesh.receiveShadow=true;return mesh;}
function noShadow(o){o.traverse(n=>{if(n.isMesh)n.castShadow=false;});return o;}
function panel(text,w,h,bg='#17282f',fg='#e5f0eb'){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.max(64,Math.round(1024*h/w));const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${Math.floor(c.height*.53)}px sans-serif`;ctx.fillText(text,512,c.height/2,970);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
}
function sign(engine,text,p,w=2.0,h=.23,yaw=0){const m=panel(text,w,h);m.position.copy(p);m.rotation.y=yaw;engine.add(m,{solid:false});return m;}
function table(engine,cx,cz,w,d,wood=false,cart=false){
 const group=new THREE.Group();group.position.set(cx,0,cz);const steel=M(0x3c515a,{metalness:.65}),top=M(wood?0x996941:0x66767d,{metalness:wood?0:.55});
 group.add(box(w,.10,d,top,0,.75,0));for(const x of [-w/2+.13,w/2-.13])for(const z of [-d/2+.15,d/2-.15]){group.add(box(.10,.64,.10,steel,x,.40,z));if(cart){const wheel=cylinder(.085,.085,.06,M(0x24292e),x,.09,z);wheel.rotation.z=Math.PI/2;group.add(wheel);}else group.add(box(.16,.08,.16,steel,x,.04,z));}if(cart)group.add(box(w-.16,.06,d-.16,steel,0,.27,0));
 engine.addFurniture(group,new THREE.Box3(V(cx-w/2,0,cz-d/2),V(cx+w/2,.8,cz+d/2)));return group;
}
// Projektionskoordinaten: board + right*u + Y*v. Ein Segment ist ein kleiner
// Pyramidenstumpf auf den Lichtstrahlen durch das gewünschte Rechteck. Dadurch
// stimmen die projizierten Kanten trotz unterschiedlicher Segment-Tiefe überein.
function rect(u,v,w,h,angle=0){const a=Math.cos(angle),b=Math.sin(angle);return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>[u+x*a-y*b,v+x*b+y*a]);}
function projectedSolid(source,board,right,poly,t,depth,pivot,material){
 const verts=[];for(const f of [t,t+depth])for(const [u,v] of poly){const point=board.clone().addScaledVector(right,u).addScaledVector(Y,v);verts.push(...source.clone().lerp(point,f).sub(pivot).toArray());}
 const indices=[0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7];
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new THREE.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
function digitRects(d,u,v,w=.58,h=.88){
 const thick=.105,half=(h-thick)/2,vertical=half+thick*.10;
 const map={a:[u,v+half,w,thick],g:[u,v,w,thick],d:[u,v-half,w,thick],f:[u-w/2+thick/2,v+half/2,thick,vertical],b:[u+w/2-thick/2,v+half/2,thick,vertical],e:[u-w/2+thick/2,v-half/2,thick,vertical],c:[u+w/2-thick/2,v-half/2,thick,vertical]};
 return SEGMENTS[d].split('').map(k=>rect(...map[k]));
}
function stand(engine,pivot){const steel=M(0x45555b,{metalness:.7});const base=cylinder(.14,.17,.08,steel,pivot.x,.84,pivot.z);engine.add(base);const shaft=noShadow(rod(V(pivot.x,.88,pivot.z),pivot,.027,steel));engine.add(shaft,{solid:false});}
function sculpture(engine,{source,board,right,polys,centerU=0,t=.53,initial=90,name='Schattenskulptur',rotatable=true}){
 const pivot=source.clone().lerp(board.clone().addScaledVector(right,centerU),t);const group=new THREE.Group();group.name=name;group.position.copy(pivot);
 const metal=M(0x53626a,{metalness:.73,roughness:.31,side:THREE.DoubleSide});
 const depths=polys.map((_,i)=>t+[-.064,.055,-.025,.075,.015,-.045,.04][i%7]);
 polys.forEach((poly,i)=>group.add(projectedSolid(source,board,right,poly,depths[i],.018,pivot,metal)));
 // Transparente Acrylhalter verbinden die versetzten Metallteile mechanisch
 // mit dem gemeinsamen Drehzapfen, ohne zusätzliche dunkle Ziffernstriche.
 const acrylic=glassMaterial({color:0xa9c6d2,transmission:.9,roughness:.18,thickness:.015});
 polys.forEach((poly,i)=>{const u=poly.reduce((a,p)=>a+p[0],0)/poly.length,v=poly.reduce((a,p)=>a+p[1],0)/poly.length;const center=source.clone().lerp(board.clone().addScaledVector(right,u).addScaledVector(Y,v),depths[i]+.009).sub(pivot);if(center.length()>.035){const brace=rod(V(),center,.009,acrylic);brace.castShadow=false;group.add(brace);}});
 // Dünne Lagerstange ist sichtbar; ihr Schatten wird nicht auf die Ziffer gelegt.
 stand(engine,pivot);group.quaternion.setFromAxisAngle(Y,rad(initial));
 engine.register(group,{rotatable,rotationStep:90,fixedPivot:true,solid:true});return group;
}
function screen(engine,center,width,height,yaw=0){const m=box(width,height,.045,M(0xf2f1e7,{roughness:.96}),center.x,center.y,center.z);m.rotation.y=yaw;m.castShadow=false;m.receiveShadow=true;engine.add(m);return m;}
// Der Lichtaustritt ist ein fester Gelenkpunkt. Oberarm und Schirm bewegen sich
// mit der Welt-Quaternion; der untere (teleskopische) Arm folgt dem Ellenbogen.
function lamp(engine,source,target,initialPitch,name,intensity,angle=48){
 const basePos=V(source.x,.8,source.z),metal=M(0x33424c,{metalness:.67,roughness:.35}),shade=M(0x2b6771,{metalness:.50,roughness:.38});
 const base=new THREE.Group();base.position.copy(basePos);base.add(cylinder(.20,.24,.09,metal,0,.045,0));engine.add(base);
 const head=new THREE.Group();head.name=name;head.position.copy(source);
 const shell=new THREE.Mesh(new THREE.CylinderGeometry(.063,.15,.21,32,1,true),shade);shade.side=THREE.DoubleSide;shell.rotation.x=Math.PI/2;shell.position.z=.116;head.add(shell,cylinder(.065,.065,.035,metal,0,0,.237));
 // Kappe entlang Z statt Y.
 head.children[1].rotation.x=Math.PI/2;
 const bulbMat=M(0xffe4b4,{emissive:0xffd294,emissiveIntensity:0});head.add(sphere(.048,bulbMat,V(0,0,.065)));
 const elbow=V(0,0,.38);head.add(rod(V(0,0,.22),elbow,.025,metal),sphere(.052,metal,elbow));noShadow(head);
 const arm=new THREE.Mesh(new THREE.CylinderGeometry(.027,.036,1,20),metal);arm.castShadow=false;engine.add(arm,{solid:false});
 const lower=basePos.clone().add(V(0,.095,0));const joint=sphere(.048,metal,lower);engine.add(joint,{solid:false});joint.castShadow=false;
 const light=new THREE.SpotLight(0xfff3d9,0,8,rad(angle),.12,2);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.camera.near=.05;light.shadow.camera.far=8;light.shadow.bias=-.00012;light.shadow.normalBias=.002;light.shadow.radius=1;head.add(light);light.position.set(0,0,0);light.target.position.set(0,0,-4);head.add(light.target);
 const correct=new THREE.Quaternion().setFromUnitVectors(FORWARD,target.clone().sub(source).normalize());head.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(X,rad(initialPitch)).multiply(correct));
 const swMat=M(0xa63228,{emissive:0x6b1715,emissiveIntensity:.5});const sw=box(.105,.07,.115,swMat,0,.105,.13);sw.name=name+' – Schalter';base.add(sw);
 let on=false;function toggle(){on=!on;light.intensity=on?intensity:0;bulbMat.emissiveIntensity=on?3:0;swMat.color.setHex(on?0x37b978:0xa63228);swMat.emissive.setHex(on?0x176638:0x6b1715);}
 engine.register(head,{interactive:true,rotatable:true,rotationStep:15,rotationKeys:['Q','E','R','F'],rotationLabel:'Lampenkopf',fixedPivot:true,onClick:toggle});
 engine.register(sw,{interactive:true,solid:false,onClick(){toggle();engine.select(head);}});
 function update(){head.updateWorldMatrix(true,true);const p=head.localToWorld(elbow.clone()),delta=p.clone().sub(lower);arm.position.copy(lower).lerp(p,.5);arm.scale.y=delta.length();arm.quaternion.setFromUnitVectors(Y,delta.normalize());}
 update();return {update,head,light};
}
function microscope(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);const m=M(0xd2d7cf),dark=M(0x303a40,{metalness:.5});g.add(box(.36,.09,.40,dark,0,.045,0),box(.11,.49,.13,m,0,.30,-.12),box(.30,.05,.25,dark,0,.23,.04));const tube=cylinder(.055,.075,.30,m,0,.48,.04);tube.rotation.x=-.35;g.add(tube,cylinder(.078,.078,.055,dark,0,.63,.095),cylinder(.035,.045,.12,dark,0,.31,.0));engine.add(g);}
function bottles(engine,x,y,z,n=4){const g=new THREE.Group();g.position.set(x,y,z);for(let i=0;i<n;i++){const col=[0x32b4c3,0x97d85d,0xe08b37,0xad77d3][i%4];const a=cylinder(.06,.072,.28,glassMaterial({color:col,transmission:.62,roughness:.18}),0,.16,i*.17);a.castShadow=false;g.add(a,cylinder(.041,.041,.055,M(col,{emissive:col,emissiveIntensity:.55}),0,.32,i*.17));}engine.add(g);}
function testTubes(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);const wood=M(0x93693e);g.add(box(.23,.06,.60,wood,0,.03,0),box(.23,.045,.60,wood,0,.24,0),box(.04,.24,.04,wood,-.09,.12,-.26),box(.04,.24,.04,wood,.09,.12,.26));for(let i=0;i<4;i++){const dz=(i-1.5)*.13,col=[0xd14b51,0x43b9da,0x63c969,0xffbe50][i];const tube=new THREE.Mesh(new THREE.CylinderGeometry(.043,.043,.37,24,1,true),glassMaterial({color:0xe1f0f5,transmission:.85,thickness:.025}));tube.position.set(0,.24,dz);tube.castShadow=false;g.add(tube);const liquid=cylinder(.034,.034,.18,M(col,{emissive:col,emissiveIntensity:.18}),0,.16,dz);g.add(liquid,sphere(.034,M(col),V(0,.07,dz)));}engine.add(g);}
function oscilloscope(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);const m=M(0x66736b);g.add(box(.48,.38,.34,m,0,.19,0),box(.04,.25,.31,M(0x17282a),.25,.22,0));const c=document.createElement('canvas');c.width=320;c.height=200;const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const face=new THREE.Mesh(new THREE.PlaneGeometry(.26,.20),new THREE.MeshBasicMaterial({map:tex}));face.rotation.y=Math.PI/2;face.position.set(.272,.23,0);g.add(face);engine.add(g);let phase=0;return dt=>{phase+=dt*5;ctx.fillStyle='#081e14';ctx.fillRect(0,0,320,200);ctx.strokeStyle='#204d32';ctx.lineWidth=1;for(let x=0;x<=320;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,200);ctx.stroke();}for(let y=0;y<=200;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(320,y);ctx.stroke();}ctx.strokeStyle='#74ff9b';ctx.lineWidth=3;ctx.beginPath();for(let x=0;x<320;x++){const y=100+53*Math.sin(x*.045+phase);x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();tex.needsUpdate=true;};}
function fan(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);g.rotation.y=-Math.PI/2;const metal=M(0x455762,{metalness:.6});g.add(cylinder(.20,.23,.08,metal,0,.04,0),rod(V(0,.08,0),V(0,.38,0),.04,metal));const hub=new THREE.Group();hub.position.set(0,.40,.035);g.add(hub);const rim=new THREE.Mesh(new THREE.TorusGeometry(.23,.018,10,40),metal);rim.position.set(0,.40,.04);g.add(rim);for(let i=0;i<5;i++){const blade=new THREE.Group();blade.rotation.z=i*Math.PI*2/5;blade.add(box(.075,.16,.025,M(0xa2b4b7),.03,.11,0));hub.add(blade);}hub.add(sphere(.06,metal,V()));let on=false;engine.register(g,{interactive:true,onClick(){on=!on;}});return dt=>{if(on)hub.rotation.z+=dt*17;};}
function poster(engine,position,yaw){const c=document.createElement('canvas');c.width=900;c.height=480;const ctx=c.getContext('2d');ctx.fillStyle='#e8e8dc';ctx.fillRect(0,0,900,480);ctx.fillStyle='#263942';ctx.font='bold 48px sans-serif';ctx.fillText('LICHT · SPEKTRUM',60,70);ctx.strokeStyle='#82959c';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(320,125);ctx.lineTo(215,365);ctx.lineTo(450,365);ctx.closePath();ctx.stroke();ctx.strokeStyle='#f7ffff';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(30,230);ctx.lineTo(274,230);ctx.stroke();['#cb3035','#ea842e','#e2c43d','#40b369','#3c86d9','#6859b7'].forEach((co,i)=>{ctx.strokeStyle=co;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(400,255);ctx.lineTo(855,190+i*34);ctx.stroke();});const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.33),new THREE.MeshBasicMaterial({map:t}));mesh.position.copy(position);mesh.rotation.y=yaw;engine.add(mesh,{solid:false});}
function terminal(engine,code){const g=new THREE.Group();g.name='Zahlen-Keypad';g.position.set(1.99,1.66,-8.16);const metal=M(0x23323d,{metalness:.5});g.add(box(.56,.75,.22,metal));const display=panel('PIN  • • • •',.45,.14,'#071b1c','#91f5cb');display.position.set(0,.24,.116);g.add(display);for(let i=0;i<12;i++){const x=(i%3-1)*.14,y=.07-Math.floor(i/3)*.127;g.add(box(.105,.09,.035,M(0x72838a),x,y,.126));const label=panel(['1','2','3','4','5','6','7','8','9','C','0','OK'][i],.09,.075,'#52656b','#ffffff');label.position.set(x,y,.146);g.add(label);}engine.register(g,{interactive:true,onClick(){engine.requestCode({title:'Zahlen-Keypad · Labor 1',numeric:true,length:4,source:g,check:value=>/^\d{4}$/.test(value)&&value===code});}});}
export function buildLevel(engine){
 const code=randomCode();const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity,top:engine.tableTop.material.color.clone()};engine.ambientLight.intensity=.52;engine.mainLight.intensity=35;engine.fillLight.intensity=12;engine.tableTop.material.color.setHex(0x252b30);
 engine.setCleanup(()=>{engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.fillLight.intensity=previous.fill;engine.tableTop.material.color.copy(previous.top);});
 // A: Haupttisch, zwei separate Skulpturen. Projektionsrichtung -Z.
 const aS=V(0,1.55,.68),aB=V(0,1.55,-.79),aR=V(1,0,0);screen(engine,aB,2.72,1.18);sign(engine,'A  ·  ZIFFER 1 + 2',V(0,2.27,-.76),2.1,.22);
 [-.72,.72].forEach((u,i)=>sculpture(engine,{source:aS,board:aB.clone().add(V(0,0,.024)),right:aR,polys:digitRects(code[i],u,0),centerU:u,t:.54,initial:i? -90:90,name:`Skulptur ${i+1}`}));
 const la=lamp(engine,aS,aB,-60,'Lampe A',55,43);sign(engine,'LAMPE A',V(0,.72,.86),.65,.12);
 // B: Diagonalstrahl an die linke Wand. So kippt die feste Raum-X-Achse den
 // Strahl tatsächlich nach oben, obwohl er auch eine X-Komponente besitzt.
 table(engine,-7.30,-2.05,1.80,4.90,true);const bS=V(-6.52,1.55,-.05),bB=V(-8.28,1.55,-2.55),bR=V(0,0,-1);screen(engine,bB,2.25,1.18,Math.PI/2);sign(engine,'B  ·  ZIFFER 3 + 4',V(-8.25,2.27,-2.55),2.1,.22,Math.PI/2);
 sculpture(engine,{source:bS,board:bB.clone().add(V(.024,0,0)),right:bR,polys:[...digitRects(code[2],-.48,0,.53,.86),...digitRects(code[3],.48,0,.53,.86)],t:.53,initial:90,name:'Verbogene Metallskulptur'});
 const lb=lamp(engine,bS,bB,-60,'Lampe B',150,25);sign(engine,'LAMPE B',V(-6.39,.72,-.05),.65,.12,Math.PI/2);microscope(engine,-7.02,-4.08);testTubes(engine,-7.80,-4.07);const trace=oscilloscope(engine,-7.87,-.45);
 // C: Warnsymbol als echter Schatten. Die Ringsegmente tragen zusätzlich
 // kleine Zahnrad-Zähne; keine Zahlen, kein Lösungsanteil.
 table(engine,7.30,-2.05,1.80,4.90,false,true);const cS=V(6.52,1.55,-.05),cB=V(8.28,1.55,-2.55),cR=V(0,0,1);screen(engine,cB,1.80,1.18,-Math.PI/2);sign(engine,'C  ·  MATERIALTEST',V(8.25,2.27,-2.55),1.8,.22,-Math.PI/2);
 const ring=[];for(let i=0;i<24;i++){const a=i*Math.PI/12;ring.push(rect(.40*Math.cos(a),.40*Math.sin(a),.12,.10,a+Math.PI/2));if(i%3===0)ring.push(rect(.42*Math.cos(a),.42*Math.sin(a),.09,.085,a+Math.PI/2));}ring.push(rect(0,0,1.0,.105,Math.PI/4));
 sculpture(engine,{source:cS,board:cB.clone().add(V(-.024,0,0)),right:cR,polys:ring,t:.53,initial:0,name:'Zahnrad-Warnskulptur',rotatable:false});const lc=lamp(engine,cS,cB,-60,'Lampe C',145,25);sign(engine,'LAMPE C',V(6.39,.72,-.05),.65,.12,-Math.PI/2);const spin=fan(engine,7.02,-4.06);
 const tools=new THREE.Group();tools.position.set(7.80,.8,-4.12);tools.add(box(.38,.24,.52,M(0x41586a),0,.12,0),box(.26,.05,.08,M(0x1e292f),0,.27,0));engine.add(tools);const lens=new THREE.Mesh(new THREE.SphereGeometry(.17,36,20),glassMaterial({color:0xbce4f3,transmission:.85}));lens.scale.set(1,.30,1);lens.position.set(7.83,.86,-.58);engine.add(lens);const lens2=new THREE.Mesh(new THREE.SphereGeometry(.13,28,16),glassMaterial({color:0xdbe6c7,transmission:.82}));lens2.scale.set(1,.25,1);lens2.position.set(7.83,.84,-.16);engine.add(lens2);
 // Wandregale ausserhalb der Laufwege; Dekoration ohne Codehinweise.
 for(const s of [-1,1]){const x=s*8.04;for(const y of [2.72,3.25]){engine.add(box(.52,.08,2.2,M(0x4a5557),x,y,2.1));bottles(engine,x,y+.04,1.55,4);}}
 poster(engine,V(-8.36,2.0,4.6),Math.PI/2);poster(engine,V(8.36,2.0,4.6),-Math.PI/2);sign(engine,'OPTIK  /  LICHT UND SCHATTEN',V(0,2.65,8.36),3.8,.40,Math.PI);terminal(engine,code);
 engine.setUpdate(dt=>{la.update();lb.update();lc.update();trace(dt);spin(dt);});
}
