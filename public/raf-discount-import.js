/* Task 51 — offline import of SKU codes from a text/CSV or XLSX file.
   Reads OOXML ZIP in the browser without external dependencies. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RAF_DISCOUNT_IMPORT = api;
})(typeof globalThis === 'undefined' ? null : globalThis, function () {
  'use strict';
  const utf8 = new TextDecoder('utf-8');
  const canon = s => String(s || '').trim().replace(/^\uFEFF/, '');
  const canonicalSku = s => canon(s).toUpperCase();
  const skuTokens = s => [...new Set(String(s || '').split(/[\r\n;,\t]+/).map(canon).filter(x=>x && !/^(?:SKU|Book Code|Product Code|كود الكتاب|كود المنتج)$/i.test(x)))];
  function csvCodes(text){
    const rows=String(text||'').replace(/^\uFEFF/,'').split(/\r?\n/).map(row=>row.trim()).filter(Boolean);
    if(!rows.length)return [];
    const delimiter=rows[0].includes('\t')?'\t':rows[0].includes(';')?';':',';
    const split=row=>row.split(delimiter).map(value=>canon(value.replace(/^"|"$/g,'').replace(/""/g,'"')));
    const head=split(rows[0]);const index=head.findIndex(v=>/^(?:sku|product[ -]?code|book[ -]?code|code|كود(?:\s+الكتاب|\s+المنتج)?)$/i.test(v));
    const first=index<0?0:1,column=Math.max(index,0);
    return [...new Set(rows.slice(first).map(row=>split(row)[column]||'').filter(Boolean))];
  }
  function entries(buffer) {
    const bytes = new Uint8Array(buffer), view = new DataView(buffer);
    // Find the end-of-central-directory entry (ZIP comment may follow).
    let end = -1;
    for (let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--) {
      if (view.getUint32(p,true) === 0x06054b50) {end=p;break;}
    }
    if (end < 0) throw Error('ملف Excel ليس بصيغة XLSX سليمة.');
    let pos=view.getUint32(end+16,true);
    const count=view.getUint16(end+10,true);
    if (count>5000 || pos>=bytes.length) throw Error('ملف Excel كبير جدًا.');
    const files=new Map();
    for(let i=0;i<count;i++) {
      if(pos+46>bytes.length || view.getUint32(pos,true)!==0x02014b50)throw Error('ملف Excel تالف.');
      const method=view.getUint16(pos+10,true),length=view.getUint32(pos+20,true),size=view.getUint32(pos+24,true);
      const nameLen=view.getUint16(pos+28,true),extra=view.getUint16(pos+30,true),comment=view.getUint16(pos+32,true),local=view.getUint32(pos+42,true);
      const name=utf8.decode(bytes.subarray(pos+46,pos+46+nameLen));
      if(length>16*1024*1024 || size>32*1024*1024)throw Error('ورقة Excel كبيرة جدًا.');
      if(name.startsWith('xl/')&&(name==='xl/sharedStrings.xml'||/^xl\/worksheets\/sheet\d+\.xml$/.test(name))) {
        if(local+30>bytes.length || view.getUint32(local,true)!==0x04034b50)throw Error('ملف Excel تالف.');
        const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
        if(start+length>bytes.length)throw Error('بيانات Excel غير مكتملة.');
        files.set(name,{method,bytes:bytes.subarray(start,start+length)});
      }
      pos+=46+nameLen+extra+comment;
    }
    return files;
  }
  async function readZipText(file) {
    if(file.method===0)return utf8.decode(file.bytes);
    if(file.method!==8 || typeof DecompressionStream!=='function')throw Error('ضغط ملف Excel غير مدعوم على هذا المتصفح.');
    const stream=new Blob([file.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const output=await new Response(stream).arrayBuffer();
    if(output.byteLength>32*1024*1024)throw Error('حجم ورقة Excel يتجاوز الحد.');
    return utf8.decode(new Uint8Array(output));
  }
  function parseXml(text) {
    const xml=new DOMParser().parseFromString(text,'application/xml');
    if(xml.querySelector('parsererror'))throw Error('تعذر قراءة بيانات Excel.');
    return xml;
  }
  function tags(node,name) {return Array.from(node.getElementsByTagNameNS('*',name));}
  function firstText(node,name) {return tags(node,name)[0]?.textContent||'';}
  async function xlsxCodes(buffer) {
    const files=entries(buffer),worksheets=[...files.keys()].filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a,b)=>Number(a.match(/sheet(\d+)/)[1])-Number(b.match(/sheet(\d+)/)[1]));
    if(!worksheets.length)throw Error('لا توجد ورقة عمل Excel قابلة للقراءة.');
    const shared=files.has('xl/sharedStrings.xml')?tags(parseXml(await readZipText(files.get('xl/sharedStrings.xml'))),'si').map(n=>tags(n,'t').map(t=>t.textContent).join('')):[];
    const xml=parseXml(await readZipText(files.get(worksheets[0])));
    const rows=tags(xml,'sheetData').flatMap(element=>tags(element,'row'));
    const data=[];
    for(const row of rows.slice(0,20000)) {
      const cols=new Map();
      for(const cell of tags(row,'c')) {
        const col=(cell.getAttribute('r')||'A1').match(/^[A-Z]+/i)?.[0]?.toUpperCase()||'A';
        const type=cell.getAttribute('t')||'',v=firstText(cell,type==='inlineStr'?'is':'v');
        const value=type==='s'?(shared[Number(v)]||''):type==='inlineStr'?firstText(cell,'t'):v;
        if(value)cols.set(col,canon(value));
      }
      data.push(cols);
    }
    // Prefer the column explicitly labelled as a product SKU/code.
    const header=/^(?:sku|product[ -]?code|book[ -]?code|code|كود(?:\s+الكتاب|\s+المنتج)?|رمز\s+الكتاب)$/i;
    let codeColumn='A',first=0;
    for(let i=0;i<Math.min(10,data.length);i++){
      const found=[...data[i].entries()].find(([,value])=>header.test(value.trim()));
      if(found){codeColumn=found[0];first=i+1;break;}
    }
    return [...new Set(data.slice(first).map(row=>row.get(codeColumn)||'').map(canon).filter(Boolean))];
  }
  async function read(file) {
    if(!file || file.size>20*1024*1024)throw Error('اختار ملف Excel أصغر من 20 ميجابايت.');
    const name=String(file.name||'').toLowerCase();
    if(name.endsWith('.xlsx'))return xlsxCodes(await file.arrayBuffer());
    if(name.endsWith('.csv'))return csvCodes(await file.text());
    if(name.endsWith('.txt'))return skuTokens(await file.text());
    throw Error('الملف لازم يكون XLSX أو CSV أو TXT.');
  }
  function match(codes,products) {
    const lookup=new Map((products||[]).filter(p=>p.sku).map(p=>[canonicalSku(p.sku),p.sku]));
    const listed=[...new Set((codes||[]).map(canonicalSku).filter(Boolean))];
    return { matched:listed.filter(c=>lookup.has(c)).map(c=>lookup.get(c)), missing:listed.filter(c=>!lookup.has(c)) };
  }
  return Object.freeze({read,match,skuTokens,csvCodes,xlsxCodes});
});
