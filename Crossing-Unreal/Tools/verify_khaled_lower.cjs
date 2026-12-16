function makeLower(){
 const V=[],F=[],parts=[];
 function shell(name,rings,material){
  const n=24,k=rings.length,offset=V.length;
  // Each ring has center X,Y, height, width radius, depth radius.
  for(let layer=0;layer<2;layer++)for(const [x,y,z,rx,ry] of rings)for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n,t=layer*.045;
   V.push([x+(rx-t)*Math.cos(a),y+(ry-t)*Math.sin(a),z].map(v=>+v.toFixed(6)));
  }
  const id=(l,r,i)=>offset+l*k*n+r*n+i%n+1;
  const first=F.length;
  const add=(ids,mat)=>F.push({ids,mat,name});
  for(let r=0;r<k-1;r++)for(let i=0;i<n;i++){
   const j=i+1;
   add([id(0,r,i),id(0,r,j),id(0,r+1,j),id(0,r+1,i)],material(r));
   add([id(1,r,i),id(1,r+1,i),id(1,r+1,j),id(1,r,j)],material(r));
  }
  for(let i=0;i<n;i++){
   add([id(0,0,i),id(1,0,i),id(1,0,i+1),id(0,0,i+1)],material(0));
   add([id(0,k-1,i+1),id(1,k-1,i+1),id(1,k-1,i),id(0,k-1,i)],material(k-2));
  }
  parts.push({name,firstVertex:offset+1,lastVertex:V.length,faces:F.length-first});
 }
 // Local leg space, normalized to thigh-to-ankle length. +Z up, +Y forward.
 for(const side of ["Left","Right"]){
  const x=side==="Left"?.22:-.22;
  shell(side+"Trouser",[[x,0,-.91,.135,.14],[x,0,-.86,.15,.15],[x,0,-.63,.16,.17],[x,0,-.48,.165,.18],[x,0,-.27,.19,.21],[x,0,-.04,.205,.23],[x,0,.03,.205,.23]],r=>r===0||r===5?"Stitch":"Linen");
  shell(side+"Boot",[[x,.105,-1.08,.15,.27],[x,.105,-1.045,.16,.28],[x,.095,-1.005,.16,.27],[x,.01,-.94,.145,.16],[x,0,-.87,.145,.15],[x,0,-.79,.155,.155]],r=>r===0?"Sole":r===4?"Stitch":"Leather");
 }
 let obj="# Original lower wardrobe candidate; leg-length normalized\nmtllib Khaled_Lower.mtl\n"+V.map(v=>"v "+v.join(" ")).join("\n")+"\n";let name="",mat="";
 for(const f of F){if(name!==f.name){name=f.name;obj+="o "+name+"\n";}if(mat!==f.mat){mat=f.mat;obj+="usemtl "+mat+"\n";}obj+="f "+f.ids.join(" ")+"\n";}
 return {V,F,parts,obj};
}
function validate(g){
 const edges=new Map(),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 let volume=0;
 for(const f of g.F){if(new Set(f.ids).size!==4||f.ids.some(i=>i<1||i>g.V.length))throw Error("bad indices");
 const [a,b,c,d]=f.ids.map(i=>g.V[i-1]);for(const [p,q,r] of [[a,b,c],[a,c,d]]){if(Math.hypot(...cross(sub(q,p),sub(r,p)))<1e-10)throw Error("degenerate");volume+=dot(p,cross(q,r))/6;}
 for(let i=0;i<4;i++){const a=f.ids[i],b=f.ids[(i+1)%4],key=[Math.min(a,b),Math.max(a,b)].join(":");const e=edges.get(key)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(key,e);}
 }
 if(g.V.some(v=>v.some(n=>!Number.isFinite(n)))||[...edges.values()].some(e=>e[0]!==2||e[1]!==0)||volume<=0)throw Error("invalid shell");
 return {vertices:g.V.length,quads:g.F.length,edges:edges.size,parts:g.parts.length,volume};
}
const fs=require('node:fs'),path=require('node:path');const g=makeLower();console.log(validate(g));if(g.obj!==fs.readFileSync(path.join(__dirname,'../ArtSource/Wardrobe/Khaled_Lower.obj'),'utf8'))throw Error('Lower wardrobe source differs');
