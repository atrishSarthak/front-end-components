// @ts-nocheck
// Retained from the envelope-open experiment; its width follows dimensions.ts, its resolution is lower.
import * as THREE from "three";
import { ENVELOPE } from "../dimensions";

// Two projections preserve both the close contact and the shadow of raised silk.
// The receiver remains exactly aligned with the paper, independent of its tilt.
function createRibbonContact(renderer,scene,rig,occluder){
  // 1024 rather than the experiment's 1536 (a third of the fill cost on a laptop), with the
  // blur scaled to match, so the shadows keep the same softness.
  const resolution=1024,softnessScale=resolution/1536;
  const contact=new THREE.WebGLRenderTarget(resolution,resolution);
  const cast=new THREE.WebGLRenderTarget(resolution,resolution);
  const intermediate=new THREE.WebGLRenderTarget(resolution,resolution,{depthBuffer:false});
  for(const target of [contact,cast,intermediate])target.texture.generateMipmaps=false;
  const camera=new THREE.Camera();
  const projection=new THREE.ShaderMaterial({
    uniforms:{castPass:{value:0}},
    vertexShader:`
      uniform float castPass;varying float height;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);height=p.z;
        vec2 direction=mix(vec2(.12,-.16),vec2(.90,-1.20),castPass);
        vec2 xy=p.xy+direction*max(0.,p.z);
        gl_Position=vec4(xy/vec2(${(ENVELOPE.width/200).toFixed(3)},2.2),clamp(p.z/4.,-.999,.999),1.);
      }`,
    fragmentShader:`
      uniform float castPass;varying float height;
      void main(){
        if(height<.001)discard;
        float closeShadow=.43*exp(-height*11.);
        float raisedShadow=.36*exp(-height*.90)*smoothstep(.005,.055,height);
        gl_FragColor=vec4(.20,.15,.10,mix(closeShadow,raisedShadow,castPass));
      }`,
    side:THREE.DoubleSide,
  });
  const blurScene=new THREE.Scene();
  const blur=new THREE.ShaderMaterial({
    uniforms:{source:{value:contact.texture},direction:{value:new THREE.Vector2(1/resolution,0)}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D source;uniform vec2 direction;varying vec2 vUv;void main(){vec4 c=texture2D(source,vUv)*.227027;c+=texture2D(source,vUv+direction*1.384615)*.316216;c+=texture2D(source,vUv-direction*1.384615)*.316216;c+=texture2D(source,vUv+direction*3.230769)*.070270;c+=texture2D(source,vUv-direction*3.230769)*.070270;gl_FragColor=c;}`,
    depthTest:false,depthWrite:false,
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blur);blurScene.add(quad);
  const layers=[cast,contact].map((target,index)=>{
    const material=new THREE.MeshBasicMaterial({map:target.texture,transparent:true,depthWrite:false,toneMapped:false});
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(ENVELOPE.width/100,4.4),material);
    plane.position.z=.001+index*.0002;plane.renderOrder=index;rig.add(plane);
    return plane;
  });
  function project(target,castPass,softness){
    projection.uniforms.castPass.value=castPass;
    scene.overrideMaterial=projection;
    renderer.setRenderTarget(target);renderer.render(scene,camera);
    scene.overrideMaterial=null;
    blur.uniforms.source.value=target.texture;
    blur.uniforms.direction.value.set(softness/resolution,0);
    renderer.setRenderTarget(intermediate);renderer.render(blurScene,camera);
    blur.uniforms.source.value=intermediate.texture;
    blur.uniforms.direction.value.set(0,softness/resolution);
    renderer.setRenderTarget(target);renderer.render(blurScene,camera);
  }
  return {
    update(){
      const previousTarget=renderer.getRenderTarget();
      const previousMaterial=scene.overrideMaterial;
      for(const plane of layers)plane.visible=false;
      occluder.visible=false;
      try{project(contact,0,1.5*softnessScale);project(cast,1,5.5*softnessScale);}
      finally{
        scene.overrideMaterial=previousMaterial;
        for(const plane of layers)plane.visible=true;
        occluder.visible=true;renderer.setRenderTarget(previousTarget);
      }
    },
    dispose(){
      contact.dispose();cast.dispose();intermediate.dispose();projection.dispose();blur.dispose();quad.geometry.dispose();
      for(const plane of layers){plane.geometry.dispose();plane.material.dispose();rig.remove(plane);}
    }
  };
}

export { createRibbonContact };
