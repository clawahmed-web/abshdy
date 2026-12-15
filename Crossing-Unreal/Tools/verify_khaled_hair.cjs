function makeHair(){
 const V=[],F=[],N=32,R=8;
 const round=x=>Number(x.toFixed(6));
 const id=(layer,r,i)=>layer*(1+R*N)+1+(r===0?0:1+(r-1)*N+(i%N));
 for(let layer=0;layer<2;layer++){
  const s=layer===0?1:.94;
  V.push([0,-.22,round(.44+1.32*s)]);
  for(let r=1;r<=R;r++)for(let i=0;i<N;i++){
   const t=2*Math.PI*i/N,front=Math.sin(t),end=1.65-.36*front+.07*Math.cos(2*t),p=end*r/R;
   const wave=1+.035*Math.sin(5*t+2*p)*Math.sin(p)**2;
   V.push([round(s*1.23*Math.sin(p)*Math.cos(t)*wave),round(-.22+s*1.38*Math.sin(p)*front*wave),round(.44+s*1.32*Math.cos(p))]);
  }
 }
 const add=(f,layer)=>F.push(layer?f.reverse():f);
 for(let l=0;l<2;l++){
  for(let i=0;i<N;i++)add([id(l,0,0),id(l,1,i),id(l,1,i+1)],l);
  for(let r=1;r<R;r++)for(let i=0;i<N;i++)add([id(l,r,i),id(l,r+1,i),id(l,r+1,i+1),id(l,r,i+1)],l);
 }
 for(let i=0;i<N;i++)F.push([id(0,R,i),id(1,R,i),id(1,R,i+1),id(0,R,i+1)]);
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 const volume=()=>F.reduce((s,f)=>{for(let j=1;j<f.length-1;j++)s+=dot(V[f[0]-1],cross(V[f[j]-1],V[f[j+1]-1]))/6;return s},0);
 if(volume()<0)for(const f of F)f.reverse();
 const obj="# Provisional original short hair shell; eye-span units, +X left, +Y forward, +Z up\nmtllib Khaled_Hair.mtl\no Khaled_HairCandidate\n"+V.map(v=>"v "+v.join(" ")).join("\n")+"\nusemtl Hair\ns 1\n"+F.map(f=>"f "+f.join(" ")).join("\n")+"\n";
 return {V,F,obj,volume:volume()};
}
function check(g){
 const edges=new Map(),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 if(g.V.some(v=>v.some(n=>!Number.isFinite(n)))||!(g.volume>0))throw Error("invalid volume/vertex");
 for(const f of g.F){
  if(new Set(f).size!==f.length||f.some(i=>i<1||i>g.V.length))throw Error("index");
  const [a,b,c]=f.map(i=>g.V[i-1]);if(Math.hypot(...cross(sub(b,a),sub(c,a)))<1e-8)throw Error("degenerate");
  for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length],k=[Math.min(a,b),Math.max(a,b)].join(":");const e=edges.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);}
 }
 if([...edges.values()].some(e=>e[0]!==2||e[1]!==0))throw Error("nonmanifold");
 return {vertices:g.V.length,faces:g.F.length,edges:edges.size,volume:g.volume};
}
const fs=require('node:fs'),path=require('node:path');const g=makeHair();console.log(check(g));if(g.obj!==fs.readFileSync(path.join(__dirname,'../ArtSource/Wardrobe/Khaled_Hair.obj'),'utf8'))throw Error('Hair source mismatch');
