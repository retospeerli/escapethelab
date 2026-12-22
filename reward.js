// Freiwillige Belohnung nach Labor 7. Kein weiterer Code und keine neue Pflichtaufgabe.
import {THREE} from './engine.js?v=5.52';
export function launchReward(host,{onBack=()=>{}}={}){
 host.replaceChildren();
 const wrap=document.createElement('div');Object.assign(wrap.style,{width:'min(920px,94vw)',margin:'auto',textAlign:'center',color:'#eefcff'});
 const title=document.createElement('h2');title.textContent='Aurora · Photonen-Fang';
 const status=document.createElement('p');status.style.fontVariantNumeric='tabular-nums';status.textContent='Fange die Lichtteilchen mit deinem Lichtfänger!';
 const area=document.createElement('div');Object.assign(area.style,{height:'min(54vh,440px)',width:'100%',position:'relative',border:'1px solid #4a7c86',borderRadius:'14px',overflow:'hidden',background:'#06131d',touchAction:'none'});
 const help=document.createElement('p');help.textContent='← / → oder A / D · Du kannst den Lichtfänger auch mit Maus oder Finger bewegen.';
 const controls=document.createElement('div');controls.className='actions';const replay=document.createElement('button');replay.textContent='Neue Runde';const back=document.createElement('button');back.className='secondary';back.textContent='Zum Abschluss';controls.append(replay,back);wrap.append(title,status,area,help,controls);host.append(wrap);
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{status.textContent='Die 3D-Belohnung benötigt WebGL.';replay.disabled=true;back.onclick=onBack;return ()=>host.replaceChildren();}
 renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));area.append(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x06131d);scene.fog=new THREE.FogExp2(0x071b27,.035);
 const camera=new THREE.PerspectiveCamera(44,1,.1,100);camera.position.set(0,9.2,12.7);camera.lookAt(0,.2,-2.4);
 const sun=new THREE.DirectionalLight(0xc7eeff,2);sun.position.set(2,7,5);scene.add(sun,new THREE.HemisphereLight(0x90deff,0x2a2247,1.6));
 const grid=new THREE.GridHelper(24,24,0x317f85,0x173f51);grid.position.set(0,-.025,-3);scene.add(grid);
 const base=new THREE.Mesh(new THREE.BoxGeometry(11,.15,14),new THREE.MeshStandardMaterial({color:0x132d3a,metalness:.3,roughness:.72}));base.position.set(0,-.14,-2.5);scene.add(base);
 const paddle=new THREE.Group(),paddleMat=new THREE.MeshStandardMaterial({color:0x67ffca,emissive:0x16d8a8,emissiveIntensity:1.3,metalness:.45,roughness:.25});
 paddle.add(new THREE.Mesh(new THREE.BoxGeometry(1.55,.32,.78),paddleMat));const ring=new THREE.Mesh(new THREE.TorusGeometry(.57,.055,10,36),new THREE.MeshBasicMaterial({color:0xcaffed}));ring.rotation.x=-Math.PI/2;ring.position.y=.19;paddle.add(ring);paddle.position.set(0,.22,3.5);scene.add(paddle);
 const colors=[0xff669a,0x55e8ff,0x8eff9b,0xffd16a,0xc393ff];
 const sphere=new THREE.SphereGeometry(.25,18,12),haloGeo=new THREE.SphereGeometry(.39,14,10),materials=colors.map(color=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.4,roughness:.28}));
 const haloMats=colors.map(color=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending}));
 const sparkGeo=new THREE.SphereGeometry(.055,8,6),sparks=[],particles=[];
 const stars=new Float32Array(360*3);for(let i=0;i<stars.length;i+=3){stars[i]=(Math.random()-.5)*65;stars[i+1]=Math.random()*24+2;stars[i+2]=-Math.random()*47;}
 const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(stars,3));scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0x91d8fe,size:.065,transparent:true,opacity:.8})));
 const keys=new Set();let raf=0,last=performance.now(),elapsed=0,next=.35,score=0,target=0,over=false,disposed=false;
 function resize(){const w=area.clientWidth,h=area.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const ro=new ResizeObserver(resize);ro.observe(area);resize();
 function spawn(){const k=Math.floor(Math.random()*colors.length),g=new THREE.Group();g.add(new THREE.Mesh(sphere,materials[k]),new THREE.Mesh(haloGeo,haloMats[k]));g.position.set((Math.random()-.5)*9.1,.38,-9.2);scene.add(g);particles.push({g,k,speed:4.3+elapsed*.07+Math.random()*.8});}
 function burst(p,k){for(let i=0;i<10;i++){const m=new THREE.Mesh(sparkGeo,haloMats[k]);m.position.copy(p);scene.add(m);sparks.push({m,v:new THREE.Vector3((Math.random()-.5)*4,Math.random()*3,(Math.random()-.5)*4),age:0});}}
 function reset(){particles.splice(0).forEach(p=>scene.remove(p.g));sparks.splice(0).forEach(s=>scene.remove(s.m));elapsed=0;next=.35;score=0;target=0;over=false;last=performance.now();keys.clear();}
 function frame(now){if(disposed)return;const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!over){elapsed+=dt;if(elapsed>=30){elapsed=30;over=true;particles.splice(0).forEach(p=>scene.remove(p.g));}
   if(!over&&elapsed>=next){spawn();next=elapsed+Math.max(.28,.66-elapsed*.009);}
   let d=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0);target=Math.max(-4.6,Math.min(4.6,target+d*8*dt));paddle.position.x+=(target-paddle.position.x)*Math.min(1,dt*15);
   if(!over)for(let i=particles.length-1;i>=0;i--){const p=particles[i],old=p.g.position.z;p.g.position.z+=p.speed*dt;if(old<3.8&&p.g.position.z>=3.2&&Math.abs(p.g.position.x-paddle.position.x)<1.05){score++;burst(p.g.position,p.k);scene.remove(p.g);particles.splice(i,1);}else if(p.g.position.z>5.1){scene.remove(p.g);particles.splice(i,1);}}
  }
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.age+=dt;s.m.position.addScaledVector(s.v,dt);s.v.y-=dt*4;s.m.scale.setScalar(Math.max(.01,1-s.age/.65));if(s.age>.65){scene.remove(s.m);sparks.splice(i,1);}}
  status.textContent=over?'Geschafft! '+score+' Photonen gefangen.':'Photonen: '+score+'  ·  Zeit: '+Math.ceil(30-elapsed)+' s';renderer.render(scene,camera);raf=requestAnimationFrame(frame);
 }
 const move=e=>{const b=area.getBoundingClientRect();target=Math.max(-4.6,Math.min(4.6,((e.clientX-b.left)/b.width-.5)*10.6));};
 const down=e=>{if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){keys.add(e.code);e.preventDefault();}};
 const up=e=>keys.delete(e.code);const blur=()=>keys.clear();
 area.addEventListener('pointermove',move);area.addEventListener('pointerdown',move);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
 replay.onclick=reset;back.onclick=()=>{dispose();onBack();};
 function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);ro.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);const geo=new Set(),mat=new Set();scene.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)mat.add(o.material);});[sphere,haloGeo,sparkGeo,starGeo].forEach(g=>geo.add(g));[...materials,...haloMats].forEach(m=>mat.add(m));geo.forEach(g=>g.dispose());mat.forEach(m=>m.dispose());renderer.dispose();host.replaceChildren();}
 raf=requestAnimationFrame(frame);return dispose;
}
