/* Patch 122: public-player transport across same-origin pages.
   The sound remains owned by the original visitor tab; employee playlists stay private. */
(()=>{'use strict';if(!('BroadcastChannel' in window))return;
 const channel=new BroadcastChannel('raf-public-media-handoff-p122');
 const publicPage=!!document.getElementById('musicMedia');
 const $=sel=>document.querySelector(sel);
 function audio(){return $('#musicMedia audio')||$('#podcastAudio')||$('#videoMedia audio')}
 function info(){const a=audio();return{type:'state',exists:!!a,playing:!!a&&!a.paused,title:a?.title||a?.getAttribute('aria-label')||'مشغل موسيقى المكتبة',external:!a&&Boolean($('#musicMedia iframe'))}}
 if(publicPage){
   channel.addEventListener('message',e=>{const msg=e.data;if(!msg||typeof msg!=='object')return;
     if(msg.type==='request'){channel.postMessage(info());return}
     if(msg.type!=='pause'&&msg.type!=='play')return;
     const a=audio();if(!a){channel.postMessage(info());return}
     if(msg.type==='pause')a.pause();else a.play().catch(()=>{});
     channel.postMessage(info());
   });
   document.addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement)channel.postMessage(info())},true);
   document.addEventListener('pause',e=>{if(e.target instanceof HTMLMediaElement)channel.postMessage(info())},true);
   document.addEventListener('ended',e=>{if(e.target instanceof HTMLMediaElement)channel.postMessage(info())},true);
   channel.postMessage(info());return;
 }
 if(!document.body.classList.contains('admin-body'))return;
 // Hosted navigation restores into the same logical player dock, not a second remote.
 return;

 const dock=document.createElement('aside');dock.className='raf-media-handoff';dock.setAttribute('aria-label','التحكم في مشغّل الموقع');dock.innerHTML='<b>مشغّل الموقع</b><small data-media-status>جار فحص المشغّل…</small><div><button type="button" data-media-action="play">▶ تشغيل</button><button type="button" data-media-action="pause">⏸ إيقاف مؤقت</button></div>';
 document.body.appendChild(dock);
 const status=dock.querySelector('[data-media-status]');let lastSeen=0;
 channel.addEventListener('message',e=>{if(e.data?.type!=='state')return;lastSeen=Date.now();status.textContent=e.data.external?'مشغّل خارجي — تحكّم من التبويب الأصلي':!e.data.exists?'لا يوجد مقطع صوتي قيد التحميل':(e.data.playing?'يعمل الآن':'متوقف مؤقتًا')+' · '+e.data.title});
 dock.addEventListener('click',e=>{const action=e.target.closest('[data-media-action]')?.dataset.mediaAction;if(['pause','play'].includes(action))channel.postMessage({type:action})});
 channel.postMessage({type:'request'});
 const refresh=setInterval(()=>{channel.postMessage({type:'request'});if(Date.now()-lastSeen>9000)status.textContent='افتح الموقع في تبويب آخر لتشغيل الموسيقى'},4500);
 window.addEventListener('pagehide',()=>{clearInterval(refresh);channel.close()},{once:true});
})();
