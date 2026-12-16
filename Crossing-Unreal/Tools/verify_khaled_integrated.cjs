// Validate the complete committed source wardrobe, not an in-engine character.
function verifyMesh(obj){
 const v=[],f=[],edges=new Map(),materials=new Set(),parts=new Set();let volume=0;
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]);
 for(const line of obj.split("\n")){
  const [key,...a]=line.trim().split(/\s+/);
  if(key==="v"){const p=a.map(Number);if(p.length!==3||p.some(x=>!Number.isFinite(x)))throw Error("vertex");v.push(p);}
  if(key==="o")parts.add(a.join(" "));
  if(key==="usemtl")materials.add(a.join(" "));
  if(key==="f"){const ids=a.map(Number);if(![3,4].includes(ids.length)||new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||i<1||i>v.length))throw Error("face");
   const p=ids.map(i=>v[i-1]);for(let j=1;j<p.length-1;j++){if(Math.hypot(...cross(sub(p[j],p[0]),sub(p[j+1],p[0])))<1e-10)throw Error("degenerate");volume+=dot(p[0],cross(p[j],p[j+1]))/6;}
   for(let j=0;j<ids.length;j++){const a=ids[j],b=ids[(j+1)%ids.length],k=[Math.min(a,b),Math.max(a,b)].join(":");const e=edges.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);}f.push(ids);
  }
 }
 if(!v.length||!f.length||!parts.size||!materials.size||volume<=0||[...edges.values()].some(e=>e[0]!==2||e[1]!==0))throw Error("not closed oriented shells");
 return {vertices:v.length,faces:f.length,edges:edges.size,parts:parts.size,materials:[...materials].sort()};
}
function makeAccessories(){
 const v=[],f=[];
 function box(name,center,size,mat){
  const n=v.length;
  for(const [x,y,z] of [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])v.push([x,y,z].map((x,i)=>+(center[i]+x*size[i]/2).toFixed(5)));
  for(const ids of [[1,4,3,2],[5,6,7,8],[1,2,6,5],[2,3,7,6],[3,4,8,7],[4,1,5,8]])f.push({name,mat,ids:ids.map(i=>i+n)});
 }
 box("BuckleLeft",[-2.9,18,6],[1,1.5,7],"Brass");
 box("BuckleRight",[2.9,18,6],[1,1.5,7],"Brass");
 box("BuckleTop",[0,18,9.1],[4.8,1.5,.8],"Brass");
 box("BuckleBottom",[0,18,2.9],[4.8,1.5,.8],"Brass");
 box("BuckleTongue",[0,18.8,6],[5.1,.6,.6],"Brass");
 box("Pouch",[17,12,-.4],[10,6,12],"Leather");
 box("PouchFlap",[17,15.4,3],[10.5,1.3,5],"Leather");
 box("PouchButton",[17,16.3,1.4],[1.5,.7,1.5],"Brass");
 let obj="# Original candidate belt accessories; same units as upper wardrobe\nmtllib Khaled_Accessories.mtl\n"+v.map(p=>"v "+p.join(" ")).join("\n")+"\n";let name="";
 for(const p of f){if(name!==p.name){name=p.name;obj+="o "+name+"\nusemtl "+p.mat+"\n";}obj+="f "+p.ids.join(" ")+"\n";}
 return obj;
}
const fs=require('node:fs'),path=require('node:path');
const names=["Khaled_Wardrobe","Khaled_Hair","Khaled_Lower","Khaled_Accessories"];
const dir=path.join(__dirname,'../ArtSource/Wardrobe');
for(const n of names){const obj=fs.readFileSync(path.join(dir,n+'.obj'),'utf8');const mtl=fs.readFileSync(path.join(dir,n+'.mtl'),'utf8');const result=verifyMesh(obj);for(const mat of result.materials)if(!mtl.split(/\r?\n/).includes('newmtl '+mat))throw Error('Missing material '+mat);if(n==='Khaled_Accessories'&&obj!==makeAccessories())throw Error('Accessory source mismatch');console.log(n,result);}
