import React, { useEffect, useRef, useState } from 'react'
import { initializeApp, getApps } from 'firebase/app'
import { collection, doc, getDoc, getDocs, getFirestore, limit, query, runTransaction, where } from 'firebase/firestore'
import { RotateCw, Ticket, Check } from 'lucide-react'
import { normalizeCoupon, validateCoupon } from './promoCoupon.js'
import { HelpButton } from './HelpGuide.jsx'
import { EventInventory, EventManager, eventState, organizationFromUrl, pickPrize, useWheelEvents } from './WheelEvents.jsx'

const firebaseConfig = {
  apiKey: 'AIzaSyCEIf4yoy-o15PLThkV_i0UP94t-qXDZws',
  authDomain: 'promohub-app.firebaseapp.com',
  projectId: 'promohub-app',
  storageBucket: 'promohub-app.firebasestorage.app',
  messagingSenderId: '853231411907',
  appId: '1:853231411907:web:2f0c83d542dae6bde23876'
}
const promoApp = getApps().find(app => app.name === 'promohub-app') || initializeApp(firebaseConfig, 'promohub-app')
const promoDb = getFirestore(promoApp)

function friendly(error) {
  return [error.code, error.message].filter(Boolean).join(': ') || 'လုပ်ဆောင်၍မရပါ။ / Unable to continue.'
}
async function readCoupon(id) {
  let codeSnap = await getDoc(doc(promoDb, 'promo_codes', id))
  if (!codeSnap.exists()) {
    const matches = await getDocs(query(collection(promoDb, 'promo_codes'), where('code', '==', id), limit(1)))
    codeSnap = matches.docs[0]
  }
  const code = codeSnap?.exists() ? codeSnap.data() : null
  if (!code) validateCoupon(null, null, Date.now())
  const orgId = code.org_id || 'default-org'
  if (typeof orgId !== 'string' || orgId.includes('/')) throw Error('အဖွဲ့ ID မမှန်ပါ။ / Invalid organization ID.')
  const orgSnap = await getDoc(doc(promoDb, 'organizations', orgId))
  validateCoupon(code, orgSnap.exists() ? orgSnap.data() : null, Date.now())
  return { codeRef: codeSnap.ref, code, orgId }
}

