function garment(){
 const vertices=[],faces=[];
 function shell(name,rings,steps,start,end,closed,material){
  const width=closed?steps:steps+1,offset=vertices.length;
  for(let layer=0;layer<2;layer++)for(const [z,rx,ry] of rings)for(let i=0;i<width;i++){
   const t=start+(end-start)*i/steps,thickness=layer===0?0:0.6;
   vertices.push([Math.sin(t)*(rx-thickness),Math.cos(t)*(ry-thickness),z].map(v=>Number(v.toFixed(5))));
  }
  const idx=(l,r,i)=>offset+l*rings.length*width+r*width+(i%width)+1;
  const add=(ids,mat)=>faces.push({name,ids,mat});
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<steps;i++){
   const j=i+1;
   const m=material(r,i,steps);
   add([idx(0,r,i),idx(0,r+1,i),idx(0,r+1,j),idx(0,r,j)],m);
   add([idx(1,r,j),idx(1,r+1,j),idx(1,r+1,i),idx(1,r,i)],m);
  }
  for(let i=0;i<steps;i++){
   add([idx(0,0,i),idx(0,0,i+1),idx(1,0,i+1),idx(1,0,i)],"Trim");
   const r=rings.length-1;
   add([idx(0,r,i+1),idx(0,r,i),idx(1,r,i),idx(1,r,i+1)],"Trim");
  }
  if(!closed)for(let r=0;r<rings.length-1;r++){
   add([idx(0,r+1,0),idx(0,r,0),idx(1,r,0),idx(1,r+1,0)],"Trim");
   const i=width-1;
   add([idx(0,r,i),idx(0,r+1,i),idx(1,r+1,i),idx(1,r,i)],"Trim");
  }
 }
 shell("OpenVest",[[-5,21,15],[0,21,15],[9,20,14],[18,21,15],[29,23,16],[40,23,15],[44,19,13]],32,.25,2*Math.PI-.25,false,(r,i,s)=>r===0||r===5||i===0||i===s-1?"Trim":"Cloth");
 shell("WaistSash",[[2,22.5,16.5],[4,23,17],[8,23,17],[10,22.5,16.5]],32,0,2*Math.PI,true,(r)=>r===1?"Leather":"Trim");
 let obj="# Original provisional Khaled wardrobe; centimeters; +Z up, +Y front, +X left\nmtllib Khaled_Wardrobe.mtl\n";
 for(const v of vertices)obj+="v "+v.join(" ")+"\n";
 let name="",mat="";
 for(const f of faces){if(f.name!==name){name=f.name;obj+="o "+name+"\n";}if(f.mat!==mat){mat=f.mat;obj+="usemtl "+mat+"\n";}obj+="f "+f.ids.join(" ")+"\n";}
 return {vertices,faces,obj};
}
function check(g){
 const edges=new Map();let volume=0;
 for(const f of g.faces){
  if(new Set(f.ids).size!==4||f.ids.some(i=>i<1||i>g.vertices.length))throw Error("face index");
  const v=f.ids.map(i=>g.vertices[i-1]),sub=(a,b)=>a.map((n,i)=>n-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
  for(const [a,b,c] of [[v[0],v[1],v[2]],[v[0],v[2],v[3]]]){
   const n=cross(sub(b,a),sub(c,a));if(dot(n,n)<1e-12)throw Error("degenerate");volume+=dot(a,cross(b,c))/6;
  }
  for(let i=0;i<4;i++){const a=f.ids[i],b=f.ids[(i+1)%4],key=[Math.min(a,b),Math.max(a,b)].join(":");const e=edges.get(key)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(key,e);}
 }
 if([...edges.values()].some(e=>e[0]!==2||e[1]!==0))throw Error("nonmanifold or inconsistent winding");
 if(!(volume>0)||g.vertices.some(v=>v.some(n=>!Number.isFinite(n))))throw Error("invalid geometry");
 return {vertices:g.vertices.length,quads:g.faces.length,edges:edges.size,volume};
}
const fs=require('node:fs'),path=require('node:path');
const g=garment();console.log(check(g));
const dest=path.join(__dirname,'../ArtSource/Wardrobe/Khaled_Wardrobe.obj');
if(process.argv.includes('--verify')){if(fs.readFileSync(dest,'utf8')!==g.obj)throw Error('Source OBJ differs');}
else throw Error('Use --verify; source is committed');
