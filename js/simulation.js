import {deploy, WAIT, FLIGHT, LANDED} from './deployment.js';
export const weapons=[['Aurora AR',24,.13,30,100],['Ámbar AR',29,.17,26,95],['Brisa SMG',14,.075,36,56],['Pulso SMG',18,.1,28,65],['Nova dispersión',12,.72,6,34],['Doble eco',16,.88,2,27],['Órbita óptica',77,.95,5,175],['Luz corta',21,.29,12,70]];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const dt=1/30;
const perk=(p,n)=>p.character===n||p.extra===n;
export function motion(p,c,map,walls,d){
 const down=p.life===1,duck=down||!!(c.keys&8),height=duck?.94:1.78;
 const speed=(down?1.05:duck?2.6:c.keys&2?8.2:5.5)*(perk(p,'Apola')?1.12:1);
 const mag=Math.max(1,Math.hypot(c.x,c.z)),s=Math.sin(c.yaw),k=Math.cos(c.yaw);
 const smooth=1-Math.exp(-d*(p.air?3.2:13));p.vx+=((c.x*k+c.z*s)/mag*speed-p.vx)*smooth;p.vz+=((c.z*k-c.x*s)/mag*speed-p.vz)*smooth;
 const overlaps=(x,z,b)=>Math.abs(x-b.x)<b.w/2+.34&&Math.abs(z-b.z)<b.d/2+.34;
 const nearby=(x,z)=>[...new Set([...map.near(x-.34,z-.34),...map.near(x+.34,z+.34),...map.near(x-.34,z+.34),...map.near(x+.34,z-.34),...walls])];
 function move(x,z){for(const b of nearby(x,z))if(overlaps(x,z,b)&&b.y+b.h/2>p.y+.29&&b.y-b.h/2<p.y+height-.03)return false;return true;}
 const x=clamp(p.x+p.vx*d,-315,315),z=clamp(p.z+p.vz*d,-315,315);
 if(move(x,p.z))p.x=x;if(move(p.x,z))p.z=z;
 if(!p.air&&!down&&(c.keys&4)&&!p.jump){p.vy=8;p.air=true;}p.jump=!!(c.keys&4);
 let floor=map.height(p.x,p.z);p.vy=Math.max(-38,p.vy-25*d);let y=p.y+p.vy*d;
 for(const b of nearby(p.x,p.z))if(overlaps(p.x,p.z,b)){
  const top=b.y+b.h/2,bottom=b.y-b.h/2;
  if(top<=p.y+.29)floor=Math.max(floor,top);
  if(p.vy>0&&p.y+height<=bottom+.05&&y+height>=bottom){p.vy=0;y=bottom-height;}
 }
 p.air=y>floor+.04;p.y=Math.max(y,floor);if(!p.air)p.vy=0;
 p.yaw=c.yaw;p.pitch=c.pitch;p.duck=duck;p.speed=Math.hypot(p.vx,p.vz);
}
const neutral=()=>({x:0,z:0,yaw:0,pitch:0,keys:0,slot:0,seq:0});
export function makeMatch(room,map){
 const ps=room.players.map((m,i)=>{const a=i*2.39996,r=2+Math.sqrt(i)*1.2,x=Math.sin(a)*r,z=Math.cos(a)*r,hp=perk(m,'Polux')?120:100;return {...m,i,x,z,y:map.height(x,z),vx:0,vz:0,vy:0,yaw:0,pitch:0,hp,max:hp,life:0,bleed:0,rev:0,stage:0,guns:[-1,-1,-1],ammo:[0,0,0],reserve:0,med:0,gloo:0,slot:0,reload:0,heal:0,cool:0,flashes:0,kills:0,c:neutral(),prev:0};});
 return {ps,map,mode:room.mode,walls:[],loot:map.loot.map(p=>({...p,on:true})),t:0,zone:{x:0,z:0,r:310},winner:'',tick:0};
}
function eliminate(g,p){if(p.life===2)return;p.life=2;p.hp=0;p.rev=0;for(const [i,type] of p.guns.entries())if(type>=0)g.loot.push({x:p.x+i*.6,z:p.z,y:p.y+.4,type,on:true});}
function damage(g,p,n,by){
 if(p.life===2)return;if(p.life===1)p.bleed-=n*.4;else p.hp-=n;
 if(p.life===0&&p.hp<=0){p.hp=0;if(g.mode==='teams'&&g.ps.some(q=>q!==p&&q.team===p.team&&q.life===0)){p.life=1;p.bleed=25;}else eliminate(g,p);if(by)by.kills++;}
 if(p.life===1&&p.bleed<=0)eliminate(g,p);
}
function rayBox(o,v,b,max){let lo=0,hi=max;for(const [axis,dim] of [['x','w'],['y','h'],['z','d']]){
 const a=b[axis]-b[dim]/2-o[axis],z=b[axis]+b[dim]/2-o[axis];if(Math.abs(v[axis])<.00001){if(a>0||z<0)return Infinity;continue;}
 const u=a/v[axis],k=z/v[axis];lo=Math.max(lo,Math.min(u,k));hi=Math.min(hi,Math.max(u,k));if(lo>hi)return Infinity;
 }return lo;}
