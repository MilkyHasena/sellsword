import * as THREE from 'three';
import {clamp,damp} from '../contract/math.js';
const V=THREE.Vector3;
// The isometric camera that follows him, and the one that circles him in the viewer.
export function createCamera({W,player,rig}){const{cam,calm}=W,{pos,vel}=player,tmp=new V;
  const orb={y:.55,p:.14,d:4.4,dT:4.4};let zoom=11.5,zoomT=11.5,wide=1,wideT=1,pull=null,pk=0;
  const last=new V,ahead=new V,sv0=new V,look=pos.clone(),camP=new V(),el=.86,off=new V(Math.cos(el)*Math.SQRT1_2,Math.sin(el),Math.cos(el)*Math.SQRT1_2);let first=true;
  function camera(dt){
    if(W.view){orb.d+=(orb.dT-orb.d)*damp(10,dt);const c=Math.cos(orb.p),nar=innerWidth<=640;tmp.set(pos.x,nar?.35:.95+.5*clamp((4.2-orb.d)/2.4,0,1),pos.z);camP.set(Math.sin(orb.y)*c,Math.sin(orb.p),Math.cos(orb.y)*c).multiplyScalar(orb.d*(nar?1.75:1)).add(tmp);camP.y=Math.max(.08,camP.y);cam.position.copy(camP);cam.lookAt(tmp);if(!nar){cam.setViewOffset(innerWidth,innerHeight,Math.min(130,innerWidth*.16),0,innerWidth,innerHeight)}else cam.clearViewOffset();cam.fov=30}
    else{if(cam.view)cam.clearViewOffset();cam.fov=27;zoom+=(zoomT-zoom)*damp(9,dt);wide+=(wideT-wide)*damp(1.6,dt);tmp.set(pos.x,.75,pos.z);if(!calm){ahead.lerp(sv0.copy(vel).multiplyScalar(player.rolling?0:.13*Math.max(0,Math.min(1,rig.run))+.05*player.spr),damp(4,dt));tmp.add(ahead)}if(first){look.copy(tmp);first=false}pk+=((pull?.26:0)-pk)*damp(1.6,dt);if(pull)last.copy(pull);if(pk>.002){tmp.x+=clamp(last.x-tmp.x,-8,8)*pk;tmp.z+=clamp(last.z-tmp.z,-8,8)*pk}look.lerp(tmp,damp(9.5,dt));look.y=.75-(calm?0:player.jolt);cam.position.copy(look).addScaledVector(off,zoom*wide*(1+(calm?0:.07*player.spr))*Math.max(1,.95/cam.aspect));cam.lookAt(look)}
    cam.updateProjectionMatrix();cam.updateMatrixWorld()}
  return{update:camera,look,orb,jump(){first=true},
    wheel(k){if(W.view)orb.dT=clamp(orb.dT*k,1.1,7);else zoomT=clamp(zoomT*k,5.5,19)},turn(dx,dy){orb.y-=dx*.008;orb.p=clamp(orb.p+dy*.006,-.25,1.35)},
    // a fight with someone big: step back, and look a little toward him
    toward(p){pull=p;wideT=p?1.24:1},get zoom(){return zoomT},set zoom(z){zoom=zoomT=z}}}
