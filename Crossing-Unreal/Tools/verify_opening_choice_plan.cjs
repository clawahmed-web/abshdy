// Check approved opening graph, translated labels and native history without Unreal.
function build(design,map){
 const ids=map.stageIds, names=map.enumNames;
 if(design.version!==2||design.start!==ids[0]||ids.length!==12||new Set(ids).size!==12||names.length!==12||new Set(names).size!==12)throw Error("Stage contract");
 const nodes=new Map();
 for(const n of design.nodes){if(!ids.includes(n.id)||nodes.has(n.id))throw Error("unknown or duplicate node");nodes.set(n.id,n);}
 if(nodes.size!==ids.length)throw Error("missing node");
 const table=ids.map(id=>{
  const n=nodes.get(id),status=n.ending===true?1:n.status==="continuation pending"?2:0;
  const edges=n.choices?Object.entries(n.choices):n.next?[[id,n.next]]:[];
  if((status>0&&edges.length)||(status===0&&(!edges.length||edges.length>2))||(n.choices&&n.next))throw Error("terminal/edge contract");
  if(status)return {status,choices:[{dest:-2,id:"restart",text:map.labels.restart}]};
  return {status,choices:edges.map(([key,dest])=>{const i=ids.indexOf(dest),text=map.labels[key];if(i<0||!Array.isArray(text)||text.length!==2||text.some(s=>typeof s!=="string"||!s.trim()))throw Error("bad choice");return {dest:i,id:key,text};})};
 });
 const parents=new Set(),paths=[],visited=new Set();
 function walk(i,trail,seen){
  if(seen.has(i))throw Error("opening loop");
  visited.add(i);
  const row=table[i];
  if(row.status){paths.push({end:ids[i],status:row.status,choices:trail});return;}
  for(const c of row.choices){if(parents.has(c.dest))throw Error("opening node with multiple parents");parents.add(c.dest);walk(c.dest,[...trail,c.id],new Set([...seen,i]));}
 }
 walk(0,[],new Set());
 if(visited.size!==12||paths.length!==5||paths.filter(x=>x.status===1).length!==1)throw Error("unexpected route coverage");
 return {table,paths};
}
function assertParity(data,history,stageHeader,map){
 const stage=stageHeader.match(/enum class ECrossingOpeningStage:uint8\{([^}]+)\}/);
 if(!stage||stage[1].split(",").map(s=>s.trim()).join(",")!==map.enumNames.join(","))throw Error("stage enum mismatch");
 const rows=[...history.matchAll(/\{(-?\d+),(-?\d+),"[^"]+",\d+,\d+\}/g)].map(m=>[+m[1],+m[2]]);
 if(rows.length!==12||rows[0].join(",")!=="-1,-1")throw Error("history shape");
 const actual=data.table.flatMap((row,s)=>row.choices.map((c,i)=>({s,i,d:c.dest}))).filter(x=>x.d>=0);
 if(actual.length!==11||actual.some(x=>rows[x.d][0]!==x.s||rows[x.d][1]!==x.i))throw Error("native history mismatch");
 return actual.length;
}
function header(data){
 const quote=s=>JSON.stringify(s);
 return '#pragma once\n// Generated from approved CampaignOpening.json and OpeningChoiceLabels.json; no new story events.\nnamespace CrossingOpeningChoicePlan {\nconstexpr int Invalid=-1, Restart=-2;\nstruct Choice {int destination;const char* id;const char* en;const char* ar;};\nstruct Stage {int status;Choice choices[2];};\ninline constexpr Stage Stages[]={\n'+data.table.map(r=>' {'+r.status+',{'+[0,1].map(i=>{const c=r.choices[i];return c?`{${c.dest},${quote(c.id)},${quote(c.text[0])},${quote(c.text[1])}}`:'{Invalid,"","",""}'}).join(",")+'}},').join("\n")+'\n};\nconstexpr bool ValidStage(int s){return s>=0&&s<12;}\nconstexpr Choice At(int s,int i){return ValidStage(s)&&i>=0&&i<2?Stages[s].choices[i]:Choice{Invalid,"","",""};}\nconstexpr bool Pending(int s){return ValidStage(s)&&Stages[s].status==2;}\nconstexpr bool Finished(int s){return ValidStage(s)&&Stages[s].status==1;}\n}\n';
}
function negativeTests(design,map,history,stageHeader){
 const mutations=[
 d=>d.nodes.pop(),d=>d.nodes.push({...d.nodes[0]}),d=>d.nodes[0].choices.approach="missing",
 d=>d.nodes.find(n=>n.id==="canal").next="farm",
 d=>d.nodes.find(n=>n.id==="home_end").next="canal",
 d=>d.nodes[0].choices.ignore="canal",
 d=>delete d.nodes.find(n=>n.id==="royal_status").status,
 d=>d.nodes[0].choices.extra="king",
 ];
 let passed=0;
 for(const mutate of mutations){const d=JSON.parse(JSON.stringify(design));mutate(d);let rejected=false;try{assertParity(build(d,map),history,stageHeader,map)}catch(e){rejected=true}if(!rejected)throw Error("bad graph accepted "+passed);passed++;}
 const m=JSON.parse(JSON.stringify(map));delete m.labels.approach;let rejected=false;try{build(design,m)}catch(e){rejected=true}if(!rejected)throw Error("missing label accepted");passed++;
 const data=build(design,map);rejected=false;try{assertParity(data,history.replace('{0,0,"Canal"','{0,1,"Canal"'),stageHeader,map)}catch(e){rejected=true}if(!rejected)throw Error("history drift accepted");passed++;
 return passed;
}
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const design=JSON.parse(read('Design/CampaignOpening.json')),map=JSON.parse(read('Design/OpeningChoiceLabels.json'));
const history=read('Source/Crossing/Public/CrossingOpeningHistory.h'),stageHeader=read('Source/Crossing/Public/CrossingOpeningGameMode.h');
const data=build(design,map);console.log('Canonical edges:',assertParity(data,history,stageHeader,map));
console.log('Route fixtures:',data.paths);console.log('Rejected invalid fixtures:',negativeTests(design,map,history,stageHeader));
if(header(data)!==read('Source/Crossing/Public/CrossingOpeningChoicePlan.h'))throw Error('Generated choice plan differs');
