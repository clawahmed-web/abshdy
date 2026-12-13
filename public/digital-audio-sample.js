/* Local book audio sampler: builds an actual, isolated preview blob from full audio.
 * MP3 frames are copied without decoding the full audiobook. Other browser-decodable
 * formats are trimmed with WebAudio with an explicit memory bound.
 */
(function(root,create){
  const api=create();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.RAF_AUDIO_SAMPLE=api;
})(typeof globalThis==='undefined'?null:globalThis,function(){
  'use strict';
  function header(bytes,pos){
    if(pos+4>bytes.length||bytes[pos]!==255||(bytes[pos+1]&224)!==224)return null;
    const version=(bytes[pos+1]>>3)&3,layer=(bytes[pos+1]>>1)&3;
    if(version===1||layer!==1)return null; // MPEG Layer III
    const index=(bytes[pos+2]>>4)&15,rate=(bytes[pos+2]>>2)&3,padding=(bytes[pos+2]>>1)&1;
    if(!index||index===15||rate===3)return null;
    const mpeg1=version===3;
    const bitrates=mpeg1?[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]:[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160];
    const sampleRate=[44100,48000,32000][rate]/(mpeg1?1:version===2?2:4);
    const length=Math.floor((mpeg1?144000:72000)*bitrates[index]/sampleRate+padding);
    if(length<24||pos+length>bytes.length)return null;
    return{length,duration:(mpeg1?1152:576)/sampleRate};
  }
  function mp3Start(bytes){
    if(bytes.length>=10&&bytes[0]===73&&bytes[1]===68&&bytes[2]===51){
      return 10+((bytes[6]&127)<<21)+((bytes[7]&127)<<14)+((bytes[8]&127)<<7)+(bytes[9]&127)+(bytes[5]&16?10:0);
    }
    return 0;
  }
  async function mp3Sample(blob,from,to){
    const bytes=new Uint8Array(await blob.arrayBuffer());
    let offset=mp3Start(bytes),seconds=0,first=-1,last=-1,frames=0;
    while(offset+4<=bytes.length){
      const frame=header(bytes,offset);
      if(!frame){offset++;continue}
      // A valid frame must lead to the next frame, except at the tail.
      const next=offset+frame.length;
      if(next+4<bytes.length&&!header(bytes,next)&&frames===0){offset++;continue}
      if(first<0&&seconds+frame.duration>from)first=offset;
      seconds+=frame.duration;frames++;
      if(seconds>=to){last=next;break}
      offset=next;
    }
    if(frames===0)throw Error('تعذر قراءة إطارات MP3؛ جرّب ملف MP3 صالحًا.');
    if(to>seconds+0.05)throw Error('نهاية العيّنة بعد نهاية الملف الصوتي.');
    if(first<0||last<=first)throw Error('مدة العينة المحددة غير صالحة.');
    return blob.slice(first,last,'audio/mpeg');
  }
  function encodeWave(samples,sampleRate){
    const bytes=new ArrayBuffer(44+samples.length*2),view=new DataView(bytes);
    const put=(at,str)=>{for(let i=0;i<str.length;i++)view.setUint8(at+i,str.charCodeAt(i))};
    put(0,'RIFF');view.setUint32(4,36+samples.length*2,true);put(8,'WAVE');put(12,'fmt ');
    view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
    put(36,'data');view.setUint32(40,samples.length*2,true);
    for(let i=0;i<samples.length;i++)view.setInt16(44+i*2,Math.max(-32768,Math.min(32767,Math.round(samples[i]*32767))),true);
    return new Blob([bytes],{type:'audio/wav'});
  }
  async function decodedSample(blob,from,to){
    if(blob.size>64*1024*1024)throw Error('للملفات الصوتية الكبيرة استخدم MP3 لتجهيز العينة من غير تحميل الكتاب كله في الذاكرة.');
    const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Ctx)throw Error('قص هذه الصيغة غير متاح في المتصفح؛ جرّب MP3.');
    const context=new Ctx();
    try{
      const decoded=await context.decodeAudioData(await blob.arrayBuffer());
      if(to>decoded.duration+0.02)throw Error('نهاية العيّنة بعد نهاية الملف الصوتي.');
      const rate=16000,length=Math.ceil((to-from)*rate),samples=new Float32Array(length);
      for(let i=0;i<length;i++){
        const pos=(from+i/rate)*decoded.sampleRate,index=Math.min(Math.floor(pos),decoded.length-1);
        for(let ch=0;ch<decoded.numberOfChannels;ch++)samples[i]+=decoded.getChannelData(ch)[index]/decoded.numberOfChannels;
      }
      return encodeWave(samples,rate);
    }finally{if(context.close)await context.close()}
  }
  async function slice(blob,start,end){
    const from=Number(start),to=Number(end);
    if(!blob||!Number.isFinite(from)||!Number.isFinite(to)||from<0||to<=from)throw Error('حدد بداية ونهاية العيّنة بشكل صحيح.');
    if(to-from>600)throw Error('الحد الأقصى للعيّنة الصوتية عشر دقائق.');
    const mp3=/\.mp3$/i.test(String(blob.name||''))||/^(audio\/mpeg|audio\/mp3)$/i.test(String(blob.type||''));
    return mp3?mp3Sample(blob,from,to):decodedSample(blob,from,to);
  }
  return Object.freeze({slice,mp3Sample,header});
});
