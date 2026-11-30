import * as T from 'three';
// Pool fijo. Los impactos y destellos reutilizan los mismos vértices durante toda la ronda.
export class Sparks{
 constructor(scene){
  this.n=420;this.cursor=0;this.data=new Float32Array(this.n*3);this.vel=new Float32Array(this.n*3);this.life=new Float32Array(this.n);this.data.fill(-2000);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(this.data,3));this.points=new T.Points(g,new T.PointsMaterial({color:0xffdc80,size:.15,transparent:true,opacity:.94,depthWrite:false}));this.points.frustumCulled=false;scene.add(this.points);
 }
 burst(x,y,z,n){for(let j=0;j<n;j++){const i=this.cursor++%this.n,k=i*3;this.data[k]=x;this.data[k+1]=y;this.data[k+2]=z;this.vel[k]=(Math.random()-.5)*5;this.vel[k+1]=Math.random()*3.5;this.vel[k+2]=(Math.random()-.5)*5;this.life[i]=.12+Math.random()*.2;}}
 shot(p){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),y=p.y+(p.duck?.74:1.40);this.burst(p.x+s*.7,y,p.z+c*.7,7);
 for(let i=1;i<12;i++)this.burst(p.x+s*i,y+i*Math.sin(p.pitch),p.z+c*i,1);}
 update(d){for(let i=0;i<this.n;i++){if(this.life[i]<=0)continue;this.life[i]-=d;const k=3*i;if(this.life[i]<=0){this.data[k+1]=-2000;continue;}this.vel[k+1]-=7*d;for(let j=0;j<3;j++)this.data[k+j]+=this.vel[k+j]*d;}this.points.geometry.attributes.position.needsUpdate=true;}
}
