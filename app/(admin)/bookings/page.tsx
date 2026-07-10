'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import type { BookingStatus, Client, Package } from '@/types'

type BookingRow = {
  id: string
  client_name: string | null
  client_email: string | null
  package_name: string | null
  event_name: string | null
  event_date: string | null
  price: number | null
  paid: boolean
  payment_method: string | null
  status: BookingStatus
  created_at: string
  team_name: string | null
}

const STATUS_TABS: (BookingStatus | 'all')[] = ['all', 'pending', 'confirmed', 'in_production', 'delivered', 'complete', 'cancelled']

const STATUS_STYLES: Record<BookingStatus, { bg: string; color: string }> = {
  pending: { bg: '#fef3c7', color: '#d97706' },
  confirmed: { bg: '#dbeafe', color: '#2563eb' },
  in_production: { bg: '#ede9fe', color: '#7c3aed' },
  delivered: { bg: '#dcfce7', color: '#16a34a' },
  complete: { bg: '#f3f4f6', color: '#6b7280' },
  cancelled: { bg: '#fee2e2', color: '#dc2626' },
}

function fmtDate(s: string | null) {
  if (!s) return '—'
  return new Date(s + (s.includes('T') ? '' : 'T12:00:00')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function fmtMoney(n: number | null) {
  if (n == null) return '—'
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })
}

