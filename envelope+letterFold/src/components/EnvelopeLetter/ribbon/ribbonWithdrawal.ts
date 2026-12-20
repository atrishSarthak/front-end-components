// @ts-nocheck
// Retained from the envelope-open experiment; only its width now follows dimensions.ts.
import * as THREE from "three";
import { ENVELOPE } from "../dimensions";

const COURSE=4.80+(ENVELOPE.width-680)/200;
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const previousT=new THREE.Vector3(),nextT=new THREE.Vector3(),plus=new THREE.Vector3(),minus=new THREE.Vector3(),displacement=new THREE.Vector3(),q=new THREE.Quaternion();

// A shallow release bend travels across the front course after the bow has
// cleared. Both contact boundaries taper to zero with zero slope, so this is
// the same strip throughout, with no detached or abruptly moving sections.
function offset(point,progress,target){
 const x=point.x,y=point.y,z=point.z;
 target.set(0,0,0);
 if(progress<=.72)return target;
 const u=clamp((x+1.38)/COURSE);
 if(u<=0||u>=1)return target;
 const front=smooth(-.10,.025,z);
 const course=1-smooth(.18,.45,Math.abs(y+.20));
 const tension=smooth(.72,.88,progress);
 const advancing=-1.38+COURSE*smooth(.725,.875,progress);
 const reached=.35+.65*smooth(x-.85,x+.85,advancing);
 const bend=Math.pow(Math.sin(Math.PI*u),2)*front*course*tension*reached;
 target.set(-.055*bend,-.42*bend,.46*bend);
 return target;
}

function applyRibbonWithdrawal(point,tangent,side,progress){
 if(progress<=.72)return;
 // Transport the width frame with the bent centre line, rather than shearing
 // vertex positions. The original cross-section and silk width are retained.
 previousT.copy(tangent);
 plus.copy(point).addScaledVector(previousT,.0005);
 minus.copy(point).addScaledVector(previousT,-.0005);
 offset(plus,progress,plus);offset(minus,progress,minus);
 nextT.copy(previousT).addScaledVector(plus.sub(minus),1000).normalize();
 offset(point,progress,displacement);
 point.add(displacement);
 q.setFromUnitVectors(previousT,nextT);side.applyQuaternion(q).normalize();
 tangent.copy(nextT);
}

export { applyRibbonWithdrawal };
