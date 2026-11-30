import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {gear,gearMaterial} from './gear.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
const loader=new GLTFLoader(),models=new Map(),sources={Artemis:'Rogue',Apola:'Mage',Polux:'Barbarian',Castor:'Knight'};
export async function prepare(){await Promise.allSettled(Object.entries(sources).map(async([name,file])=>{const response=await fetch('./assets/'+file+'.glb',{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error(file);models.set(name,await loader.parseAsync(await response.arrayBuffer(), './assets/'));}));const fallback=models.values().next().value;if(!fallback)throw Error('Sin modelos instalados');for(const name of Object.keys(sources))if(!models.has(name))models.set(name,fallback);}
const sharedTex=new Map();
function material(name,color,file){const key=name+color;if(sharedTex.has(key))return sharedTex.get(key);const mat=new T.MeshStandardMaterial({color,roughness:.86});sharedTex.set(key,mat);
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#eee';ctx.fillRect(0,0,128,128);
 for(let i=0;i<2200;i++){ctx.fillStyle='rgba(80,65,52,.13)';ctx.fillRect(Math.random()*128,Math.random()*128,2,1);}
 if(name==='brick')for(let i=0;i<8;i++){ctx.fillStyle='#877b70';ctx.fillRect(0,i*16,128,2);for(let j=0;j<4;j++)ctx.fillRect(j*36+(i%2)*18,i*16,2,16);}
 const setup=t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;mat.map=t;mat.needsUpdate=true;};setup(new T.CanvasTexture(c));
 if(file)new T.TextureLoader().load('./assets/'+file,t=>setup(t),undefined,()=>{});return mat;}
export function actor(name){
 const data=models.get(name),root=clone(data.scene),mixer=new T.AnimationMixer(root),clips=new Map(data.animations.map(c=>[c.name,c]));const group=new T.Group();group.add(root);
 const bounds=new T.Box3().setFromObject(root),s=1.85/(bounds.max.y-bounds.min.y);root.scale.multiplyScalar(s);root.position.y-=bounds.min.y*s;
 let socket;root.traverse(o=>{if(o.name==='handslotr'||o.name==='handslot.r')socket=o;});
 if(socket)for(const child of socket.children)child.visible=false;
 const held=new T.Mesh(gear[7],gearMaterial);if(socket)socket.add(held);held.visible=false;
 let action=null;return {group,mixer,equip(id){held.geometry=gear[id]||gear[7];held.visible=id>=0;},pose(label){const clip=clips.get(label)||clips.get('Idle'),next=mixer.clipAction(clip);if(next===action)return;next.reset().fadeIn(.14).play();action?.fadeOut(.14);action=next;}};
}
export function lighting(scene){scene.add(new T.HemisphereLight(0xfff4e8,0x81959f,2.1));const sun=new T.DirectionalLight(0xffe0ae,2.3);sun.position.set(-50,85,32);scene.add(sun);}
export function landscape(scene,map){
 const night=map.name==='Usme',sky=night?0xd5a0a4:0xa2d5e8;scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,.005);lighting(scene);
 let disposed=false;new RGBELoader().load('./assets/sky.hdr',t=>{if(disposed){t.dispose();return;}t.mapping=T.EquirectangularReflectionMapping;scene.background=t;scene.backgroundBlurriness=.03;scene.backgroundIntensity=night?.75:1.05;},undefined,()=>{});
 const groundMat=material('terrain'+map.name,night?0xaf967d:0x9bb27f,night?'concrete-color.jpg':'grass-color.jpg');
 const ground=new T.PlaneGeometry(680,680,170,170);ground.rotateX(-Math.PI/2);const pos=ground.attributes.position;
 for(let i=0;i<pos.count;i++){pos.setY(i,map.height(pos.getX(i),pos.getZ(i))-.03);ground.attributes.uv.setXY(i,ground.attributes.uv.getX(i)*95,ground.attributes.uv.getY(i)*95);}ground.computeVertexNormals();scene.add(new T.Mesh(ground,groundMat));
 const bins=new Map(),cube=new T.BoxGeometry(),stone=new T.IcosahedronGeometry(1,1),leaf=new T.IcosahedronGeometry(1,2),trunk=new T.CylinderGeometry(.27,.48,1,8);
 function batch(geo,mat,x,y,z,w,h,d,angle=0){const key=[geo.uuid,mat.uuid,x>>6,z>>6].join('/');if(!bins.has(key))bins.set(key,{geo,mat,rows:[]});bins.get(key).rows.push([x,y,z,w,h,d,angle]);}
 const mats={brick:material('brick',0xe58d5e),stone:material('stone',0xb5aaaa,'concrete-color.jpg'),wood:material('wood',0xcab291,'wood-color.jpg'),zinc:material('metal',0xa37f69,'concrete-color.jpg'),white:material('plaster',0xf7eadf,'concrete-color.jpg')};
 for(const b of map.blocks)if(mats[b.mat])batch(cube,mats[b.mat],b.x,b.y,b.z,b.w,b.h,b.d);
 for(const p of map.ornaments){if(p.tree){batch(trunk,mats.wood,p.x,p.y+2.5,p.z,1,5,1);for(let i=0;i<4;i++)batch(leaf,material('leaves',i%2?0x4e8569:0x739547),p.x+Math.sin(i*2)*1.4,p.y+4.5+i*.55,p.z+Math.cos(i*2),2.2,2,2.4,i);}else batch(stone,mats.stone,p.x,p.y+.6,p.z,p.size,1.4,p.size*.8,p.x);}
 if(!night){
 const road=material('road',0x626875,'concrete-color.jpg'),vs=[],uv=[],ix=[];
 for(let lane=-4;lane<=4;lane++)for(let z=-320;z<=320;z+=2){
 const n=vs.length/3;for(const edge of [-4.5,4.5]){const x=lane*70-10+edge;vs.push(x,map.height(x,z)+.16,z);uv.push(edge>0?1:0,z/8);}
 if(z>-320)ix.push(n-2,n,n-1,n-1,n,n+1);}
 const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(vs,3));mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mesh.setIndex(ix);mesh.computeVertexNormals();scene.add(new T.Mesh(mesh,road));
 }
 const dummy=new T.Object3D();for(const {geo,mat,rows} of bins.values()){const m=new T.InstancedMesh(geo,mat,rows.length);rows.forEach(([x,y,z,w,h,d,a],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=a;dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.computeBoundingSphere();scene.add(m);}
 return ()=>{disposed=true;if(scene.background?.isTexture)scene.background.dispose();};
}
