/* TEST-only merge for two panes writing messages at nearly the same time.
   Pure logic, usable by Node tests as well as the local owner console. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RAF_TEST_SHARED_STATE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const asMap = value => {
    try {const data=JSON.parse(value||'{}');return data && typeof data==='object' && !Array.isArray(data) ? data : {}}
    catch (_) {return {}}
  };
  function mergeTransactionMessages(before, incoming) {
    const a=asMap(before),b=asMap(incoming),out={};
    for (const key of new Set([...Object.keys(a),...Object.keys(b)])) {
      if (!/^(request|order):[^:]+/.test(key)) continue;
      const all=[...(Array.isArray(a[key])?a[key]:[]),...(Array.isArray(b[key])?b[key]:[])];
      const ids=new Set(),messages=[];
      for(const m of all) {
        if (!m || typeof m!=='object' || typeof m.id!=='string' || !m.id || ids.has(m.id)) continue;
        ids.add(m.id); messages.push(m);
      }
      messages.sort((x,y)=>String(x.at||'').localeCompare(String(y.at||'')) || x.id.localeCompare(y.id));
      if(messages.length)out[key]=messages.slice(-200);
    }
    return JSON.stringify(out);
  }
  return {mergeTransactionMessages};
});
