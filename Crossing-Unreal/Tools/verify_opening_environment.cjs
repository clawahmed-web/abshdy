// Standalone deterministic source mesh and layout QA; not UE acceptance.
function buildMeshes(){
 const result={};
 function model(name,recipe){
  const v=[],f=[];
  function box(c,s){
   const off=v.length;
   for(const a of [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])v.push(a.map((x,i)=>c[i]+x*s[i]/2));
   for(const a of [[1,4,3,2],[5,6,7,8],[1,2,6,5],[2,3,7,6],[3,4,8,7],[4,1,5,8]])f.push(a.map(i=>off+i));
  }
  function lathe(rings,n=16,cx=0,cy=0){
   const off=v.length;
   for(const [z,r] of rings)for(let i=0;i<n;i++){const a=i*2*Math.PI/n;v.push([cx+r*Math.cos(a),cy+r*Math.sin(a),z]);}
   const id=(r,i)=>off+r*n+(i%n)+1;
   for(let r=0;r<rings.length-1;r++)for(let i=0;i<n;i++)f.push([id(r,i),id(r,i+1),id(r+1,i+1),id(r+1,i)]);
   v.push([cx,cy,rings[0][0]],[cx,cy,rings.at(-1)[0]]);
   for(let i=0;i<n;i++){f.push([v.length-1,id(0,i+1),id(0,i)]);f.push([v.length,id(rings.length-1,i),id(rings.length-1,i+1)]);}
  }
  function prism(points,y0,y1){
   const off=v.length,n=points.length;
   for(const y of [y0,y1])for(const [x,z] of points)v.push([x,y,z]);
   f.push(Array.from({length:n},(_,i)=>off+i+1));
   f.push(Array.from({length:n},(_,i)=>off+2*n-i));
   for(let i=0;i<n;i++){const j=(i+1)%n;f.push([off+i+1,off+n+i+1,off+n+j+1,off+j+1]);}
  }
  recipe({box,lathe,prism});
  const rounded=v.map(p=>p.map(n=>+n.toFixed(5)));
  let obj="# Original Crossing environment source; centimeters, Z up\n";
  obj+=rounded.map(p=>"v "+p.join(" ")).join("\n")+"\n";
  const uv=[],faces=[];
  for(const face of f){
   const p=face.map(i=>rounded[i-1]),a=p[1].map((x,i)=>x-p[0][i]),b=p[2].map((x,i)=>x-p[0][i]);
   const n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
   const axis=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),axes=[0,1,2].filter(i=>i!==axis);
   faces.push(face.map((i,j)=>{uv.push([p[j][axes[0]]/100,p[j][axes[1]]/100]);return i+"/"+uv.length}).join(" "));
  }
  obj+=uv.map(p=>"vt "+p.map(n=>+n.toFixed(6)).join(" ")).join("\n")+"\no SM_"+name+"\n"+faces.map(x=>"f "+x).join("\n")+"\n";
  result[name]=obj;
 }
 model("Wheat",({lathe})=>{for(let i=0;i<7;i++){const x=(i%3-1)*11,y=(Math.floor(i/3)-1)*10,h=45+(i*17)%25;lathe([[0,1.1],[h,0.8]],6,x,y);lathe([[h-11,1.1],[h-6,3.4],[h+1,2.5],[h+5,.6]],8,x,y);}});
 model("Palm",({lathe})=>{lathe([[0,12],[30,10],[90,8],[155,7],[200,8]],12);for(let i=0;i<7;i++){const a=i*2*Math.PI/7;for(let j=1;j<=3;j++){const d=j*19;lathe([[205-j*3,8-j],[220-j*7,10-j]],8,d*Math.cos(a),d*Math.sin(a));}}lathe([[194,18],[207,23],[226,13]],12);});
 model("Jar",({lathe})=>{lathe([[0,15],[8,20],[24,27],[44,25],[54,14],[60,12],[64,15],[68,15]],20);});
 model("Capital",({lathe,box})=>{lathe([[0,28],[7,30],[20,35],[28,33],[38,45]],20);box([0,0,44],[90,90,12]);});
 model("Arch",({prism})=>{const inner=90,outer=122,n=12;for(let i=0;i<n;i++){const a=i*Math.PI/n,b=(i+1)*Math.PI/n;prism([[inner*Math.cos(a),inner*Math.sin(a)],[outer*Math.cos(a),outer*Math.sin(a)],[outer*Math.cos(b),outer*Math.sin(b)],[inner*Math.cos(b),inner*Math.sin(b)]],-10,10);}});
 model("Crate",({box})=>{box([0,0,25],[48,40,50]);for(const y of [-21,21])for(const x of [-20,20])box([x,y,25],[7,3,50]);for(const z of [4,46])box([0,0,z],[51,43,4]);});
 model("Bench",({box})=>{box([0,0,41],[110,34,8]);for(const x of [-42,42])box([x,0,19],[12,28,38]);});
 model("Lantern",({lathe,box})=>{lathe([[0,12],[5,14],[10,11]],12);lathe([[34,11],[39,15],[46,3]],12);for(const x of [-8,8])for(const y of [-8,8])box([x,y,22],[2,2,26]);lathe([[10,7],[34,7]],12);});
 return result;
}
function validateMesh(source){
 const v=[],uv=[],faces=[],edges=new Map();let volume=0;
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 for(const line of source.split("\n")){
  const [k,...args]=line.trim().split(/\s+/);
  if(k==="v"||k==="vt"){const p=args.map(Number);if(p.length!==(k==="v"?3:2)||p.some(x=>!Number.isFinite(x)))throw Error("invalid coordinate");(k==="v"?v:uv).push(p);}
  if(k==="f"){
   const pairs=args.map(s=>s.split("/").map(Number)),ids=pairs.map(x=>x[0]);
   if(ids.length<3||ids.length>4||new Set(ids).size!==ids.length||pairs.some(([a,b])=>!Number.isInteger(a)||a<1||a>v.length||!Number.isInteger(b)||b<1||b>uv.length))throw Error("face indices");
   const p=ids.map(i=>v[i-1]);
   for(let i=1;i<p.length-1;i++){if(Math.hypot(...cross(sub(p[i],p[0]),sub(p[i+1],p[0])))<1e-8)throw Error("degenerate");volume+=dot(p[0],cross(p[i],p[i+1]))/6;}
   for(let j=0;j<ids.length;j++){const a=ids[j],b=ids[(j+1)%ids.length],key=Math.min(a,b)+":"+Math.max(a,b);const e=edges.get(key)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(key,e);}
   faces.push(ids);
  }
 }
 if(!v.length||!faces.length||volume<=0||[...edges.values()].some(x=>x[0]!==2||x[1]!==0))throw Error("invalid mesh shell");
 return {vertices:v.length,faces:faces.length,edges:edges.size,uv:uv.length};
}
const bounds=[[-1000,1130,650],[3000,7000,1100],[7700,9300,600],[10000,11600,600]],existing=[14,12,0,0];
function verifyPlacements(rows,names){
 const counts=[0,0,0,0],keys=new Set();
 for(const row of rows){
  const [cell,mesh,mat,x,y,z,w,d,h,yaw]=row;
  if(!Number.isInteger(cell)||cell<0||cell>=4||!names.includes(mesh)||!["Earth","Sand","Stone","Crop","Wood","Gold"].includes(mat)||![x,y,z,w,d,h,yaw].every(Number.isFinite)||Math.min(w,d,h)<=0||Math.max(w,d,h)>400)throw Error("placement invalid");
  const [lo,hi,side]=bounds[cell],radius=Math.hypot(w,d)/2;
  if(x-radius<lo||x+radius>hi||Math.abs(y)+radius>side)throw Error("outside floor "+row);
  if(z<100&&Math.abs(y)-radius<180)throw Error("central route intrusion "+row);
  if(z< -95||z+h>650)throw Error("vertical bounds");
  const key=[cell,x,y,z].join(":");if(keys.has(key))throw Error("duplicate placement");keys.add(key);
  counts[cell]++;
 }
 if(counts.some((n,i)=>n+existing[i]>32||!n))throw Error("cell budget");
 return counts;
}
function negativeTests(rows,names){
 let negative=0;
 for(const mutate of [r=>r[0][1]="Missing",r=>r[0][3]=-9999,r=>r[0][4]=0,r=>r[0][6]=0,r=>r.push([...r[0]]),r=>r[0][0]=4,r=>r[0][5]=-100]){
  const r=rows.map(x=>[...x]);mutate(r);let rejected=false;try{verifyPlacements(r,names)}catch(e){rejected=true}if(!rejected)throw Error("negative placement accepted");negative++;
 }
 return negative;
}
function generateHeader(rows){
 return '#pragma once\n#include "CoreMinimal.h"\n// Optional noncolliding decoration only; generated from OpeningDecorPlan.json.\nnamespace CrossingOpeningDecorPlan {\nstruct Placement { int Cell; const TCHAR* Mesh; const TCHAR* Surface; double X,Y,Z,W,D,H,Yaw; };\ninline constexpr Placement Items[]={\n'+rows.map(r=>` {${r[0]},TEXT("${r[1]}"),TEXT("${r[2]}"),${r.slice(3).join(",")}},`).join("\n")+'\n};\n}\n';
}
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
const models=buildMeshes();for(const [n,s] of Object.entries(models)){if(s!==fs.readFileSync(path.join(root,'ArtSource/OpeningEnvironment/SM_'+n+'.obj'),'utf8'))throw Error('Source mismatch '+n);console.log(n,validateMesh(s));}
const rows=JSON.parse(fs.readFileSync(path.join(root,'Design/OpeningDecorPlan.json'),'utf8')).placements;
console.log('New decor per cell:',verifyPlacements(rows,Object.keys(models)));
console.log('Rejected invalid layouts:',negativeTests(rows,Object.keys(models)));
if(generateHeader(rows)!==fs.readFileSync(path.join(root,'Source/Crossing/Public/CrossingOpeningDecorPlan.h'),'utf8'))throw Error('Native placement table differs');
