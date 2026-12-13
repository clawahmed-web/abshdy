(function(){'use strict';
/* Gift card: quick amounts next to the free amount field (100 / 200 / 500).
   The field stays free-form; the buttons just fill it and refresh the preview. */
const form=document.getElementById('giftCardDesignForm');if(!form)return;
const input=form.querySelector('input[name="amount"]');if(!input||input.dataset.rafQuick)return;
input.dataset.rafQuick='1';
const row=document.createElement('div');row.className='raf-quick-amounts';row.setAttribute('role','group');row.setAttribute('aria-label','مبالغ سريعة');
const style=document.createElement('style');
style.textContent='.raf-quick-amounts{display:flex;gap:6px;flex-wrap:wrap;margin:-6px 0 10px}.raf-quick-amounts button{font:inherit;padding:7px 12px;border:1px solid var(--line,#cdb996);border-radius:9px;background:#fffdf6;color:#264438;cursor:pointer;min-height:40px}.raf-quick-amounts button[aria-pressed="true"]{background:var(--accent,#31574b);border-color:var(--accent,#31574b);color:#fff}';
document.head.append(style);
const values=[100,200,500];
function sync(){row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(input.value)===Number(b.dataset.amount))))}
values.forEach(v=>{const b=document.createElement('button');b.type='button';b.dataset.amount=String(v);b.textContent=v+' ج.م';b.onclick=()=>{input.value=String(v);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));sync()};row.append(b)});
(input.closest('label')||input).after(row);
input.addEventListener('input',sync);input.addEventListener('change',sync);
sync();
})();
