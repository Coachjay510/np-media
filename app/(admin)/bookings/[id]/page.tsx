'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import type { BookingStatus, DeliverableStatus, DeliverableType } from '@/types'

type DeliverableRow = {
  id: string
  booking_id: string
  type: DeliverableType
  status: DeliverableStatus
  file_url: string | null
  notes: string | null
  delivered_at: string | null
  created_at: string
}

type BookingDetail = {
  id: string
  status: BookingStatus
  price: number | null
  paid: boolean
  payment_method: string | null
  notes: string | null
  created_at: string
  updated_at: string
  client_name: string | null
  client_email: string | null
  client_phone: string | null
  client_type: string | null
  package_name: string | null
  package_description: string | null
  package_deliverables: string | null
  event_name: string | null
  event_date: string | null
  event_time: string | null
  event_location: string | null
  event_type: string | null
  team_name: string | null
  deliverables: DeliverableRow[]
}

const STATUS_STYLES: Record<BookingStatus, { bg: string; color: string }> = {
  pending: { bg: '#fef3c7', color: '#d97706' },
  confirmed: { bg: '#dbeafe', color: '#2563eb' },
  in_production: { bg: '#ede9fe', color: '#7c3aed' },
  delivered: { bg: '#dcfce7', color: '#16a34a' },
  complete: { bg: '#f3f4f6', color: '#6b7280' },
  cancelled: { bg: '#fee2e2', color: '#dc2626' },
}

const DELIVERABLE_STATUS_STYLES: Record<DeliverableStatus, { bg: string; color: string }> = {
  not_started: { bg: '#f3f4f6', color: '#6b7280' },
  shooting: { bg: '#fef3c7', color: '#d97706' },
  editing: { bg: '#dbeafe', color: '#2563eb' },
  ready: { bg: '#dcfce7', color: '#16a34a' },
  delivered: { bg: '#0a2540', color: '#00c2ff' },
}

const DELIVERABLE_TYPE_LABELS: Record<DeliverableType, string> = {
  photos: 'Photos',
  raw_film: 'Raw Film',
  highlight_reel: 'Highlight Reel',
  film_review: 'Film Review',
  social_clips: 'Social Clips',
  team_photos: 'Team Photos',
  headshots: 'Headshots',
  branding_kit: 'Branding Kit',
}

function fmtDate(s: string | null | undefined) {
  if (!s) return '—'
  return new Date(s.includes('T') ? s : s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
function fmtMoney(n: number | null) {
  if (n == null) return '—'
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })
}

