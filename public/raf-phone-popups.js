/* Mobile modal Back handling. One history entry per visible modal layer. */
(()=>{'use strict';if(window.__rafPhonePopupsGuard)return;window.__rafPhonePopupsGuard=1;if(!matchMedia('(max-width:640px)').matches)return;
const panels=['assistantPanel','cartDrawer','musicPanel','podcastPlayerPanel','socialHubMenu','navPopover','rafQuotePanel'];
let active=null,armed=false,closing=false,queued=false;
function visible(){const ds=[...document.querySelectorAll('dialog[open]')];if(ds.length)return ds[ds.length-1];return panels.map(id=>document.getElementById(id)).find(el=>el&&!el.hidden&&getComputedStyle(el).display!=='none')||null}
function close(el){if(!el)return;if(el.tagName==='DIALOG')el.close();else{const button=el.querySelector('[id$="Close"],[data-close]');if(button)button.click();else el.hidden=true;if(el.id==='cartDrawer'){const scrim=document.getElementById('scrim');if(scrim)scrim.hidden=true}}}
function sync(){queued=false;if(closing)return;const next=visible();if(next&&!armed){active=next;armed=true;history.pushState({...history.state,rafPhonePopup:true},'',location.href)}else if(next){active=next}else if(armed){armed=false;closing=true;history.back()}}
function queue(){if(queued)return;queued=true;requestAnimationFrame(sync)}
addEventListener('popstate',e=>{if(closing){closing=false;e.stopImmediatePropagation();active=null;queue();return}if(armed){e.stopImmediatePropagation();armed=false;closing=true;close(active);active=null;closing=false;queue()}},true);
new MutationObserver(queue).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});document.addEventListener('close',queue,true);queue();
})();
