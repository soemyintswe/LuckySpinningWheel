import React, { useEffect, useState } from 'react'
import { addDoc, collection, doc, getFirestore, onSnapshot, query, runTransaction, where } from 'firebase/firestore'

import { eventState } from './wheelEventLogic.js'
export { eventState, pickPrize } from './wheelEventLogic.js'
import './events.css'

export function organizationFromUrl() {
  const url = new URL(window.location.href)
  const path = url.pathname.split('/').filter(Boolean)[0]
  return url.searchParams.get('org') || path || 'default-org'
}

const initialPrize = (i = 0) => ({ id: crypto.randomUUID(), label: ['ပထမဆု', 'ဒုတိယဆု', 'တတိယဆု', 'နှစ်သိမ့်ဆု', 'ကျေးဇူးတင်ပါသည်'][i] || 'ဆုအသစ်', valueOrItem: '', totalQty: 1, remainingQty: 1, isBlankOrConsolation: i === 3 || i === 4, color: ['#d83c56','#b88820','#16886e','#654bd1','#736b90'][i] || '#654bd1' })
const localInput = iso => {
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return ''
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export function useWheelEvents(app, orgId, linkedId) {
  const [events, setEvents] = useState([]), [error, setError] = useState(''), [loaded, setLoaded] = useState(false)
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  useEffect(() => {
    setLoaded(false); setEvents([]); setError('')
    return onSnapshot(query(collection(getFirestore(app), 'lucky_wheel_events'), where('org_id', '==', orgId)), snap => {
      setEvents(snap.docs.map(d => ({ ...d.data(), id: d.id }))); setLoaded(true)
    }, err => { setError(err.message); setLoaded(true) })
  }, [app, orgId])
  const event = linkedId ? events.find(e => e.id === linkedId) : events.find(e => eventState(e, now) === 'active') || events.find(e => eventState(e, now) === 'closed') || events[0]
  return { events, event, now, loaded, error }
}

export function EventInventory({ event, now }) {
  if (!event) return <p>အစီအစဉ်မရှိသေးပါ။ / No event selected.</p>
  const state = eventState(event, now)
  const seconds = Math.max(0, Math.ceil((Date.parse(event.endAt) - now) / 1000)) || 0
  const countdown = [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
  return <section className="event-inventory">
    <h2>{event.name}</h2><p role="status">{state === 'closed' ? 'ပိတ်သိမ်းပြီး · Closed' : state === 'upcoming' ? 'မစတင်သေးပါ · Upcoming' : 'ကျန်အချိန် · Time left'} {state !== 'closed' && countdown}</p>
    <div className="inventory-legend">{(event.prizes || []).map(p => <div key={p.id}><i style={{background:p.color}}/><span>{p.label} · {p.valueOrItem}</span><b>{p.remainingQty} / {p.totalQty}</b>{p.remainingQty <= 0 && <small>ကုန်သွားပြီ / Claimed</small>}</div>)}</div>
    {state === 'closed' && <p>မရရှိသေးသောဆုများ · Unclaimed: {(event.prizes || []).reduce((n,p)=>n+Number(p.remainingQty || 0),0)}</p>}
  </section>
}

export function EventManager({ app, orgId, events, onClose }) {
  const [editing, setEditing] = useState(''), [name, setName] = useState(''), [start, setStart] = useState(''), [end, setEnd] = useState('')
  const [status, setStatus] = useState('active'), [prizes, setPrizes] = useState(() => [0,1,2,3].map(initialPrize))
  const [message, setMessage] = useState(''), [busy, setBusy] = useState(false)
  function select(e) {
    setEditing(e.id); setName(e.name); setStart(localInput(e.startAt)); setEnd(localInput(e.endAt)); setStatus(e.status); setPrizes(e.prizes.map(p=>({...p}))); setMessage('')
  }
  function reset() { setEditing(''); setName(''); setStart(''); setEnd(''); setStatus('active'); setPrizes([0,1,2,3].map(initialPrize)); setMessage('') }
  function change(i, key, value) { setPrizes(prev => prev.map((p,j)=>j===i?{...p,[key]:value}:p)) }
  async function save(e) {
    e.preventDefault()
    try {
      const startAt = new Date(start).toISOString(), endAt = new Date(end).toISOString()
      if (!name.trim() || startAt >= endAt || !prizes.length) throw Error('အမည်၊ အချိန်နှင့် ဆုစာရင်း စစ်ပါ။ / Check event details.')
      const rows = prizes.map(p => {
        const totalQty = Number(p.totalQty), used = Number(p.totalQty) - Number(p.remainingQty)
        if (!p.label.trim() || !Number.isSafeInteger(totalQty) || totalQty < 0 || totalQty < used) throw Error('ဆုအရေအတွက် မမှန်ပါ။ / Invalid quantity.')
        return {...p, totalQty, remainingQty: totalQty - used}
      })
      setBusy(true)
      const data = { name:name.trim(), org_id:orgId, status, startAt, endAt, prizes:rows }
      const db = getFirestore(app)
      if (editing) await runTransaction(db, async tx => {
        const ref = doc(db,'lucky_wheel_events',editing), snap = await tx.get(ref)
        if (!snap.exists() || snap.data().org_id !== orgId) throw Error('Event unavailable.')
        const current = snap.data().prizes || []
        const merged = rows.map(p => {
          const old = current.find(x=>x.id===p.id)
          const used = old ? old.totalQty - old.remainingQty : 0
          if (p.totalQty < used) throw Error('Quantity is below claimed count.')
          return {...p, remainingQty:p.totalQty-used}
        })
        if (current.some(p=>p.remainingQty<p.totalQty&&!merged.some(x=>x.id===p.id))) throw Error('Claimed prize cannot be removed.')
        tx.update(ref,{...data,prizes:merged})
      })
      else await addDoc(collection(db,'lucky_wheel_events'),data)
      reset(); setMessage('သိမ်းပြီးပါပြီ။ / Saved.')
    } catch (err) { setMessage(err.message) } finally { setBusy(false) }
  }
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="modal event-manager" role="dialog" aria-modal="true" aria-label="Manage events">
    <header><h2>ကံစမ်းမဲ အစီအစဉ်နှင့် ဆုမဲများ</h2><button onClick={onClose}>✕</button></header>
    <label>Manage Events & Prizes<select value={editing} onChange={e=>e.target.value?select(events.find(x=>x.id===e.target.value)):reset()}><option value="">အသစ်ဖန်တီးရန် · New event</option>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
    <form onSubmit={save}>
      <label>အမည် · Name<input required value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>စတင်ချိန် · Start<input required type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label>ပိတ်ချိန် · End<input required type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)}/></label>
      <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="active">Active</option><option value="closed">Closed</option></select></label>
      {prizes.map((p,i)=><fieldset key={p.id}><legend>Prize {i+1}</legend>
        <label>ဆုအမည် · Label<input required value={p.label} onChange={e=>change(i,'label',e.target.value)}/></label>
        <label>ငွေ/ပစ္စည်း · Value or item<input value={p.valueOrItem} onChange={e=>change(i,'valueOrItem',e.target.value)}/></label>
        <label>စုစုပေါင်း · Quantity<input type="number" min="0" required value={p.totalQty} onChange={e=>change(i,'totalQty',e.target.value)}/></label>
        <label>Color<input type="color" value={p.color} onChange={e=>change(i,'color',e.target.value)}/></label>
        <label><input type="checkbox" checked={p.isBlankOrConsolation} onChange={e=>change(i,'isBlankOrConsolation',e.target.checked)}/> Blank / consolation</label>
        {p.remainingQty===Number(p.totalQty)&&<button type="button" onClick={()=>setPrizes(prizes.filter(x=>x.id!==p.id))}>Remove</button>}
      </fieldset>)}
      <button type="button" onClick={()=>setPrizes([...prizes,initialPrize()])}>+ Add prize</button><button disabled={busy}>Save</button>
      {message&&<p role="status">{message}</p>}
    </form>
  </section></div>
}