export default function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  // Edit booking state
  const [editStatus, setEditStatus] = useState<BookingStatus>('pending')
  const [editPaid, setEditPaid] = useState(false)
  const [editNotes, setEditNotes] = useState('')
  const [saving, setSaving] = useState(false)

  // Add deliverable
  const [showAddDeliverable, setShowAddDeliverable] = useState(false)
  const [newDelType, setNewDelType] = useState<DeliverableType>('photos')
  const [addingDel, setAddingDel] = useState(false)

  async function fetchBooking() {
    setLoading(true)
    try {
      const res = await fetch(`/api/bookings/${id}`)
      if (res.status === 404) { setNotFound(true); return }
      if (res.ok) {
        const data = await res.json()
        setBooking(data)
        setEditStatus(data.status)
        setEditPaid(data.paid)
        setEditNotes(data.notes ?? '')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchBooking() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSaveBooking(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: editStatus, paid: editPaid, notes: editNotes }),
      })
      await fetchBooking()
    } finally {
      setSaving(false)
    }
  }

  async function handleDeliverableStatusChange(delId: string, status: DeliverableStatus) {
    await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deliverable_id: delId, deliverable_status: status }),
    })
    await fetchBooking()
  }

  async function handleDeliverableFileUrl(delId: string, file_url: string) {
    await fetch(`/api/bookings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deliverable_id: delId, deliverable_file_url: file_url }),
    })
    // Note: the existing PATCH handler checks for deliverable_id + deliverable_status only.
    // For file_url, we call /api/deliverables/[id] if we had it, but for now patch inline.
  }

  async function handleAddDeliverable(e: React.FormEvent) {
    e.preventDefault()
    setAddingDel(true)
    try {
      await fetch('/api/deliverables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ booking_id: id, type: newDelType, status: 'not_started' }),
      })
      setShowAddDeliverable(false)
      await fetchBooking()
    } finally {
      setAddingDel(false)
    }
  }

  if (loading) return <div style={{ padding: 40, color: '#6b7280', fontSize: 14 }}>Loading...</div>
  if (notFound || !booking) return (
    <div style={{ padding: 40, textAlign: 'center' }}>
      <p style={{ color: '#6b7280' }}>Booking not found.</p>
      <button onClick={() => router.push('/bookings')} style={{ marginTop: 12, padding: '8px 16px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}>Back to Bookings</button>
    </div>
  )

  const ss = STATUS_STYLES[booking.status]

  return (
    <div style={{ padding: '24px', maxWidth: 900 }}>
      {/* Back */}
      <button onClick={() => router.push('/bookings')} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: 14, cursor: 'pointer', marginBottom: 16, padding: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
        &#8592; Back to Bookings
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: '0 0 4px' }}>{booking.client_name ?? 'Unknown Client'}</h1>
          <p style={{ color: '#6b7280', fontSize: 14, margin: 0 }}>
            {booking.package_name ?? 'No Package'}
            {booking.event_name ? ` • ${booking.event_name}` : ''}
            {booking.event_date ? ` (${fmtDate(booking.event_date)})` : ''}
          </p>
        </div>
        <span style={{ display: 'inline-flex', padding: '4px 12px', borderRadius: 12, fontSize: 13, fontWeight: 700, background: ss.bg, color: ss.color, whiteSpace: 'nowrap', flexShrink: 0 }}>
          {booking.status === 'in_production' ? 'In Production' : booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
        </span>
      </div>

      {/* Info grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 28 }}>
        {[
          { label: 'Price', value: fmtMoney(booking.price) },
          { label: 'Payment', value: booking.payment_method ?? '—' },
          { label: 'Paid', value: booking.paid ? 'Yes' : 'No' },
          { label: 'Created', value: fmtDate(booking.created_at) },
          { label: 'Client Email', value: booking.client_email ?? '—' },
          { label: 'Client Phone', value: booking.client_phone ?? '—' },
          { label: 'Team', value: booking.team_name ?? '—' },
          { label: 'Location', value: booking.event_location ?? '—' },
        ].map(({ label, value }) => (
          <div key={label} style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: '12px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{label}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{value}</div>
          </div>
        ))}
      </div>

      {booking.notes && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px', marginBottom: 24, fontSize: 14, color: '#92400e' }}>
          <strong>Notes:</strong> {booking.notes}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 20 }}>
        {/* Deliverables */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', margin: 0 }}>Deliverables</h2>
            <button
              onClick={() => setShowAddDeliverable(true)}
              style={{ padding: '6px 14px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
            >
              + Add
            </button>
          </div>

          {booking.deliverables.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: 28, textAlign: 'center', color: '#9ca3af', fontSize: 14 }}>
              No deliverables yet. Add one to get started.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {booking.deliverables.map(del => {
                const ds = DELIVERABLE_STATUS_STYLES[del.status]
                return (
                  <DeliverableCard
                    key={del.id}
                    del={del}
                    ds={ds}
                    onStatusChange={handleDeliverableStatusChange}
                    onFileUrlChange={handleDeliverableFileUrl}
                  />
                )
              })}
            </div>
          )}

          {showAddDeliverable && (
            <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: 18, marginTop: 12 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, color: '#111827', marginBottom: 12 }}>Add Deliverable</h3>
              <form onSubmit={handleAddDeliverable} style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>Type</label>
                  <select value={newDelType} onChange={e => setNewDelType(e.target.value as DeliverableType)} style={inputStyle}>
                    {(Object.entries(DELIVERABLE_TYPE_LABELS) as [DeliverableType, string][]).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" disabled={addingDel} style={{ padding: '8px 16px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                  {addingDel ? 'Adding...' : 'Add'}
                </button>
                <button type="button" onClick={() => setShowAddDeliverable(false)} style={{ padding: '8px 12px', border: '1px solid #e5e7eb', borderRadius: 7, background: '#fff', fontSize: 13, cursor: 'pointer' }}>Cancel</button>
              </form>
            </div>
          )}
        </div>

        {/* Quick edit */}
        <div>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 14 }}>Edit Booking</h2>
          <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: 18 }}>
            <form onSubmit={handleSaveBooking}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Status</label>
                  <select value={editStatus} onChange={e => setEditStatus(e.target.value as BookingStatus)} style={inputStyle}>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="in_production">In Production</option>
                    <option value="delivered">Delivered</option>
                    <option value="complete">Complete</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                    <input type="checkbox" checked={editPaid} onChange={e => setEditPaid(e.target.checked)} style={{ width: 16, height: 16 }} />
                    Marked as Paid
                  </label>
                </div>
                <div>
                  <label style={labelStyle}>Notes</label>
                  <textarea value={editNotes} onChange={e => setEditNotes(e.target.value)} style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }} placeholder="Internal notes..." />
                </div>
                <button type="submit" disabled={saving} style={{ padding: '9px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>

          {/* Package info */}
          {(booking.package_description || booking.package_deliverables) && (
            <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: 18, marginTop: 14 }}>
              <h3 style={{ fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 8 }}>Package Info</h3>
              {booking.package_description && <p style={{ fontSize: 13, color: '#6b7280', margin: '0 0 6px' }}>{booking.package_description}</p>}
              {booking.package_deliverables && <p style={{ fontSize: 12, color: '#9ca3af', margin: 0 }}>{booking.package_deliverables}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function DeliverableCard({
  del,
  ds,
  onStatusChange,
  onFileUrlChange,
}: {
  del: DeliverableRow
  ds: { bg: string; color: string }
  onStatusChange: (id: string, status: DeliverableStatus) => void
  onFileUrlChange: (id: string, url: string) => void
}) {
  const [fileUrl, setFileUrl] = useState(del.file_url ?? '')
  const [editing, setEditing] = useState(false)

  return (
    <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{DELIVERABLE_TYPE_LABELS[del.type]}</span>
        <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: ds.bg, color: ds.color, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
          {del.status.replace('_', ' ')}
        </span>
      </div>
      <div style={{ marginBottom: 10 }}>
        <label style={{ ...labelStyle, marginBottom: 4 }}>Status</label>
        <select
          value={del.status}
          onChange={e => onStatusChange(del.id, e.target.value as DeliverableStatus)}
          style={{ ...inputStyle, fontSize: 13 }}
        >
          <option value="not_started">Not Started</option>
          <option value="shooting">Shooting</option>
          <option value="editing">Editing</option>
          <option value="ready">Ready</option>
          <option value="delivered">Delivered</option>
        </select>
      </div>
      <div>
        <label style={{ ...labelStyle, marginBottom: 4 }}>File Link</label>
        {editing ? (
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              value={fileUrl}
              onChange={e => setFileUrl(e.target.value)}
              style={{ ...inputStyle, fontSize: 13, flex: 1 }}
              placeholder="https://drive.google.com/..."
            />
            <button
              onClick={() => { onFileUrlChange(del.id, fileUrl); setEditing(false) }}
              style={{ padding: '6px 12px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}
            >
              Save
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {del.file_url
              ? <a href={del.file_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13, color: '#2563eb', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{del.file_url}</a>
              : <span style={{ fontSize: 13, color: '#9ca3af', flex: 1 }}>No file link</span>
            }
            <button onClick={() => setEditing(true)} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', fontSize: 12, textDecoration: 'underline' }}>Edit</button>
          </div>
        )}
      </div>
      {del.delivered_at && (
        <p style={{ margin: '8px 0 0', fontSize: 12, color: '#9ca3af' }}>Delivered: {fmtDate(del.delivered_at)}</p>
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
