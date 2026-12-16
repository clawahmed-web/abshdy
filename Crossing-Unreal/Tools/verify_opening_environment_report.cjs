"use strict";
function verify(report){
 if(!report||!Array.isArray(report.tests)||report.tests.length!==1)throw Error("Expected one dedicated environment asset test");
 const row=report.tests[0];
 if(!row||row.fullTestPath!=="Crossing.Assets.OpeningEnvironment"||row.state!=="Success"||row.errors!==0)throw Error("Environment/audio asset test failed");
 for(const k of ["failed","notRun","inProcess"])if((report[k]??0)!==0)throw Error("Incomplete report: "+k);
 return true;
}
function selfTest(){
 const fixture=()=>({tests:[{fullTestPath:"Crossing.Assets.OpeningEnvironment",state:"Success",errors:0}],failed:0,notRun:0,inProcess:0});
 if(!verify(fixture()))throw Error("valid fixture");
 let n=1;
 for(const mutate of [r=>r.tests=[],r=>r.tests.push({...r.tests[0]}),r=>r.tests[0].fullTestPath="Crossing.Opening.Playable",r=>r.tests[0].state="Fail",r=>r.tests[0].state="NotRun",r=>r.tests[0].errors=1,r=>delete r.tests[0].errors,r=>r.failed=1,r=>r.notRun=1,r=>r.inProcess=1,r=>r.tests[0]=null,r=>delete r.tests]){
  const r=fixture();mutate(r);let rejected=false;try{verify(r)}catch(e){rejected=true}if(!rejected)throw Error("accepted bad fixture "+n);n++;
 }
 return n;
}
if(require.main===module){const fs=require('node:fs');if(process.argv[2]==='--self-test')console.log(selfTest()+' fixtures passed');else {verify(JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,'')));console.log('Environment/audio asset report passed; visual review still required');}}
module.exports={verify,selfTest};
