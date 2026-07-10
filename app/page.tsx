'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useState, useEffect, useRef, useCallback } from 'react'

const HeroCanvas = dynamic(() => import('./components/HeroCanvas'), { ssr: false })

const GREEN = '#6ab04c'
const DARK_GREEN = '#3d7a28'
const BLACK = '#000000'

interface Package {
  id: string
  name: string
  type: string
  description: string | null
  deliverables: string | null
  price: number | null
}

const TYPE_LABEL: Record<string, string> = {
  game_photos:       'Game Photos',
  game_film:         'Game Film',
  film_review:       'Film Review',
  highlight_tape:    'Highlight Tape',
  team_photos:       'Team Photos',
  individual_photos: 'Individual Photos',
  social_media:      'Social Media',
  branding:          'Branding',
  season_bundle:     'Season Bundle',
  custom:            'Custom',
}

const STATS = [
  { value: '500+', label: 'Games Covered' },
  { value: '200+', label: 'Highlight Reels' },
  { value: '50+',  label: 'Programs Served' },
  { value: '4K',   label: 'HD Quality' },
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Book Your Coverage', desc: 'Choose a package and tell us your game schedule. We handle the rest.' },
  { step: '02', title: 'We Show Up & Shoot', desc: 'Professional crew covers your game — photos, film, everything in the package.' },
  { step: '03', title: 'Receive Your Content', desc: 'Edited photos and film delivered within 48 hours via private link.' },
]

const WHO_WE_SERVE = [
  { title: 'Parents',           desc: 'Never miss a moment. Individual highlight tapes and game day photos of your player.' },
  { title: 'Programs & Clubs',  desc: 'Full season coverage, team branding, and film review tools for your coaches.' },
  { title: 'Schools',           desc: 'Institutional contracts covering varsity, JV, and middle school programs.' },
]

// ── Shutter flash ─────────────────────────────────────────────────────────────
function ShutterFlash({ flashRef }: { flashRef: React.RefObject<HTMLDivElement | null> }) {
  return <div ref={flashRef} className="shutter-overlay" aria-hidden />
}

