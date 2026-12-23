export function eventState(event, now = Date.now()) {
  if (!event) return 'missing'
  const start = Date.parse(event.startAt), end = Date.parse(event.endAt)
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'closed'
  if (event.status === 'closed' || now >= end || !event.prizes?.some(p => Number(p.remainingQty) > 0)) return 'closed'
  return now < start ? 'upcoming' : 'active'
}

export function pickPrize(prizes, random = Math.random) {
  const available = (prizes || []).filter(p => Number.isSafeInteger(p.remainingQty) && p.remainingQty > 0)
  const total = available.reduce((n, p) => n + p.remainingQty, 0)
  if (!total) throw Error('ဆုလက်ကျန်မရှိပါ။ / No prizes remaining.')
  let ticket = Math.floor(random() * total)
  return available.find(p => (ticket -= p.remainingQty) < 0) || available.at(-1)
}

