import {WAIT,FLIGHT,STAGING,SEATED,DIVING,CANOPY,LANDED,planeAt} from './deployment.js';
import {airArt} from './air-art.js';
import * as T from 'three';
import {prepare,actor,lighting,landscape} from './art.js';
import {district} from './maps.js';
import {advance,makeMatch,motion,dt,weapons} from './simulation.js';
import {pack,read,command,decode} from './net-sync.js';
import {Sparks} from './fx.js';
import {gear,gearMaterial} from './gear.js';
import {connectedRoom,session,sendInput,publishSnapshot,leaveMatch} from './network.js';
const $=id=>document.getElementById(id),names=['Artemis','Apola','Polux','Castor'];
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
const gallery=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.05,900),camera=new T.PerspectiveCamera(66,1,.09,750);
cam.position.set(0,1.15,3.45);cam.lookAt(0,.97,0);lighting(gallery);
const podium=new T.Mesh(new T.CylinderGeometry(.83,.93,.12,64),new T.MeshStandardMaterial({color:0xf8bd80}));podium.position.y=-.07;gallery.add(podium);
$('portrait').append(renderer.domElement);let ready=false,hero,run=null,requested=null,angle=0,pitch=0,watch=0,seq=0,slot=0,armed=false,shoot=false,zoom=false;
const vColor=new T.Color();const keys=new Set(),v=new T.Vector3(),aim=new T.Vector3(),dummy=new T.Object3D();
function select(name){if(!ready)return;if(hero)gallery.remove(hero.group);hero=actor(name);hero.pose('Idle');gallery.add(hero.group);}
addEventListener('hero',e=>select(e.detail));
let audio;function beep(hz,d=.09,shape='triangle'){if(!audio)return;const o=audio.createOscillator(),a=audio.createGain();o.type=shape;o.frequency.setValueAtTime(hz,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(30,hz*.34),audio.currentTime+d);a.gain.setValueAtTime(.055,audio.currentTime);a.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(a).connect(audio.destination);o.start();o.stop(audio.currentTime+d);}
document.addEventListener('pointerdown',()=>{audio??=new AudioContext();audio.resume().catch(()=>{});},{once:true});
const encoder=new TextEncoder(),decoder=new TextDecoder();
function worldPacket(g){const json=JSON.stringify([g.winner,g.walls,g.loot.map(l=>l.on?1:0),g.loot.slice(g.map.loot.length)]);return encoder.encode('W'+json).buffer;}
function start(room){
 if(!ready){requested=room;return;}const net=session(),map=district(room.map),g=makeMatch(room,map),scene=new T.Scene(),clean=landscape(scene,map);
 const me=g.ps.find(p=>p.id===net.id);if(!me)return;
 $('arena').hidden=false;$('world').replaceWith(renderer.domElement);renderer.domElement.id='world';
 const tags=new Map();
 const actors=g.ps.map(p=>{const a=actor(p.character);scene.add(a.group);a.group.position.set(p.x,p.y,p.z);a.pose('Idle');return a;});
 const skywall=new T.Mesh(new T.CylinderGeometry(1,1,75,80,1,true),new T.MeshBasicMaterial({color:0xa088ff,transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false}));scene.add(skywall);
 const wallShape=new T.DodecahedronGeometry(1,1),ice=new T.MeshStandardMaterial({color:0x80eaff,transparent:true,opacity:.78,metalness:.22,roughness:.25}),walls=new T.InstancedMesh(wallShape,ice,200);walls.count=0;walls.frustumCulled=false;scene.add(walls);
 const hintWall=new T.Mesh(wallShape,ice.clone());hintWall.material.opacity=.25;scene.add(hintWall);
 const drops=gear.map(geo=>{const m=new T.InstancedMesh(geo,gearMaterial,450);m.frustumCulled=false;scene.add(m);return m;});
 run={airArt:airArt(scene,g.ps.length),fx:new Sparks(scene),tags,scene,g,me,net,clean,actors,skywall,walls,hintWall,drops,acc:0,stamp:0,history:[],spectators:'',worldKey:'',frames:0,clock:performance.now(),lastPhase:-1,stepSound:0};
 keys.clear();slot=0;armed=false;watch=0;angle=0;pitch=0;shoot=false;zoom=false;camera.position.set(me.x,me.y+3,me.z-5);
 $('hint').textContent='Clic para mirar · WASD mover · Shift correr · Espacio saltar · C agachar · E recoger · R recargar · G pared · F revivir · H curar';
}
function stop(){requested=null;if(run){document.exitPointerLock?.();run.airArt.dispose();run.clean();for(const tag of run.tags.values())tag.remove();const geo=new Set(),mats=new Set();run.scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&o.isInstancedMesh&&!gear.includes(o.geometry))geo.add(o.geometry);});for(const g of geo)g.dispose();run=null;
 const c=document.createElement('canvas');c.id='world';renderer.domElement.replaceWith(c);renderer.domElement.removeAttribute('id');$('portrait').append(renderer.domElement);$('arena').hidden=true;$('watch').replaceChildren();}leaveMatch();}