// ── Booking modal ─────────────────────────────────────────────────────────────
function BookingModal({ onClose }: { onClose: () => void }) {
  const [packages, setPackages] = useState<Package[]>([])
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '', email: '', phone: '', org_name: '',
    type: 'parent' as 'parent' | 'program' | 'school',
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
      const res = await fetch('/api/public/inquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const d = await res.json()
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

  const inputCls = 'w-full px-3 py-2.5 bg-[#111] border border-[#222] rounded-lg text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#6ab04c] transition-colors'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(8px)' }}>
      <div className="rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border" style={{ backgroundColor: '#0a0a0a', borderColor: '#222' }}>

        {/* Header */}
        <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: '#1a1a1a' }}>
          <div>
            <h2 className="text-xl font-bold text-white">Book Your Coverage</h2>
            <p className="text-sm text-gray-500 mt-0.5">We'll reach out within 24 hours to confirm</p>
          </div>
          <button onClick={onClose} className="text-gray-600 hover:text-white text-2xl leading-none transition-colors">×</button>
        </div>

        {done ? (
          <div className="p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full mx-auto flex items-center justify-center text-2xl" style={{ backgroundColor: `${GREEN}22`, border: `2px solid ${GREEN}` }}>📸</div>
            <h3 className="text-xl font-bold text-white">You're on the list!</h3>
            <p className="text-sm text-gray-500">We'll be in touch within 24 hours to lock in your coverage.</p>
            <button onClick={onClose} className="mt-4 px-6 py-2.5 text-black text-sm font-bold rounded-lg" style={{ backgroundColor: GREEN }}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-6 space-y-5">
            {/* Step indicator */}
            <div className="flex gap-2 mb-2">
              {[1, 2].map(s => (
                <div key={s} className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${step >= s ? 'text-black' : 'bg-[#1a1a1a] text-gray-600'}`}
                    style={step >= s ? { backgroundColor: GREEN } : {}}>
                    {s}
                  </div>
                  {s < 2 && <div className={`w-8 h-px transition-colors`} style={{ backgroundColor: step > s ? GREEN : '#333' }} />}
                </div>
              ))}
              <span className="text-xs text-gray-600 ml-2 self-center">{step === 1 ? 'Your info' : 'Your booking'}</span>
            </div>

            {step === 1 && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(['parent', 'program', 'school'] as const).map(t => (
                    <button key={t} type="button" onClick={() => set('type', t)}
                      className="py-2.5 rounded-lg text-sm font-medium border transition-colors capitalize"
                      style={form.type === t
                        ? { backgroundColor: GREEN, borderColor: GREEN, color: BLACK }
                        : { borderColor: '#333', color: '#888', backgroundColor: 'transparent' }}>
                      {t}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">Your Name *</label>
                  <input required value={form.name} onChange={e => set('name', e.target.value)} placeholder="Full name" className={inputCls} />
                </div>
                {(form.type === 'program' || form.type === 'school') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-1.5">
                      {form.type === 'school' ? 'School Name' : 'Program / Team Name'} *
                    </label>
                    <input required value={form.org_name} onChange={e => set('org_name', e.target.value)}
                      placeholder={form.type === 'school' ? 'Jefferson High School' : 'Oakland Warriors 16u'} className={inputCls} />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">Email *</label>
                  <input required type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="your@email.com" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">Phone</label>
                  <input type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="(510) 555-0100" className={inputCls} />
                </div>
                <button type="button" onClick={() => setStep(2)} disabled={!form.name || !form.email}
                  className="w-full py-3 text-black text-sm font-bold rounded-lg disabled:opacity-30 transition-all hover:opacity-90"
                  style={{ backgroundColor: GREEN }}>
                  Next →
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Select a Package *</label>
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {packages.map(pkg => (
                      <label key={pkg.id}
                        className="flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors"
                        style={form.package_id === pkg.id
                          ? { borderColor: GREEN, backgroundColor: `${GREEN}12` }
                          : { borderColor: '#222', backgroundColor: 'transparent' }}>
                        <input type="radio" name="package" value={pkg.id} checked={form.package_id === pkg.id}
                          onChange={() => set('package_id', pkg.id)} className="mt-0.5 accent-[#6ab04c]" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-white">{pkg.name}</span>
                            {pkg.price && <span className="text-sm font-bold shrink-0" style={{ color: GREEN }}>${pkg.price}</span>}
                          </div>
                          {pkg.description && <p className="text-xs text-gray-600 mt-0.5 truncate">{pkg.description}</p>}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">Game / Event Name</label>
                  <input value={form.event_name} onChange={e => set('event_name', e.target.value)}
                    placeholder="Warriors vs. Panthers — Championship" className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">Date</label>
                  <input type="date" value={form.event_date} onChange={e => set('event_date', e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1.5">Anything else we should know?</label>
                  <textarea rows={3} value={form.notes} onChange={e => set('notes', e.target.value)}
                    placeholder="Number of players, location, special requests…"
                    className={`${inputCls} resize-none`} />
                </div>
                {error && <p className="text-sm text-red-400">{error}</p>}
                <div className="flex gap-3">
                  <button type="button" onClick={() => setStep(1)} className="px-4 py-3 text-sm text-gray-500 hover:text-white transition-colors">← Back</button>
                  <button type="submit" disabled={submitting || !form.package_id}
                    className="flex-1 py-3 text-black text-sm font-bold rounded-lg disabled:opacity-30 transition-all hover:opacity-90"
                    style={{ backgroundColor: GREEN }}>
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

// ── Main page ─────────────────────────────────────────────────────────────────
export default function LandingPage() {
  const [packages, setPackages] = useState<Package[]>([])
  const [booking, setBooking] = useState(false)
  const servicesRef = useRef<HTMLDivElement>(null)
  const flashRef = useRef<HTMLDivElement>(null)

  const triggerFlash = useCallback(() => {
    const el = flashRef.current
    if (!el) return
    el.classList.remove('flash')
    void el.offsetWidth
    el.classList.add('flash')
  }, [])

  useEffect(() => {
    fetch('/api/public/packages').then(r => r.json()).then(setPackages).catch(() => {})
  }, [])

  // Shutter + film-develop on section enter
  useEffect(() => {
    let lastFlash = 0
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const now = Date.now()
            if (now - lastFlash > 600) {
              triggerFlash()
              lastFlash = now
            }
            sectionObserver.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12 }
    )

    const itemObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('developed')
            itemObserver.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.1 }
    )

    document.querySelectorAll('[data-section]').forEach(el => sectionObserver.observe(el))
    document.querySelectorAll('.film-item').forEach(el => itemObserver.observe(el))

    return () => {
      sectionObserver.disconnect()
      itemObserver.disconnect()
    }
  }, [packages, triggerFlash])

  return (
    <div className="min-h-screen" style={{ backgroundColor: BLACK, color: '#ffffff' }}>
      <ShutterFlash flashRef={flashRef} />

      {/* ── Navbar ──────────────────────────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-6 py-4"
        style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.95) 0%, transparent 100%)' }}>
        <Image src="/NP_Logo_abrev.png" alt="Next Play Sports Media" width={48} height={48} className="object-contain" />
        <div className="flex items-center gap-6">
          <button onClick={() => servicesRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="text-sm text-gray-400 hover:text-white transition-colors hidden sm:block tracking-wide">
            Services
          </button>
          <button onClick={() => setBooking(true)}
            className="px-5 py-2 text-sm font-bold rounded-lg transition-all hover:opacity-90 text-black"
            style={{ backgroundColor: GREEN }}>
            Book Now
          </button>
          <Link href="/login" className="text-xs text-gray-700 hover:text-gray-400 transition-colors">Admin</Link>
        </div>
      </nav>

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <HeroCanvas />

        {/* Viewfinder overlay */}
        <div className="absolute inset-0 pointer-events-none z-10">
          {/* Corner brackets */}
          <div className="vf-bracket absolute top-10 left-10 w-14 h-14 border-l-2 border-t-2" style={{ borderColor: GREEN }} />
          <div className="vf-bracket absolute top-10 right-10 w-14 h-14 border-r-2 border-t-2" style={{ borderColor: GREEN }} />
          <div className="vf-bracket absolute bottom-20 left-10 w-14 h-14 border-l-2 border-b-2" style={{ borderColor: GREEN }} />
          <div className="vf-bracket absolute bottom-20 right-10 w-14 h-14 border-r-2 border-b-2" style={{ borderColor: GREEN }} />

          {/* REC indicator */}
          <div className="absolute top-12 right-[4.5rem] flex items-center gap-1.5">
            <div className="rec-dot w-2 h-2 rounded-full bg-red-500" />
            <span className="text-xs font-mono tracking-widest text-white/50">REC</span>
          </div>

          {/* Camera metadata */}
          <div className="absolute bottom-[5.5rem] left-12 text-xs font-mono text-white/30 tracking-widest">
            f/2.8 · 1/500s · ISO 3200
          </div>
          <div className="absolute bottom-[5.5rem] right-12 text-xs font-mono text-white/30 tracking-widest">
            NP MEDIA
          </div>

          {/* Center focus ring */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative">
              <div className="w-24 h-24 rounded-full border" style={{ borderColor: `${GREEN}40` }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-px" style={{ backgroundColor: `${GREEN}50` }} />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-6 w-px" style={{ backgroundColor: `${GREEN}50` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Radial gradient so text pops */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center, transparent 15%, rgba(0,0,0,0.5) 70%)' }} />

        {/* Hero text */}
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto pointer-events-none select-none">
          <p className="text-xs font-bold tracking-[0.5em] mb-5 uppercase" style={{ color: GREEN }}>
            Next Play Sports Media
          </p>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black leading-none mb-6">
            YOUR GAME.<br />
            <span style={{ color: GREEN }}>PROFESSIONAL</span><br />
            COVERAGE.
          </h1>
          <p className="text-lg sm:text-xl text-gray-400 max-w-xl mx-auto mb-10 leading-relaxed">
            Photos, game film, highlight reels, and social content for players, programs, and schools.
          </p>
          <div className="pointer-events-auto flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => setBooking(true)}
              className="px-8 py-4 text-base font-black rounded-xl transition-all hover:scale-105 text-black"
              style={{ backgroundColor: GREEN, boxShadow: `0 0 40px ${GREEN}60` }}>
              Book Coverage →
            </button>
            <button onClick={() => servicesRef.current?.scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-4 text-base font-semibold rounded-xl border transition-all hover:bg-white/5 text-white"
              style={{ borderColor: 'rgba(255,255,255,0.15)' }}>
              See Packages
            </button>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-30">
          <span className="text-xs tracking-widest uppercase font-mono" style={{ color: GREEN }}>Scroll</span>
          <div className="w-px h-8 animate-pulse" style={{ backgroundColor: GREEN }} />
        </div>
      </section>

      {/* ── Stats bar ───────────────────────────────────────────────────────── */}
      <section data-section className="py-10 border-y" style={{ borderColor: `${GREEN}20`, backgroundColor: '#060606' }}>
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {STATS.map((s, i) => (
            <div key={s.label} className="film-item" style={{ '--film-delay': `${i * 0.1}s` } as React.CSSProperties}>
              <p className="text-3xl font-black" style={{ color: GREEN }}>{s.value}</p>
              <p className="text-xs text-gray-600 mt-1 tracking-wider uppercase">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Services ────────────────────────────────────────────────────────── */}
      <section ref={servicesRef} data-section className="py-28 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16 film-item" style={{ '--film-delay': '0s' } as React.CSSProperties}>
            <p className="text-xs font-bold tracking-[0.4em] uppercase mb-3" style={{ color: GREEN }}>What We Offer</p>
            <h2 className="text-4xl font-black">Packages Built for Sports</h2>
            <p className="text-gray-600 mt-4 max-w-xl mx-auto">From a single game day to a full season — we have you covered at every level.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {packages.map((pkg, i) => (
              <div key={pkg.id}
                className="film-item group rounded-xl cursor-pointer transition-all hover:scale-[1.02]"
                style={{
                  '--film-delay': `${i * 0.08}s`,
                  backgroundColor: '#0a0a0a',
                  border: `1px solid #1a1a1a`,
                  borderTop: `3px solid ${GREEN}`,
                } as React.CSSProperties}
                onClick={() => setBooking(true)}>
                {/* Photo-print top strip */}
                <div className="px-5 pt-5 pb-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <span className="text-xs font-mono tracking-widest uppercase text-gray-600">{TYPE_LABEL[pkg.type] ?? pkg.type}</span>
                    {pkg.price && (
                      <span className="text-sm font-black shrink-0" style={{ color: GREEN }}>${pkg.price}</span>
                    )}
                  </div>
                  <h3 className="font-bold text-white text-xl leading-tight mb-2">{pkg.name}</h3>
                  {pkg.description && <p className="text-sm text-gray-500 leading-relaxed">{pkg.description}</p>}
                </div>

                {/* Deliverables strip — like photo caption area */}
                {pkg.deliverables && (
                  <div className="mx-5 mb-5 px-3 py-2.5 rounded-lg text-xs text-gray-600 leading-relaxed"
                    style={{ backgroundColor: '#111', borderLeft: `2px solid ${GREEN}30` }}>
                    {pkg.deliverables}
                  </div>
                )}

                <div className="px-5 pb-4 text-xs font-bold tracking-wide opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: GREEN }}>
                  Book this package →
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-14">
            <button onClick={() => setBooking(true)}
              className="px-8 py-4 text-sm font-black rounded-xl transition-all hover:scale-105 text-black"
              style={{ backgroundColor: GREEN, boxShadow: `0 0 30px ${GREEN}40` }}>
              Get Custom Quote →
            </button>
          </div>
        </div>
      </section>

      {/* ── How It Works — film strip ────────────────────────────────────────── */}
      <section data-section className="py-24 px-6 overflow-hidden" style={{ backgroundColor: '#050505' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16 film-item" style={{ '--film-delay': '0s' } as React.CSSProperties}>
            <p className="text-xs font-bold tracking-[0.4em] uppercase mb-3" style={{ color: GREEN }}>How It Works</p>
            <h2 className="text-4xl font-black">Three Steps to Pro Coverage</h2>
          </div>

          {/* Film strip wrapper */}
          <div className="relative border-y-4" style={{ borderColor: '#1a1a1a' }}>
            {/* Perforation row top */}
            <div className="absolute -top-4 left-0 right-0 flex justify-around px-4">
              {Array.from({ length: 18 }).map((_, i) => (
                <div key={i} className="w-5 h-3.5 rounded-sm" style={{ backgroundColor: '#1a1a1a' }} />
              ))}
            </div>
            {/* Perforation row bottom */}
            <div className="absolute -bottom-4 left-0 right-0 flex justify-around px-4">
              {Array.from({ length: 18 }).map((_, i) => (
                <div key={i} className="w-5 h-3.5 rounded-sm" style={{ backgroundColor: '#1a1a1a' }} />
              ))}
            </div>

            {/* Frame dividers */}
            <div className="grid grid-cols-1 md:grid-cols-3">
              {HOW_IT_WORKS.map((step, i) => (
                <div key={step.step}
                  className="film-item relative p-10 text-center"
                  style={{
                    '--film-delay': `${i * 0.15}s`,
                    borderRight: i < 2 ? '1px solid #1a1a1a' : 'none',
                  } as React.CSSProperties}>
                  {/* Frame number */}
                  <div className="absolute top-3 left-4 text-xs font-mono" style={{ color: `${GREEN}40` }}>
                    ▸ {String(i + 1).padStart(2, '0')}
                  </div>
                  <div className="text-6xl font-black mb-5 leading-none" style={{ color: `${GREEN}15` }}>{step.step}</div>
                  <h3 className="text-lg font-black mb-3 text-white">{step.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Who We Serve ────────────────────────────────────────────────────── */}
      <section data-section className="py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16 film-item" style={{ '--film-delay': '0s' } as React.CSSProperties}>
            <p className="text-xs font-bold tracking-[0.4em] uppercase mb-3" style={{ color: GREEN }}>Who We Serve</p>
            <h2 className="text-4xl font-black">Built for Everyone in the Game</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {WHO_WE_SERVE.map((w, i) => (
              <div key={w.title}
                className="film-item rounded-xl p-8 text-center"
                style={{
                  '--film-delay': `${i * 0.12}s`,
                  backgroundColor: '#080808',
                  border: `1px solid #181818`,
                  boxShadow: `0 0 40px ${GREEN}08`,
                } as React.CSSProperties}>
                <div className="w-12 h-12 rounded-full mx-auto mb-6 flex items-center justify-center"
                  style={{ backgroundColor: `${GREEN}15`, border: `1px solid ${GREEN}30` }}>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: GREEN }} />
                </div>
                <h3 className="text-xl font-black mb-3 text-white">{w.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────────────── */}
      <section data-section className="py-36 px-6 text-center relative overflow-hidden" style={{ backgroundColor: '#030303' }}>
        {/* Green glow background */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(ellipse at center, ${GREEN}08 0%, transparent 70%)` }} />

        <div className="relative film-item" style={{ '--film-delay': '0.1s' } as React.CSSProperties}>
          <p className="text-xs font-bold tracking-[0.4em] uppercase mb-5" style={{ color: GREEN }}>Ready to Lock It In?</p>
          <h2 className="text-5xl sm:text-6xl font-black mb-6 leading-tight">
            Your Next Game<br />
            <span style={{ color: GREEN }}>Deserves Pro Coverage.</span>
          </h2>
          <p className="text-gray-500 mb-10 max-w-md mx-auto">Book your coverage today. We'll confirm your slot within 24 hours.</p>
          <button onClick={() => setBooking(true)}
            className="px-12 py-5 text-lg font-black rounded-2xl transition-all hover:scale-105 text-black"
            style={{ backgroundColor: GREEN, boxShadow: `0 0 80px ${GREEN}50` }}>
            Book Coverage Now →
          </button>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="py-10 px-6 border-t" style={{ borderColor: '#111' }}>
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <Image src="/NP_Main.png" alt="Next Play Sports Media" width={120} height={120} className="object-contain" />
          <p className="text-gray-700 text-sm">© 2026 Next Play Sports Media. All rights reserved.</p>
        </div>
      </footer>

      {booking && <BookingModal onClose={() => setBooking(false)} />}
    </div>
  )
}
