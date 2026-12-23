import test from 'node:test'
import assert from 'node:assert/strict'
import { eventState, pickPrize } from '../src/wheelEventLogic.js'

const event = { status:'active', startAt:'2026-01-01T00:00:00Z', endAt:'2026-01-02T00:00:00Z', prizes:[{id:'a',remainingQty:1},{id:'b',remainingQty:3},{id:'c',remainingQty:0}] }
test('event closes at end or exhaustion and waits for start', () => {
  assert.equal(eventState(event, Date.parse('2025-12-31T00:00:00Z')), 'upcoming')
  assert.equal(eventState(event, Date.parse('2026-01-01T12:00:00Z')), 'active')
  assert.equal(eventState(event, Date.parse(event.endAt)), 'closed')
  assert.equal(eventState({...event,prizes:[]}, Date.parse(event.startAt)), 'closed')
})
test('selection is weighted by remaining quantities', () => {
  assert.equal(pickPrize(event.prizes,()=>0).id,'a')
  assert.equal(pickPrize(event.prizes,()=>.25).id,'b')
  assert.equal(pickPrize(event.prizes,()=>.99).id,'b')
  assert.throws(()=>pickPrize([{remainingQty:0}]))
})
