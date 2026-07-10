'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import type { ClientType, BookingStatus } from '@/types'

type Team = { id: string; name: string; sport: string; age_group: string | null; season: string | null }
type Player = { id: string; first_name: string; last_name: string; number: string | null; position: string | null; grad_year: number | null }
type BookingRow = { id: string; status: BookingStatus; price: number | null; paid: boolean; package_name: string | null; event_name: string | null; event_date: string | null; created_at: string }
type SocialRow = { id: string; platform: string; status: string; caption: string | null; created_at: string }

type ClientDetail = {
  id: string
  type: ClientType
  name: string
  email: string
  phone: string | null
  org_name: string | null
  notes: string | null
  created_at: string
  teams: Team[]
  bookings: BookingRow[]
}

const TYPE_STYLES: Record<ClientType, { bg: string; color: string; label: string }> = {
  parent: { bg: '#dbeafe', color: '#2563eb', label: 'Parent' },
  program: { bg: '#ede9fe', color: '#7c3aed', label: 'Program' },
  school: { bg: '#dcfce7', color: '#16a34a', label: 'School' },
}

const STATUS_STYLES: Record<BookingStatus, { bg: string; color: string }> = {
  pending: { bg: '#fef3c7', color: '#d97706' },
  confirmed: { bg: '#dbeafe', color: '#2563eb' },
  in_production: { bg: '#ede9fe', color: '#7c3aed' },
  delivered: { bg: '#dcfce7', color: '#16a34a' },
  complete: { bg: '#f3f4f6', color: '#6b7280' },
  cancelled: { bg: '#fee2e2', color: '#dc2626' },
}

function fmtDate(s: string | null | undefined) {
  if (!s) return '—'
  return new Date(s.includes('T') ? s : s + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
function fmtMoney(n: number | null) {
  if (n == null) return '—'
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 })
}

const PLATFORM_COLORS: Record<string, { bg: string; color: string }> = {
  instagram: { bg: '#fce7f3', color: '#db2777' },
  tiktok: { bg: '#111827', color: '#fff' },
  twitter: { bg: '#dbeafe', color: '#2563eb' },
  youtube: { bg: '#fee2e2', color: '#dc2626' },
  facebook: { bg: '#dbeafe', color: '#1d4ed8' },
}

