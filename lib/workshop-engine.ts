import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { modules, sceneMarkers, getModule, type ModuleId, type ZoneId } from './modules';
import { findPath, entrance, type Point } from './navigation';
import { cloneMeshMaterials } from './model-materials';
import { frameWorkshop } from './camera-framing';
export type JourneyState = 'idle' | 'walking' | 'arrived';
export interface WorkshopAPI { select:(id:ModuleId)=>void; reset:()=>void; zoom:(factor:number)=>void; cancel:()=>void; dispose:()=>void }
export interface Callbacks {
  onReady:()=>void; onError:(message:string)=>void;
  onJourney:(state:JourneyState,id:ModuleId|null)=>void;
  onProgress:(percent:number)=>void;
  labels:Map<ZoneId,HTMLElement>;
}
export function createWorkshop(host:HTMLElement,cb:Callbacks):WorkshopAPI {
  let disposed=false,ready=false,selected:ModuleId|null=null,hovered:ModuleId|null=null;
  let journey:JourneyState='idle',path:Point[]=[],walkTime=0,frame=0;
  const scene=new THREE.Scene();
  const modelBounds=new THREE.Box3(new THREE.Vector3(-11,-.65,-8.55),new THREE.Vector3(11,6,15.55));
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.domElement.setAttribute('aria-label','三维电机研发车间。可拖拽旋转，滚轮缩放，或使用下方模块按钮选择目的地。');
  renderer.domElement.setAttribute('role','img');host.insertBefore(renderer.domElement,host.firstChild);
  const camera=new THREE.OrthographicCamera(-20,20,13,-13,.1,160);
  const homePosition=new THREE.Vector3(25,27,35.5),homeTarget=new THREE.Vector3(0,1.5,3.5);
  camera.position.copy(homePosition);camera.lookAt(homeTarget);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.target.copy(homeTarget);controls.enableDamping=true;controls.dampingFactor=.07;
  controls.enablePan=false;controls.minZoom=.75;controls.maxZoom=2.5;
  controls.minPolarAngle=.45;controls.maxPolarAngle=1.15;
  controls.minAzimuthAngle=.05;controls.maxAzimuthAngle=1.5;
  controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.ROTATE};
  const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();
  const env=pmrem.fromScene(room,.06);scene.environment=env.texture;scene.environmentIntensity=.42;room.dispose();pmrem.dispose();
  const hemi=new THREE.HemisphereLight('#e9f6ff','#9ea7a3',1.8);scene.add(hemi);
  const sun=new THREE.DirectionalLight('#fff1dc',3.4);sun.position.set(-8,20,12);sun.castShadow=true;
  sun.target.position.set(0,0,3.5);scene.add(sun.target);
  sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:65});
  sun.shadow.bias=-.0002;sun.shadow.normalBias=.025;sun.shadow.radius=3;scene.add(sun);
  const fill=new THREE.DirectionalLight('#dceeff',1.4);fill.position.set(12,10,-8);scene.add(fill);
  const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({color:'#47716c',opacity:.13}));
  backdrop.rotation.x=-Math.PI/2;backdrop.position.y=-.64;backdrop.receiveShadow=true;scene.add(backdrop);
  const pointer=new THREE.Vector2(),raycaster=new THREE.Raycaster();let workshop:THREE.Group,engineer:THREE.Object3D|undefined;
  const character=new THREE.Group();character.position.set(entrance[0],.065,entrance[1]);scene.add(character);
  const limbs:Record<string,THREE.Object3D>={};
  const pickableGeometry:THREE.Object3D[]=[];const materials=new Map<ModuleId,THREE.MeshStandardMaterial[]>();
  const shadowDisk=new THREE.Mesh(new THREE.CircleGeometry(.42,40),new THREE.MeshBasicMaterial({color:'#284947',transparent:true,opacity:.12,depthWrite:false}));
  shadowDisk.rotation.x=-Math.PI/2;shadowDisk.position.y=.018;character.add(shadowDisk);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.42,.49,64),new THREE.MeshBasicMaterial({color:'#f2a23b',side:THREE.DoubleSide,transparent:true,opacity:.92,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.08;ring.visible=false;scene.add(ring);
  const route=new THREE.Group();scene.add(route);
  const routeMaterial=new THREE.MeshBasicMaterial({color:'#e59128',transparent:true,opacity:.74,depthWrite:false});
  const dotGeometry=new THREE.CircleGeometry(.045,8);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setJourney=(s:JourneyState,id:ModuleId|null)=>{journey=s;cb.onJourney(s,id);};
  const styleModules=()=>{
    materials.forEach((list,id)=>list.forEach(m=>{m.emissive.set(id===selected?'#ad6417':id===hovered?'#6e8c81':'#000000');m.emissiveIntensity=id===selected?.12:id===hovered?.1:0;}));
  };
  const resetRoute=()=>{route.clear();};
  const drawRoute=()=>{
    resetRoute();let prev:Point=[character.position.x,character.position.z];
    for(const p of path){const n=Math.ceil(Math.hypot(p[0]-prev[0],p[1]-prev[1])/.28);
      for(let i=0;i<n;i++){const dot=new THREE.Mesh(dotGeometry,routeMaterial);dot.rotation.x=-Math.PI/2;dot.position.set(prev[0]+(p[0]-prev[0])*i/n,.075,prev[1]+(p[1]-prev[1])*i/n);route.add(dot);}prev=p;
    }
  };
  const arrive=()=>{path=[];resetRoute();setJourney('arrived',selected);};
  const select=(id:ModuleId)=>{
    if(!ready||disposed)return;const m=modules.find(m=>m.id===id);if(!m)return;
    const start:Point=[character.position.x,character.position.z];const next=findPath(start,m.arrival);
    if(!next.length){cb.onError('暂时无法到达，请重新选择一个模块。');return;}
    selected=id;styleModules();path=next;traveled=0;totalDistance=0;let previous=start;for(const point of path){totalDistance+=Math.hypot(point[0]-previous[0],point[1]-previous[1]);previous=point;}ring.position.set(m.arrival[0],.08,m.arrival[1]);ring.visible=true;
    drawRoute();setJourney('walking',id);
  };
  const cancel=()=>{path=[];selected=null;ring.visible=false;resetRoute();styleModules();setJourney('idle',null);};
  const manager=new THREE.LoadingManager();const loader=new GLTFLoader(manager);
  Promise.all([
    loader.loadAsync('/models/workshop.glb',e=>{if(e.total)cb.onProgress(Math.round(e.loaded/e.total*85));}),
    loader.loadAsync('/models/engineer.glb'),
  ]).then(([building,person])=>{
    if(disposed){disposeObject(building.scene);disposeObject(person.scene);return;}
    workshop=building.scene;workshop.traverse(o=>{
      if(!(o instanceof THREE.Mesh))return;o.castShadow=true;o.receiveShadow=true;pickableGeometry.push(o);
      const id=o.userData.module as ModuleId;
      if(modules.some(m=>m.id===id)){
        for(const mat of cloneMeshMaterials(o)){if(mat instanceof THREE.MeshStandardMaterial){if(!materials.has(id))materials.set(id,[]);materials.get(id)!.push(mat);}}
      }
    });scene.add(workshop);modelBounds.setFromObject(workshop,true);fitFrame();
    engineer=person.scene;engineer.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}if(/^(Left|Right)(Arm|Leg)$/.test(o.name))limbs[o.name]=o;});
    character.add(engineer);ready=true;cb.onProgress(100);cb.onReady();
  }).catch(()=>{if(!disposed)cb.onError('场景加载失败。请刷新重试，或直接进入下方模块。');});
  function pick(e:PointerEvent):ModuleId|null {
    const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(pickableGeometry,false)[0];return hit?getModule(hit.object.userData.module)?.id??null:null;
  }
  let down={x:0,y:0,time:0},dragging=false;
  const onDown=(e:PointerEvent)=>{down={x:e.clientX,y:e.clientY,time:performance.now()};dragging=false;};
  const onMove=(e:PointerEvent)=>{
    if(e.buttons&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)dragging=true;
    if(!e.buttons){hovered=pick(e);renderer.domElement.style.cursor=hovered?'pointer':'grab';styleModules();}
  };
  const onUp=(e:PointerEvent)=>{if(!dragging&&performance.now()-down.time<650){const id=pick(e);if(id)select(id);}dragging=false;};
  renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerup',onUp);
  const onContext=(e:Event)=>e.preventDefault();renderer.domElement.addEventListener('contextmenu',onContext);
  const onLost=(e:Event)=>{e.preventDefault();cb.onError('3D 显示暂时中断，请刷新恢复。下方入口仍可直接使用。');};renderer.domElement.addEventListener('webglcontextlost',onLost);
  let width=1,height=1;
  const fitFrame=()=>{
    const rect=host.getBoundingClientRect();
    const heading=host.parentElement?.querySelector('.scene-heading')?.getBoundingClientRect();
    const status=host.parentElement?.querySelector('.journey-status')?.getBoundingClientRect();
    const toolbar=host.parentElement?.querySelector('.scene-tools')?.getBoundingClientRect();
    // In a short, wide window the scene fits beside the heading, instead of
    // sacrificing most of its height to space beneath a heading on the left.
    const besideHeading=width>=850&&width/height>2;
    frameWorkshop(camera,modelBounds,width,height,{
      top:besideHeading?18:Math.min(height*.35,Math.max(18,(heading?.bottom??rect.top)-rect.top+14)),
      bottom:besideHeading?48:Math.min(height*.25,Math.max(18,rect.bottom-(status?.top??rect.bottom)+12)),
      left:besideHeading?Math.min(width*.35,Math.max(18,(heading?.right??rect.left)-rect.left+20)):18,
      right:Math.min(width*.15,Math.max(18,rect.right-(toolbar?.left??rect.right)+12)),
    });
  };
  const resize=()=>{width=Math.max(host.clientWidth,1);height=Math.max(host.clientHeight,1);fitFrame();renderer.setSize(width,height);};
  controls.addEventListener('change',fitFrame);
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const clock=new THREE.Clock();const q=new THREE.Quaternion();const up=new THREE.Vector3(0,1,0);const project=new THREE.Vector3();
  let progressClock=0,totalDistance=0,traveled=0;
  const tick=()=>{
    if(disposed)return;frame=requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.05);
    if(document.hidden)return;walkTime+=dt;controls.update();
    if(journey==='walking'&&path.length){
      const dest=path[0],dx=dest[0]-character.position.x,dz=dest[1]-character.position.z,distance=Math.hypot(dx,dz),step=Math.min(dt*3.4,distance);
      if(distance>.0001){character.position.x+=dx/distance*step;character.position.z+=dz/distance*step;traveled+=step;q.setFromAxisAngle(up,Math.atan2(dx,dz));character.quaternion.slerp(q,1-Math.exp(-dt*14));}
      if(distance<.06){character.position.x=dest[0];character.position.z=dest[1];path.shift();if(!path.length){arrive();cb.onProgress(100);}}
      progressClock+=dt;if(progressClock>.1){progressClock=0;cb.onProgress(Math.min(99,Math.round(traveled/Math.max(totalDistance,.01)*100)));}
    }else if(journey==='arrived'&&selected){
      const m=modules.find(m=>m.id===selected)!;q.setFromAxisAngle(up,Math.atan2(m.position[0]-character.position.x,m.position[1]-character.position.z));character.quaternion.slerp(q,1-Math.exp(-dt*7));
    }
    const swing=journey==='walking'&&!reduced?Math.sin(walkTime*11)*.52:0;
    for(const [name,limb] of Object.entries(limbs)){
      // Blender local X survives the Z-up -> Y-up glTF conversion for these pivots.
      const sign=name==='LeftLeg'||name==='RightArm'?1:-1;limb.rotation.x=THREE.MathUtils.damp(limb.rotation.x,swing*sign,16,dt);
    }
    if(engineer)engineer.position.y=journey==='walking'&&!reduced?Math.abs(Math.sin(walkTime*11))*.045:Math.sin(walkTime*1.7)*.006;
    ring.scale.setScalar(reduced?1:1+Math.sin(walkTime*3)*.07);
    for(const m of sceneMarkers){const el=cb.labels.get(m.id);if(!el)continue;project.set(...m.label).project(camera);el.style.transform=`translate(-50%, -100%) translate(${(project.x*.5+.5)*width}px,${(-project.y*.5+.5)*height}px)`;
      el.style.opacity=ready&&Math.abs(project.x)<.95&&Math.abs(project.y)<.94?'1':'0';el.style.pointerEvents=ready&&m.status==='open'?'auto':'none';}
    renderer.render(scene,camera);
  };tick();
  return {select,cancel,reset:()=>{camera.position.copy(homePosition);controls.target.copy(homeTarget);camera.zoom=1;controls.update();fitFrame();},
    zoom:factor=>{camera.zoom=THREE.MathUtils.clamp(camera.zoom*factor,.75,2.5);camera.updateProjectionMatrix();},
    dispose:()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.removeEventListener('change',fitFrame);controls.dispose();renderer.domElement.removeEventListener('pointerdown',onDown);renderer.domElement.removeEventListener('pointermove',onMove);renderer.domElement.removeEventListener('pointerup',onUp);renderer.domElement.removeEventListener('contextmenu',onContext);renderer.domElement.removeEventListener('webglcontextlost',onLost);disposeObject(scene);dotGeometry.dispose();routeMaterial.dispose();env.dispose();renderer.dispose();renderer.domElement.remove();}
  };
}
function disposeObject(root:THREE.Object3D){
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
  root.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
