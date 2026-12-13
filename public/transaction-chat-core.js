/* Shared, testable transaction-thread rules. No network calls or balance mutations. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RAF_TRANSACTION_CHAT_CORE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const clean = value => String(value == null ? '' : value).trim();
  const same = (a, b) => !!clean(a) && clean(a).toLowerCase() === clean(b).toLowerCase();
  const digits = value => clean(value).replace(/\D/g, '');
  const samePhone = (a, b) => !!digits(a) && digits(a) === digits(b);
  function people(entry) {
    if (entry.kind === 'rental-order') return [{id:entry.record.accountId || entry.record.customerId,username:entry.record.username,phone:entry.record.phone || entry.record.customerPhone}];
    const record = entry.record, details = record.details || {};
    if (record.serviceKey === 'trade-interest') return [
      {id:record.accountId,username:record.username,phone:record.phone},
      {username:details.listingOwnerUsername,phone:details.listingOwnerPhone}
    ];
    if (record.serviceKey === 'trade') return [{id:record.accountId,username:details.ownerUsername || record.username,phone:record.phone}];
    return [{id:record.accountId,username:record.username || details.ownerUsername,phone:record.phone}];
  }
  function canRead(entry, account, isAdmin) {
    if (isAdmin) return true;
    if (!account) return false;
    return people(entry).some(person => same(person.id, account.id) || same(person.username, account.username) || samePhone(person.phone, account.phone));
  }
  function threads(requests, orders, account, isAdmin) {
    const result = [];
    (Array.isArray(requests) ? requests : []).forEach(record => {
      if (!['trade','trade-interest','borrow','discount-bundle'].includes(record?.serviceKey)) return;
      const id = clean(record.id);
      if (!id) return;
      const details = record.details || {};
      const kind = record.serviceKey === 'trade-interest' ? 'مناقشة مقايضة' : record.serviceKey === 'trade' ? 'عرض مقايضة' : record.serviceKey === 'discount-bundle' ? 'طلب خصم خاص' : 'طلب استعارة';
      const subject = record.serviceKey === 'discount-bundle' ? (Array.isArray(details.titles) && details.titles.length ? details.titles.join('، ') : 'مجموعة كتب') : clean(details.offered || details.book || details.title || record.type || 'كتاب');
      const entry = {key:'request:'+id,kind,subject,status:clean(record.status || 'جديد'),record,createdAt:clean(record.createdAt)};
      if (canRead(entry, account, isAdmin)) result.push(entry);
    });
    (Array.isArray(orders) ? orders : []).forEach(record => {
      if (!record) return;
      const id = clean(record.number || record.id);
      if (!id) return;
      const isBorrow = record.kind === 'borrow' || (Array.isArray(record.items) && record.items.some(item => item?.type === 'استعارة'));
      const subject = isBorrow ? ((record.items || []).filter(item => item?.type === 'استعارة').map(item => item.title).filter(Boolean).join('، ') || 'كتاب مستعار') : ('طلب كتب ' + id);
      const entry = {key:'order:'+id,kind:isBorrow ? 'استعارة' : 'طلب كتب',subject,status:clean(record.status || 'جديد'),record,createdAt:clean(record.createdAt)};
      if (canRead(entry, account, isAdmin)) result.push(entry);
    });
    return result;
  }
  function append(logs, key, message) {
    if (!clean(key) || !message || !clean(message.body) || clean(message.body).length > 1000) throw new Error('invalid_message');
    const copy = logs && typeof logs === 'object' && !Array.isArray(logs) ? {...logs} : {};
    const previous = Array.isArray(copy[key]) ? copy[key] : [];
    copy[key] = previous.concat([{id:clean(message.id),senderName:clean(message.senderName).slice(0,80),senderId:clean(message.senderId),role:message.role === 'admin' ? 'admin' : 'customer',body:clean(message.body),at:clean(message.at)}]).slice(-200);
    return copy;
  }
  return {people,canRead,threads,append};
});
