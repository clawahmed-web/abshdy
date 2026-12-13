/* Patch 108: extract ordered digital-book chapter files from a ZIP locally.
   Archive itself is not saved or offered to readers. This is a local-browser
   workflow, NOT a replacement for authenticated server-side uploads. */
(()=>{'use strict';
const AUDIO=/\.(?:mp3|m4a|aac|ogg|opus|wav|flac|webm)$/i, PDF=/\.pdf$/i;
const MIME={mp3:'audio/mpeg',m4a:'audio/mp4',aac:'audio/aac',ogg:'audio/ogg',opus:'audio/ogg',wav:'audio/wav',flac:'audio/flac',webm:'audio/webm',pdf:'application/pdf'};
const MAX_ARCHIVE=320*1024*1024,MAX_TOTAL=650*1024*1024,MAX_SINGLE=240*1024*1024,MAX_ENTRIES=100;
const decode=(bytes,utf8)=>new TextDecoder(utf8?'utf-8':'windows-1252').decode(bytes);
const signature=(view,pos,sig)=>pos>=0&&pos+4<=view.byteLength&&view.getUint32(pos,true)===sig;
const table=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0}
const niceName=name=>name.replace(/^\d+[._\s-]*/,'').replace(/\.[^.]*$/,'').replace(/[_-]+/g,' ').trim()||name.replace(/\.[^.]*$/,'');
async function extract(file,kind){
  if(!(file instanceof Blob)||file.size>MAX_ARCHIVE||file.size<22)throw Error('حجم ZIP غير مناسب (الحد 320MB).');
  const allowed=kind==='pdf'?PDF:AUDIO;const ab=await file.arrayBuffer(),bytes=new Uint8Array(ab),view=new DataView(ab);
  let eocd=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--){if(signature(view,p,0x06054b50)){eocd=p;break}}
  if(eocd<0)throw Error('الملف ليس ZIP صالحًا أو يستخدم صيغة غير مدعومة.');
  const disk=view.getUint16(eocd+4,true),disks=view.getUint16(eocd+6,true),total=view.getUint16(eocd+10,true),centralSize=view.getUint32(eocd+12,true),centralOffset=view.getUint32(eocd+16,true);
  if(disk||disks||total>MAX_ENTRIES||total===65535||centralSize===0xffffffff||centralOffset===0xffffffff||centralOffset+centralSize>eocd)throw Error('ZIP متعدد الأجزاء أو كبير جدًا أو غير مدعوم.');
  let offset=centralOffset,sum=0;const records=[];
  for(let i=0;i<total;i++){
    if(!signature(view,offset,0x02014b50)||offset+46>bytes.length)throw Error('فهرس ZIP تالف.');
    const flags=view.getUint16(offset+8,true),method=view.getUint16(offset+10,true),expectedCrc=view.getUint32(offset+16,true),compressed=view.getUint32(offset+20,true),size=view.getUint32(offset+24,true),nameLen=view.getUint16(offset+28,true),extra=view.getUint16(offset+30,true),comment=view.getUint16(offset+32,true),external=view.getUint32(offset+38,true),local=view.getUint32(offset+42,true);
    const end=offset+46+nameLen+extra+comment;
    if(end>bytes.length)throw Error('اسم أو بيانات ZIP غير صالحة.');
    const filename=decode(bytes.subarray(offset+46,offset+46+nameLen),Boolean(flags&0x800));offset=end;
    if(!filename||filename.endsWith('/')||/^__MACOSX\//i.test(filename)||/\/(?:\.DS_Store|Thumbs\.db)$/i.test(filename))continue;
    if(filename.startsWith('/')||filename.includes('\\')||filename.split('/').some(x=>x==='..'||x==='.')||/^[A-Za-z]:/.test(filename))throw Error('اسم ملف غير آمن داخل ZIP.');
    // Unix symlinks and encrypted entries are never accepted.
    if(((external>>>16)&0xf000)===0xa000||flags&1||![0,8].includes(method))throw Error('ZIP يحتوي ملفات أو ضغطًا غير مدعوم.');
    if(!allowed.test(filename)){if(/\.(?:txt|md|json)$/i.test(filename))continue;throw Error('ZIP لازم يحتوي فصول '+(kind==='pdf'?'PDF':'صوتية')+' فقط.');}
    sum+=size;
    if(size>MAX_SINGLE||sum>MAX_TOTAL||!compressed||size/Math.max(1,compressed)>180||records.length>=MAX_ENTRIES)throw Error('الفصول أكبر من الحد الآمن، أو الملف مضغوط بصورة غير طبيعية.');
    if(!signature(view,local,0x04034b50)||local+30>bytes.length)throw Error('رأس أحد الفصول تالف.');
    const dataStart=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
    if(dataStart+compressed>bytes.length)throw Error('البيانات المضغوطة غير مكتملة.');
    records.push({filename,method,size,expectedCrc,dataStart,compressed});
  }
  if(!records.length)throw Error('ZIP لا يحتوي فصولًا قابلة للقراءة.');
  records.sort((a,b)=>a.filename.localeCompare(b.filename,'ar',{numeric:true,sensitivity:'base'}));
  const result=[];
  for(const r of records){
    const content=bytes.slice(r.dataStart,r.dataStart+r.compressed);
    let plain;
    if(r.method===0)plain=content;
    else{
      if(typeof DecompressionStream!=='function')throw Error('المتصفح لا يدعم فك ZIP. جرّب Chrome حديث.');
      const extracted=await new Response(new Blob([content]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
      plain=new Uint8Array(extracted);
    }
    if(plain.byteLength!==r.size||crc32(plain)!==r.expectedCrc)throw Error('فشل التحقق من سلامة فصل '+r.filename);
    if(kind==='pdf'&&new TextDecoder().decode(plain.slice(0,5))!=='%PDF-')throw Error('ملف فصل PDF غير صالح: '+r.filename);
    const ext=r.filename.split('.').pop().toLowerCase();
    result.push({title:niceName(r.filename.split('/').pop()),file:new File([plain],r.filename.split('/').pop(),{type:MIME[ext]||'application/octet-stream'})});
  }
  return result;
}
window.RAF_CHAPTER_ZIP={extract,limits:{maxEntries:MAX_ENTRIES,maxArchive:MAX_ARCHIVE}};
})();
