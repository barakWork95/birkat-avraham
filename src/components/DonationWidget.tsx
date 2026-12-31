import { useRef, useState } from 'react'
import { useDonation } from '../hooks/useDonation'
import { CheckBadgeIcon, ChevronLeft, HeartIcon } from './ui/Icons'
import NedarimIframe from './NedarimIframe'
import { useInfo } from '../hooks/useInfo'
import { isNedarimConfigured } from '../services/nedarimPlus'
import type { DonationResult, NedarimPayload } from '../services/nedarimPlus'

/**
 * DonationWidget — preset tiers, custom amount, one-time/recurring toggle,
 * donor fields with client-side validation, loading state, and a mocked
 * successful transaction that surfaces the thank-you state.
 *
 * All state/validation lives in useDonation(); on submit it builds a
 * Nedarim Plus payload (Mosad 7004283) and calls the donation callback.
 *
 * Below `lg` the form is two steps — amount, then details and card — so a phone
 * never faces the whole form at once. Both steps stay mounted (hidden with CSS),
 * which keeps what was typed and lets the card frame load ahead of time.
 *
 * `onDonate` optionally overrides the Nedarim Plus handler (tests/alternate
 * gateways). Defaults to the service.
 */
interface DonationWidgetProps {
  onDonate?: (
    payload: NedarimPayload,
    ctx: { iframe?: HTMLIFrameElement | null },
  ) => Promise<DonationResult>
}

const DONATION_TYPES = [
  { key: 'one-time', label: 'חד-פעמי' },
  { key: 'recurring', label: 'הוראת קבע' },
] as const

