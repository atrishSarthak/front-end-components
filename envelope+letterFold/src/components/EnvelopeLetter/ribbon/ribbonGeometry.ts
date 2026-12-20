// @ts-nocheck
// Retained from the envelope-open experiment; only its width now follows dimensions.ts.
import * as THREE from "three";
import { ENVELOPE } from "../dimensions";
import { applyRibbonWithdrawal } from "./ribbonWithdrawal";

// How far each side edge sits beyond the original 680-wide envelope.
const WIDER=(ENVELOPE.width-680)/200;
const X=-1.70,Y=-.20,WIDTH=.235;
const SEGMENTS=1280,ACROSS=20,GUIDE_SAMPLES=3600;
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const Z=[0,0,1],BACK=[0,0,-1];

// There is one material strip, including the courses behind the envelope.
// Row: x,y,z, transverse roll, transverse gathering, surface-normal guide.
const rows=[];
function add(x,y,z,roll=0,fold=0,n=Z){rows.push({p:new THREE.Vector3(x,y,z),roll,fold,n:new THREE.Vector3(...n)});}
function bow(x,y,z,roll=0,fold=0){add(X+x,Y+y,z,roll,fold);}
// Free end A, through the right loop. Small folds gather into the knot.
bow(-.43,-.95,.065,-.25);bow(-.37,-.74,.065,-.15);bow(-.24,-.48,.18,.15,.12);bow(-.08,-.15,.19,.50,.60);
bow(.08,-.08,.15,.55,.65);bow(.38,-.09,.14,.24,.12);bow(.70,-.02,.20,.40);bow(.84,.18,.30,1.15);
bow(.79,.37,.24,2.45);bow(.56,.39,.18,2.0);bow(.32,.24,.18,1.1,.12);bow(.03,.01,.16,.50,.60);
bow(.04,-.015,.09,.15,.30);bow(.32,0,.045);
// Right front course, around its edge onto the back.
add(2.8+WIDER,Y,.043);add(3.25+WIDER,Y,.043);add(3.39+WIDER,Y,.043);
add(3.411+WIDER,Y,.005,0,0,[.7,0,.7]);add(3.416+WIDER,Y,-.045,0,0,[1,0,0]);add(3.408+WIDER,Y,-.105,0,0,[.6,0,-.8]);
add(3.28+WIDER,Y,-.13,0,0,BACK);add(2.90+WIDER,Y,-.13,0,0,BACK);
// Back connection to the top vertical course. Hidden by the actual envelope.
add(1.80,.55,-.13,0,0,BACK);add(-.70,1.65,-.13,0,0,BACK);add(X,1.94,-.13,0,0,BACK);
add(X,2.16,-.13,0,0,BACK);add(X,2.208,-.10,0,0,[0,.6,-.8]);add(X,2.216,-.045,0,0,[0,1,0]);
add(X,2.211,.015,0,0,[0,.6,.8]);add(X,2.19,.036);add(X,1.93,.036);
// The north and south courses are one uninterrupted length under the bow.
add(X,1.20,.036);add(X,Y,.036);add(X,-1.40,.036);add(X,-2.10,.036);add(X,-2.19,.036);
add(X,-2.211,.015,0,0,[0,-.6,.8]);add(X,-2.216,-.045,0,0,[0,-1,0]);add(X,-2.208,-.10,0,0,[0,-.6,-.8]);
add(X,-2.16,-.13,0,0,BACK);add(X,-1.93,-.13,0,0,BACK);
// Back connection around the left edge.
add(-2.65-WIDER,-1.05,-.13,0,0,BACK);add(-3.14-WIDER,Y,-.13,0,0,BACK);add(-3.32-WIDER,Y,-.13,0,0,BACK);
add(-3.408-WIDER,Y,-.105,0,0,[-.6,0,-.8]);add(-3.416-WIDER,Y,-.045,0,0,[-1,0,0]);add(-3.411-WIDER,Y,.005,0,0,[-.7,0,.7]);
add(-3.39-WIDER,Y,.043);add(-3.15-WIDER,Y,.043);add(X-.40,Y,.043);add(X-.12,Y-.01,.08,.2,.20);
// Collar folds around depth (YZ), so its face is a soft flat band, not a ring.
bow(-.06,-.12,.10,.05,.30);bow(-.04,-.16,.18,.05,.25);bow(.015,-.11,.30,.06,.25);
bow(.025,.09,.30,.06,.22);bow(-.01,.145,.20,.05,.20);bow(-.045,.11,.085,.15,.35);bow(-.12,.00,.10,.35,.50);
// Left loop and free end B complete the same strip.
bow(-.38,-.09,.22,.35,.10);bow(-.68,-.04,.27,.75);bow(-.86,.14,.25,1.60);
bow(-.79,.33,.18,2.55);bow(-.58,.35,.14,2.85);bow(-.31,.20,.12,2.95,.10);bow(-.06,.02,.11,2.55,.55);
bow(.05,-.15,.15,1.0,.55);bow(.19,-.37,.15,.20,.12);bow(.38,-.69,.09,-.25);bow(.46,-.92,.095,-.60);