export default function BookingsPage() {
  const router = useRouter()
  const [tab, setTab] = useState<BookingStatus | 'all'>('all')
  const [bookings, setBookings] = useState<BookingRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewModal, setShowNewModal] = useState(false)

  // For new booking form
  const [clients, setClients] = useState<Client[]>([])
  const [packages, setPackages] = useState<Package[]>([])
  const [clientSearch, setClientSearch] = useState('')
  const [newForm, setNewForm] = useState({
    client_id: '',
    package_id: '',
    event_id: '',
    team_id: '',
    price: '',
    payment_method: '',
    notes: '',
  })
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    try {
      const url = tab === 'all' ? '/api/bookings' : `/api/bookings?status=${tab}`
      const res = await fetch(url)
      if (res.ok) setBookings(await res.json())
    } finally {
      setLoading(false)
    }
  }, [tab])

  useEffect(() => { fetchBookings() }, [fetchBookings])

  // Fetch clients when searching
  useEffect(() => {
    if (!showNewModal) return
    const t = setTimeout(async () => {
      const q = clientSearch.trim()
      const res = await fetch(q ? `/api/clients?q=${encodeURIComponent(q)}` : '/api/clients')
      if (res.ok) setClients(await res.json())
    }, 200)
    return () => clearTimeout(t)
  }, [clientSearch, showNewModal])

  useEffect(() => {
    if (!showNewModal) return
    fetch('/api/packages').then(r => r.json()).then(setPackages).catch(() => {})
  }, [showNewModal])

  async function handleMarkPaid(id: string, e: React.MouseEvent) {
    e.stopPropagation()
    await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paid: true }),
    })
    await fetchBookings()
  }

  async function handleStatusChange(id: string, status: BookingStatus, e: React.ChangeEvent<HTMLSelectElement>) {
    e.stopPropagation()
    await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    await fetchBookings()
  }

  async function handleAddBooking(e: React.FormEvent) {
    e.preventDefault()
    setAddError(null)
    setAdding(true)
    try {
      const body: Record<string, unknown> = { client_id: newForm.client_id }
      if (newForm.package_id) body.package_id = newForm.package_id
      if (newForm.price) body.price = parseFloat(newForm.price)
      if (newForm.payment_method) body.payment_method = newForm.payment_method
      if (newForm.notes) body.notes = newForm.notes
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setAddError(data.error ?? 'Failed'); return }
      setShowNewModal(false)
      setNewForm({ client_id: '', package_id: '', event_id: '', team_id: '', price: '', payment_method: '', notes: '' })
      setClientSearch('')
      await fetchBookings()
    } catch {
      setAddError('Network error')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div style={{ padding: '24px', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Bookings</h1>
          <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Track and manage all client bookings</p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
        >
          + New Booking
        </button>
      </div>

      {/* Status tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid #e5e7eb', paddingBottom: 0 }}>
        {STATUS_TABS.map(s => (
          <button
            key={s}
            onClick={() => setTab(s)}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderBottom: tab === s ? '2px solid #0a2540' : '2px solid transparent',
              background: 'none',
              fontSize: 13,
              fontWeight: tab === s ? 700 : 500,
              color: tab === s ? '#0a2540' : '#6b7280',
              cursor: 'pointer',
              textTransform: 'capitalize',
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
            }}
          >
            {s === 'in_production' ? 'In Production' : s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#6b7280', fontSize: 14 }}>Loading...</div>
        ) : bookings.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#6b7280', fontSize: 14 }}>No bookings found.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                {['Client', 'Package', 'Event / Date', 'Price', 'Paid', 'Status', 'Created', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b, idx) => {
                const ss = STATUS_STYLES[b.status]
                return (
                  <tr
                    key={b.id}
                    onClick={() => router.push(`/bookings/${b.id}`)}
                    style={{ background: idx % 2 === 0 ? '#fff' : '#f9fafb', cursor: 'pointer', borderTop: '1px solid #f3f4f6' }}
                  >
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{b.client_name ?? '—'}</div>
                      <div style={{ fontSize: 12, color: '#9ca3af' }}>{b.client_email ?? ''}</div>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: 13, color: '#374151' }}>{b.package_name ?? '—'}</td>
                    <td style={{ padding: '12px 14px' }}>
                      {b.event_name
                        ? <><div style={{ fontSize: 13, color: '#374151' }}>{b.event_name}</div><div style={{ fontSize: 12, color: '#9ca3af' }}>{fmtDate(b.event_date)}</div></>
                        : <span style={{ fontSize: 13, color: '#9ca3af' }}>—</span>
                      }
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: 14, color: '#111827', fontWeight: 600 }}>{fmtMoney(b.price)}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: b.paid ? '#dcfce7' : '#fef3c7', color: b.paid ? '#16a34a' : '#d97706' }}>
                        {b.paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: ss.bg, color: ss.color, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
                        {b.status === 'in_production' ? 'In Production' : b.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>{fmtDate(b.created_at)}</td>
                    <td style={{ padding: '12px 14px' }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {!b.paid && (
                          <button
                            onClick={(e) => handleMarkPaid(b.id, e)}
                            style={{ padding: '4px 10px', background: '#dcfce7', color: '#16a34a', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                          >
                            Mark Paid
                          </button>
                        )}
                        <select
                          value={b.status}
                          onChange={(e) => handleStatusChange(b.id, e.target.value as BookingStatus, e)}
                          style={{ padding: '4px 8px', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 12, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="in_production">In Production</option>
                          <option value="delivered">Delivered</option>
                          <option value="complete">Complete</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* New Booking Modal */}
      {showNewModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowNewModal(false)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', background: '#fff', borderRadius: 12, padding: 28, width: '100%', maxWidth: 500, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
            <button onClick={() => setShowNewModal(false)} style={{ position: 'absolute', top: 14, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#6b7280' }}>&times;</button>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 20 }}>New Booking</h2>
            <form onSubmit={handleAddBooking}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Search Client *</label>
                  <input
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                    style={inputStyle}
                    placeholder="Type to search clients..."
                  />
                  {clients.length > 0 && !newForm.client_id && (
                    <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, marginTop: 4, maxHeight: 160, overflowY: 'auto', background: '#fff' }}>
                      {clients.slice(0, 8).map(c => (
                        <div
                          key={c.id}
                          onClick={() => { setNewForm(f => ({ ...f, client_id: c.id })); setClientSearch(c.name) }}
                          style={{ padding: '8px 12px', cursor: 'pointer', fontSize: 14, borderBottom: '1px solid #f3f4f6' }}
                        >
                          <span style={{ fontWeight: 600 }}>{c.name}</span>
                          <span style={{ color: '#9ca3af', marginLeft: 8, fontSize: 12 }}>{c.email}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {newForm.client_id && (
                    <div style={{ marginTop: 4, fontSize: 12, color: '#16a34a' }}>Client selected</div>
                  )}
                </div>
                <div>
                  <label style={labelStyle}>Package</label>
                  <select value={newForm.package_id} onChange={e => setNewForm(f => ({ ...f, package_id: e.target.value }))} style={inputStyle}>
                    <option value="">Select package...</option>
                    {packages.map(p => (
                      <option key={p.id} value={p.id}>{p.name} {p.price != null ? `— $${p.price}` : ''}</option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Price ($)</label>
                    <input type="number" min="0" step="0.01" value={newForm.price} onChange={e => setNewForm(f => ({ ...f, price: e.target.value }))} style={inputStyle} placeholder="0.00" />
                  </div>
                  <div>
                    <label style={labelStyle}>Payment Method</label>
                    <select value={newForm.payment_method} onChange={e => setNewForm(f => ({ ...f, payment_method: e.target.value }))} style={inputStyle}>
                      <option value="">Select...</option>
                      <option value="stripe">Stripe</option>
                      <option value="venmo">Venmo</option>
                      <option value="cash">Cash</option>
                      <option value="invoice">Invoice</option>
                      <option value="zelle">Zelle</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Notes</label>
                  <textarea value={newForm.notes} onChange={e => setNewForm(f => ({ ...f, notes: e.target.value }))} style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} placeholder="Optional notes..." />
                </div>
              </div>
              {addError && <div style={{ marginTop: 12, color: '#dc2626', fontSize: 13 }}>{addError}</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowNewModal(false)} style={{ padding: '8px 16px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', fontSize: 14, cursor: 'pointer', color: '#374151' }}>Cancel</button>
                <button type="submit" disabled={adding || !newForm.client_id} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: (adding || !newForm.client_id) ? 'not-allowed' : 'pointer', opacity: (adding || !newForm.client_id) ? 0.6 : 1 }}>
                  {adding ? 'Creating...' : 'Create Booking'}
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