export default function DonationWidget({ onDonate }: DonationWidgetProps = {}) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const live = isNedarimConfigured()
  const { taxNotice, amutaNumber, amutaName } = useInfo()
  const [step, setStep] = useState<1 | 2>(1)
  const card = useRef<HTMLDivElement>(null)
  const goTo = (next: 1 | 2) => {
    setStep(next)
    // The two steps differ in height, so bring the form's top back into view.
    requestAnimationFrame(() => card.current?.scrollIntoView({ block: 'start' }))
  }
  const d = useDonation({ ...(onDonate ? { onDonate } : {}), iframeRef: frameRef })

  if (d.status === 'success') {
    return (
      <div className="card animate-scale-in flex flex-col items-center p-8 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-gold/10 text-gold">
          <HeartIcon className="h-8 w-8" filled />
        </span>
        <h3 className="mt-5 font-heading text-2xl font-bold text-ink">תודה רבה!</h3>
        <p className="mt-2 text-ink-muted">
          תרומתכם על סך <span className="font-bold text-gold-hover">₪{d.summary.amount}</span>{' '}
          {d.summary.donationType === 'recurring' ? 'לחודש ' : ''}
          נקלטה בהצלחה{live ? '' : ' (הדגמה)'}.
        </p>
        <p className="mt-1 text-sm text-ink-muted">יהי רצון שתזכו לכל הברכות.</p>
        <button
          onClick={() => {
            d.reset()
            setStep(1)
          }}
          className="btn-outline mt-6"
        >
          לתרומה נוספת
        </button>
      </div>
    )
  }

  const field =
    'w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-ink placeholder:text-ink-muted/60 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/20'

  return (
    <div ref={card} className="card p-6 sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold">
          <HeartIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <h3 className="font-heading text-xl font-bold text-ink">תרומה למוסדות</h3>
          {/* Legal details (institution info; each line hides when cleared in the admin) */}
          {taxNotice && (
            // rounded-lg, not a pill: it wraps to two lines on a phone.
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-gold/10 px-2.5 py-1 text-xs font-semibold leading-snug text-gold-hover ring-1 ring-gold/20">
              <CheckBadgeIcon className="h-4 w-4 shrink-0" />
              {taxNotice}
            </p>
          )}
          {(amutaNumber || amutaName) && (
            <div className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {amutaNumber && <p>עמותה רשומה: {amutaNumber}</p>}
              {amutaName && <p>עמותת ״{amutaName}״</p>}
            </div>
          )}
        </div>
      </div>

      {/* Step 1: how much */}
      <div className={step === 1 ? '' : 'max-lg:hidden'}>
        {/* Donation type toggle */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-cream p-1">
          {DONATION_TYPES.map((t) => (
            <button
              key={t.key}
              onClick={() => d.setDonationType(t.key)}
              className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                d.donationType === t.key
                  ? 'bg-white text-gold-hover shadow-card'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tiers */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {d.tiers.map((t) => {
            // Two independent states: `recommended` (מומלץ — any number of tiers,
            // badge + gold border/tint) and `selected` (the one amount being
            // donated — an extra ring so the donor sees their pick).
            const recommended = !!t.popular
            const selected = !d.custom && d.amount === t.amount
            return (
              <button
                key={t.id}
                onClick={() => d.selectTier(t.amount)}
                className={`relative flex flex-col items-center rounded-xl border-2 px-2 py-3 transition-all ${
                  recommended || selected ? 'border-gold' : 'border-ink/10 hover:border-gold/40'
                } ${recommended ? 'bg-gold/5' : ''} ${
                  selected ? 'shadow-gold ring-2 ring-gold ring-offset-2' : ''
                }`}
              >
                {recommended && (
                  <span className="absolute -top-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-white">
                    מומלץ
                  </span>
                )}
                <span className="font-heading text-lg font-bold text-ink">₪{t.amount}</span>
                <span className="text-[11px] text-ink-muted">{t.note}</span>
              </button>
            )
          })}
        </div>

        {/* Custom amount */}
        <div className="mt-3">
          <div className="relative">
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-muted">
              ₪
            </span>
            <input
              type="number"
              min="1"
              inputMode="numeric"
              value={d.custom}
              onChange={(e) => d.setCustom(e.target.value)}
              placeholder="סכום אחר"
              className={`${field} pr-9`}
            />
          </div>
          {d.errors.amount && <p className="mt-1 text-sm text-red-600">{d.errors.amount}</p>}
        </div>

        <button
          onClick={() => d.validateAmount() && goTo(2)}
          className="btn-primary mt-5 w-full lg:hidden"
        >
          המשך לתרומה של ₪{d.effectiveAmount || 0}
          {d.donationType === 'recurring' ? ' לחודש' : ''}
          <ChevronLeft className="h-5 w-5" />
        </button>
      </div>

      {/* Step 2: who, and the card */}
      <div className={step === 2 ? '' : 'max-lg:hidden'}>
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-cream px-4 py-3 lg:hidden">
          <p className="font-bold text-ink">
            ₪{d.effectiveAmount || 0}
            <span className="font-normal text-ink-muted">
              {' · '}
              {d.donationType === 'recurring' ? 'הוראת קבע חודשית' : 'תרומה חד-פעמית'}
            </span>
          </p>
          <button
            onClick={() => goTo(1)}
            disabled={d.status === 'submitting'}
            className="text-sm font-semibold text-gold-hover underline underline-offset-4 disabled:opacity-50"
          >
            שינוי סכום
          </button>
        </div>

        {/* Donor fields */}
        <div className="space-y-3 lg:mt-4">
          <div>
            <input
              type="text"
              value={d.fullName}
              onChange={(e) => d.setFullName(e.target.value)}
              placeholder="שם מלא *"
              className={field}
            />
            {d.errors.fullName && <p className="mt-1 text-sm text-red-600">{d.errors.fullName}</p>}
          </div>
          <div>
            <input
              type="email"
              value={d.email}
              onChange={(e) => d.setEmail(e.target.value)}
              placeholder="אימייל (לקבלה)"
              className={field}
            />
            {d.errors.email && <p className="mt-1 text-sm text-red-600">{d.errors.email}</p>}
          </div>
          <input
            type="text"
            value={d.dedicationNote}
            onChange={(e) => d.setDedicationNote(e.target.value)}
            placeholder="לעילוי נשמת / להצלחת (רשות)"
            className={field}
          />
        </div>

        {/* Live credit-card fields (Nedarim Plus iframe) — only when configured */}
        {live && <NedarimIframe ref={frameRef} />}

        {d.status === 'error' && (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {(d.lastResult?.raw?.Message as string | undefined) ||
              'אירעה תקלה בעיבוד התרומה. נא לנסות שוב.'}
          </p>
        )}

        <button
          onClick={d.submit}
          disabled={d.status === 'submitting'}
          className="btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-70"
        >
          {d.status === 'submitting' ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              מעבד תרומה…
            </>
          ) : (
            <>
              <HeartIcon className="h-5 w-5" />
              לתרומה ₪{d.effectiveAmount || 0}
              {d.donationType === 'recurring' ? ' לחודש' : ''}
            </>
          )}
        </button>
      </div>

      <p className="mt-3 text-center text-xs text-ink-muted">
        תרומה מאובטחת דרך <span className="font-semibold">נדרים פלוס</span> · סליקה מוצפנת
      </p>
    </div>
  )
}
