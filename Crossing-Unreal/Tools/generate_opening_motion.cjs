// Original provisional in-place animation sources; no external mocap data.
function makeClips(){
 const tree=['Hips',[0,95,0],[
 ['Spine',[0,12,0],[['Chest',[0,18,0],[['Neck',[0,14,0],[['Head',[0,10,0],[]]]],['LeftArm',[15,9,0],[['LeftForeArm',[27,0,0],[['LeftHand',[25,0,0],[]]]]]],['RightArm',[-15,9,0],[['RightForeArm',[-27,0,0],[['RightHand',[-25,0,0],[]]]]]]]]]],
 ['LeftUpLeg',[9,-4,0],[['LeftLeg',[0,-43,0],[['LeftFoot',[0,-43,0],[]]]]]],
 ['RightUpLeg',[-9,-4,0],[['RightLeg',[0,-43,0],[['RightFoot',[0,-43,0],[]]]]]]
 ]];
 const bones=[];const lines=['HIERARCHY'];
 function joint(node,depth,root=false){const [name,offset,children]=node,ind='  '.repeat(depth);bones.push(name);lines.push(ind+(root?'ROOT ':'JOINT ')+name,ind+'{',ind+'  OFFSET '+offset.join(' '),ind+'  CHANNELS '+(root?'6 Xposition Yposition Zposition ': '3 ')+'Zrotation Xrotation Yrotation');for(const child of children)joint(child,depth+1);if(!children.length){const end=name.endsWith('Hand')?[name.startsWith('Left')?10:-10,0,0]:name.endsWith('Foot')?[0,-4,12]:[0,10,0];lines.push(ind+'  End Site',ind+'  {',ind+'    OFFSET '+end.join(' '),ind+'  }');}lines.push(ind+'}');}
 joint(tree,0,true);
 const states=['Idle','Walk','Run','Jump','Fall','Land','Climb','Vault','Cast','Guard','Dodge','React'];
 const frames=[49,25,19,19,25,19,31,25,25,25,19,19];
 const output={};
 for(let state=0;state<states.length;state++){
  const count=frames[state],rows=[];
  for(let k=0;k<count;k++){
   const t=k/(count-1),wave=Math.sin(2*Math.PI*t),pulse=Math.sin(Math.PI*t),cos=Math.cos(2*Math.PI*t);
   const pose=Object.fromEntries(bones.map(b=>[b,[0,0,0]]));let y=0;
   function set(b,z,x,ry=0){pose[b]=[z,x,ry];}
   set('LeftArm',-72,0);set('RightArm',72,0);set('LeftForeArm',-8,0);set('RightForeArm',8,0);
   if(state===0){y=0.6*(1-cos);set('Chest',1.2*wave,1.5*cos);}
   if(state===1||state===2){const a=state===2?42:25;y=(state===2?3:1.4)*(1-Math.cos(4*Math.PI*t));set('Hips',2*wave,state===2?8:3,3*wave);set('LeftUpLeg',0,a*wave);set('RightUpLeg',0,-a*wave);set('LeftLeg',0,Math.max(0,-wave)*-a);set('RightLeg',0,Math.max(0,wave)*-a);set('LeftArm',-72,-a*.7*wave);set('RightArm',72,a*.7*wave);}
   if(state===3||state===5){const a=pulse*(state===3?1:.8);y=-8*a;set('LeftUpLeg',0,-35*a);set('RightUpLeg',0,-35*a);set('LeftLeg',0,65*a);set('RightLeg',0,65*a);set('Chest',0,15*a);set('LeftArm',-72+25*a,-25*a);set('RightArm',72-25*a,-25*a);}
   if(state===4){set('LeftArm',-45,15+8*wave);set('RightArm',45,15-8*wave);set('LeftUpLeg',0,-12);set('RightUpLeg',0,-8);set('LeftLeg',0,18);set('RightLeg',0,24);}
   if(state===6){set('LeftArm',-10,-45-25*wave);set('RightArm',10,-45+25*wave);set('LeftUpLeg',0,-30-25*wave);set('RightUpLeg',0,-30+25*wave);set('LeftLeg',0,35+20*wave);set('RightLeg',0,35-20*wave);set('Chest',0,10);}
   if(state===7){set('Chest',0,30*pulse);set('LeftArm',-72+50*pulse,-30*pulse);set('RightArm',72-50*pulse,-30*pulse);set('LeftUpLeg',0,-60*pulse);set('RightUpLeg',0,-45*pulse);set('LeftLeg',0,70*pulse);set('RightLeg',0,50*pulse);}
   if(state===8){set('Chest',0,-8*pulse,15*pulse);set('RightArm',72-45*pulse,-55*pulse);set('RightForeArm',8-25*pulse,-20*pulse);set('LeftArm',-72+15*pulse,-10*pulse);}
   if(state===9){set('LeftArm',-50,-32+3*wave);set('RightArm',50,-32-3*wave);set('LeftForeArm',-35,-45);set('RightForeArm',35,-45);set('LeftUpLeg',0,-12);set('RightUpLeg',0,-12);set('LeftLeg',0,18);set('RightLeg',0,18);}
   if(state===10){y=-12*pulse;set('Hips',-18*pulse,12*pulse);set('Chest',-12*pulse,18*pulse);set('LeftUpLeg',-18*pulse,-25*pulse);set('RightUpLeg',12*pulse,-25*pulse);set('LeftLeg',0,45*pulse);set('RightLeg',0,45*pulse);}
   if(state===11){set('Chest',8*pulse,-16*pulse,-12*pulse);set('Head',-8*pulse,12*pulse);set('LeftArm',-72+18*pulse,12*pulse);set('RightArm',72-18*pulse,12*pulse);}
   const row=[0,y,0,...bones.flatMap(b=>pose[b])].map(v=>Number(v.toFixed(3)));
   rows.push(row);
  }
  output[states[state]]=lines.join('\n')+'\nMOTION\nFrames: '+count+'\nFrame Time: 0.041666667\n'+rows.map(r=>r.join(' ')).join('\n')+'\n';
 }
 return {output,states,frames,bones};
}
function checkClips(data){
 let total=0;
 if(data.states.length!==12||new Set(data.bones).size!==data.bones.length)throw Error('catalog');
 for(let i=0;i<12;i++){
  const clip=data.output[data.states[i]], [hierarchy,motion]=clip.split('\nMOTION\n'), lines=motion.trim().split('\n');
  if(!hierarchy.startsWith('HIERARCHY\nROOT Hips')||hierarchy.split('{').length!==hierarchy.split('}').length)throw Error('hierarchy');
  const rows=lines.slice(2).map(l=>l.split(' ').map(Number)),n=data.frames[i];
  if(lines[0]!==`Frames: ${n}`||lines[1]!=='Frame Time: 0.041666667'||rows.length!==n)throw Error('frames');
  const channels=3+data.bones.length*3;
  for(const row of rows){if(row.length!==channels||row.some(v=>!Number.isFinite(v)||Math.abs(v)>180)||row[0]!==0||row[2]!==0)throw Error('invalid sample');total+=row.length;}
  if(new Set(lines.slice(2)).size<3)throw Error('static animation');
  if([0,1,2,4,9].includes(i)&&lines[2]!==lines.at(-1))throw Error('loop discontinuity');
 }
 if(new Set(Object.values(data.output)).size!==12)throw Error('duplicate clips');
 return total;
}
const fs=require('node:fs');
const path=require('node:path');
const d=makeClips();
const samples=checkClips(d);
if(JSON.stringify(d)!==JSON.stringify(makeClips()))throw Error('nondeterminism');
const dest=path.join(__dirname,'../ArtSource/OpeningMotion');
if(process.argv.includes('--verify')){for(const [name,clip] of Object.entries(d.output)){if(fs.readFileSync(path.join(dest,name+'.bvh'),'utf8')!==clip)throw Error('mismatch: '+name);}}
else if(process.argv.includes('--write')){fs.mkdirSync(dest,{recursive:true});for(const [name,clip] of Object.entries(d.output))fs.writeFileSync(path.join(dest,name+'.bvh'),clip,{flag:'wx'});}
else throw Error('Use --verify or --write (no overwrite)');
console.log('12 clips; '+samples+' finite channel samples; deterministic output verified');
