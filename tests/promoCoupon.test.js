import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeCoupon, validateCoupon } from '../src/promoCoupon.js'

const now = Date.parse('2026-01-01T00:00:00Z')
const org = { features: { lucky_wheel: true }, license_status: 'active' }
const code = { status: 'assigned', masterExpiry: '2027-01-01T00:00:00Z' }
test('normalizes coupon input', () => assert.equal(normalizeCoupon(' win-849201 '), 'WIN-849201'))
test('accepts assigned and sold unexpired codes', () => {
  validateCoupon(code, org, now)
  validateCoupon({ ...code, status: 'sold' }, org, now)
})
test('rejects missing, used, expired and disabled codes', () => {
  for (const candidate of [null, { ...code, status: 'used' }, { ...code, assignedExpiry: '2025-01-01' }, { ...code, masterExpiry: null }]) {
    assert.throws(() => validateCoupon(candidate, org, now))
  }
  assert.throws(() => validateCoupon(code, { ...org, license_status: 'inactive' }, now))
  assert.throws(() => validateCoupon(code, { ...org, features: { lucky_wheel: false } }, now))
})
