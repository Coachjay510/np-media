'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'

const HeroCanvas = dynamic(() => import('./components/HeroCanvas'), { ssr: false })

interface Package {
  id: string
  name: string
  type: string
  description: string | null
  deliverables: string | null
  price: number | null
}

const TYPE_ICONS: Record<string, string> = {
  game_photos:       '📸',
  game_film:         '🎬',
  film_review:       '🎯',
  highlight_tape:    '⚡',
  team_photos:       '👥',
  individual_photos: '🏀',
  social_media:      '📱',
  branding:          '🎨',
  season_bundle:     '🏆',
  custom:            '✨',
}

const STATS = [
  { value: '500+', label: 'Games Covered' },
  { value: '200+', label: 'Highlight Reels' },
  { value: '50+',  label: 'Programs Served' },
  { value: '4K',   label: 'HD Quality' },
]

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Book Your Coverage',
    desc: 'Choose a package and tell us your game schedule. We handle the rest.',
  },
  {
    step: '02',
    title: 'We Show Up & Shoot',
    desc: 'Professional crew covers your game — photos, film, everything on the package.',
  },
  {
    step: '03',
    title: 'Receive Your Content',
    desc: 'Edited photos and film delivered within 48 hours via private link.',
  },
]

const WHO_WE_SERVE = [
  {
    title: 'Parents',
    icon: '👪',
    desc: 'Never miss a moment. Individual highlight tapes and game day photos of your player.',
  },
  {
    title: 'Programs & Clubs',
    icon: '🏀',
    desc: 'Full season coverage, team branding, and film review tools for your coaches.',
  },
  {
    title: 'Schools',
    icon: '🏫',
    desc: 'Institutional contracts covering varsity, JV, and middle school programs.',
  },
]

