// Shared timeline; only the host advances phase changes and accepts landings.
export const WAIT = 12, FLIGHT = 26, ALTITUDE = 115;
export const STAGING = 0, SEATED = 1, DIVING = 2, CANOPY = 3, LANDED = 4;
export function planeAt(name, age) {
  const along = -296 + 592 * Math.max(0, Math.min(1, (age - WAIT) / FLIGHT));
  const angle = { Bosa: .82, Chapinero: -.55, Usme: 1.74 }[name];
  return { x: along * Math.sin(angle), z: along * Math.cos(angle), y: ALTITUDE, angle };
}
function surface(map,x,z) {
  let h = map.height(x,z);
  for(const b of map.near(x,z)) if(Math.abs(b.x-x)<b.w/2+.32 && Math.abs(b.z-z)<b.d/2+.32) h=Math.max(h,b.y+b.h/2);
  return h;
}
export function deploy(g,p,dt,walk) {
  if(p.stage === LANDED) return false;
  const age=g.tick*dt, c=p.c, jump=Boolean(c.keys&4), pressed=jump&&!p.jumpHeld;
  p.jumpHeld=jump;
  if(age<WAIT) {
    if(p.bot){ c.yaw=p.i+age*.29; c.z=.36; }
    walk(p,c,g.map,[],dt);
    p.x=Math.max(-22,Math.min(22,p.x));p.z=Math.max(-22,Math.min(22,p.z));
    return true;
  }
  if(p.stage<=SEATED){
    const pose=planeAt(g.map.name,age);
    Object.assign(p,{stage:SEATED,x:pose.x,y:pose.y,z:pose.z,yaw:pose.angle,speed:0,air:true});
    const botJump=2+((p.i*17)%44)*.48;
    if(age>=WAIT+FLIGHT || (p.bot?age>=WAIT+botJump:pressed&&age>WAIT+.7)){
      p.stage=DIVING;p.vy=-9;
    }
    return true;
  }
  const steer=p.bot?1:Math.min(1,Math.hypot(c.x,c.z)),a=p.bot?p.i*2.4:c.yaw+Math.atan2(c.x,c.z);
  const speed=p.stage===DIVING?14:10;
  const nx=Math.max(-312,Math.min(312,p.x+Math.sin(a)*speed*steer*dt)),nz=Math.max(-312,Math.min(312,p.z+Math.cos(a)*speed*steer*dt));
  const h=surface(g.map,nx,nz);
  if(p.stage===DIVING && (p.y-h<=29 || pressed))p.stage=CANOPY;
  p.vy=p.stage===DIVING?Math.max(-33,p.vy-12*dt):-6.5;
  p.yaw=p.bot?a:c.yaw;p.x=nx;p.z=nz;p.y+=p.vy*dt;p.speed=speed*steer;
  if(p.y<=h){Object.assign(p,{stage:LANDED,y:h,vy:0,vx:0,vz:0,speed:0,air:false,jump:jump});}
  return true;
}
