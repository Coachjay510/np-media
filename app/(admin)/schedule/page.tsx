'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import type { Event, Booking, EventType } from '@/types'

type EventWithBookings = Event & { bookings: (Booking & { client_name?: string; package_name?: string })[] | null }

const EVENT_TYPE_COLORS: Record<EventType, { bg: string; text: string; label: string }> = {
  game: { bg: '#dbeafe', text: '#1d4ed8', label: 'Game' },
  tournament: { bg: '#ede9fe', text: '#7c3aed', label: 'Tournament' },
  photo_shoot: { bg: '#dcfce7', text: '#16a34a', label: 'Photo Shoot' },
  showcase: { bg: '#ffedd5', text: '#ea580c', label: 'Showcase' },
  practice: { bg: '#f3f4f6', text: '#6b7280', label: 'Practice' },
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function formatDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function pad(n: number) { return String(n).padStart(2, '0') }

export default function SchedulePage() {
  const router = useRouter()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth()) // 0-indexed
  const [events, setEvents] = useState<EventWithBookings[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedEvent, setSelectedEvent] = useState<EventWithBookings | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', type: 'game' as EventType, event_date: '', event_time: '', location: '', notes: '' })
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const fetchEvents = useCallback(async () => {
    setLoading(true)
    try {
      const from = `${year}-${pad(month + 1)}-01`
      // last day of month
      const lastDay = new Date(year, month + 1, 0).getDate()
      const to = `${year}-${pad(month + 1)}-${pad(lastDay)}`
      const res = await fetch(`/api/events?from=${from}&to=${to}`)
      if (res.ok) {
        const data = await res.json()
        setEvents(data)
      }
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => { fetchEvents() }, [fetchEvents])

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  // Build calendar grid — weeks starting Monday
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  // day of week 0=Sun,1=Mon...6=Sat → shift so Mon=0
  const startDow = (firstDay.getDay() + 6) % 7
  const totalCells = Math.ceil((startDow + lastDay.getDate()) / 7) * 7
  const cells: (number | null)[] = []
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startDow + 1
    cells.push(dayNum >= 1 && dayNum <= lastDay.getDate() ? dayNum : null)
  }

  function eventsOnDay(day: number) {
    const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`
    return events.filter(e => e.event_date === dateStr)
  }

  async function handleAddEvent(e: React.FormEvent) {
    e.preventDefault()
    setAddError(null)
    setAdding(true)
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      })
      const data = await res.json()
      if (!res.ok) { setAddError(data.error ?? 'Failed to create event'); return }
      setShowAddModal(false)
      setAddForm({ name: '', type: 'game', event_date: '', event_time: '', location: '', notes: '' })
      await fetchEvents()
    } catch {
      setAddError('Network error')
    } finally {
      setAdding(false)
    }
  }

  const todayStr = formatDate(now)

  return (
    <div style={{ padding: '24px', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Schedule</h1>
          <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Manage events and coverage</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
        >
          + Add Event
        </button>
      </div>

      {/* Calendar Card */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden', marginBottom: 32 }}>
        {/* Month nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
          <button onClick={prevMonth} style={{ padding: '6px 14px', border: '1px solid #e5e7eb', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 16, color: '#374151' }}>&#8592;</button>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>{MONTHS[month]} {year}</h2>
          <button onClick={nextMonth} style={{ padding: '6px 14px', border: '1px solid #e5e7eb', borderRadius: 6, background: '#fff', cursor: 'pointer', fontSize: 16, color: '#374151' }}>&#8594;</button>
        </div>

        {/* Day headers */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', borderBottom: '1px solid #e5e7eb', background: '#f9fafb' }}>
          {DAYS.map(d => (
            <div key={d} style={{ padding: '8px 0', textAlign: 'center', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{d}</div>
          ))}
        </div>

        {/* Calendar cells */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
          {cells.map((day, i) => {
            const dayEvents = day ? eventsOnDay(day) : []
            const dateStr = day ? `${year}-${pad(month + 1)}-${pad(day)}` : ''
            const isToday = dateStr === todayStr
            return (
              <div
                key={i}
                style={{
                  minHeight: 96,
                  padding: '6px',
                  borderRight: (i + 1) % 7 !== 0 ? '1px solid #f3f4f6' : 'none',
                  borderBottom: i < cells.length - 7 ? '1px solid #f3f4f6' : 'none',
                  background: !day ? '#fafafa' : 'transparent',
                }}
              >
                {day && (
                  <>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: 26,
                        height: 26,
                        borderRadius: '50%',
                        fontSize: 13,
                        fontWeight: isToday ? 700 : 400,
                        color: isToday ? '#fff' : '#374151',
                        background: isToday ? '#0a2540' : 'transparent',
                        marginBottom: 4,
                      }}
                    >
                      {day}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {dayEvents.map(ev => {
                        const colors = EVENT_TYPE_COLORS[ev.type]
                        return (
                          <button
                            key={ev.id}
                            onClick={() => setSelectedEvent(ev)}
                            title={ev.name}
                            style={{
                              background: colors.bg,
                              color: colors.text,
                              border: 'none',
                              borderRadius: 4,
                              padding: '2px 6px',
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: 'pointer',
                              textAlign: 'left',
                              overflow: 'hidden',
                              whiteSpace: 'nowrap',
                              textOverflow: 'ellipsis',
                              width: '100%',
                              fontFamily: 'inherit',
                            }}
                          >
                            {ev.name}
                            {ev.bookings && ev.bookings.length > 0 && (
                              <span style={{ marginLeft: 4, opacity: 0.7 }}>({ev.bookings.length})</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* This Month's Events list */}
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 12 }}>This Month&apos;s Events</h2>
        {loading ? (
          <p style={{ color: '#6b7280', fontSize: 14 }}>Loading...</p>
        ) : events.length === 0 ? (
          <p style={{ color: '#6b7280', fontSize: 14 }}>No events this month.</p>
        ) : (
          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f9fafb' }}>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Event</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Type</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Location</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bookings</th>
                  <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {[...events].sort((a, b) => a.event_date.localeCompare(b.event_date)).map((ev, idx) => {
                  const colors = EVENT_TYPE_COLORS[ev.type]
                  const bookingCount = ev.bookings?.length ?? 0
                  return (
                    <tr
                      key={ev.id}
                      onClick={() => setSelectedEvent(ev)}
                      style={{ background: idx % 2 === 0 ? '#fff' : '#f9fafb', cursor: 'pointer', borderTop: '1px solid #f3f4f6' }}
                    >
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#374151', whiteSpace: 'nowrap' }}>
                        {new Date(ev.event_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        {ev.event_time && <span style={{ color: '#9ca3af', marginLeft: 6, fontSize: 12 }}>{ev.event_time.slice(0, 5)}</span>}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, fontWeight: 600, color: '#111827' }}>{ev.name}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: colors.bg, color: colors.text }}>{colors.label}</span>
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#6b7280' }}>{ev.location ?? '—'}</td>
                      <td style={{ padding: '12px 16px', fontSize: 14, color: '#374151' }}>{bookingCount}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-flex', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                          background: ev.status === 'scheduled' ? '#dbeafe' : ev.status === 'covered' ? '#dcfce7' : '#fee2e2',
                          color: ev.status === 'scheduled' ? '#1d4ed8' : ev.status === 'covered' ? '#16a34a' : '#dc2626',
                        }}>
                          {ev.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-over: event detail */}
      {selectedEvent && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', justifyContent: 'flex-end' }}
          onClick={() => setSelectedEvent(null)}
        >
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)' }} />
          <div
            onClick={e => e.stopPropagation()}
            style={{ position: 'relative', width: 420, background: '#fff', height: '100%', overflowY: 'auto', padding: 28, boxShadow: '-8px 0 32px rgba(0,0,0,0.15)' }}
          >
            <button
              onClick={() => setSelectedEvent(null)}
              style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#6b7280' }}
            >
              &times;
            </button>
            {(() => {
              const ev = selectedEvent
              const colors = EVENT_TYPE_COLORS[ev.type]
              const bookings = ev.bookings ?? []
              return (
                <>
                  <div style={{ marginBottom: 20 }}>
                    <span style={{ display: 'inline-flex', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: colors.bg, color: colors.text, marginBottom: 8 }}>{colors.label}</span>
                    <h2 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: '0 0 4px' }}>{ev.name}</h2>
                    <p style={{ color: '#6b7280', fontSize: 14, margin: 0 }}>
                      {new Date(ev.event_date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                      {ev.event_time && ` • ${ev.event_time.slice(0, 5)}`}
                    </p>
                    {ev.location && <p style={{ color: '#6b7280', fontSize: 14, marginTop: 2 }}>{ev.location}</p>}
                  </div>
                  {ev.notes && (
                    <div style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 14px', marginBottom: 20, fontSize: 14, color: '#374151' }}>{ev.notes}</div>
                  )}
                  <div style={{ marginBottom: 20 }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: '#374151', marginBottom: 12 }}>Bookings ({bookings.length})</h3>
                    {bookings.length === 0 ? (
                      <p style={{ color: '#9ca3af', fontSize: 14 }}>No bookings for this event.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {bookings.map((b) => (
                          <div
                            key={b.id}
                            onClick={() => router.push(`/bookings/${b.id}`)}
                            style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 14px', cursor: 'pointer', border: '1px solid #e5e7eb' }}
                          >
                            <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{(b as { client_name?: string }).client_name ?? 'Unknown Client'}</div>
                            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{(b as { package_name?: string }).package_name ?? ''} • {b.status}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )
            })()}
          </div>
        </div>
      )}

      {/* Add Event Modal */}
      {showAddModal && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={() => setShowAddModal(false)}
        >
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
          <div
            onClick={e => e.stopPropagation()}
            style={{ position: 'relative', background: '#fff', borderRadius: 12, padding: 28, width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}
          >
            <button
              onClick={() => setShowAddModal(false)}
              style={{ position: 'absolute', top: 14, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#6b7280' }}
            >
              &times;
            </button>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 20 }}>Add Event</h2>
            <form onSubmit={handleAddEvent}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Event Name *</label>
                  <input required value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} placeholder="e.g. AAU Circuit Tournament" />
                </div>
                <div>
                  <label style={labelStyle}>Type *</label>
                  <select required value={addForm.type} onChange={e => setAddForm(f => ({ ...f, type: e.target.value as EventType }))} style={inputStyle}>
                    <option value="game">Game</option>
                    <option value="tournament">Tournament</option>
                    <option value="photo_shoot">Photo Shoot</option>
                    <option value="showcase">Showcase</option>
                    <option value="practice">Practice</option>
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Date *</label>
                    <input required type="date" value={addForm.event_date} onChange={e => setAddForm(f => ({ ...f, event_date: e.target.value }))} style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Time</label>
                    <input type="time" value={addForm.event_time} onChange={e => setAddForm(f => ({ ...f, event_time: e.target.value }))} style={inputStyle} />
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Location</label>
                  <input value={addForm.location} onChange={e => setAddForm(f => ({ ...f, location: e.target.value }))} style={inputStyle} placeholder="Gym, arena, or address" />
                </div>
                <div>
                  <label style={labelStyle}>Notes</label>
                  <textarea value={addForm.notes} onChange={e => setAddForm(f => ({ ...f, notes: e.target.value }))} style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} placeholder="Optional notes..." />
                </div>
              </div>
              {addError && <div style={{ marginTop: 12, color: '#dc2626', fontSize: 13 }}>{addError}</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '8px 16px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', fontSize: 14, cursor: 'pointer', color: '#374151' }}>Cancel</button>
                <button type="submit" disabled={adding} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: adding ? 'not-allowed' : 'pointer', opacity: adding ? 0.7 : 1 }}>
                  {adding ? 'Creating...' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 13,
  fontWeight: 600,
  color: '#374151',
  marginBottom: 5,
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  border: '1.5px solid #d1d5db',
  borderRadius: 7,
  fontSize: 14,
  color: '#111827',
  background: '#fff',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
  outline: 'none',
}
