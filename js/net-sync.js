// Estados cuantizados de los actores; las revisiones del escenario se envían por separado.
export function pack(g){
 const data=new ArrayBuffer(24+g.ps.length*34),v=new DataView(data);v.setUint8(0,2);v.setFloat32(19,g.tick/30);v.setUint8(1,g.ps.length);v.setFloat32(2,g.t);v.setFloat32(6,g.zone.x);v.setFloat32(10,g.zone.z);v.setFloat32(14,g.zone.r);v.setUint8(18,g.zone.phase);
 for(const p of g.ps){let j=24+p.i*34;for(const n of [p.x,p.y,p.z,p.yaw,p.pitch]){v.setInt16(j,Math.round(n*(j<24+p.i*34+6?64:1000)));j+=2;}
 for(const n of [p.hp,p.life,p.bleed,p.rev*100,p.speed,p.slot,p.ammo[p.slot],p.gloo,p.med,p.kills,p.flashes%256,p.duck,p.air,...p.guns.map(n=>n+1),p.reload*60,p.heal*60])v.setUint8(j++,Math.max(0,n));v.setUint8(j+3,p.stage);v.setUint16(j,p.c.seq%65536);v.setUint8(j+2,Math.round(100*(p.helping||0)));}
 return data;
}
export function read(bytes,g){const v=new DataView(bytes);if(v.getUint8(0)!==2||v.byteLength!==24+34*g.ps.length)return;
 g.tick=Math.round(v.getFloat32(19)*30);g.t=v.getFloat32(2);g.zone={x:v.getFloat32(6),z:v.getFloat32(10),r:v.getFloat32(14),phase:v.getUint8(18)};
 for(const p of g.ps){let j=24+p.i*34;for(const [i,n] of ['x','y','z','yaw','pitch'].entries()){p[n]=v.getInt16(j)/(i<3?64:1000);j+=2;}
 for(const n of ['hp','life','bleed','rev','speed','slot','clip','gloo','med','kills','flashes','duck','air'])p[n]=v.getUint8(j++);p.rev/=100;p.ammo[p.slot]=p.clip;
 for(let i=0;i<3;i++)p.guns[i]=v.getUint8(j++)-1;p.reload=v.getUint8(j++)/60;p.heal=v.getUint8(j++)/60;p.stage=v.getUint8(j+3);p.ack=v.getUint16(j);p.helping=v.getUint8(j+2)/100;}}
export function command(c){return new Float32Array([c.x,c.z,c.yaw,c.pitch,c.keys,c.slot,c.seq]).buffer;}
export function decode(b){if(b.byteLength!==28)return;const [x,z,yaw,pitch,keys,slot,seq]=new Float32Array(b);if(![x,z,yaw,pitch,keys,slot,seq].every(Number.isFinite)||Math.abs(x)>1||Math.abs(z)>1||Math.abs(pitch)>1.5||slot<0||slot>2)return;return{x,z,yaw,pitch,keys:keys|0,slot:slot|0,seq:seq|0};}
