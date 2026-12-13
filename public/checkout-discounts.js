/* Ala Al Raf — one exclusive voucher/discount code OR Gift Card, plus separate loyalty points.
   Pure function shared with tests. This is a local checkout prototype. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RAF_CHECKOUT_DISCOUNTS = api;
})(typeof globalThis !== 'undefined' ? globalThis : null, function() {
  'use strict';
  const money = value => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(0, Math.round((n + Number.EPSILON) * 100) / 100) : 0;
  };
  const integer = value => Math.max(0, Math.floor(Number(value) || 0));
  function calculate({subtotal=0, voucherRaw=0, giftBalance=0, availablePoints=0,
                      requestedPoints=0, minPointsUse=0, pointValue=0, codeType=null, pointsEligibleAmount=null}={}) {
    const base = money(subtotal);
    // One code field: vouchers/discount codes and Gift Cards are mutually exclusive.
    // Explicit codeType resolves even zero-value codes; legacy callers default to voucher first.
    const activeKind = codeType === 'voucher' || codeType === 'gift' ? codeType
      : money(voucherRaw) > 0 ? 'voucher' : money(giftBalance) > 0 ? 'gift' : null;
    const voucherDiscount = activeKind === 'voucher' ? Math.min(base, money(voucherRaw)) : 0;
    const giftDiscount = activeKind === 'gift' ? Math.min(base, money(giftBalance)) : 0;
    const remaining = money(base - voucherDiscount - giftDiscount);
    const value = money(pointValue);
    const desired = integer(requestedPoints);
    const eligible = desired >= integer(minPointsUse) ? Math.min(integer(availablePoints), desired) : 0;
    // Never redeem points against custom-made products; standard purchases in a
    // mixed cart may still be redeemed, capped after other discounts.
    const pointEligible=pointsEligibleAmount===null?remaining:Math.min(remaining,Math.max(0,money(pointsEligibleAmount)-voucherDiscount-giftDiscount));
    const points = value && pointEligible ? Math.min(eligible, (pointsEligibleAmount===null?Math.ceil(pointEligible/value-1e-9):Math.floor((pointEligible+1e-9)/value))) : 0;
    const pointDiscount = Math.min(remaining, money(points * value));
    const dueBeforeShipping = money(remaining - pointDiscount);
    return Object.freeze({voucherDiscount,giftDiscount,points,pointDiscount,dueBeforeShipping});
  }
  return Object.freeze({calculate});
});
