/* Patch119 – editable library membership benefits table (same-origin local-only settings).
   Does not grant any financial benefit, modify customer data, or alter punch-card rules. */
(()=>{
 'use strict';
 const KEY='el3rab-v2-library-benefits-table';
 const MAX_ROWS=100,MAX_COLS=12,MAX_LENGTH=300;
 const byId=id=>document.getElementById(id);
 const fresh=()=>({v:1,title:'مميزات كارت المكتبة',visible:true,columns:['الميزة','التفاصيل'],rows:[]});
 const clean=x=>String(x??'').slice(0,MAX_LENGTH);
 function read(){
   let data;try{data=JSON.parse(localStorage.getItem(KEY)||'null')}catch(_){}
   if(!data||!Array.isArray(data.columns)||!Array.isArray(data.rows))return fresh();
   const cols=data.columns.slice(0,MAX_COLS).map(clean);
   if(!cols.length)return fresh();
   return {v:1,title:clean(data.title||'مميزات كارت المكتبة'),visible:data.visible!==false,
     columns:cols,rows:data.rows.slice(0,MAX_ROWS).filter(Array.isArray).map(row=>cols.map((_,index)=>clean(row[index])))};
 }
 function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
 function publicTable(target,data){
   if(!target)return;
   target.replaceChildren();
   const validRows=data.rows.filter(row=>row.some(value=>String(value||'').trim()));
   if(!data.visible||!validRows.length){target.hidden=true;return}
   target.hidden=false;
   const heading=element('h3','raf-benefits-title',data.title);target.append(heading);
   const wrapper=element('div','raf-benefits-table-scroll'),table=element('table','raf-benefits-table');
   const thead=element('thead'),headRow=element('tr');
   data.columns.forEach(text=>{const th=element('th',null,text||'—');th.scope='col';headRow.append(th)});
   thead.append(headRow);table.append(thead);
   const tbody=element('tbody');
   validRows.forEach(row=>{const tr=element('tr');row.forEach(text=>tr.append(element('td',null,text)));tbody.append(tr)});
   table.append(tbody);wrapper.append(table);target.append(wrapper);
 }
 function renderPublic(){const data=read();publicTable(byId('rafLibraryCardBenefits'),data);publicTable(byId('rafMembershipBenefitsCatalog'),data)}
 function startAdmin(){
   const editor=byId('rafLibraryBenefitsEditor');if(!editor)return;
   let state=read();const grid=byId('rafBenefitsEditableGrid'),status=byId('rafBenefitsAdminStatus'),preview=byId('rafBenefitsAdminPreview');
   function notice(message){if(status)status.textContent=message}
   function previewNow(){publicTable(preview,state)}
   function draw(){
     byId('rafBenefitsTableTitle').value=state.title;
     byId('rafBenefitsVisible').checked=state.visible;
     grid.replaceChildren();
     const table=element('table','raf-benefits-editor-table');const head=element('thead'),headRow=element('tr');
     state.columns.forEach((value,col)=>{
       const th=element('th'),field=element('input');field.type='text';field.maxLength=MAX_LENGTH;field.value=value;
       field.dataset.rafBenefitsColumn=String(col);field.setAttribute('aria-label','عنوان العمود '+(col+1));th.append(field);
       if(state.columns.length>1){const remove=element('button',null,'حذف العمود');remove.type='button';remove.dataset.rafBenefitsRemoveColumn=String(col);th.append(remove)}
       headRow.append(th);
     });
     headRow.append(element('th',null,'إجراءات'));head.append(headRow);table.append(head);
     const body=element('tbody');
     state.rows.forEach((row,index)=>{
       const tr=element('tr');
       state.columns.forEach((_,col)=>{
         const td=element('td'),field=element('input');field.type='text';field.maxLength=MAX_LENGTH;field.value=row[col]||'';
         field.dataset.rafBenefitsRow=String(index);field.dataset.rafBenefitsCell=String(col);field.setAttribute('aria-label','صف '+(index+1)+' عمود '+(col+1));td.append(field);tr.append(td)
       });
       const actions=element('td');const remove=element('button',null,'حذف الصف');remove.type='button';remove.dataset.rafBenefitsRemoveRow=String(index);actions.append(remove);tr.append(actions);body.append(tr);
     });table.append(body);grid.append(table);previewNow();
   }
   editor.addEventListener('input',event=>{
     const node=event.target;
     if(node.id==='rafBenefitsTableTitle')state.title=clean(node.value);
     else if(node.hasAttribute('data-raf-benefits-column'))state.columns[Number(node.dataset.rafBenefitsColumn)]=clean(node.value);
     else if(node.hasAttribute('data-raf-benefits-row'))state.rows[Number(node.dataset.rafBenefitsRow)][Number(node.dataset.rafBenefitsCell)]=clean(node.value);
     else return;
     previewNow();notice('تغييرات غير محفوظة.');
   });
   byId('rafBenefitsVisible').addEventListener('change',event=>{state.visible=event.target.checked;previewNow();notice('تغييرات غير محفوظة.')});
   editor.addEventListener('click',event=>{
     const node=event.target.closest('button');if(!node)return;
     if(node.id==='rafBenefitsAddRow'){
       if(state.rows.length>=MAX_ROWS){notice('الحد الأقصى 100 صف.');return}
       state.rows.push(state.columns.map(() => ''));
     }else if(node.id==='rafBenefitsAddColumn'){
       if(state.columns.length>=MAX_COLS){notice('الحد الأقصى 12 عمودًا.');return}
       state.columns.push('عمود '+(state.columns.length+1));state.rows.forEach(row=>row.push(''));
     }else if(node.hasAttribute('data-raf-benefits-remove-row')){
       state.rows.splice(Number(node.dataset.rafBenefitsRemoveRow),1);
     }else if(node.hasAttribute('data-raf-benefits-remove-column')){
       const index=Number(node.dataset.rafBenefitsRemoveColumn);if(state.columns.length<2)return;
       state.columns.splice(index,1);state.rows.forEach(row=>row.splice(index,1));
     }else if(node.id==='rafBenefitsReset'){
       state=read();draw();notice('رجعت لآخر نسخة محفوظة.');return;
     }else if(node.id==='rafBenefitsSave'){
       try{
         localStorage.setItem(KEY,JSON.stringify(state));
         window.dispatchEvent(new Event('raf:library-benefits-saved'));notice('تم حفظ جدول المميزات محليًا.');
       }catch(_){notice('فشل الحفظ: راجع مساحة التخزين المتاحة.');}
       return;
     }else return;
     draw();notice('تغييرات غير محفوظة.');
   });
   draw();
 }
 function start(){startAdmin();renderPublic();window.addEventListener('storage',event=>{if(event.key===KEY)renderPublic()});window.addEventListener('raf:library-benefits-saved',renderPublic)}
 window.RAF_LIBRARY_BENEFITS_119={read,renderPublic};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
