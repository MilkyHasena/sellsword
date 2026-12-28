import * as THREE from 'three';
// Skin shared by both enemies: vertex colour, woven grain, a cool edge light, a flash when struck, and burning away.
export function flesh(gone,sting,{roughness=.93,gain=1.55,grain=.56,cold={value:0}}={}){
  const M=new THREE.MeshStandardMaterial({vertexColors:true,roughness,side:THREE.DoubleSide,color:0xffffff,envMapIntensity:.6});
    M.customProgramCacheKey=()=>'flesh '+gain+' '+grain; // the numbers below are written into the shader, so each kind needs its own
    M.onBeforeCompile=s=>{Object.assign(s.uniforms,{gone,sting,cold});s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=(bindMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader='varying vec3 vO;uniform float gone,sting,cold;float fh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader
        .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat fd=fn(vO*9.)*.62+fn(vO*27.)*.38,fe=fd-gone*1.02;if(gone>.001&&fe<0.)discard;')
        .replace('#include <color_fragment>','#include <color_fragment>\nfloat wv_=fn(vO*vec3(150.,60.,150.));diffuseColor.rgb*=('+(1-grain/2).toFixed(2)+'+'+grain.toFixed(2)+'*wv_)*(.8+.4*fn(vO*21.))*'+gain.toFixed(2)+';')
        .replace('#include <opaque_fragment>','float rf=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.);outgoingLight+=vec3(.30,.50,.80)*rf*.55*(.25+diffuseColor.rgb);outgoingLight=mix(outgoingLight,outgoingLight*vec3(.55,.85,1.25)+vec3(.05,.12,.19)*(.4+fn(vO*30.)),cold);outgoingLight+=vec3(.95,.62,.34)*sting*(.05+.4*rf);if(gone>.001)outgoingLight+=vec3(.35,.75,1.2)*smoothstep(.07,.0,fe)*2.2;\n#include <opaque_fragment>')};
  return M}
