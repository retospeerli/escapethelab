// Specular projected light for pedagogical ray room 3A. A mirror is a
// finite rectangular aperture, not an artificial point light. The first
// reflection is evaluated with a virtual source and a sampled visibility/depth map.
import {THREE,V} from './model-common.js?v=5.84';
const SIZE=32,COUNT=8,FAR=40,EPS=.005;
export function mirrorVirtualSource(source,center,normal){return source.clone().addScaledVector(normal,-2*source.clone().sub(center).dot(normal));}
export function intersectMirrorAperture(virtual,p,c,n,u,v,hx=.28,hy=.295){
 const d=p.clone().sub(virtual),den=d.dot(n);if(Math.abs(den)<1e-9)return null;
 const f=c.clone().sub(virtual).dot(n)/den;if(f<=0||f>=1)return null;
 const q=virtual.clone().addScaledVector(d,f),r=q.clone().sub(c);
 if(Math.abs(r.dot(u))>hx||Math.abs(r.dot(v))>hy)return null;return q;
}
export function createMirrorLighting(engine){
 const data=new Uint8Array(SIZE*SIZE*COUNT*4);
 const map=new THREE.DataTexture(data,SIZE*COUNT,SIZE,THREE.RGBAFormat,THREE.UnsignedByteType);map.minFilter=map.magFilter=THREE.NearestFilter;map.generateMipmaps=false;map.needsUpdate=true;
 const vecs=()=>Array.from({length:COUNT},()=>V()),active=new Float32Array(COUNT);
 const U={mirrorDepth:{value:map},mirrorVirtual:{value:vecs()},mirrorCenter:{value:vecs()},mirrorNormal:{value:vecs()},mirrorU:{value:vecs()},mirrorV:{value:vecs()},mirrorActive:{value:active}};
 const patched=new Map(),shadowFlags=new Map(),cast=new THREE.Raycaster(),pairs=[],border=[[],[]];let cursor=0,last='',topology='',remaining=0,boxes=[];
 const params=`
 varying vec3 vMirrorWorld;
 uniform sampler2D mirrorDepth;
 uniform vec3 mirrorVirtual[${COUNT}],mirrorCenter[${COUNT}],mirrorNormal[${COUNT}],mirrorU[${COUNT}],mirrorV[${COUNT}];
 uniform float mirrorActive[${COUNT}];
 vec3 reflectedModelLight(vec3 p,vec3 N){
   vec3 result=vec3(0.);
   for(int j=0;j<${COUNT};++j){
     if(mirrorActive[j]<.5)continue;
     vec3 d=p-mirrorVirtual[j], c=mirrorCenter[j], n=mirrorNormal[j];
     float den=dot(d,n);if(abs(den)<.00001)continue;
     float f=dot(c-mirrorVirtual[j],n)/den;if(f<=0.||f>=.9999)continue;
     vec3 hit=mirrorVirtual[j]+f*d,delta=hit-c;
     vec2 uv=vec2(dot(delta,mirrorU[j])/.56+.5,dot(delta,mirrorV[j])/.59+.5);
     if(any(lessThan(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))continue;
     vec2 texel=(floor(uv*${SIZE}.0)+.5)/${SIZE}.0;
     vec4 sampleDepth=texture2D(mirrorDepth,vec2((float(j)+texel.x)/${COUNT}.0,texel.y));
     if(sampleDepth.b<.5)continue;
     float limit=(sampleDepth.r*255.*256.+sampleDepth.g*255.)/65535.*${FAR}.0;
     float dist=length(p-hit);if(dist>limit+.045+.018*dist)continue;
     float face=max(0.,dot(N,normalize(hit-p)));
     // False-colour warm illumination: the lit area remains readable even
     // on a dark model body. Falloff follows reflected optical path length.
     float path=length(d);
     result+=vec3(1.,.87,.39)*face*2.9/(1.+.10*path*path);
   }
   return min(result,vec3(1.9,1.65,.95));
 }`;
 function patch(mat){
  if(!mat?.isMeshStandardMaterial||patched.has(mat))return;
  const old=mat.onBeforeCompile,cache=mat.customProgramCacheKey;
  mat.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer);Object.assign(shader.uniforms,U);
   shader.vertexShader='varying vec3 vMirrorWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vMirrorWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader=params+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight += reflectedModelLight(vMirrorWorld,inverseTransformDirection(normal,viewMatrix));\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey=function(){return cache.call(this)+'|aurora-reflected-light-1';};mat.needsUpdate=true;patched.set(mat,{old,cache});
 }
 function installMaterials(){engine.scene.traverseVisible(o=>{if(!o.isMesh||o.isInstancedMesh)return;for(let n=o;n;n=n.parent)if(n.userData.rayIgnore||n.userData.laserIgnore)return;for(const m of Array.isArray(o.material)?o.material:[o.material])patch(m);if(o.material?.isMeshStandardMaterial&&!shadowFlags.has(o)){shadowFlags.set(o,o.receiveShadow);o.receiveShadow=true;}});}
 const getHit=(p,d,max,colliders,ignore)=>{cast.set(p,d);cast.near=EPS;cast.far=max;const candidates=[];for(const [o,b] of boxes)if(o!==ignore&&(!b||cast.ray.intersectsBox(b)))candidates.push(o);return cast.intersectObjects(candidates,false).find(h=>h.face);};
 function sourceParams(m){const q=m.g.getWorldQuaternion(new THREE.Quaternion());return {p:m.g.localToWorld(m.origin.clone()),axis:m.axis?.clone().applyQuaternion(q),angle:m.angle,on:m.on()};}
 function inCone(s,d){return !s.axis||s.axis.dot(d)>=Math.cos(s.angle);}
 function compute(i,pair,colliders){
  const {face,source:s,sourceIndex}=pair,center=face.getWorldPosition(V()),q=face.getWorldQuaternion(new THREE.Quaternion()),n=V(0,0,1).applyQuaternion(q),u=V(1,0,0).applyQuaternion(q),v=V(0,1,0).applyQuaternion(q);
  active[i]=0;pair.borders=[];
  if(!s.on)return;
  if(Math.abs(s.p.clone().sub(center).dot(n))<.025)return;
  if(s.p.clone().sub(center).dot(n)<0)n.negate();
  const virtual=mirrorVirtualSource(s.p,center,n);
  U.mirrorVirtual.value[i].copy(virtual);U.mirrorCenter.value[i].copy(center);U.mirrorNormal.value[i].copy(n);U.mirrorU.value[i].copy(u);U.mirrorV.value[i].copy(v);
  const incident=(point)=>{const d=point.clone().sub(s.p),len=d.length();d.divideScalar(len);if(!inCone(s,d)||getHit(s.p.clone().addScaledVector(d,.01),d,Math.max(.001,len-.018),colliders,face))return null;return d;};
  // Fill the shadowed, reflected aperture with actual depth samples.
  let valid=0;
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
   const p=center.clone().addScaledVector(u,((x+.5)/SIZE-.5)*.56).addScaledVector(v,((y+.5)/SIZE-.5)*.59),d=incident(p),k=(y*SIZE*COUNT+i*SIZE+x)*4;
   if(!d){data[k]=data[k+1]=data[k+2]=0;data[k+3]=255;continue;}
   const r=d.reflect(n).normalize(),h=getHit(p.clone().addScaledVector(r,EPS*2),r,FAR,colliders,face),distance=h?h.distance+EPS*2:FAR,depth=Math.round(Math.min(1,distance/FAR)*65535);
   data[k]=depth>>8;data[k+1]=depth&255;data[k+2]=data[k+3]=255;valid++;
  }
  if(valid){active[i]=1;for(const x of [-.277,0,.277])for(const y of [-.292,0,.292]){if(x===0&&y===0)continue;
   const p=center.clone().addScaledVector(u,x).addScaledVector(v,y),d=incident(p);if(d)pair.borders.push({origin:s.p.clone().addScaledVector(d,.012),direction:d});
  }}
  map.needsUpdate=true;
 }
 function update(colliders,models){
  installMaterials();const mirrors=colliders.filter(o=>o.userData.rayMirror),sources=models.map(sourceParams);
  const sig=mirrors.map(o=>o.uuid+o.matrixWorld.elements.map(x=>Math.round(x*500)).join(',')).join('|')+';'+sources.map(s=>s.on).join(',')+';'+colliders.filter(o=>!o.userData.rayIgnore).map(o=>o.uuid+o.matrixWorld.elements.map(x=>Math.round(x*500)).join(',')).join('|');
  const topo=mirrors.map(o=>o.uuid).join('|')+';'+sources.length;
  if(topo!==topology){topology=topo;cursor=0;pairs.length=0;for(let j=0;j<sources.length;j++)for(const face of mirrors){if(pairs.length<COUNT)pairs.push({face,source:sources[j],sourceIndex:j,borders:[]});}active.fill(0);remaining=pairs.length;map.needsUpdate=true;}
  if(sig!==last){last=sig;remaining=pairs.length;}
  for(let i=0;i<pairs.length;i++){const pair=pairs[i];pair.source=sources[pair.sourceIndex];if(!pair.source.on){active[i]=0;pair.borders=[];}}
  // Round-robin refresh even while a prop moves. Keep the other valid maps
  // until replaced; direct shadows always update in the real renderer.
  if(remaining&&pairs.length){
   boxes=colliders.filter(o=>!o.isInstancedMesh).map(o=>{const geo=o.geometry;if(!geo)return [o,null];if(!geo.boundingBox)geo.computeBoundingBox();return [o,geo.boundingBox?.clone().applyMatrix4(o.matrixWorld)];});
   for(let j=0;j<2&&remaining;j++,remaining--){compute(cursor,pairs[cursor],colliders);cursor=(cursor+1)%pairs.length;}
  }
  border[0]=pairs.filter(p=>p.sourceIndex===0).flatMap(p=>p.borders);border[1]=pairs.filter(p=>p.sourceIndex===1).flatMap(p=>p.borders);
 }
 return {update,boundaryRays:i=>border[i]||[],dispose(){for(const [m,p] of patched){m.onBeforeCompile=p.old;m.customProgramCacheKey=p.cache;m.needsUpdate=true;}for(const [o,value] of shadowFlags)o.receiveShadow=value;map.dispose();}};
}
