import React, { useRef, useState } from 'react'
import { initializeApp, getApps } from 'firebase/app'
import { addDoc, collection, doc, getDoc, getDocs, getFirestore, limit, query, updateDoc, where } from 'firebase/firestore'
import { RotateCw, Ticket, Check } from 'lucide-react'
import { normalizeCoupon, validateCoupon } from './promoCoupon.js'
import { HelpButton } from './HelpGuide.jsx'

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
const labels = ['ပထမဆု', 'ဒုတိယဆု', 'တတိယဆု', 'နှစ်သိမ့်ဆု']
const colors = ['#e76f61', '#edb34e', '#55a985', '#8276c9']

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
  const [input, setInput] = useState(''), [verified, setVerified] = useState('')
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [result, setResult] = useState(''), [rotation, setRotation] = useState(0)
  const pending = useRef(false), rotationRef = useRef(0)
  async function verify(e) {
    e.preventDefault()
    if (pending.current) return
    const id = normalizeCoupon(input)
    setVerified(''); setError(''); setResult('')
    if (!/^[A-Z0-9_-]{1,128}$/.test(id)) { setError('ကုဒ်ပုံစံစစ်ပါ။ / Enter a valid coupon code.'); return }
    pending.current = true; setBusy(true)
    try { await readCoupon(id); setInput(id); setVerified(id) }
    catch (err) { setError(friendly(err)) }
    finally { pending.current = false; setBusy(false) }
  }
  async function spin() {
    if (!verified || pending.current) return
    pending.current = true; setBusy(true); setError(''); setResult('')
    try {
      const random = new Uint32Array(1)
      crypto.getRandomValues(random)
      const index = Math.floor(random[0] / 0x100000000 * labels.length)
      const prize = labels[index]
      const desired = (360 - (index + .5) * 360 / labels.length + 360) % 360
      const next = rotationRef.current + 360 * 4 + ((desired - rotationRef.current % 360 + 360) % 360)
      rotationRef.current = next; setRotation(next)
      await new Promise(resolve => setTimeout(resolve, 3800))
      const { codeRef, orgId } = await readCoupon(verified)
      const timestamp = new Date().toISOString()
      await updateDoc(codeRef, { status: 'used', usedAt: timestamp, redeemedVia: 'lucky_wheel', spinPrizeWon: String(prize), spinRedeemedAt: timestamp })
      try {
        await addDoc(collection(promoDb, 'audit_logs'), { action: 'used', codeId: codeRef.id, code: verified, org_id: orgId, redeemedVia: 'lucky_wheel', spinPrizeWon: String(prize), timestamp, details: 'Redeemed on Lucky Wheel: ' + prize })
      } catch (auditError) {
        setResult(prize); setVerified('')
        setError('Coupon marked Used; audit log failed. ' + friendly(auditError))
        return
      }
      setResult(prize); setVerified('')
    } catch (err) { setError(friendly(err)); setVerified('') }
    finally { pending.current = false; setBusy(false) }
  }
  return <main className="promo-page"><section className="promo-card">
    <div className="promo-toolbar"><div className="section-kicker">LUCKYWHEEL · PROMOHUB</div><HelpButton onClick={onHelp}/></div><h1>ကူပွန်ကုဒ်ဖြင့် ကံစမ်းမည်</h1>
    <ModeTabs mode="promohub" onChange={onModeChange} disabled={busy}/>
    <form onSubmit={verify} className="promo-form"><label className="field"><span>PromoHub Coupon Code</span><input value={input} disabled={busy} placeholder="WIN-849201" onChange={e=>{setInput(e.target.value);setVerified('');setResult('');setError('')}}/></label><button className="btn btn-primary" disabled={busy}><Ticket size={16}/> ကုဒ်စစ်ဆေးမည် · Verify Code</button></form>
    {verified&&<p className="promo-verified"><Check size={16}/> ကုဒ်အတည်ပြုပြီး · Verified</p>}
    <div className="promo-wheel-wrap"><div className="wheel-pointer">▼</div><div className="promo-disc" style={{transform:`rotate(${rotation}deg)`,background:`conic-gradient(${colors.map((c,i)=>`${c} ${i*90}deg ${(i+1)*90}deg`).join(',')})`}}>{labels.map((label,i)=><span key={label} style={{left:`${50+Math.sin((i+.5)*Math.PI/2)*31}%`,top:`${50-Math.cos((i+.5)*Math.PI/2)*31}%`}}>{label}</span>)}</div></div>
    <button className="btn btn-primary" disabled={!verified||busy} onClick={spin}><RotateCw size={16}/> {busy?'စောင့်ဆိုင်းပါ · Please wait':'Wheel လှည့်မည် · Spin'}</button>
    {error&&<p role="alert" className="error-text">{error}</p>}{result&&<div role="status" className="wheel-result"><b>🎉 {result}</b><span>ကုဒ်အသုံးပြုပြီးပါပြီ · Coupon marked Used</span></div>}
  </section></main>
}

export function ModeTabs({ mode, onChange, disabled=false }) {
  return <div className="mode-tabs" aria-label="Wheel mode"><button type="button" disabled={disabled} aria-pressed={mode==='standard'} onClick={()=>onChange('standard')}>Standard Mode · ပုံမှန် ကံစမ်းမဲဘီး</button><button type="button" disabled={disabled} aria-pressed={mode==='promohub'} onClick={()=>onChange('promohub')}>PromoHub Coupon Mode · ကူပွန်ဖြင့်လှည့်မည်</button></div>
}