function makeGuide(contract=0,relax=0,throatSettle=0){
 const poses=rows.map(r=>({...r,p:r.p.clone(),n:r.n.clone()}));
 poses[4].p.z=mix(poses[4].p.z,.12,throatSettle);
 // The free bight contracts between its two necks. Retain a rounded turn;
 // it is subsequently threaded out, never squeezed to a zero-radius cusp.
 for(let i=5;i<=10;i++){
  const w=[.72,1,1,1,1,.75][i-5],k=contract*w;
  poses[i].p.x=X+.12+(poses[i].p.x-X-.12)*(1-.34*k);
  poses[i].p.y=Y+.025+(poses[i].p.y-Y-.025)*(1-.25*k);
  poses[i].p.z=.11+(poses[i].p.z-.11)*(1-.20*k);
  poses[i].fold*=1-.35*contract;
 }
 // Once A has fed through, the collar lifts and loses its gathered crease.
 // The opposite bight then settles; its free tail (rows 65 onward) is held.
 for(let i=51;i<=57;i++){
  const w=Math.sin((i-50)/8*Math.PI);
  poses[i].p.z+=.075*relax*w;
  poses[i].p.y+=.045*relax*w*(i<54?-1:1);
  poses[i].fold*=1-.7*relax;
 }
 for(let i=58;i<=64;i++){
  const w=Math.sin((i-57)/8*Math.PI),k=relax*w;
  poses[i].p.x=X-.10+(poses[i].p.x-X+.10)*(1-.21*k);
  poses[i].p.y=Y+.015+(poses[i].p.y-Y-.015)*(1-.30*k);
  poses[i].p.z=.065+(poses[i].p.z-.065)*(1-.55*k);
  poses[i].roll*=1-.25*k;
  poses[i].fold*=1-.55*k;
 }
 const curve=new THREE.CatmullRomCurve3(poses.map(r=>r.p),false,'centripetal');curve.arcLengthDivisions=6000;
 const length=curve.getLength(),points=[],sides=[],rolls=[],folds=[],tangents=[];
 const previousSide=new THREE.Vector3(),previousT=new THREE.Vector3(),q=new THREE.Quaternion(),transport=new THREE.Vector3();
 for(let i=0;i<=GUIDE_SAMPLES;i++){
  const u=i/GUIDE_SAMPLES,t=curve.getUtoTmapping(u),p=curve.getPoint(t),tan=curve.getTangent(t).normalize();
  const ri=t*(rows.length-1),r=Math.min(rows.length-2,Math.floor(ri)),f=ri-r;
  const n=poses[r].n.clone().lerp(poses[r+1].n,f).normalize();
  const side=new THREE.Vector3().crossVectors(n,tan);
  // Parallel transport supplies a stable frame through edge turns; authored
  // surface normals align the wide ribbon face with front/back paper courses.
  if(i){q.setFromUnitVectors(previousT,tan);transport.copy(previousSide).applyQuaternion(q);}
  if(side.lengthSq()<.015)side.copy(i?transport:new THREE.Vector3(1,0,0));
  side.normalize();
  if(i&&side.dot(transport)<0)side.negate();
  previousSide.copy(side);previousT.copy(tan);
  points.push(p);sides.push(side);tangents.push(tan);
  rolls.push(mix(poses[r].roll,poses[r+1].roll,f));folds.push(mix(poses[r].fold,poses[r+1].fold,f));
 }
 // Extend the drawn end in a shallow flowing curve. Arc-length lookup keeps
 // material movement uniform as it travels off the bottom/left of the screen.
 const start=points[0],backward=tangents[0].clone().negate();
 const exitHandle=start.clone().addScaledVector(backward,2.0);exitHandle.z=Math.max(start.z,exitHandle.z);
 const exitCurve=new THREE.CubicBezierCurve3(start.clone(),exitHandle,new THREE.Vector3(-9,-5,.20),new THREE.Vector3(-length-64,-14,.26));
 exitCurve.arcLengthDivisions=4000;
 const at=curve.getLengths();const releaseLength=at[Math.round(curve.arcLengthDivisions*13/(rows.length-1))];
 const bightStartLength=at[Math.round(curve.arcLengthDivisions*4/(rows.length-1))];
 const collarStartLength=at[Math.round(curve.arcLengthDivisions*51/(rows.length-1))];
 const collarEndLength=at[Math.round(curve.arcLengthDivisions*57/(rows.length-1))];
 const leftLoopStartLength=at[Math.round(curve.arcLengthDivisions*57/(rows.length-1))],leftLoopEndLength=at[Math.round(curve.arcLengthDivisions*65/(rows.length-1))];
 return {length,points,sides,rolls,folds,tangents,releaseLength,bightStartLength,collarStartLength,collarEndLength,leftLoopStartLength,leftLoopEndLength,exitCurve,exitLength:exitCurve.getLength()};
}
const CLOSED_GUIDE=makeGuide(),REST_LENGTH=CLOSED_GUIDE.length;

