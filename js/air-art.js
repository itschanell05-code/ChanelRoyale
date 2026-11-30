import * as T from 'three';
import {planeAt,WAIT,FLIGHT,CANOPY} from './deployment.js';
export function airArt(scene,count){
 const plane=new T.Group(),geo=new T.SphereGeometry(1,24,12),paints=[0xf4ddba,0x236582,0xff9b32,0x193748].map(color=>new T.MeshStandardMaterial({color}));
 function oval(m,x,y,z,w,h,d){const o=new T.Mesh(geo,paints[m]);o.position.set(x,y,z);o.scale.set(w,h,d);plane.add(o);return o;}
 oval(0,0,0,0,1.65,1.7,9);oval(3,0,.8,5.9,1.32,1,2);oval(1,0,.1,0,12,.28,2);oval(1,0,.6,-6.7,4,.2,1.25);oval(2,0,1.6,-7,.23,2.2,1.2);
 const rotors=[];for(const x of [-7,-3.6,3.6,7]){oval(0,x,-.3,.5,.6,.6,2);rotors.push(oval(1,x,-.3,2.5,.14,1.5,.11));}
 scene.add(plane);
 const canopy=new T.SphereGeometry(1,24,8,0,Math.PI*2,0,Math.PI/2),wire=new T.CylinderGeometry(.022,.022,1,4);
 paints[2].side=T.DoubleSide;
 const domes=new T.InstancedMesh(canopy,paints[2],count),lines=new T.InstancedMesh(wire,paints[3],count*4);
 domes.frustumCulled=lines.frustumCulled=false;scene.add(domes,lines);
 const o=new T.Object3D(),up=new T.Vector3(0,1,0),v=new T.Vector3();
 return {update(g){const age=g.tick/30,r=planeAt(g.map.name,age);
 plane.visible=age>=WAIT&&age<WAIT+FLIGHT;plane.position.set(r.x,r.y,r.z);plane.rotation.y=r.angle;
 for(const rotor of rotors)rotor.rotation.z=age*32;
 let n=0,j=0;for(const p of g.ps)if(p.stage===CANOPY){
 o.rotation.set(0,0,0);o.scale.set(2.8,1.2,2.1);o.position.set(p.x,p.y+3.8,p.z);o.updateMatrix();domes.setMatrixAt(n++,o.matrix);
 for(const x of [-1.9,1.9])for(const z of [-1.35,1.35]){v.set(x,2.45,z);o.scale.set(1,v.length(),1);o.quaternion.setFromUnitVectors(up,v.normalize());o.position.set(p.x+x/2,p.y+2.58,p.z+z/2);o.updateMatrix();lines.setMatrixAt(j++,o.matrix);}
 }domes.count=n;lines.count=j;domes.instanceMatrix.needsUpdate=lines.instanceMatrix.needsUpdate=true;
 },dispose(){for(const g of [geo,wire,canopy])g.dispose();for(const m of paints)m.dispose();}};
}