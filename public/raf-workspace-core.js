/* Patch 105 — isolated, schema-validated personal administration workspace.
   No page credentials, orders, or customer records are saved in workspace configurations. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_WORKSPACE_CORE=api})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const LIMIT=80, TITLE_MAX=65, DESCRIPTION_MAX=300;
const clean=(s,n=TITLE_MAX)=>String(s??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,n);
const hex=s=>/^#[0-9a-f]{6}$/i.test(s)?s:'#31574b';
const safeURL=value=>{const text=String(value||'').trim();if(!/^https?:\/\//i.test(text))return '';try{const u=new URL(text);return ['http:','https:'].includes(u.protocol)?u.href:''}catch(_){return ''}};
const newId=()=>`tile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`;
const blank=()=>({schema:2,name:'لوحة إدارتي',columns:2,compact:false,accent:'#31574b',tiles:[],updatedAt:null});
const create=(kind,source='',label='',description='')=>({id:newId(),kind,source:clean(source,260),label:clean(label),description:clean(description,DESCRIPTION_MAX),span:1,pinned:false,hidden:false,group:'',icon:'',createdAt:new Date().toISOString()});
function validateTile(item,allowed){if(!item||!['section','note','link','separator'].includes(item.kind))return null;
 const kind=item.kind,source=clean(item.source,260),id=/^tile-[\w-]{4,90}$/.test(String(item.id||''))?item.id:newId();
 if(kind==='section'&&!allowed.includes(source))return null;
 if(kind==='link'&&!safeURL(source))return null;
 return {id,kind,source:kind==='link'?safeURL(source):source,label:clean(item.label)||({section:'قسم',note:'ملاحظة',link:'رابط',separator:'فاصل'}[kind]),description:clean(item.description,DESCRIPTION_MAX),span:[1,2,3].includes(Number(item.span))?Number(item.span):1,pinned:Boolean(item.pinned),hidden:Boolean(item.hidden),group:clean(item.group,45),icon:clean(item.icon,5),createdAt:typeof item.createdAt==='string'?item.createdAt:new Date().toISOString()};}
function normalize(raw,allowed=[]){const base=blank(),v=raw&&typeof raw==='object'?raw:{};let tiles=[],seen=new Set();for(const item of Array.isArray(v.tiles)?v.tiles.slice(0,LIMIT):[]){const t=validateTile(item,allowed);if(t&&!seen.has(t.id)){tiles.push(t);seen.add(t.id)}}
 return {...base,name:clean(v.name)||base.name,columns:[1,2,3].includes(Number(v.columns))?Number(v.columns):2,compact:Boolean(v.compact),accent:hex(v.accent),tiles,updatedAt:typeof v.updatedAt==='string'?v.updatedAt:null};}
function add(state,tile,allowed=[]){const s=normalize(state,allowed);if(s.tiles.length>=LIMIT)return s;const valid=validateTile(tile,allowed);if(valid&&s.tiles.every(t=>t.id!==valid.id))s.tiles.push(valid);return s}
function edit(state,id,props,allowed=[]){const s=normalize(state,allowed);s.tiles=s.tiles.map(t=>t.id===id?validateTile({...t,...props,id:t.id,kind:t.kind},allowed)||t:t);return s}
function remove(state,id,allowed=[]){const s=normalize(state,allowed);s.tiles=s.tiles.filter(t=>t.id!==id);return s}
function duplicate(state,id,allowed=[]){const s=normalize(state,allowed),t=s.tiles.find(t=>t.id===id);if(t&&s.tiles.length<LIMIT)s.tiles.splice(s.tiles.indexOf(t)+1,0,{...t,id:newId(),label:clean(t.label+' (نسخة)'),createdAt:new Date().toISOString()});return s}
function move(state,id,direction,allowed=[]){const s=normalize(state,allowed),i=s.tiles.findIndex(t=>t.id===id),j=i+direction;if(i>=0&&j>=0&&j<s.tiles.length)[s.tiles[i],s.tiles[j]]=[s.tiles[j],s.tiles[i]];return s}
function moveTo(state,id,index,allowed=[]){const s=normalize(state,allowed),i=s.tiles.findIndex(t=>t.id===id);if(i<0)return s;const [tile]=s.tiles.splice(i,1);s.tiles.splice(Math.max(0,Math.min(s.tiles.length,Number(index)||0)),0,tile);return s}
function preset(name,sections){const s=blank(),selected=name==='operations'?['ordersPanel','booksPanel','contactsPanel','reportsPanel','staffPanel']:name==='finance'?['reportsPanel','loyaltyPanel','offersPanel','ordersPanel']:name==='creative'?['animationStudioPanel','sectionsPanel','themesPanel','iconsPanel','musicPanelAdmin']:name==='library'?['booksPanel','sectionsPanel','membershipsPanel','gamesPanel']:[];s.columns=name==='minimal'?1:2;for(const id of selected){const row=sections.find(x=>x.id===id);if(row)s.tiles.push(create('section',id,row.label))}return s}
function visible(state,filters={}){const q=String(filters.search||'').trim().toLocaleLowerCase(),group=String(filters.group||'');const list=(state.tiles||[]).filter(t=>!t.hidden&&(!group||t.group===group)&&(!q||[t.label,t.description,t.group].some(v=>String(v).toLocaleLowerCase().includes(q))));return list.sort((a,b)=>Number(b.pinned)-Number(a.pinned));}
function exportJSON(s){const layout={...s,tiles:(s.tiles||[]).map(t=>t.kind==='note'?{...t,description:''}:t)};return JSON.stringify({type:'ala-raf-workspace',version:2,workspace:layout},null,2)}
function importJSON(text,allowed){if(typeof text!=='string'||text.length>100000)throw Error('Invalid file size');const raw=JSON.parse(text);if(raw?.type!=='ala-raf-workspace'||raw?.version!==2||!raw.workspace)throw Error('Invalid workspace format');return normalize(raw.workspace,allowed)}
return {LIMIT,blank,create,normalize,add,edit,remove,duplicate,move,moveTo,preset,visible,exportJSON,importJSON,safeURL,clean};
});