export default function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [client, setClient] = useState<ClientDetail | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [social, setSocial] = useState<SocialRow[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', org_name: '', notes: '' })
  const [saving, setSaving] = useState(false)

  async function fetchClient() {
    setLoading(true)
    try {
      const res = await fetch(`/api/clients/${id}`)
      if (res.status === 404) { setNotFound(true); return }
      if (res.ok) {
        const data = await res.json()
        setClient(data)
        setEditForm({ name: data.name, email: data.email, phone: data.phone ?? '', org_name: data.org_name ?? '', notes: data.notes ?? '' })
      }
    } finally {
      setLoading(false)
    }
  }

  async function fetchPlayers() {
    const teamsRes = await fetch(`/api/teams?client_id=${id}`)
    if (!teamsRes.ok) return
    const teams: Team[] = await teamsRes.json()
    const allPlayers: Player[] = []
    for (const t of teams) {
      const r = await fetch(`/api/players?team_id=${t.id}`)
      if (r.ok) allPlayers.push(...(await r.json()))
    }
    setPlayers(allPlayers)
  }

  async function fetchSocial() {
    const res = await fetch(`/api/social?client_id=${id}`)
    if (res.ok) setSocial(await res.json())
  }

  useEffect(() => {
    fetchClient()
    fetchPlayers()
    fetchSocial()
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      const body: Record<string, unknown> = { name: editForm.name, email: editForm.email }
      if (editForm.phone) body.phone = editForm.phone
      if (editForm.org_name) body.org_name = editForm.org_name
      if (editForm.notes) body.notes = editForm.notes
      const res = await fetch(`/api/clients/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        setEditing(false)
        await fetchClient()
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div style={{ padding: 40, color: '#6b7280', fontSize: 14 }}>Loading...</div>
  if (notFound || !client) return (
    <div style={{ padding: 40, textAlign: 'center' }}>
      <p style={{ color: '#6b7280' }}>Client not found.</p>
      <button onClick={() => router.push('/clients')} style={{ marginTop: 12, padding: '8px 16px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}>Back to Clients</button>
    </div>
  )

  const ts = TYPE_STYLES[client.type]
  const totalRevenue = client.bookings.reduce((sum, b) => sum + (Number(b.price) || 0), 0)

  return (
    <div style={{ padding: '24px', maxWidth: 1000 }}>
      <button onClick={() => router.push('/clients')} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: 14, cursor: 'pointer', marginBottom: 16, padding: 0 }}>
        &#8592; Back to Clients
      </button>

      {/* Client info card */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>{client.name}</h1>
              <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: ts.bg, color: ts.color }}>{ts.label}</span>
            </div>
            {client.org_name && <p style={{ color: '#6b7280', fontSize: 14, margin: '0 0 4px' }}>{client.org_name}</p>}
            <p style={{ color: '#374151', fontSize: 14, margin: 0 }}>{client.email} {client.phone ? `• ${client.phone}` : ''}</p>
          </div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Bookings</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#111827' }}>{client.bookings.length}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Revenue</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#111827' }}>{fmtMoney(totalRevenue)}</div>
            </div>
            <button onClick={() => setEditing(e => !e)} style={{ padding: '7px 14px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#374151' }}>
              {editing ? 'Cancel' : 'Edit'}
            </button>
          </div>
        </div>

        {editing && (
          <form onSubmit={handleSave} style={{ borderTop: '1px solid #f3f4f6', paddingTop: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={labelStyle}>Name *</label>
                <input required value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Email *</label>
                <input required type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Phone</label>
                <input value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Org Name</label>
                <input value={editForm.org_name} onChange={e => setEditForm(f => ({ ...f, org_name: e.target.value }))} style={inputStyle} />
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Notes</label>
              <textarea value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" disabled={saving} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}

        {client.notes && !editing && (
          <div style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 14px', marginTop: 12, fontSize: 14, color: '#374151' }}>
            {client.notes}
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        {/* Teams */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 14 }}>Teams ({client.teams.length})</h2>
          {client.teams.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: 14 }}>No teams linked.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {client.teams.map(t => (
                <div key={t.id} style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 14px' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                    {t.sport}{t.age_group ? ` • ${t.age_group}` : ''}{t.season ? ` • ${t.season}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Players */}
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', marginBottom: 14 }}>Players ({players.length})</h2>
          {players.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: 14 }}>No players linked.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
              {players.map(p => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f3f4f6', fontSize: 14 }}>
                  <span style={{ fontWeight: 600, color: '#111827' }}>{p.first_name} {p.last_name}</span>
                  <span style={{ color: '#9ca3af', fontSize: 12 }}>
                    {p.number ? `#${p.number}` : ''}{p.position ? ` ${p.position}` : ''}{p.grad_year ? ` '${String(p.grad_year).slice(-2)}` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bookings history */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', marginBottom: 24 }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>Booking History ({client.bookings.length})</h2>
        </div>
        {client.bookings.length === 0 ? (
          <div style={{ padding: 20, color: '#9ca3af', fontSize: 14 }}>No bookings yet.</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                {['Package', 'Event', 'Amount', 'Paid', 'Status', 'Date', ''].map(h => (
                  <th key={h} style={{ padding: '9px 14px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {client.bookings.map((b, idx) => {
                const ss = STATUS_STYLES[b.status]
                return (
                  <tr key={b.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f9fafb', borderTop: '1px solid #f3f4f6', cursor: 'pointer' }} onClick={() => router.push(`/bookings/${b.id}`)}>
                    <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151' }}>{b.package_name ?? '—'}</td>
                    <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151' }}>
                      {b.event_name ?? '—'}
                      {b.event_date && <div style={{ fontSize: 11, color: '#9ca3af' }}>{fmtDate(b.event_date)}</div>}
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: 13, fontWeight: 600, color: '#111827' }}>{fmtMoney(b.price)}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'inline-flex', padding: '2px 6px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: b.paid ? '#dcfce7' : '#fef3c7', color: b.paid ? '#16a34a' : '#d97706' }}>
                        {b.paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'inline-flex', padding: '2px 6px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: ss.bg, color: ss.color }}>
                        {b.status === 'in_production' ? 'In Prod' : b.status}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', fontSize: 12, color: '#9ca3af' }}>{fmtDate(b.created_at)}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ fontSize: 13, color: '#2563eb', fontWeight: 600 }}>View</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Social posts */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f3f4f6' }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>Social Posts ({social.length})</h2>
        </div>
        {social.length === 0 ? (
          <div style={{ padding: 20, color: '#9ca3af', fontSize: 14 }}>No social posts yet.</div>
        ) : (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {social.map(p => {
              const pc = PLATFORM_COLORS[p.platform] ?? { bg: '#f3f4f6', color: '#374151' }
              return (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f9fafb', borderRadius: 8, padding: '10px 14px' }}>
                  <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 8, fontSize: 11, fontWeight: 600, background: pc.bg, color: pc.color, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>{p.platform}</span>
                  <span style={{ fontSize: 13, color: '#374151', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.caption ?? '(no caption)'}</span>
                  <span style={{ fontSize: 12, color: '#9ca3af', whiteSpace: 'nowrap' }}>{p.status}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 5,
}
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1.5px solid #d1d5db', borderRadius: 7,
  fontSize: 14, color: '#111827', background: '#fff', boxSizing: 'border-box', fontFamily: 'inherit', outline: 'none',
}