// ── Booking Modal ─────────────────────────────────────────────────────────────
function BookingModal({ onClose }: { onClose: () => void }) {
  const [packages, setPackages] = useState<Package[]>([])
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '', email: '', phone: '', org_name: '', type: 'parent' as 'parent' | 'program' | 'school',
    package_id: '', event_date: '', event_name: '', notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/public/packages').then(r => r.json()).then(setPackages)
  }, [])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      // Create or find client
      const clientRes = await fetch('/api/public/inquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!clientRes.ok) {
        const d = await clientRes.json()
        setError(d.error ?? 'Something went wrong. Please try again.')
        setSubmitting(false)
        return
      }
      setDone(true)
    } catch {
      setError('Network error. Please try again.')
    }
    setSubmitting(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(2,12,27,0.85)', backdropFilter: 'blur(6px)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Book Your Coverage</h2>
            <p className="text-sm text-gray-500 mt-0.5">We'll reach out to confirm details and pricing</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        {done ? (
          <div className="p-10 text-center space-y-4">
            <div className="text-5xl">🎬</div>
            <h3 className="text-xl font-bold text-gray-900">You're on the list!</h3>
            <p className="text-sm text-gray-500">We'll be in touch within 24 hours to lock in your coverage. Check your email.</p>
            <button onClick={onClose} className="mt-4 px-6 py-2.5 text-white text-sm font-semibold rounded-lg" style={{ backgroundColor: '#0a2540' }}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-5">
            {/* Step indicator */}
            <div className="flex gap-2 mb-4">
              {[1, 2].map(s => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${step >= s ? 'text-white' : 'bg-gray-100 text-gray-400'}`} style={step >= s ? { backgroundColor: '#0a2540' } : {}}>
                    {s}
                  </div>
                  {s < 2 && <div className={`w-8 h-px ${step > s ? 'bg-gray-400' : 'bg-gray-200'}`} />}
                </div>
              ))}
              <span className="text-xs text-gray-400 ml-2 self-center">{step === 1 ? 'Your info' : 'Your booking'}</span>
            </div>

            {step === 1 && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(['parent', 'program', 'school'] as const).map(t => (
                    <button key={t} type="button"
                      onClick={() => set('type', t)}
                      className={`py-2.5 rounded-lg text-sm font-medium border transition-colors capitalize ${form.type === t ? 'text-white border-transparent' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                      style={form.type === t ? { backgroundColor: '#0a2540', borderColor: '#0a2540' } : {}}>
                      {t}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Your Name *</label>
                  <input required value={form.name} onChange={e => set('name', e.target.value)}
                    placeholder="Full name" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                {(form.type === 'program' || form.type === 'school') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">{form.type === 'school' ? 'School Name' : 'Program / Team Name'} *</label>
                    <input required value={form.org_name} onChange={e => set('org_name', e.target.value)}
                      placeholder={form.type === 'school' ? 'Jefferson High School' : 'Oakland Warriors 16u'}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email *</label>
                  <input required type="email" value={form.email} onChange={e => set('email', e.target.value)}
                    placeholder="your@email.com" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone</label>
                  <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)}
                    placeholder="(510) 555-0100" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <button type="button" onClick={() => setStep(2)}
                  disabled={!form.name || !form.email}
                  className="w-full py-3 text-white text-sm font-semibold rounded-lg disabled:opacity-40 transition-colors"
                  style={{ backgroundColor: '#0a2540' }}>
                  Next →
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select a Package *</label>
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {packages.map(pkg => (
                      <label key={pkg.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${form.package_id === pkg.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                        <input type="radio" name="package" value={pkg.id} checked={form.package_id === pkg.id}
                          onChange={() => set('package_id', pkg.id)} className="mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-gray-900">{TYPE_ICONS[pkg.type] ?? '📦'} {pkg.name}</span>
                            {pkg.price && <span className="text-sm font-semibold shrink-0" style={{ color: '#0a2540' }}>${pkg.price}</span>}
                          </div>
                          {pkg.description && <p className="text-xs text-gray-500 mt-0.5 truncate">{pkg.description}</p>}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Game / Event Name</label>
                  <input value={form.event_name} onChange={e => set('event_name', e.target.value)}
                    placeholder="Warriors vs. Panthers — Championship"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Date</label>
                  <input type="date" value={form.event_date} onChange={e => set('event_date', e.target.value)}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Anything else we should know?</label>
                  <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)}
                    placeholder="Number of players, location, specific requests…"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="px-4 py-3 text-sm text-gray-600 hover:text-gray-900">← Back</button>
                  <button type="submit" disabled={submitting || !form.package_id}
                    className="flex-1 py-3 text-white text-sm font-semibold rounded-lg disabled:opacity-40 transition-colors"
                    style={{ backgroundColor: '#0a2540' }}>
                    {submitting ? 'Sending…' : 'Submit Booking Request'}
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  )
}

// ── Main landing page ─────────────────────────────────────────────────────────
export default function LandingPage() {
  const [packages, setPackages] = useState<Package[]>([])
  const [booking, setBooking] = useState(false)
  const servicesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/public/packages').then(r => r.json()).then(setPackages).catch(() => {})
  }, [])

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#020c1b', color: '#f0f6ff' }}>
      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 py-4" style={{ background: 'linear-gradient(to bottom, rgba(2,12,27,0.95) 0%, transparent 100%)' }}>
        <span className="text-lg font-bold tracking-widest" style={{ color: '#00c2ff', letterSpacing: '0.2em' }}>NP MEDIA</span>
        <div className="flex items-center gap-6">
          <button onClick={() => servicesRef.current?.scrollIntoView({ behavior: 'smooth' })} className="text-sm text-gray-300 hover:text-white transition-colors hidden sm:block">
            Services
          </button>
          <button onClick={() => setBooking(true)}
            className="px-4 py-2 text-sm font-semibold rounded-lg transition-all hover:opacity-90"
            style={{ backgroundColor: '#00c2ff', color: '#020c1b' }}>
            Book Now
          </button>
          <Link href="/login" className="text-xs text-gray-500 hover:text-gray-300 transition-colors">Admin</Link>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <HeroCanvas />

        {/* Gradient overlay so text is readable */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center, transparent 20%, rgba(2,12,27,0.4) 70%)' }} />

        {/* Hero text */}
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto pointer-events-none select-none">
          <p className="text-xs font-bold tracking-[0.4em] mb-6 uppercase" style={{ color: '#00c2ff' }}>
            Next Play Media
          </p>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black leading-none mb-6" style={{ textShadow: '0 0 60px rgba(0,194,255,0.3)' }}>
            YOUR GAME.<br />
            <span style={{ color: '#00c2ff' }}>PROFESSIONAL</span><br />
            COVERAGE.
          </h1>
          <p className="text-lg sm:text-xl text-gray-300 max-w-xl mx-auto mb-10 leading-relaxed">
            Photos, game film, highlight reels, and social content for players, programs, and schools.
          </p>
          <div className="pointer-events-auto flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => setBooking(true)}
              className="px-8 py-4 text-base font-bold rounded-xl transition-all hover:scale-105 hover:shadow-lg"
              style={{ backgroundColor: '#00c2ff', color: '#020c1b', boxShadow: '0 0 30px rgba(0,194,255,0.4)' }}>
              Book Coverage →
            </button>
            <button onClick={() => servicesRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 text-base font-semibold rounded-xl border transition-all hover:bg-white/5"
              style={{ borderColor: 'rgba(255,255,255,0.2)', color: '#f0f6ff' }}>
              See Packages
            </button>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-40">
          <span className="text-xs tracking-widest uppercase" style={{ color: '#00c2ff' }}>Scroll</span>
          <div className="w-px h-8 animate-pulse" style={{ backgroundColor: '#00c2ff' }} />
        </div>
      </section>

      {/* ── Stats bar ───────────────────────────────────────────────────── */}
      <section className="py-10 border-y" style={{ borderColor: 'rgba(0,194,255,0.15)', backgroundColor: 'rgba(10,37,64,0.5)' }}>
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {STATS.map(s => (
            <div key={s.label}>
              <p className="text-3xl font-black" style={{ color: '#00c2ff' }}>{s.value}</p>
              <p className="text-xs text-gray-400 mt-1 tracking-wider uppercase">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Services ────────────────────────────────────────────────────── */}
      <section ref={servicesRef} className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-bold tracking-[0.3em] uppercase mb-3" style={{ color: '#00c2ff' }}>What We Offer</p>
            <h2 className="text-4xl font-black">Packages Built for Sports</h2>
            <p className="text-gray-400 mt-4 max-w-xl mx-auto">From a single game day to a full season — we have you covered at every level.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {packages.map(pkg => (
              <div key={pkg.id}
                className="rounded-2xl p-6 border transition-all hover:scale-[1.02] hover:shadow-xl cursor-pointer group"
                style={{ backgroundColor: 'rgba(10,37,64,0.6)', borderColor: 'rgba(0,194,255,0.15)', backdropFilter: 'blur(8px)' }}
                onClick={() => setBooking(true)}>
                <div className="text-3xl mb-4">{TYPE_ICONS[pkg.type] ?? '📦'}</div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-bold text-white text-lg leading-tight">{pkg.name}</h3>
                  {pkg.price && (
                    <span className="shrink-0 text-sm font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: 'rgba(0,194,255,0.15)', color: '#00c2ff' }}>
                      ${pkg.price}
                    </span>
                  )}
                </div>
                {pkg.description && <p className="text-sm text-gray-400 mb-3 leading-relaxed">{pkg.description}</p>}
                {pkg.deliverables && (
                  <p className="text-xs text-gray-500 border-t pt-3 leading-relaxed" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
                    {pkg.deliverables}
                  </p>
                )}
                <div className="mt-4 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: '#00c2ff' }}>
                  Book this package →
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <button onClick={() => setBooking(true)}
              className="px-8 py-4 text-sm font-bold rounded-xl transition-all hover:scale-105"
              style={{ backgroundColor: '#00c2ff', color: '#020c1b', boxShadow: '0 0 30px rgba(0,194,255,0.3)' }}>
              Get Custom Quote →
            </button>
          </div>
        </div>
      </section>

      {/* ── How it works ────────────────────────────────────────────────── */}
      <section className="py-24 px-6" style={{ backgroundColor: 'rgba(10,37,64,0.3)' }}>
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-bold tracking-[0.3em] uppercase mb-3" style={{ color: '#00c2ff' }}>How It Works</p>
            <h2 className="text-4xl font-black">Three Steps to Pro Coverage</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {HOW_IT_WORKS.map(step => (
              <div key={step.step} className="text-center">
                <div className="text-5xl font-black mb-4 opacity-20" style={{ color: '#00c2ff' }}>{step.step}</div>
                <h3 className="text-xl font-bold mb-3">{step.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Who we serve ────────────────────────────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-xs font-bold tracking-[0.3em] uppercase mb-3" style={{ color: '#00c2ff' }}>Who We Serve</p>
            <h2 className="text-4xl font-black">Built for Everyone in the Game</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {WHO_WE_SERVE.map(w => (
              <div key={w.title}
                className="rounded-2xl p-8 text-center border"
                style={{ backgroundColor: 'rgba(10,37,64,0.5)', borderColor: 'rgba(0,194,255,0.12)' }}>
                <div className="text-4xl mb-4">{w.icon}</div>
                <h3 className="text-xl font-bold mb-3">{w.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────────── */}
      <section className="py-32 px-6 text-center" style={{ background: 'linear-gradient(to bottom, transparent, rgba(0,194,255,0.05) 50%, transparent)' }}>
        <p className="text-xs font-bold tracking-[0.3em] uppercase mb-4" style={{ color: '#00c2ff' }}>Ready to Lock It In?</p>
        <h2 className="text-5xl font-black mb-6">Your Next Game<br />Deserves Pro Coverage.</h2>
        <p className="text-gray-400 mb-10 max-w-md mx-auto">Book your coverage today. We'll confirm your slot within 24 hours.</p>
        <button onClick={() => setBooking(true)}
          className="px-10 py-5 text-lg font-black rounded-2xl transition-all hover:scale-105"
          style={{ backgroundColor: '#00c2ff', color: '#020c1b', boxShadow: '0 0 60px rgba(0,194,255,0.4)' }}>
          Book Coverage Now →
        </button>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="py-8 px-6 border-t text-center" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <p className="text-gray-600 text-sm">© 2026 Next Play Media. All rights reserved.</p>
      </footer>

      {/* ── Booking modal ───────────────────────────────────────────────── */}
      {booking && <BookingModal onClose={() => setBooking(false)} />}
    </div>
  )
}
