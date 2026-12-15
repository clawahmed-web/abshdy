"use strict";
// Standalone staging report gate; not an Unreal visual acceptance test.
const ROLES=["Khaled","Traveller","GuardWest","GuardEast","King","Yamen"];
const STATES=["Idle","Walk","Run","Jump","Fall","Land","Climb","Vault","Cast","Guard","Dodge","React"];
const FRAME_COUNTS=[49,25,19,19,25,19,31,25,25,25,19,19];
function validate(characters,animations){
 const fail=m=>{throw Error(m)};
 const base=r=>"/Game/Generated/OpeningArt/Characters/"+r+"/";
 if(!Array.isArray(characters)||characters.length!==ROLES.length)fail("Expected six character candidates");
 if(!Array.isArray(animations)||animations.length!==ROLES.length*STATES.length)fail("Expected 72 animation candidates");
 const rigs=new Map(), paths=new Set();
 for(const c of characters){
  if(!c||!ROLES.includes(c.role)||rigs.has(c.role))fail("Duplicate or unknown character");
  const root=base(c.role);
  for(const key of ["mesh","skeleton"]){
   if(typeof c[key]!=="string"||!c[key].startsWith(root+"Meshes/")||!/^\/Game\/[A-Za-z0-9_/]+\.[A-Za-z0-9_]+$/.test(c[key])||paths.has(c[key]))fail("Invalid or shared "+key+": "+c.role);
   paths.add(c[key]);
  }
  if(!Number.isInteger(c.lods)||c.lods<3)fail("Insufficient LODs: "+c.role);
  rigs.set(c.role,c.skeleton);
 }
 const pairs=new Set();
 for(const a of animations){
  if(!a||!rigs.has(a.role)||!STATES.includes(a.state))fail("Unknown animation role/state");
  const pair=a.role+"/"+a.state;
  if(pairs.has(pair))fail("Duplicate animation: "+pair);
  pairs.add(pair);
  if(a.skeleton!==rigs.get(a.role))fail("Wrong skeleton: "+pair);
  if(a.clip!==base(a.role)+"Animations/"+a.state+"."+a.state)fail("Unexpected clip path: "+pair);
  if(a.review_required!==true)fail("Staging review flag required: "+pair);
  const duration=(FRAME_COUNTS[STATES.indexOf(a.state)]-1)/24;
  if(typeof a.duration_seconds!=="number"||!Number.isFinite(a.duration_seconds)||a.duration_seconds<=0||Math.abs(a.duration_seconds-duration)>2/24+1e-6)fail("Unexpected animation duration: "+pair);
 }
 return {roles:rigs.size,clips:pairs.size,review_required:true};
}
function selfTest(){
 const fixture=()=>{
  const characters=ROLES.map(role=>({role,mesh:`/Game/Generated/OpeningArt/Characters/${role}/Meshes/Body.Body`,skeleton:`/Game/Generated/OpeningArt/Characters/${role}/Meshes/Rig.Rig`,lods:3}));
  const animations=characters.flatMap(c=>STATES.map((state,i)=>({role:c.role,state,clip:`/Game/Generated/OpeningArt/Characters/${c.role}/Animations/${state}.${state}`,skeleton:c.skeleton,duration_seconds:(FRAME_COUNTS[i]-1)/24,review_required:true})));
  return [characters,animations];
 };
 let count=0;
 const [c,a]=fixture();
 const good=validate(c,a);
 if(good.roles!==6||good.clips!==72)throw Error("valid fixture");
 count++;
 for(const mutate of [
 (c,a)=>c.pop(),(c,a)=>a.pop(),(c,a)=>c[1].role=c[0].role,
 (c,a)=>c[0].lods=2,(c,a)=>c[0].mesh=c[1].mesh,
 (c,a)=>a[0].role="Other",(c,a)=>a[0].state="Other",
 (c,a)=>a[1]={...a[0]},(c,a)=>a[0].skeleton=c[1].skeleton,
 (c,a)=>a[0].clip=a[12].clip,(c,a)=>a[0].duration_seconds=0,
 (c,a)=>a[0].duration_seconds=NaN,(c,a)=>a[0].duration_seconds=10,
 (c,a)=>a[0].review_required=false,(c,a)=>c[0].skeleton=c[1].skeleton,
 (c,a)=>a[0]=null,(c,a)=>c[0].mesh="/Game/../invalid.invalid"
 ]){
  const [c,a]=fixture();mutate(c,a);let rejected=false;try{validate(c,a)}catch(e){rejected=true}
  if(!rejected)throw Error("invalid fixture accepted: "+count);count++;
 }
 return count;
}
if(require.main===module){
 const fs=require("node:fs"),path=require("node:path");
 if(process.argv.includes("--self-test"))console.log(selfTest()+" checks passed");
 else {
  const saved=path.join(__dirname,"../Saved");
  const read=name=>JSON.parse(fs.readFileSync(path.join(saved,name),"utf8").replace(/^\uFEFF/,""));
  console.log(JSON.stringify(validate(read("OpeningCharacterImport.json"),read("OpeningAnimationImport.json"))));
 }
}
module.exports={validate,selfTest};