$('back').onclick=stop;addEventListener('royale-start',e=>start(e.detail));
addEventListener('royale-input',e=>{if(!run?.net.host)return;const p=run.g.ps.find(p=>p.id===e.detail.id),c=decode(e.detail.bytes);if(p&&c)p.c=c;});
addEventListener('royale-snapshot',e=>{if(!run||run.net.host)return;const b=e.detail;if(!(b instanceof ArrayBuffer))return;
 if(new Uint8Array(b)[0]===87){const [winner,walls,flags,extra]=JSON.parse(decoder.decode(b).slice(1));const g=run.g;g.winner=winner;g.walls=walls;g.loot.length=g.map.loot.length;g.loot.push(...extra);flags.forEach((f,i)=>{if(g.loot[i])g.loot[i].on=!!f;});}
 else {read(b,run.g);run.history=run.history.filter(c=>((c.seq-run.me.ack+65536)%65536)<32768&&c.seq!==run.me.ack);for(const c of run.history)if(run.me.stage===LANDED&&run.me.life!==2)motion(run.me,c,run.g.map,run.g.walls,dt);}
});
function cycle(step){if(!run)return;const alive=run.g.ps.filter(q=>q.life!==2);if(!alive.length)return;const i=alive.findIndex(q=>q.i===watch);watch=alive[(i+step+alive.length)%alive.length].i;}
addEventListener('keydown',e=>{if(!run)return;if(['Space','ControlLeft','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;
 if(/^Digit[1-3]$/.test(e.code)){slot=Number(e.code.slice(-1))-1;armed=false;}if(e.code==='KeyG')armed=!armed;if(run.me.life===2&&e.code.startsWith('Arrow'))cycle(e.code==='ArrowLeft'?-1:1);});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();shoot=false;zoom=false;});
