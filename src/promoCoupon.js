/** @param {string} value */
export const normalizeCoupon = value => value.trim().toUpperCase()

/** @param {any} value */
function expiryMillis(value) {
  if (!value) return null
  const ms = value.toDate?.().getTime() ?? new Date(value).getTime()
  return Number.isFinite(ms) ? ms : null
}

/** @param {any} code @param {any} org @param {number} now */
export function validateCoupon(code, org, now) {
  if (!code) throw Error('ကုဒ်မတွေ့ပါ။ / Code not found.')
  if (!['assigned', 'sold'].includes(code.status)) throw Error('ကုဒ်အသုံးပြု၍မရပါ သို့မဟုတ် အသုံးပြုပြီးပါပြီ။ / Code unavailable or already used.')
  const expiry = expiryMillis(code.assignedExpiry || code.masterExpiry)
  if (expiry === null || expiry <= now) throw Error('ကုဒ်သက်တမ်းကုန်ပါပြီ သို့မဟုတ် သက်တမ်းမသတ်မှတ်ထားပါ။ / Code expired or expiry missing.')
  if (!org || org.features?.lucky_wheel !== true || org.license_status !== 'active') throw Error('ဤအဖွဲ့အတွက် Wheel ခွင့်မပြုပါ။ / Wheel is not enabled for this organization.')
}