function fire(g,p){
 const gun=p.guns[p.slot],spec=weapons[gun];if(!spec||p.cool||p.reload||p.ammo[p.slot]<=0)return;
 p.ammo[p.slot]--;p.cool=spec[2];p.flashes++;
 const o={x:p.x,y:p.y+(p.duck?.78:1.42),z:p.z};
 for(let i=0;i<(gun===4||gun===5?8:1);i++){
  const spread=(gun===4||gun===5?.09:.008)*(p.duck?.5:1),a=p.yaw+(Math.random()-.5)*spread,k=p.pitch+(Math.random()-.5)*spread,v={x:Math.sin(a)*Math.cos(k),z:Math.cos(a)*Math.cos(k),y:Math.sin(k)};
  let dist=spec[4],target=null;const blocks=new Set(g.walls);
  for(let j=0;j<dist+7;j+=5){const x=o.x+v.x*j,z=o.z+v.z*j;if(o.y+v.y*j<g.map.height(x,z)){dist=j;break;}for(const b of g.map.near(x,z))blocks.add(b);}
  for(const b of blocks){const t=rayBox(o,v,b,dist);if(t<dist){target=b;dist=t;}}
  for(const q of g.ps){if(q.stage!==LANDED||p===q||q.life===2||g.mode==='teams'&&q.team===p.team)continue;const h=q.duck?1:1.8;
   const t=rayBox(o,v,{x:q.x,y:q.y+h/2,z:q.z,w:.86,h,d:.86},dist);if(t<dist){dist=t;target=q;}}
  if(target?.life!=null)damage(g,target,spec[1],p);else if(target?.wall)target.hp-=spec[1];
 }
}
export function advance(g){
 if(g.winner)return;g.tick++;g.t=Math.max(0,g.tick*dt-WAIT-FLIGHT-10);
 const phase=Math.min(3,Math.floor(g.t/45)),u=clamp((g.t%45-18)/27,0,1),radii=[310,220,135,66,19],cx=[0,24,-7,6,12],cz=[0,-20,10,21,14];
 g.zone={phase,x:cx[phase]+(cx[phase+1]-cx[phase])*u,z:cz[phase]+(cz[phase+1]-cz[phase])*u,r:radii[phase]+(radii[phase+1]-radii[phase])*u};
 if(g.t>=180)g.zone={phase:3,x:12,z:14,r:Math.max(1,19-(g.t-180)*.4)};
 for(const p of g.ps){if(p.life===2)continue;
  if(deploy(g,p,dt,motion))continue;
  let c=p.c;if(p.bot&&(g.tick+p.i)%8===0){
   const q=g.ps.filter(q=>q!==p&&q.life!==2&&(g.mode==='solo'||p.team!==q.team)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
   if(q){const outside=Math.hypot(p.x-g.zone.x,p.z-g.zone.z)>g.zone.r*.87,dx=(outside?g.zone.x:q.x)-p.x,dz=(outside?g.zone.z:q.z)-p.z,l=Math.hypot(dx,dz);
   c.yaw=Math.atan2(dx,dz)+Math.sin(g.t+p.i)*.024;c.pitch=Math.atan2(q.y-p.y,l||1);c.z=l>14?1:.1;c.x=Math.sin(g.t*.65+p.i)*.65;c.keys=(l<95&&!outside?1:2)|(p.ammo[p.slot]===0?16:0)|(Math.random()<.08?4:0)|64|256;}
  }
  if(p.bot && p.guns.every(id=>id<0)){
    if(!p.targetLoot?.on || g.tick%45===p.i%45){
      let best=Infinity;p.targetLoot=null;
      for(const l of g.loot){const d=Math.hypot(l.x-p.x,l.z-p.z)+Math.abs(l.y-p.y)*9;
        if(l.on && l.type<8 && d<best){best=d;p.targetLoot=l;}}
    }
    const l=p.targetLoot;if(l){c.yaw=Math.atan2(l.x-p.x,l.z-p.z);c.x=0;c.z=1;c.keys=66;}
  }
  motion(p,c,g.map,g.walls,dt);p.cool=Math.max(0,p.cool-dt);
  if(Math.hypot(p.x-g.zone.x,p.z-g.zone.z)>g.zone.r)damage(g,p,(2+phase*2)*dt);
  if(p.life===1){p.bleed-=dt;if(p.bleed<=0)eliminate(g,p);continue;}if(p.life===2)continue;
  if(c.slot!==p.slot&&p.guns[c.slot]>=0){p.slot=c.slot;p.reload=0;}
  const spec=weapons[p.guns[p.slot]];
  if(p.reload>0){p.reload-=dt;if(p.reload<=0){p.reload=0;const n=Math.min(spec[3]-p.ammo[p.slot],p.reserve);p.ammo[p.slot]+=n;p.reserve-=n;}}
  if(spec&&c.keys&16&&!p.reload&&p.reserve&&p.ammo[p.slot]<spec[3])p.reload=1.5;
  if(c.keys&1)fire(g,p);
  if(c.keys&32&&!(p.prev&32)&&p.gloo){const x=p.x+Math.sin(c.yaw)*3,z=p.z+Math.cos(c.yaw)*3,y=g.map.height(x,z);
   if(!g.map.near(x,z).some(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(z-b.z)<b.d/2+1)&&!g.ps.some(q=>q.life!==2&&Math.hypot(q.x-x,q.z-z)<2)){p.gloo--;g.walls.push({x,y:y+1.35,z,w:Math.abs(Math.cos(c.yaw))*4+.55,h:2.7,d:Math.abs(Math.sin(c.yaw))*4+.55,hp:350,wall:true});}}
  if(c.keys&64){const l=g.loot.find(l=>l.on&&Math.hypot(l.x-p.x,l.z-p.z,l.y-p.y)<2.8);if(l){l.on=false;if(l.type<8){const s=l.type===7?2:p.guns[0]<0?0:p.guns[1]<0?1:Math.min(1,p.slot);p.reload=0;p.slot=s;p.reserve+=weapons[l.type][3];p.guns[s]=l.type;p.ammo[s]=weapons[l.type][3];}else if(l.type===8)p.med++;else if(l.type===9)p.gloo++;else if(l.type===11){p.med++;p.hp=Math.min(p.max,p.hp+(perk(p,'Artemis')?12:6));}else p.reserve+=40;}}
  if(c.keys&128&&p.med&&p.hp<p.max){p.heal+=dt;if(p.heal>(perk(p,'Artemis')?1.8:3)){p.hp=Math.min(p.max,p.hp+50);p.med--;p.heal=0;}}else p.heal=0;
  p.prev=c.keys;
 }
 for(const q of g.ps)q.helping=0;
 for(const p of g.ps.filter(q=>q.life===1)){const helper=g.ps.find(q=>q.life===0&&q.team===p.team&&(q.c.keys&256)&&Math.hypot(q.x-p.x,q.z-p.z,q.y-p.y)<2.5);
  p.rev=helper?p.rev+dt/(perk(helper,'Castor')?2.6:4):0;if(helper)helper.helping=p.rev;if(p.rev>=1){p.life=0;p.hp=p.max*.35;p.rev=0;}
  if(!g.ps.some(q=>q.team===p.team&&q.life===0))eliminate(g,p);}
 g.walls=g.walls.filter(w=>w.hp>0);const live=g.ps.filter(q=>q.life===0);
 if(g.mode==='solo'?live.length<=1:new Set(live.map(q=>q.team)).size<=1)g.winner=live.length?(g.mode==='solo'?live[0].name:live[0].team==='red'?'Equipo rojo':'Equipo azul'):'Empate';
}
