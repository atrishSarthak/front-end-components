// @ts-nocheck
// Retained from the envelope-open experiment; only its width now follows dimensions.ts.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ASSETS } from "../assets";
import { ENVELOPE } from "../dimensions";
import { createRibbonContact } from "./ribbonContact";
import { createRibbonStrips } from "./ribbonGeometry";

// Photographed crepe-satin normals and roughness: Poly Haven / colormass, CC0.
function loadSilk(renderer, invalidate) {
  const loader = new THREE.TextureLoader();
  const configure = texture => {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return texture;
  };
  const normal = configure(loader.load(ASSETS.silkNormal, invalidate));
  const rough = configure(loader.load(ASSETS.silkRoughness, invalidate));
  const color = configure(loader.load(ASSETS.silkColor, invalidate));
  color.colorSpace=THREE.SRGBColorSpace;
  // Keep the photographed weave fine but resolvable across the narrow tape.
  // Mipmaps and anisotropic filtering soften it naturally at smaller sizes.
  normal.repeat.set(.35,.35); rough.repeat.copy(normal.repeat);color.repeat.copy(normal.repeat);
  return {normal,rough,color,dispose(){normal.dispose();rough.dispose();color.dispose();}};
}

function createRibbonOverlay(section) {
  const stage=section.querySelector('.li-stage');
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.setClearColor(0,0);
  const canvas=renderer.domElement;canvas.className='li-ribbon-canvas';canvas.setAttribute('aria-hidden','true');stage.append(canvas);
  const scene=new THREE.Scene(),rig=new THREE.Group();scene.add(rig);
  const camera=new THREE.OrthographicCamera(-8,8,4.5,-4.5,.1,80);camera.position.set(0,0,24);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room,.04);
  scene.environment = environment.texture; scene.environmentIntensity=.38;
  scene.environmentRotation.set(.1,.85,-.52);
  room.dispose();pmrem.dispose();
  const key=new THREE.DirectionalLight(0xfff5e9,1.36);key.position.set(-4.5,6,4.2);scene.add(key);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4.5,right:4.5,top:3,bottom:-3,near:.1,far:24});
  key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00001;key.shadow.normalBias=.0015;key.shadow.radius=2;
  const fill=new THREE.DirectionalLight(0xf4f6ff,.17);fill.position.set(4,-2,6);scene.add(fill);
  let lastState,disposed=false;
  const silk=loadSilk(renderer,()=>{if(lastState&&!disposed)update(lastState);});
  const material=new THREE.MeshPhysicalMaterial({
    color:0x7c1828,map:silk.color,normalMap:silk.normal,normalScale:new THREE.Vector2(.32,.32),
    roughnessMap:silk.rough,roughness:.35,metalness:0,
    sheen:.48,sheenColor:new THREE.Color(0xc75b69),sheenRoughness:.46,
    anisotropy:.88,anisotropyRotation:Math.PI/2,specularIntensity:.66,
    side:THREE.DoubleSide,
  });
  // Recolour the CC0 satin to the gift's burgundy (its velvet ribbon and bow) without retaining its yellow tint.
  // Roughness has a floor so folds catch long soft highlights rather than
  // producing the polished-metal appearance of a low-roughness map alone.
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 silkUV;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsilkUV=uv;');
    shader.fragmentShader='varying vec2 silkUV;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`\n#ifdef USE_MAP\nvec4 sampledDiffuseColor=texture2D(map,vMapUv);\nfloat fibreLuminance=dot(sampledDiffuseColor.rgb,vec3(.2126,.7152,.0722));\ndiffuseColor.rgb*=clamp(.91+fibreLuminance*.18+(fibreLuminance-.36)*.60,.90,1.06);\n#endif\n`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`\nfloat roughnessFactor=roughness;\n#ifdef USE_ROUGHNESSMAP\nroughnessFactor=.34+.14*texture2D(roughnessMap,vRoughnessMapUv).g;\n#endif\n`);
  };
  const ribbon=createRibbonStrips(material);rig.add(ribbon.group);
  const occluder=new THREE.Mesh(new THREE.PlaneGeometry(ENVELOPE.width/100,4.4),new THREE.MeshBasicMaterial({colorWrite:false}));
  occluder.renderOrder=-1;rig.add(occluder);
  const contact=createRibbonContact(renderer,scene,rig,occluder);
  let width=0,height=0,lastProgress=-1;
  function update(state){
    if(disposed)return;lastState=state;
    const {width:w,height:h,scale,angle,y,progress}=state;
    const visible=progress<1;canvas.style.visibility=visible?'visible':'hidden';
    if(!visible)return;
    if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);camera.left=-w/200;camera.right=w/200;camera.top=h/200;camera.bottom=-h/200;camera.updateProjectionMatrix();}
    ribbon.update(progress,Math.max(16,w/(100*scale)+4));
    if(progress!==lastProgress){
      rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.scale.setScalar(1);
      contact.update();lastProgress=progress;
    }
    rig.position.set(0,(-height*.06-y)/100,0);rig.rotation.z=-angle*Math.PI/180;rig.scale.setScalar(scale);
    renderer.render(scene,camera);section.dataset.ribbon='ready';
  }
  function dispose(){if(disposed)return;disposed=true;ribbon.dispose();silk.dispose();material.dispose();contact.dispose();occluder.geometry.dispose();occluder.material.dispose();environment.dispose();key.shadow.dispose();renderer.dispose();canvas.remove();}
  function onLoss(event){event.preventDefault();dispose();section.dataset.ribbon='unavailable';}
  canvas.addEventListener('webglcontextlost',onLoss);
  return {update,dispose(){canvas.removeEventListener('webglcontextlost',onLoss);dispose();}};
}

export { createRibbonOverlay };
