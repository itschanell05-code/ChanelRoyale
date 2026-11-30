export function district(name){
 let seed={Bosa:312,Chapinero:85,Usme:713}[name];const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const blocks=[],ornaments=[],loot=[];
 const raw=(x,z)=>{
   if(name==='Bosa')return 5*Math.sin(x*.017)+3*Math.cos((x+z)*.034);
   if(name==='Chapinero')return 11*Math.sin((x+z)*.014)+8*Math.cos(z*.021)+13*Math.exp(-((x-70)**2+(z+105)**2)/8000);
   return 17*Math.sin(x*.016)*Math.cos(z*.013)+8*Math.sin((x-z)*.029)+16*Math.exp(-((x+115)**2+(z-60)**2)/6200);
 };
 // Each building sits on a level terrace blended into the surrounding hillside.
 const height=(x,z)=>{
   const cx=Math.round((x-19)/70)*70+19,cz=Math.round((z-20)/70)*70+20;
   const t=Math.max(0,Math.min(1,(Math.max(Math.abs(x-cx),Math.abs(z-cz))-15)/14));
   return raw(cx,cz)+(raw(x,z)-raw(cx,cz))*t*t*(3-2*t);
 };
 const box=(x,y,z,w,h,d,mat)=>blocks.push({x,y,z,w,h,d,mat});
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
  const x=i*70+14+rnd()*10,z=j*70+16+rnd()*8,y=height(x,z),w=name==='Chapinero'?16:12,d=12,mat=name==='Bosa'?'brick':name==='Usme'?'stone':'white';
  const floors=name==='Bosa'&&Math.abs(i+j)%2===0?3:2;
  box(x,y-.65,z,w,1.3,d,'stone');
  for(let f=0;f<floors;f++){
   const base=y+f*3.6;
   for(const s of [-1,1]){
    for(const side of [-1,1])box(x+s*w/2,base+1.7,z+side*4.25,.38,3.4,3.5,mat);
    box(x+s*w/2,base+.5,z,.38,1,5,mat);box(x+s*w/2,base+2.95,z,.38,.9,5,mat);
    for(const k of [-1,1])box(x+k*(w/4+.9),base+1.7,z+s*d/2,w/2-1.8,3.4,.38,mat);
    if(s===1&&name!=='Usme')box(x,base+2.95,z+s*d/2,3.6,.9,.38,mat);
   }
   box(x-1.6,base+3.48,z,w-3.2,.24,d,'wood');
   box(x+w/2-1.6,base+3.48,z+4.9,3.2,.24,2.2,'wood');
   for(let k=0;k<18;k++)box(x+w/2-1.6,base+(k+1)*.1,z-5+k*.50,2.6,(k+1)*.20,.52,'wood');
   loot.push({x:x-2,y:base+.5,z:z+1,type:(i*i+j*j+f)%11});
  }
  for(let k=0;k<4;k++){
   const a=x-14-rnd()*15,b=z-12+rnd()*36,h=height(a,b),tree=name==='Chapinero'||rnd()>.65;
   ornaments.push({x:a,y:h,z:b,tree,size:1+rnd()*2});box(a,h+(tree?2:.8),b,tree?1.1:2.4,tree?4:1.6,tree?1.1:2.4,'invisible');
  }
  if(name!=='Chapinero')for(let k=0;k<4;k++)box(x-11+k*1.5,y+.55,z-13,1.52,1.1+rnd()*1.4,.7,mat);
  if(name==='Usme')box(x-2,y+7.32,z-1,7,.15,6,'zinc');
  loot.push({x,y:height(x,z-8)+.45,z:z-8,type:Math.floor(rnd()*8)});
  loot.push({x:x-8,y:height(x-8,z-7)+.5,z:z-7,type:Math.floor(rnd()*12)});
 }
 // Índice local para movimiento, proyectiles y selección del suelo.
 const cells=new Map(),key=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12);
 for(const b of blocks)for(let x=Math.floor((b.x-b.w/2)/12);x<=Math.floor((b.x+b.w/2)/12);x++)for(let z=Math.floor((b.z-b.d/2)/12);z<=Math.floor((b.z+b.d/2)/12);z++){
  const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);
 }
 function near(x,z){return cells.get(key(x,z))||[];}
 return {name,blocks,ornaments,loot,height,near};
}