class DrawnTailCurve extends THREE.Curve {
 constructor(points){super();this.controls=points;}
 getPoint(t,target=new THREE.Vector3()){
  const u=1-t,p=this.controls;
  return target.set(0,0,0).addScaledVector(p[0],u*u*u*u).addScaledVector(p[1],4*u*u*u*t).addScaledVector(p[2],6*u*u*t*t).addScaledVector(p[3],4*u*t*t*t).addScaledVector(p[4],t*t*t*t);
 }
}

function createRibbonStrips(material){
 const group=new THREE.Group();group.name='one-continuous-cross-wrap';
 const geometry=new THREE.BufferGeometry();
 const positions=new THREE.BufferAttribute(new Float32Array((SEGMENTS+1)*(ACROSS+1)*3),3);
 const uv=new THREE.BufferAttribute(new Float32Array((SEGMENTS+1)*(ACROSS+1)*2),2);
 positions.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute('position',positions);geometry.setAttribute('uv',uv);
 const indices=[];
 for(let i=0;i<SEGMENTS;i++)for(let j=0;j<ACROSS;j++){const a=i*(ACROSS+1)+j,b=a+ACROSS+1;indices.push(a,b,a+1,a+1,b,b+1);}
 geometry.setIndex(indices);
 for(let i=0;i<=SEGMENTS;i++)for(let j=0;j<=ACROSS;j++)uv.setXY(i*(ACROSS+1)+j,i/SEGMENTS*REST_LENGTH,j/ACROSS*WIDTH);
 const mesh=new THREE.Mesh(geometry,material);mesh.name='single-material-ribbon';mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;group.add(mesh);
 const c=new THREE.Vector3(),tangent=new THREE.Vector3(),side=new THREE.Vector3(),normal=new THREE.Vector3(),v=new THREE.Vector3();
 const xs=new Float64Array(ACROSS+1),zs=new Float64Array(ACROSS+1);
 let previous=-1,previousMargin=-1,disposed=false;
 let GUIDE=CLOSED_GUIDE,lost=0;
 const PULL_DIRECTION=new THREE.Vector3(-.90,-.435,0).normalize();
 const RELEASE_AT=.72;
 let free=null,cut=0;
 function guideState(distance,source=GUIDE){
  const x=clamp(distance/source.length)*GUIDE_SAMPLES,i=Math.min(GUIDE_SAMPLES-1,Math.floor(x)),f=x-i;
  return {p:source.points[i].clone().lerp(source.points[i+1],f),t:source.tangents[i].clone().lerp(source.tangents[i+1],f).normalize(),s:source.sides[i].clone().lerp(source.sides[i+1],f).normalize(),roll:mix(source.rolls[i],source.rolls[i+1],f),fold:mix(source.folds[i],source.folds[i+1],f)};
 }
 function buildFreeTail(length,attachment,progress){
  if(length<1e-7)return null;
  const root=guideState(attachment);
  const neck=guideState(GUIDE.bightStartLength);
  const throatIn=new THREE.Vector3(X-.03,Y-.10,.11);
  const throatOut=new THREE.Vector3(X-.15,Y-.23,.12);
  const inDirection=new THREE.Vector3(-.93,-.37,0).normalize();
  const outDirection=new THREE.Vector3(-.45,-.89,0).normalize();
  // Released material always passes through this same under-knot throat.
  // The moving bight feeds its right-hand entrance; A exits down-left.
  const span=root.p.distanceTo(throatIn);
  const towardThroat=throatIn.clone().sub(root.p).normalize();
  const reversal=smooth(-.1,.8,root.t.dot(towardThroat));
  let handle=Math.max(Math.min(.18,span*.28),.24*reversal);
  // Keep the final steep return handle under the knot instead of lifting
  // its first few millimetres through the collar. Tangent direction stays exact.
  if(progress>.535&&root.t.z<0)handle=Math.min(handle,.04/(-root.t.z));
  const feedFirst=root.p.clone().addScaledVector(root.t,-handle);
  feedFirst.z=Math.max(.07,feedFirst.z);
  const feedMid=root.p.clone().lerp(throatIn,.42);feedMid.z+=(.50-.25*smooth(.535,.565,progress))*reversal;
  const feed=new DrawnTailCurve([root.p.clone(),feedFirst,feedMid,throatIn.clone().addScaledVector(inDirection,-handle),throatIn.clone()]);
  feed.arcLengthDivisions=500;
  const throatH1=throatIn.clone().addScaledVector(inDirection,.05);throatH1.z=.10;
  const throatH2=throatOut.clone().addScaledVector(outDirection,-.045);throatH2.z=.10;
  const throat=new THREE.CubicBezierCurve3(throatIn.clone(),throatH1,throatH2,throatOut.clone());
  throat.arcLengthDivisions=300;
  const connectorLength=span<.003?0:feed.getLength(),throatLength=throat.getLength();
  const drawnLength=Math.max(.001,length-connectorLength-throatLength);
  const origin=GUIDE.points[0].clone();origin.z+=.14*smooth(.02,.28,progress);
  const toRoot=root.p.clone().sub(origin),projection=toRoot.dot(PULL_DIRECTION);
  const perpendicularSq=Math.max(0,toRoot.lengthSq()-projection*projection);
  const feasibleReach=Math.max(0,projection+Math.sqrt(Math.max(0,length*length-perpendicularSq)));
  const reach=feasibleReach*(.82+.12*smooth(.50,.66,progress));
  const head=origin.clone().addScaledVector(PULL_DIRECTION,reach);
  const r=Math.min(.36,drawnLength*.20);
  const straightMid=throatOut.clone().lerp(head,.45);
  function curveAt(amplitude){
   const h1=throatOut.clone().addScaledVector(outDirection,r*amplitude);
   const h2=head.clone().addScaledVector(PULL_DIRECTION,-r*amplitude);
   const mid=straightMid.clone();mid.z+=Math.min(.18,drawnLength*.12)*amplitude;
   const curve=new DrawnTailCurve([throatOut.clone(),h1,mid,h2,head.clone()]);curve.arcLengthDivisions=180;return curve;
  }
  // Keep the approved hand trajectory. At the brief feed turn, permit
  // the small additional silk length needed by the fixed knot route.
  const drawnTargetLength=Math.max(drawnLength,curveAt(.12).getLength());
  let lo=.12,hi=1,drawn;
  while(curveAt(hi).getLength()<drawnTargetLength&&hi<8)hi*=1.5;
  for(let j=0;j<20;j++){const mid=(lo+hi)/2;drawn=curveAt(mid);if(drawn.getLength()<drawnTargetLength)lo=mid;else hi=mid;}
  drawn=curveAt((lo+hi)/2);drawn.arcLengthDivisions=800;drawn.updateArcLengths();
  const actualDrawnLength=drawn.getLength(),actualLength=connectorLength+throatLength+actualDrawnLength;
  const points=[],sides=[],tangents=[],q=new THREE.Quaternion();
  let prevT=root.t.clone(),prevSide=root.s.clone().applyAxisAngle(root.t,root.roll);
  const N=640;
  for(let j=0;j<=N;j++){
   const d=j/N*actualLength;
   let curve,u;
   if(d<connectorLength){curve=feed;u=d/connectorLength;}
   else if(d<connectorLength+throatLength){curve=throat;u=(d-connectorLength)/throatLength;}
   else {curve=drawn;u=(d-connectorLength-throatLength)/actualDrawnLength;}
   const point=curve.getPointAt(clamp(u)),t=curve.getTangentAt(clamp(u)).negate().normalize();
   const side=prevSide.clone();if(j){q.setFromUnitVectors(prevT,t);side.applyQuaternion(q).normalize();}
   points.push(point);sides.push(side);tangents.push(t);prevSide=side;prevT=t;
  }
  // Keep one material orientation as the late feed settles flat under
  // the collar; do not select a different face on successive frames.
  let previousAngle=null;
  const faceSide=new THREE.Vector3(),cross=new THREE.Vector3();
  for(let j=0;j<=N;j++){
   faceSide.crossVectors(new THREE.Vector3(0,0,1),tangents[j]);
   if(faceSide.lengthSq()<1e-6)continue;
   faceSide.normalize();
   let angle=Math.atan2(tangents[j].dot(cross.crossVectors(sides[j],faceSide)),sides[j].dot(faceSide));
   if(previousAngle!==null){while(angle-previousAngle>Math.PI)angle-=Math.PI*2;while(angle-previousAngle<-Math.PI)angle+=Math.PI*2;}
   previousAngle=angle;
   const d=j/N*actualLength;
   sides[j].applyAxisAngle(tangents[j],angle*smooth(0,Math.max(.02,connectorLength*(.85-.25*smooth(.535,.565,progress))),d));
  }
  const initialBlend=smooth(0,.08,progress),folds=[];
  for(let j=0;j<=N;j++){
   const d=j/N*actualLength;
   folds[j]=root.fold*(1-smooth(0,Math.max(.02,connectorLength*.8),d));
   if(initialBlend<1){
    const original=guideState(CLOSED_GUIDE.bightStartLength*(1-j/N),CLOSED_GUIDE);
    points[j].lerp(original.p,1-initialBlend);
    tangents[j].lerp(original.t,1-initialBlend).normalize();
    const originalSide=original.s.applyAxisAngle(original.t,original.roll);
    sides[j].lerp(originalSide,1-initialBlend);
    sides[j].addScaledVector(tangents[j],-sides[j].dot(tangents[j])).normalize();
    folds[j]=mix(original.fold,folds[j],initialBlend);
   }
  }
  return {points,sides,tangents,folds,N,length,fold:root.fold,head:points[N].clone(),connectorLength,throatLength,drawnLength:actualDrawnLength/actualLength*length,actualLength,throatIn:throatIn.toArray(),throatOut:throatOut.toArray()};
 }
 function sample(sourceDistance){
  // After the knot has opened, the final draw moves the remaining strip.
  if(sourceDistance < -lost){
   const head=free?free.head:GUIDE.points[0];c.copy(head).addScaledVector(PULL_DIRECTION,-lost-sourceDistance);
   tangent.copy(PULL_DIRECTION).negate();side.copy(free?free.sides[free.N]:GUIDE.sides[0]);
   return {roll:0,fold:0};
  }
  if(free&&sourceDistance<cut){
   const d=cut-sourceDistance,x=clamp(d/free.length)*free.N,i=Math.min(free.N-1,Math.floor(x)),f=x-i;
   c.copy(free.points[i]).lerp(free.points[i+1],f);tangent.copy(free.tangents[i]).lerp(free.tangents[i+1],f).normalize();side.copy(free.sides[i]).lerp(free.sides[i+1],f).normalize();
   return {roll:0,fold:mix(free.folds[i],free.folds[i+1],f)};
  }
  const value=guideState(sourceDistance);c.copy(value.p);tangent.copy(value.t);side.copy(value.s);
  return {roll:value.roll,fold:value.fold};
 }
 function settleInitialNeck(progress){
  if(progress>=.08)return;
  const stride=ACROSS+1,step=REST_LENGTH/SEGMENTS;
  function surface(start,end){
   const triangles=[],first=Math.max(0,Math.floor((lost+start)/step)),last=Math.min(SEGMENTS,Math.ceil((lost+end)/step));
   function triangle(a,b,c){
    const ax=positions.getX(a),ay=positions.getY(a),az=positions.getZ(a),bx=positions.getX(b),by=positions.getY(b),bz=positions.getZ(b),cx=positions.getX(c),cy=positions.getY(c),cz=positions.getZ(c);
    const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-10)return;
    triangles.push({ax,ay,az,bx,by,bz,cx,cy,cz,den,x0:Math.min(ax,bx,cx),x1:Math.max(ax,bx,cx),y0:Math.min(ay,by,cy),y1:Math.max(ay,by,cy)});
   }
   for(let row=first;row<last;row++)for(let j=0;j<ACROSS;j++){const a=row*stride+j,b=a+stride;triangle(a,b,a+1);triangle(a+1,b,b+1);}
   // Index the same exact triangles so the short initial tuck does not
   // scan the complete bow for every trial point on every scroll frame.
   const bins=new Map(),cell=.12;
   for(const t of triangles)for(let ix=Math.floor(t.x0/cell);ix<=Math.floor(t.x1/cell);ix++)for(let iy=Math.floor(t.y0/cell);iy<=Math.floor(t.y1/cell);iy++){
    const key=ix+','+iy;let bucket=bins.get(key);if(!bucket){bucket=[];bins.set(key,bucket);}bucket.push(t);
   }
   return bins;
  }
  const left=surface(GUIDE.leftLoopStartLength,GUIDE.leftLoopEndLength),collar=surface(GUIDE.collarStartLength,GUIDE.collarEndLength);
  function depth(triangles,x,y){
   let z=-Infinity;
   const bucket=triangles.get(Math.floor(x/.12)+','+Math.floor(y/.12))||[];
   for(const t of bucket){
    if(x<t.x0||x>t.x1||y<t.y0||y>t.y1)continue;
    const u=((t.by-t.cy)*(x-t.cx)+(t.cx-t.bx)*(y-t.cy))/t.den,v=((t.cy-t.ay)*(x-t.cx)+(t.ax-t.cx)*(y-t.cy))/t.den;
    if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)z=Math.max(z,u*t.az+v*t.bz+(1-u-v)*t.cz);
   }
   return z;
  }
  const first=Math.floor(.60/step),last=Math.ceil((lost+GUIDE.bightStartLength+.15)/step),rows=[];
  const flatFloor=.05,gap=.006;
  for(let row=first;row<=last;row++){
   const points=[];for(let j=0;j<=ACROSS;j++)points.push(new THREE.Vector3().fromBufferAttribute(positions,row*stride+j));
   const centre=points[ACROSS/2].clone(),edge=points[ACROSS].clone().sub(points[0]);
   const axis=new THREE.Vector3(-edge.y,edge.x,0).normalize(),angle=Math.atan2(edge.z,Math.hypot(edge.x,edge.y));
   rows.push({row,points,centre,axis,angle,flatten:0,drop:0});
  }
  function inspect(row,flatten,apply=false){
   let required=0,lowest=Infinity;
   for(let j=0;j<=ACROSS;j++){
    const point=row.points[j].clone().sub(row.centre).applyAxisAngle(row.axis,row.angle*flatten).add(row.centre);
    lowest=Math.min(lowest,point.z);
    const front=depth(left,point.x,point.y);
    // Only the exposed lower-left fold matters; its hidden return must not
    // push this strand through the flat envelope wrap underneath.
    if(front>-Infinity&&depth(collar,point.x,point.y)<=point.z+.002)required=Math.max(required,point.z-front+gap);
    if(apply)positions.setXYZ(row.row*stride+j,point.x,point.y,point.z);
   }
   return {required:Math.max(0,required),available:Math.max(0,lowest-flatFloor)};
  }
  for(const row of rows){
   const rest=inspect(row,0);
   if(rest.required>rest.available){
    let lo=0,hi=1;
    for(let k=0;k<12;k++){const mid=(lo+hi)/2,state=inspect(row,mid);if(state.required<=state.available)hi=mid;else lo=mid;}
    row.flatten=Math.min(1,hi+.015);
   }
  }
  // A small rigid rotation takes the folded section flatter without
  // shrinking silk width. Neighbouring rows ease into that same rotation.
  const rotationStep=step/.10;
  for(let i=1;i<rows.length;i++)rows[i].flatten=Math.max(rows[i].flatten,rows[i-1].flatten-rotationStep);
  for(let i=rows.length-2;i>=0;i--)rows[i].flatten=Math.max(rows[i].flatten,rows[i+1].flatten-rotationStep);
  const fade=1-smooth(.06,.08,progress);
  for(const row of rows){const state=inspect(row,row.flatten*fade,true);row.drop=state.required;row.available=state.available;}
  const depthStep=step*.8;
  for(let i=1;i<rows.length;i++)rows[i].drop=Math.max(rows[i].drop,rows[i-1].drop-depthStep);
  for(let i=rows.length-2;i>=0;i--)rows[i].drop=Math.max(rows[i].drop,rows[i+1].drop-depthStep);
  for(const row of rows){
   const drop=Math.min(row.drop,row.available)*fade;
   if(drop<=0)continue;
   for(let j=0;j<=ACROSS;j++){const i=row.row*stride+j;positions.setZ(i,positions.getZ(i)-drop);}
  }
 }
 function update(value=0,exitMargin=16){
  if(disposed)return;const p=clamp(value);if(p===previous&&exitMargin===previousMargin)return;previous=p;previousMargin=exitMargin;
  // Main pull: remove the A-side loop prefix, turning its slack into a longer
  // drawn tail. B and every wrapped course retain their exact world position.
  // Final draw: only after release may the remaining end travel off the paper.
  const contraction=smooth(.02,.46,p),relaxation=smooth(.48,.70,p);
  GUIDE=p===0?CLOSED_GUIDE:makeGuide(contraction,relaxation,smooth(0,.08,p));
  lost=REST_LENGTH-GUIDE.length;
  cut=mix(GUIDE.bightStartLength,GUIDE.releaseLength,smooth(.34,.67,p));
  free=p===0?null:buildFreeTail(Math.max(0,lost+cut),cut,p);
  const withdrawal=(REST_LENGTH+exitMargin)*smooth(RELEASE_AT,1,p);
  for(let i=0;i<=SEGMENTS;i++){
   const u=i/SEGMENTS,d=u*REST_LENGTH-withdrawal,{roll,fold}=sample(d-lost);
   applyRibbonWithdrawal(c,tangent,side,p);
   side.applyAxisAngle(tangent,roll);normal.crossVectors(tangent,side).normalize();
   xs[0]=0;zs[0]=0;
   for(let j=1;j<=ACROSS;j++){
    const f=(j-.5)/ACROSS;
    const broad=.12*Math.sin(f*Math.PI*2+d*.65)*(1-fold);
    const angle=.86*fold*Math.sin(f*Math.PI*4+.40)+broad+.07*(f-.5);
    xs[j]=xs[j-1]+Math.cos(angle)*WIDTH/ACROSS;zs[j]=zs[j-1]+Math.sin(angle)*WIDTH/ACROSS;
   }
   for(let j=0;j<=ACROSS;j++){
    const f=j/ACROSS,edge=Math.pow(Math.abs(f*2-1),8);
    const micro=.00045*edge*(Math.sin(d*48+f*5)+.4*Math.sin(d*97));
    v.copy(c).addScaledVector(side,xs[j]-xs[ACROSS/2]).addScaledVector(normal,zs[j]-zs[ACROSS/2]+micro);
    positions.setXYZ(i*(ACROSS+1)+j,v.x,v.y,v.z);
   }
  }
  settleInitialNeck(p);
  // Later motion uses the approved geometry without this initial correction.
  positions.needsUpdate=true;geometry.computeVertexNormals();group.visible=p<.9999;
  group.userData.ribbonMetrics={progress:p,materialLength:REST_LENGTH,width:WIDTH,meshCount:1,freeEnds:2,pull:cut+withdrawal,tailDistance:REST_LENGTH-withdrawal,guideLength:REST_LENGTH,anchoredUntil:RELEASE_AT,bowReleased:cut>=GUIDE.releaseLength-.0001,heldUntil:RELEASE_AT,bightStart:lost+Math.max(cut,GUIDE.bightStartLength)+withdrawal,bightEnd:lost+GUIDE.releaseLength+withdrawal,bightLength:Math.max(0,GUIDE.releaseLength-Math.max(cut,GUIDE.bightStartLength)),freeTailLength:Math.max(0,lost+cut),contraction,relaxation,connectorLength:free?.connectorLength||0,throatLength:free?.throatLength||0,drawnMaterialEnd:withdrawal+(free?.drawnLength||0),throatIn:free?.throatIn,throatOut:free?.throatOut};
 }

 update(0);
 return {group,update,dispose(){if(disposed)return;disposed=true;geometry.dispose();group.clear();}};
}

export { createRibbonStrips };
