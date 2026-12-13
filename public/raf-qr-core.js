/* Patch 110 - local-only QR encoding and export utilities. Requires vendored qrcode-generator.js. */
(function(root){
  'use strict';
  function field(value,max){return String(value == null?'':value).trim().slice(0,max||3000)}
  function required(value,label){if(!value)throw new Error('اكتب '+label+' أولًا.');return value}
  function vescape(value){return field(value,500).replace(/\\/g,'\\\\').replace(/\r\n?|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,')}
  function safePhone(value){const phone=field(value,40).replace(/[\s().-]/g,'');if(!/^\+?[0-9]{5,16}$/.test(phone))throw new Error('رقم الهاتف غير صالح. استخدم كود الدولة عند الحاجة.');return phone}
  function makePayload(type,fields){const d=fields||{};let result='';
    switch(type){
      case 'url': {const input=required(field(d.url,2048),'الرابط');let url;try{url=new URL(input)}catch(_){throw new Error('الرابط غير صحيح. ابدأ بـ https://')}if(!['http:','https:'].includes(url.protocol))throw new Error('مسموح بروابط HTTPS وHTTP فقط.');result=url.href;break}
      case 'text':result=required(field(d.text,2200),'الرسالة أو النص');break;
      case 'member':result=required(field(d.code,200),'كود العضوية');break;
      case 'contact':{
        const name=required(field(d.name,160),'اسم جهة الاتصال');
        const phone=field(d.phone,40);const email=field(d.email,150);const website=field(d.website,500);
        if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('البريد الإلكتروني غير صالح.');
        let site='';if(website){try{const url=new URL(website);if(!['http:','https:'].includes(url.protocol))throw new Error();site=url.href}catch(_){throw new Error('رابط الموقع غير صالح.')}}
        result=['BEGIN:VCARD','VERSION:3.0','FN:'+vescape(name),phone?'TEL;TYPE=CELL:'+safePhone(phone):'',email?'EMAIL:'+vescape(email):'',site?'URL:'+vescape(site):'',d.organization?'ORG:'+vescape(d.organization):'','END:VCARD'].filter(Boolean).join('\r\n');break;
      }
      case 'phone':result='tel:'+safePhone(d.phone);break;
      case 'sms':result='SMSTO:'+safePhone(d.phone)+':'+field(d.message,1400);break;
      case 'whatsapp':result='https://wa.me/'+safePhone(d.phone).replace(/^\+/,'')+(field(d.message,1200)?'?text='+encodeURIComponent(field(d.message,1200)):'');break;
      case 'email':{
        const email=required(field(d.email,150),'البريد الإلكتروني');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('البريد الإلكتروني غير صالح.');
        const q=new URLSearchParams();if(d.subject)q.set('subject',field(d.subject,200));if(d.message)q.set('body',field(d.message,1200));result='mailto:'+email+(q.size?'?'+q.toString():'');break;
      }
      case 'wifi':{
        const esc=s=>field(s,160).replace(/[\\;,:"]/g,c=>'\\'+c);
        const ssid=required(field(d.ssid,150),'اسم الشبكة');const auth=d.auth==='nopass'?'nopass':d.auth==='WEP'?'WEP':'WPA';
        result='WIFI:T:'+auth+';S:'+esc(ssid)+';'+(auth==='nopass'?'':'P:'+esc(field(d.password,160))+';')+'H:'+(d.hidden==='true'?'true':'false')+';;';break;
      }
      case 'location':{
        const lat=Number(d.latitude),lng=Number(d.longitude);
        if(!Number.isFinite(lat)||!Number.isFinite(lng)||field(d.latitude,40)===''||field(d.longitude,40)===''||Math.abs(lat)>90||Math.abs(lng)>180)throw new Error('خط العرض والطول يجب أن يكونا إحداثيات صحيحة.');
        result='geo:'+lat+','+lng;break;
      }
      case 'event':{
        const title=required(field(d.title,170),'اسم الحدث');const start=new Date(d.start||'');const end=new Date(d.end||'');
        if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start)throw new Error('حدد بداية ونهاية صحيحتين للحدث.');
        const dt=v=>v.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
        result=['BEGIN:VEVENT','SUMMARY:'+vescape(title),'DTSTART:'+dt(start),'DTEND:'+dt(end),d.place?'LOCATION:'+vescape(d.place):'',d.description?'DESCRIPTION:'+vescape(d.description):'','END:VEVENT'].filter(Boolean).join('\r\n');break;
      }
      default:throw new Error('نوع QR غير معروف.');
    }
    // Most scanners handle <= 1700 UTF-8 bytes robustly even with medium correction.
    const bytes=typeof TextEncoder!=='undefined'?new TextEncoder().encode(result).length:unescape(encodeURIComponent(result)).length;
    if(bytes>1700)throw new Error('المحتوى طويل جدًا بالنسبة لـ QR. اختصر البيانات أو استخدم رابطًا مختصرًا موثوقًا.');
    return result;
  }
  function matrix(payload,level){if(typeof root.qrcode!=='function')throw new Error('مكتبة QR المحلية غير محمّلة.');const qr=root.qrcode(0,level||'M');qr.addData(String(payload));qr.make();return qr}
  function draw(ctx,qr,x,y,size,dark,light){const n=qr.getModuleCount(),cells=n+8,cell=Math.floor(size/cells),real=cells*cell,offsetX=Math.round(x+(size-real)/2),offsetY=Math.round(y+(size-real)/2);if(cell<1)throw new Error('مساحة QR صغيرة جدًا.');ctx.fillStyle=light||'#ffffff';ctx.fillRect(offsetX,offsetY,real,real);ctx.fillStyle=dark||'#102d27';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))ctx.fillRect(offsetX+(c+4)*cell,offsetY+(r+4)*cell,cell,cell);return {width:real,height:real};}
  function canvas(payload,size,dark){const cn=root.document.createElement('canvas');cn.width=size||1200;cn.height=size||1200;draw(cn.getContext('2d'),matrix(payload),0,0,cn.width,dark);return cn}
  function svg(payload,dark){const qr=matrix(payload),n=qr.getModuleCount(),size=n+8;const points=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))points.push('M'+(c+4)+' '+(r+4)+'h1v1h-1z');return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'"><rect width="100%" height="100%" fill="#fff"/><path fill="'+(/^(#[0-9a-fA-F]{6})$/.test(dark||'')?dark:'#102d27')+'" d="'+points.join('')+'"/></svg>';}
  function download(blob,name){const link=root.document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=name;root.document.body.appendChild(link);link.click();link.remove();root.setTimeout(()=>URL.revokeObjectURL(url),3000)}
  function downloadCanvas(cn,name){cn.toBlob(blob=>{if(blob)download(blob,name)},'image/png')}
  function wrap(ctx,text,maxWidth,fontSize){const segments=field(text,300).split(/\s+/);const lines=[];let current='';for(const token of segments){const test=current?current+' '+token:token;if(ctx.measureText(test).width>maxWidth&&current){lines.push(current);current=token}else current=test;}if(current)lines.push(current);return lines.slice(0,4)}
  function poster(payload,opts){const options=opts||{},format=['story','square','a4'].includes(options.format)?options.format:'story';const dims={story:[1080,1920],square:[1080,1080],a4:[2480,3508]};const [w,h]=dims[format],cn=root.document.createElement('canvas');cn.width=w;cn.height=h;const ctx=cn.getContext('2d');const dark='#173b32',cream='#fffdf8';ctx.fillStyle=cream;ctx.fillRect(0,0,w,h);const edge=Math.round(w*.035);ctx.strokeStyle='#bd9858';ctx.lineWidth=Math.max(4,Math.round(w*.005));ctx.strokeRect(edge,edge,w-2*edge,h-2*edge);
    ctx.fillStyle=dark;ctx.textAlign='center';ctx.direction='rtl';const scale=w/1080;ctx.font='bold '+Math.round(62*scale)+'px Tahoma, Arial, sans-serif';ctx.fillText('على الرف',w/2,h*.105);
    ctx.strokeStyle='#bd9858';ctx.lineWidth=4*scale;ctx.beginPath();ctx.moveTo(w*.24,h*.132);ctx.lineTo(w*.76,h*.132);ctx.stroke();
    ctx.font='bold '+Math.round(56*scale)+'px Tahoma, Arial, sans-serif';const title=field(options.title,120)||'امسح الكود';let lines=wrap(ctx,title,w*.78);lines.forEach((line,i)=>ctx.fillText(line,w/2,h*.205+i*70*scale));
    const qsize=Math.round(Math.min(w*.72,h*.40));const y=Math.round(h*.35);draw(ctx,matrix(payload),Math.round((w-qsize)/2),y,qsize,'#102d27','#ffffff');
    ctx.fillStyle='#324a43';ctx.font=Math.round(34*scale)+'px Tahoma, Arial, sans-serif';lines=wrap(ctx,field(options.subtitle,250)||'وجّه كاميرا الموبايل نحو الكود',w*.78);lines.forEach((line,i)=>ctx.fillText(line,w/2,Math.min(h*.85,y+qsize+80*scale)+i*43*scale));
    ctx.fillStyle=dark;ctx.font='bold '+Math.round(30*scale)+'px Tahoma, Arial, sans-serif';ctx.fillText('على الرف | QR Studio',w/2,h*.94);return cn;
  }
  root.RAF_QR_CORE={makePayload,matrix,draw,canvas,svg,poster,download,downloadCanvas};
})(typeof window!=='undefined'?window:globalThis);
