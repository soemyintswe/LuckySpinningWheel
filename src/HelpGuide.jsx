import React, { useEffect, useRef } from 'react'
import { CircleHelp, X } from 'lucide-react'

const sections = [
  {
    title: 'Standard Mode · ပုံမှန် ကံစမ်းမဲဘီး',
    steps: [
      ['Create or edit a raffle as Admin. Set the prize names, values, quantities and wheel slices, then save.', 'Admin အဖြစ် မဲအစီအစဉ် ဖန်တီး သို့မဟုတ် ပြင်ဆင်ပါ။ ဆုအမည်၊ တန်ဖိုး၊ အရေအတွက်နှင့် ဘီးပေါ်ရှိ ဆုများကို သတ်မှတ်ပြီး သိမ်းပါ။'],
      ['Open the raffle when its draw time arrives. Eligible participants or the draw operator can spin according to the raffle settings. No PromoHub code is needed.', 'သတ်မှတ်မဲဖောက်ချိန်ရောက်လျှင် အစီအစဉ်ကိုဖွင့်ပါ။ သတ်မှတ်ခွင့်အတိုင်း ကံစမ်းသူ သို့မဟုတ် ဒိုင်က လှည့်နိုင်ပါသည်။ PromoHub ကုဒ်မလိုပါ။'],
      ['Use this mode for family pocket money, party games or live events. View recorded results under Winners and spin activity in the raffle records.', 'မိသားစုမုန့်ဖိုး၊ ပါတီဂိမ်းနှင့် တိုက်ရိုက်ပွဲများတွင် သုံးနိုင်ပါသည်။ ဆုရသူများနှင့် မဲအစီအစဉ်မှတ်တမ်းတွင် ရလဒ်များကို ကြည့်ပါ။']
    ]
  },
  {
    title: 'PromoHub Coupon Mode · PromoHub ကူပွန်ဖြင့် ကံစမ်းမည်',
    steps: [
      ['Select the PromoHub tab or open the Lucky Wheel shortcut in PromoHub.', 'PromoHub tab ကိုရွေးပါ သို့မဟုတ် PromoHub ရှိ Lucky Wheel လင့်ခ်မှ ဖွင့်ပါ။'],
      ['Enter a coupon with Assigned or Sold status before its expiry date and time. Select Verify Code.', 'Assigned သို့မဟုတ် Sold အခြေအနေရှိပြီး သက်တမ်းမကုန်သေးသော ကူပွန်ကုဒ်ကိုထည့်၍ ကုဒ်စစ်ဆေးမည် ကိုနှိပ်ပါ။'],
      ['After verification, select Spin. When the wheel stops and redemption succeeds, the code becomes Used and the prize is recorded in PromoHub Audit History. Used codes cannot be spun again.', 'အတည်ပြုပြီးလျှင် Wheel လှည့်မည် ကိုနှိပ်ပါ။ ဘီးရပ်ပြီး အသုံးပြုမှုမှတ်တမ်း သိမ်းအောင်မြင်လျှင် ကုဒ်သည် Used ဖြစ်ပြီး ဆုကို PromoHub Audit History တွင် မှတ်တမ်းတင်ပါမည်။ Used ကုဒ်ကို ထပ်လှည့်၍မရပါ။']
    ]
  },
  {
    title: 'Practical uses · လက်တွေ့အသုံးပြုပုံများ',
    steps: [
      ['Retail & Shops — issue spin tickets after a purchase for discounts or free gifts.', 'ဆိုင်များ — ပစ္စည်းဝယ်ယူသူကို လျှော့ဈေး သို့မဟုတ် လက်ဆောင်အတွက် ကံစမ်းလက်မှတ်ပေးပါ။'],
      ['Charity & Donations — arrange a transparent one-time draw of donated cash or goods for recipients.', 'ပရဟိတနှင့် အလှူ — လှူဒါန်းထားသော ငွေ သို့မဟုတ် ပစ္စည်းများကို လက်ခံသူများအတွက် တစ်ကြိမ်တည်း ပွင့်လင်းစွာ မဲဖောက်ပါ။'],
      ['Paid Raffle & Digital Lottery — sell spin tickets through PromoHub and let buyers spin within the configured time window.', 'ရောင်းချသော ကံစမ်းမဲ — PromoHub မှ လက်မှတ်ရောင်း၍ ဝယ်သူများကို သတ်မှတ်ချိန်အတွင်း လှည့်ခွင့်ပေးပါ။'],
      ['Family & Staff Rewards — share personal spin tickets for pocket money or performance bonuses.', 'မိသားစုနှင့် ဝန်ထမ်းဆု — မုန့်ဖိုး သို့မဟုတ် လုပ်ဆောင်ရည်ဆုအတွက် ကိုယ်ပိုင်ကံစမ်းလက်မှတ် ပေးပါ။']
    ]
  }
]

export function HelpButton({ onClick }) {
  return <button type="button" className="help-toolbar-button" onClick={onClick}><CircleHelp size={17}/> Help / လမ်းညွှန်</button>
}

export default function HelpGuide({ onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className="help-dialog" onClose={onClose} onClick={e=>{if(e.target===e.currentTarget)ref.current.close()}}>
    <div className="help-dialog-inner">
      <header className="help-dialog-header"><div><div className="section-kicker">LUCKYWHEEL</div><h2>Help / အသုံးပြုနည်း လမ်းညွှန်</h2><p>User Guide · English & မြန်မာ</p></div><button type="button" className="icon-button" aria-label="Close guide" onClick={()=>ref.current.close()}><X size={20}/></button></header>
      {sections.map(section=><section className="help-section" key={section.title}><h3>{section.title}</h3><ol>{section.steps.map(([en,my])=><li key={en}><p lang="en">{en}</p><p lang="my">{my}</p></li>)}</ol></section>)}
    </div>
  </dialog>
}
