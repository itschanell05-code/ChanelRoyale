// Siluetas de equipo arcade, compartidas entre las manos y el botín.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const accent=[0x64d6bd,0xffb969,0xdf81d0,0x91bafd,0xdf8361,0xf4d98b,0x9ca3f5,0x89b7be,0xff656e,0x80edff,0xf9da84,0xf7a681];
export const gear=accent.map((color,id)=>{
 const parts=[];
 function piece(g,x,y,z,hex){g=g.index?g.toNonIndexed():g;g.translate(x,y,z);const c=new T.Color(hex),arr=new Float32Array(g.attributes.position.count*3);for(let i=0;i<arr.length;i+=3)c.toArray(arr,i);g.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(g);}
 function box(x,y,z,w,h,d,c){piece(new RoundedBoxGeometry(w,h,d,2,.025),x,y,z,c);}
 if(id<8){const len=[.72,.82,.48,.54,.78,.51,1.1,.36][id];box(0,0,0,.15,.19,len*.52,color);box(0,-.12,-.06,.10,.23,.12,0x384251);box(0,.04,len*.33,.08,.09,len*.42,0x4a505d);if(id!==7)box(0,-.03,-len*.34,.14,.14,len*.26,0x51505d);
 if(id===6)box(0,.14,-.05,.1,.1,.28,0x372d49);
 }else if(id===8){box(0,0,0,.48,.34,.22,color);box(0,0,.12,.08,.23,.025,0xffffff);box(0,0,.13,.24,.08,.025,0xffffff);}
 else if(id===9)piece(new T.IcosahedronGeometry(.25,1),0,0,0,color);else if(id===10)box(0,0,0,.33,.23,.25,color);else {piece(new T.SphereGeometry(.22,12,8).scale(1,.60,1),0,.16,0,color);box(0,0,0,.13,.21,.13,0xf2d5ae);}
 const geo=mergeGeometries(parts);parts.forEach(g=>g.dispose());return geo;
});
export const gearMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.22});
