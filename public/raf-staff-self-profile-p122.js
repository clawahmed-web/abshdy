/* P122: employee can edit ONLY their own display name, username, avatar and password.
   Local preview only. Server-side enforcement required before production. */
(()=>{'use strict';
 const KEY='el3rab-v2-employee-accounts',AUDIT='el3rab-v2-audit-log';
 const auth=()=>window.RAF_TEST_ADMIN_AUTH;
 const records=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch{return[]}};
 const findSelf=()=>{const a=auth();return a?.role==='employee'&&a.employeeId?records().find(r=>r.id===a.employeeId):null};
 const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(v))))).map(n=>n.toString(16).padStart(2,'0')).join('');
 const button=document.createElement('button');button.type='button';button.id='rafStaffSelfOpen';button.hidden=true;button.textContent='حسابي كموظف';
 const target=document.querySelector('.admin-header')||document.querySelector('.admin-topbar')||document.body;target.append(button);
 const dlg=document.createElement('dialog');dlg.id='rafStaffSelfDialog';dlg.innerHTML=`<form id="rafStaffSelfForm"><div class="raf-self-head"><h2>إعدادات حساب الموظف</h2><button type="button" data-staff-close aria-label="إغلاق">×</button></div>
 <p>تعديل بيانات حسابك فقط، من غير تغيير الصلاحيات أو حسابات الآخرين.</p>
 <label>اسم الظهور<input name="name" maxlength="90" required></label>
 <label>اسم المستخدم<input name="username" autocomplete="username" minlength="3" maxlength="60" required></label>
 <label>صورة الحساب (اختياري)<input name="avatar" type="file" accept="image/jpeg,image/png,image/webp"></label>
 <label>كلمة المرور الحالية للتأكيد<input name="currentPassword" type="password" autocomplete="current-password" required></label>
 <label>كلمة مرور جديدة (اتركها فارغة للاحتفاظ بالقديمة)<input name="newPassword" type="password" autocomplete="new-password" minlength="8"></label>
 <label>تأكيد كلمة المرور الجديدة<input name="confirmPassword" type="password" autocomplete="new-password" minlength="8"></label>
 <p role="status" id="rafStaffSelfFeedback"></p><button type="submit">حفظ حسابي</button></form>`;
 document.body.append(dlg);
 const form=dlg.querySelector('form'),msg=dlg.querySelector('#rafStaffSelfFeedback');
 function refresh(){const item=findSelf();button.hidden=!item;if(item)button.textContent='حسابي كموظف · '+item.name}
 button.addEventListener('click',()=>{const item=findSelf();if(!item)return;form.reset();form.elements.name.value=item.name||'';form.elements.username.value=item.username||'';msg.textContent='';dlg.showModal()});
 dlg.querySelector('[data-staff-close]').addEventListener('click',()=>dlg.close());
 async function imageData(file){if(!/^image\/(?:png|jpeg|webp)$/.test(file.type)||file.size>3*1024*1024)throw Error('الصورة لازم تكون JPG أو PNG أو WebP، بحد أقصى 3MB.');
  const bmp=await createImageBitmap(file);try{const size=180,ratio=Math.min(1,size/Math.max(bmp.width,bmp.height)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.floor(bmp.width*ratio));cv.height=Math.max(1,Math.floor(bmp.height*ratio));cv.getContext('2d').drawImage(bmp,0,0,cv.width,cv.height);return cv.toDataURL('image/webp',.73)}finally{bmp.close()}}
 form.addEventListener('submit',async e=>{e.preventDefault();const self=findSelf();if(!self){msg.textContent='انتهت جلسة الموظف؛ سجّل الدخول من جديد.';return}
  const name=form.elements.name.value.trim().slice(0,90),username=form.elements.username.value.trim().toLowerCase(),old=form.elements.currentPassword.value,pass=form.elements.newPassword.value,confirm=form.elements.confirmPassword.value;
  if(!name||username.length<3){msg.textContent='اكتب اسمًا واسم مستخدم صالحين.';return}
  if(await digest(old)!==self.passwordHash){msg.textContent='كلمة المرور الحالية غير صحيحة.';return}
  if(pass&&(pass.length<8||pass!==confirm)){msg.textContent='كلمة المرور الجديدة 8 أحرف على الأقل، والتأكيد لازم يطابقها.';return}
  const all=records();if(all.some(r=>r.id!==self.id&&String(r.username||'').toLowerCase()===username)){msg.textContent='اسم المستخدم مستخدم من حساب آخر.';return}
  try{const owner=JSON.parse(localStorage.getItem('el3rab-v2-admin-credentials')||'null');if(String(owner?.username||'').toLowerCase()===username){msg.textContent='اسم المستخدم محجوز لحساب المالك.';return}}catch{}
  let avatar=self.avatar||'';
  try{const file=form.elements.avatar.files?.[0];if(file)avatar=await imageData(file)}catch(err){msg.textContent=String(err.message||'تعذر تجهيز الصورة.');return}
  const next={...self,name,username,avatar,updatedAt:new Date().toISOString()};if(pass)next.passwordHash=await digest(pass);
  all[all.findIndex(r=>r.id===self.id)]=next;
  try{localStorage.setItem(KEY,JSON.stringify(all));const rows=JSON.parse(localStorage.getItem(AUDIT)||'[]');rows.push({at:next.updatedAt,kind:'employee-self-profile-update',actor:self.username,employeeId:self.id,changedPassword:!!pass,environment:'local-demo'});localStorage.setItem(AUDIT,JSON.stringify(rows.slice(-10000)));
    if(auth())auth().actingUsername=username;
    refresh();msg.textContent='اتحفظت بيانات حسابك المحلي. كلمة المرور القديمة لن تعمل بعد تغييرها.';
    form.elements.currentPassword.value='';form.elements.newPassword.value='';form.elements.confirmPassword.value='';
  }catch{msg.textContent='تعذر الحفظ؛ افحص مساحة المتصفح.'}
 });
 window.addEventListener('raf:admin-authenticated',refresh);window.addEventListener('storage',e=>{if(e.key===KEY)refresh()});refresh();
})();