renderer.domElement.addEventListener('mousedown',e=>{if(!run)return;if(!document.pointerLockElement){renderer.domElement.requestPointerLock()?.catch(()=>{});return;}if(e.button===0)shoot=true;if(e.button===2)zoom=true;});
addEventListener('mouseup',e=>{if(!e.button)shoot=false;if(e.button===2)zoom=false;});
addEventListener('mousemove',e=>{if(document.pointerLockElement&&run){angle-=e.movementX*.0024*(zoom?.46:1);pitch=T.MathUtils.clamp(pitch-e.movementY*.0021,-1.15,1.15);}});
renderer.domElement.oncontextmenu=e=>e.preventDefault();renderer.domElement.onwheel=e=>{if(run){e.preventDefault();slot=(slot+(e.deltaY>0?1:2))%3;armed=false;}};
function step(r){
 const k=(...s)=>s.some(key=>keys.has(key)),place=shoot&&armed;
 const c={x:Number(k('KeyA'))-Number(k('KeyD')),z:Number(k('KeyW'))-Number(k('KeyS')),yaw:angle,pitch,
 keys:(shoot&&!armed?1:0)|(k('ShiftLeft','ShiftRight')?2:0)|(k('Space')?4:0)|(k('KeyC','ControlLeft')?8:0)|(k('KeyR')?16:0)|(place?32:0)|(k('KeyE')?64:0)|(k('KeyH')?128:0)|(k('KeyF')?256:0),slot,seq:++seq%65536};
 if(place){armed=false;shoot=false;}sendInput(command(c));
 if(r.net.host){advance(r.g);if(++r.stamp%2===0&&r.g.ps.some(p=>!p.bot&&p!==r.me)){publishSnapshot(pack(r.g));const b=worldPacket(r.g),key=decoder.decode(b);if(key!==r.worldKey||r.stamp%60===0){publishSnapshot(b);r.worldKey=key;}}}
 else if(r.me.stage===LANDED&&!r.g.winner&&r.me.life!==2){motion(r.me,c,r.g.map,r.g.walls,dt);r.history.push(c);if(r.history.length>45)r.history.shift();}
}
function resize(camera,el){const w=el.clientWidth,h=el.clientHeight;if(!h||!w)return;const ratio=renderer.getPixelRatio();if(renderer.domElement.width!==Math.floor(w*ratio)||renderer.domElement.height!==Math.floor(h*ratio)){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}}
function hud(r,p){
 const g=r.g,live=g.ps.filter(a=>a.life!==2);$('hud').textContent=g.winner?'Victoria · '+g.winner:[g.map.name+' · '+live.length+' en pie',p.name+' · '+Math.ceil(p.hp)+' / '+p.max+' HP',p.life===1?'Derribado · '+Math.ceil(p.bleed)+' s · Reanimación '+Math.floor(p.rev*100)+'%':'Tormenta '+(g.zone.phase+1)+' / 4 · '+Math.max(0,18-Math.floor(g.t%45))+' s de aviso'].join('\n');
 $('dock').textContent=p.guns.map((id,i)=>(p.slot===i?'▸ ':'')+(i+1)+' '+(weapons[id]?.[0]||'Vacío')).join('   |   ')+' · '+p.ammo[p.slot]+' balas · G '+p.gloo+' · H '+p.med+(p.reload?' · Recargando':'')+(armed?' · Colocar pared':'');
 const elapsed=g.tick*dt;
 const intro=$('deployment');intro.hidden=p.stage===LANDED;
 if(!intro.hidden){
 const titles=['Punto de encuentro','Vuelo de despliegue','Caída libre','Paracaídas abierto'];
 $('deploy-title').textContent=titles[p.stage];
 $('deploy-count').textContent=p.stage===STAGING?Math.max(0,Math.ceil(WAIT-elapsed))+' s':p.stage===SEATED?Math.max(0,Math.ceil(WAIT+FLIGHT-elapsed))+' s':Math.max(0,Math.round(p.y-g.map.height(p.x,p.z)))+' m';
 $('deploy-note').textContent=['Muévete con WASD mientras se reúne la sala','Espacio para saltar · observa la ruta en el radar','WASD para dirigir · Espacio para abrir el paracaídas','Dirige el aterrizaje hacia una casa'][p.stage];
 $('hud').textContent=g.map.name+' · '+g.ps.length+' participantes';
 }
 $('cross').hidden=p.stage!==LANDED;$('dock').hidden=p.stage!==LANDED;
 if(p.stage===LANDED&&p.life===0){
 const l=g.loot.find(l=>l.on&&Math.hypot(l.x-p.x,l.z-p.z,l.y-p.y)<2.8);
 $('hint').textContent=l?'E · Recoger '+(weapons[l.type]?.[0]||['Botiquín','Pared gloo','Munición','Suministros'][l.type-8]):p.guns.every(id=>id<0)?'Busca equipo en las entradas y dentro de las casas · E para recoger':'WASD mover · R recargar · E recoger · H curar · F revivir';
 }else $('hint').textContent='';
 const radar=$('radar'),ctx=radar.getContext('2d'),k=140/640;ctx.clearRect(0,0,140,140);ctx.strokeStyle='#d6a1fe';ctx.beginPath();ctx.arc(70+g.zone.x*k,70-g.zone.z*k,g.zone.r*k,0,Math.PI*2);ctx.stroke();
 if(p.stage===SEATED||p.stage===STAGING){const a=planeAt(g.map.name,WAIT),b=planeAt(g.map.name,WAIT+FLIGHT);ctx.beginPath();ctx.moveTo(70+a.x*k,70-a.z*k);ctx.lineTo(70+b.x*k,70-b.z*k);ctx.strokeStyle='#ffcb68';ctx.stroke();}
 for(const q of live)if(q===p||g.mode==='teams'&&p.team===q.team){ctx.fillStyle=q===p?'#ffe287':'#72f3d2';ctx.fillRect(69+q.x*k,69-q.z*k,4,4);}
 if(r.me.life===2){const sig=live.map(q=>[q.i,q.hp|0,q.slot]).join();if(sig!==r.spectators){r.spectators=sig;$('watch').replaceChildren(...live.map(q=>{const b=document.createElement('button');b.textContent=q.name+' · '+(q.team==='red'?'Rojo':'Azul')+' · '+(weapons[q.guns[q.slot]]?.[0]||'Sin arma')+' · '+Math.ceil(q.hp)+' HP';b.onclick=()=>watch=q.i;return b;}));}}
}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const d=Math.min(.05,(now-last)/1000);last=now;if(!ready)return;
 if(!run){resize(cam,$('portrait'));if(hero){hero.mixer.update(d);hero.group.rotation.y=Math.sin(now*.00045)*.42;}renderer.render(gallery,cam);return;}
 const r=run,g=r.g;if(!connectedRoom()){stop();return;}r.acc+=d;while(r.acc>=dt){step(r);r.acc-=dt;}
 if(r.me.life===2&&!r.wasDead){watch=(g.ps.find(q=>g.mode==='teams'&&q.team===r.me.team&&q.life===0)||g.ps.find(q=>q.life===0)||r.me).i;r.wasDead=true;document.exitPointerLock?.();}
 const p=r.me.life===2?(g.ps[watch]?.life===2?g.ps.find(q=>q.life===0):g.ps[watch])||r.me:r.me;
 for(const q of g.ps){const a=r.actors[q.i],distance=Math.hypot(q.x-p.x,q.z-p.z);a.group.visible=q.stage!==SEATED&&q.life!==2&&distance<145;if(q.life===1&&a.group.visible){let tag=r.tags.get(q.i);if(!tag){tag=document.createElement('progress');tag.max=25;tag.className='bleed';$('arena').append(tag);r.tags.set(q.i,tag);}v.set(q.x,q.y+1.35,q.z).project(camera);tag.hidden=Math.abs(v.x)>1||Math.abs(v.y)>1||v.z>1;tag.style.left=(50+50*v.x)+'%';tag.style.top=(50-50*v.y)+'%';tag.value=q.bleed;}else if(r.tags.has(q.i))r.tags.get(q.i).hidden=true;
  if(!a.group.visible)continue;
  a.group.position.lerp(v.set(q.x,q.y,q.z),1-Math.exp(-d*18));a.group.rotation.y+=Math.atan2(Math.sin(q.yaw-a.group.rotation.y),Math.cos(q.yaw-a.group.rotation.y))*(1-Math.exp(-d*14));
  if(q.flashes!==a.last&&a.last!=null){a.shot=.14;r.fx.shot(q);if(q===r.me)pitch=Math.min(1.15,pitch+.018);if(distance<40)beep(115+q.guns[q.slot]*31,.07,'sawtooth');}a.last=q.flashes;a.shot=Math.max(0,(a.shot||0)-d);
  a.equip(q.guns[q.slot]);a.group.scale.y=q.duck&&q.life!==1?.63:1;a.pose(q.life===1?'Lie_Idle':a.shot?'1H_Ranged_Shoot':q.air?'Jump_Idle':q.speed>4?'Running_A':q.speed>.5?'Walking_A':'Idle');a.mixer.update(d);
 }
 const yaw=p===r.me?angle:p.yaw,tilt=p===r.me?pitch:p.pitch,eye=p.y+(p.duck?.83:1.47);
 aim.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt));
 const shoulder=.55,eyeX=p.x-Math.cos(yaw)*shoulder,eyeZ=p.z+Math.sin(yaw)*shoulder;
 let cd=zoom?1.4:3.9;for(let n=.25;n<cd;n+=.25){const x=eyeX-aim.x*n,z=eyeZ-aim.z*n,y=eye-aim.y*n+.30;if(g.map.near(x,z).some(b=>Math.abs(x-b.x)<b.w/2+.1&&Math.abs(z-b.z)<b.d/2+.1&&Math.abs(y-b.y)<b.h/2+.1)){cd=Math.max(.2,n-.25);break;}}
 camera.position.set(eyeX-aim.x*cd,eye-aim.y*cd+.28,eyeZ-aim.z*cd);camera.lookAt(p.x+aim.x*35,eye+aim.y*35,p.z+aim.z*35);camera.fov=zoom&&p.guns[p.slot]===6?25:66;camera.updateProjectionMatrix();
 r.airArt.update(g);
 if(p.stage===SEATED){
 const heading=planeAt(g.map.name,g.tick*dt).angle+angle;
 camera.position.set(p.x-23*Math.sin(heading),p.y+9,p.z-23*Math.cos(heading));camera.lookAt(p.x,p.y-1,p.z);
 }else if(p.stage===DIVING||p.stage===CANOPY){
 camera.position.set(p.x-8*Math.sin(yaw),p.y+5,p.z-8*Math.cos(yaw));camera.lookAt(p.x+6*Math.sin(yaw),p.y-3+tilt*8,p.z+6*Math.cos(yaw));
 }
 r.fx.update(d);r.skywall.scale.set(g.zone.r,1,g.zone.r);r.skywall.position.set(g.zone.x,20,g.zone.z);
 r.walls.count=Math.min(g.walls.length,200);for(let i=0;i<r.walls.count;i++){const b=g.walls[i];dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w*.62,b.h*.61,b.d*.65);dummy.updateMatrix();r.walls.setMatrixAt(i,dummy.matrix);r.walls.setColorAt(i,vColor.setHSL(.53,.65,.28+.50*b.hp/350));}r.walls.instanceMatrix.needsUpdate=true;if(r.walls.instanceColor)r.walls.instanceColor.needsUpdate=true;
 r.hintWall.visible=armed&&p===r.me;r.hintWall.position.set(p.x+Math.sin(yaw)*3,p.y+1.35,p.z+Math.cos(yaw)*3);r.hintWall.scale.set(2.5,1.5,.66);r.hintWall.rotation.y=yaw;
 for(const m of r.drops)m.count=0;
 for(const l of g.loot){const m=r.drops[l.type];if(!l.on||!m||Math.hypot(l.x-p.x,l.z-p.z)>80||m.count>=450)continue;dummy.position.set(l.x,l.y+Math.sin(now*.002+l.x)*.12,l.z);dummy.rotation.y=now*.001;dummy.scale.setScalar(1.8);dummy.updateMatrix();m.setMatrixAt(m.count++,dummy.matrix);}
 for(const m of r.drops)m.instanceMatrix.needsUpdate=true;
 if(now-(r.hudTime||0)>140){hud(r,p);r.hudTime=now;}if(r.lastPhase!==g.zone.phase){beep(610,.32);r.lastPhase=g.zone.phase;}
 const ring=$('progress'),progress=p.rev||p.helping||0;ring.hidden=!progress;ring.style.setProperty('--arc',Math.min(360,progress*360)+'deg');ring.textContent=Math.round(progress*100)+'%';
 $('arena').classList.toggle('outside',Math.hypot(p.x-g.zone.x,p.z-g.zone.z)>g.zone.r);
 if(p.speed>1&&!p.air&&now-r.stepSound>380){beep(73,.035);r.stepSound=now;}
 resize(camera,$('arena'));renderer.render(r.scene,camera);
 if(++r.frames&&now-r.clock>2500){const fps=r.frames*1000/(now-r.clock);if(fps<45)renderer.setPixelRatio(Math.max(.65,renderer.getPixelRatio()-.12));r.clock=now;r.frames=0;}
}
$('status').textContent='Cargando los cuatro personajes…';prepare().then(()=>{ready=true;select($('hero').textContent);$('status').textContent='';if(requested)start(requested);}).catch(()=>{$('status').textContent='Comprueba que la carpeta assets contiene los cuatro modelos GLB y recarga.';});requestAnimationFrame(loop);
