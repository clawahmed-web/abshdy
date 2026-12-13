/* P34: local-only employee permission matrix. A server must enforce it in production. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.RAF_EMPLOYEE_ACCESS=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const typeChoices={
  booksPanel:[['ورقي','كتب ورقية'],['مدرسي','كتب دراسية'],['استعارة','كتب استعارة'],['PDF','PDF'],['كتاب صوتي','كتب صوتية']],
  ordersPanel:[['paper','مشتريات ورقية'],['digital','كتب رقمية'],['rental','استعارة'],['trade','مقايضة'],['other','طلبات أخرى']]
 };
 const actions=['view','create','edit','delete'];
 const defaultRow=panel=>({actions:[...actions],dataTypes:(typeChoices[panel]||[]).map(([type])=>type)});
 function normalizeMatrix(matrix,panels){
   const result={};
   for(const panel of panels){
     const source=matrix&&matrix[panel];
     const defaults=defaultRow(panel);
     result[panel]={actions:source?actions.filter(action=>Array.isArray(source.actions)&&source.actions.includes(action)):defaults.actions,
       dataTypes:source&&Array.isArray(source.dataTypes)?defaults.dataTypes.filter(type=>source.dataTypes.includes(type)):defaults.dataTypes};
     if(!result[panel].actions.includes('view'))result[panel].actions.unshift('view');
   }
   return result;
 }
 function allows(employee,panel,action='view',type=''){
   if(!employee)return false;
   const permitted=employee.accessMode==='full'||(employee.permissions||[]).includes(panel);
   if(!permitted)return false;
   if(!employee.permissionMatrix||!employee.permissionMatrix[panel])return true; // Legacy staff settings
   const row=normalizeMatrix(employee.permissionMatrix,[panel])[panel];
   if(!row.actions.includes(action))return false;
   return !type||!typeChoices[panel]||row.dataTypes.includes(type);
 }
 return {actions,typeChoices,defaultRow,normalizeMatrix,allows};
});