export default function PromoHubWheel({ onModeChange, onHelp }) {
  const orgId = organizationFromUrl()
  const [urlParams] = useState(()=>new URLSearchParams(window.location.search))
  const urlEvent = urlParams.get('event') || ''
  const [manage, setManage] = useState(false), [linkedId, setLinkedId] = useState(urlEvent)
  const { event, events, now, loaded, error: eventError } = useWheelEvents(promoApp, orgId, linkedId)
  const [input, setInput] = useState(()=>normalizeCoupon(urlParams.get('code') || '')), [verified, setVerified] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [result, setResult] = useState(''), [rotation, setRotation] = useState(0)
  const pending = useRef(false), rotationRef = useRef(0), autoVerified = useRef(false)
  async function verifyCode(value) {
    if (pending.current) return
    const id = normalizeCoupon(value)
    setVerified(''); setError(''); setResult('')
    if (!/^[A-Z0-9_-]{1,128}$/.test(id)) { setError('ကုဒ်ပုံစံစစ်ပါ။ / Enter a valid coupon code.'); return }
    pending.current = true; setBusy(true)
    try { const {code}=await readCoupon(id); setLinkedId(urlEvent || code.wheelEventId || ''); setInput(id); setVerified(id) }
    catch (err) { setError(friendly(err)) }
    finally { pending.current = false; setBusy(false) }
  }
  useEffect(()=>{
    if (urlParams.has('code') && !autoVerified.current) {
      autoVerified.current = true
      void verifyCode(urlParams.get('code') || '')
    }
  }, [])
  function verify(e) { e.preventDefault(); void verifyCode(input) }
  async function spin() {
    if (!verified || pending.current) return
    pending.current = true; setBusy(true); setError(''); setResult('')
    try {
      const random = new Uint32Array(1)
      crypto.getRandomValues(random)
      if (!event || eventState(event)!=='active') throw Error('Event is not active.')
      const selected = pickPrize(event.prizes,()=>random[0]/0x100000000)
      const index = event.prizes.findIndex(p=>p.id===selected.id)
      const desired = (360 - (index + .5) * 360 / event.prizes.length + 360) % 360
      const next = rotationRef.current + 360 * 4 + ((desired - rotationRef.current % 360 + 360) % 360)
      rotationRef.current = next; setRotation(next)
      await new Promise(resolve => setTimeout(resolve, 3800))
      const { codeRef, orgId:codeOrg } = await readCoupon(verified)
      const timestamp = new Date().toISOString()
      const prize = await runTransaction(promoDb, async tx => {
        const [codeSnap,eventSnap] = await Promise.all([tx.get(codeRef),tx.get(doc(promoDb,'lucky_wheel_events',event.id))])
        if (!codeSnap.exists() || !eventSnap.exists()) throw Error('Coupon or event unavailable.')
        const code=codeSnap.data(), current=eventSnap.data()
        const orgSnap=await tx.get(doc(promoDb,'organizations',code.org_id || 'default-org'))
        validateCoupon(code,orgSnap.exists()?orgSnap.data():null,Date.now())
        if ((code.org_id || 'default-org')!==orgId || codeOrg!==orgId || current.org_id!==orgId || (code.wheelEventId && code.wheelEventId!==event.id) || eventState(current)!=='active') throw Error('Event unavailable for this coupon.')
        const picked=pickPrize(current.prizes,()=>random[0]/0x100000000)
        if (picked.id!==selected.id) throw Error('Inventory changed. Please spin again.')
        const prizes=current.prizes.map(p=>p.id===picked.id?{...p,remainingQty:p.remainingQty-1}:p)
        tx.update(eventSnap.ref,{prizes,...(prizes.every(p=>p.remainingQty<=0)?{status:'closed'}:{})})
        tx.update(codeRef,{status:'used',usedAt:timestamp,redeemedVia:'lucky_wheel',spinPrizeWon:String(picked.label),spinRedeemedAt:timestamp})
        tx.set(doc(collection(promoDb,'audit_logs')),{action:'used',codeId:codeRef.id,code:verified,org_id:orgId,redeemedVia:'lucky_wheel',spinPrizeWon:String(picked.label),timestamp,details:'Redeemed on Lucky Wheel: '+picked.label})
        return picked.label
      })
      setResult(prize); setVerified('')
    } catch (err) { setError(friendly(err)); setVerified('') }
    finally { pending.current = false; setBusy(false) }
  }
  return <main className={`promo-page ${new URLSearchParams(window.location.search).get('embed')==='1'?'embed-layout':''}`}><section className="promo-card">
    <div className="promo-toolbar"><div className="section-kicker">LUCKYWHEEL · PROMOHUB</div><HelpButton onClick={onHelp}/></div><h1>ကူပွန်ကုဒ်ဖြင့် ကံစမ်းမည်</h1>
    <ModeTabs mode="promohub" onChange={onModeChange} disabled={busy}/>
    <button className="btn btn-outline" disabled={busy} onClick={()=>setManage(true)}>ကံစမ်းမဲ အစီအစဉ်နှင့် ဆုမဲများ · Manage Events & Prizes</button>
    {manage&&<EventManager app={promoApp} orgId={orgId} events={events} onClose={()=>setManage(false)}/>}
    {eventError&&<p role="alert">{eventError}</p>}
    {!loaded?<p>Loading events…</p>:<EventInventory event={event} now={now}/>}
    <form onSubmit={verify} className="promo-form"><label className="field"><span>PromoHub Coupon Code</span><input value={input} disabled={busy} placeholder="WIN-849201" onChange={e=>{setInput(e.target.value);setVerified('');setResult('');setError('')}}/></label><button className="btn btn-primary" disabled={busy}><Ticket size={16}/> ကုဒ်စစ်ဆေးမည် · Verify Code</button></form>
    {verified&&<p className="promo-verified"><Check size={16}/> ကုဒ်အတည်ပြုပြီး · Verified</p>}
    <div className={`promo-wheel-wrap ${result?'festive-won':''}`}>{result&&<div className="festive-confetti" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{left:`${(i*37)%100}%`,animationDelay:`${(i%7)*70}ms`}}/>)}</div>}<div className="wheel-pointer">▼</div><div className="promo-disc" style={{transform:`rotate(${rotation}deg)`,background:`conic-gradient(${(event?.prizes||[]).map((p,i,all)=>`${p.color} ${i*360/all.length}deg ${(i+1)*360/all.length}deg`).join(',')})`}}>{(event?.prizes||[]).map((p,i,all)=><span key={p.id} style={{left:`${50+Math.sin((i+.5)*2*Math.PI/all.length)*31}%`,top:`${50-Math.cos((i+.5)*2*Math.PI/all.length)*31}%`}}>{p.label}{p.remainingQty<=0?" · Claimed":""}</span>)}</div><button type="button" className="promo-spin-center" disabled={!verified||busy||eventState(event,now)!=='active'} onClick={spin} aria-label="Spin wheel">{busy?<RotateCw size={18}/>:"SPIN"}</button></div>
    <button className="btn btn-primary promo-spin-action" disabled={!verified||busy||eventState(event,now)!=='active'} onClick={spin}><RotateCw size={16}/> {busy?'စောင့်ဆိုင်းပါ · Please wait':'Wheel လှည့်မည် · Spin'}</button>
    {error&&<p role="alert" className="error-text">{error}</p>}{result&&<div role="status" className="wheel-result"><b>🎉 {result}</b><span>ကုဒ်အသုံးပြုပြီးပါပြီ · Coupon marked Used</span></div>}
  </section></main>
}

export function ModeTabs({ mode, onChange, disabled=false }) {
  return <div className="mode-tabs" aria-label="Wheel mode"><button type="button" disabled={disabled} aria-pressed={mode==='standard'} onClick={()=>onChange('standard')}>Standard Mode · ပုံမှန် ကံစမ်းမဲဘီး</button><button type="button" disabled={disabled} aria-pressed={mode==='promohub'} onClick={()=>onChange('promohub')}>PromoHub Coupon Mode · ကူပွန်ဖြင့်လှည့်မည်</button></div>
}
