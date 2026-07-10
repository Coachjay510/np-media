'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import type { Client, ClientType } from '@/types'

type ClientRow = Client & { booking_count?: number; total_revenue?: number }

const TYPE_STYLES: Record<ClientType, { bg: string; color: string; label: string }> = {
  parent: { bg: '#dbeafe', color: '#2563eb', label: 'Parent' },
  program: { bg: '#ede9fe', color: '#7c3aed', label: 'Program' },
  school: { bg: '#dcfce7', color: '#16a34a', label: 'School' },
}

const TABS: (ClientType | 'all')[] = ['all', 'parent', 'program', 'school']

export default function ClientsPage() {
  const router = useRouter()
  const [tab, setTab] = useState<ClientType | 'all'>('all')
  const [search, setSearch] = useState('')
  const [clients, setClients] = useState<ClientRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [addForm, setAddForm] = useState({ type: 'parent' as ClientType, name: '', email: '', phone: '', org_name: '', notes: '' })
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  const fetchClients = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('q', search.trim())
      if (tab !== 'all') params.set('type', tab)
      const res = await fetch(`/api/clients?${params}`)
      if (res.ok) setClients(await res.json())
    } finally {
      setLoading(false)
    }
  }, [tab, search])

  useEffect(() => {
    const t = setTimeout(fetchClients, search ? 300 : 0)
    return () => clearTimeout(t)
  }, [fetchClients, search])

  async function handleAddClient(e: React.FormEvent) {
    e.preventDefault()
    setAddError(null)
    setAdding(true)
    try {
      const body: Record<string, unknown> = { type: addForm.type, name: addForm.name, email: addForm.email }
      if (addForm.phone) body.phone = addForm.phone
      if (addForm.org_name) body.org_name = addForm.org_name
      if (addForm.notes) body.notes = addForm.notes
      const res = await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setAddError(data.error ?? 'Failed to add client'); return }
      setShowAddModal(false)
      setAddForm({ type: 'parent', name: '', email: '', phone: '', org_name: '', notes: '' })
      await fetchClients()
    } catch {
      setAddError('Network error')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div style={{ padding: '24px', maxWidth: 1100 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Clients</h1>
          <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Manage parents, programs, and schools</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
        >
          + Add Client
        </button>
      </div>

      {/* Search + tabs */}
      <div style={{ marginBottom: 16 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email, or org..."
          style={{ width: '100%', maxWidth: 380, padding: '8px 14px', border: '1.5px solid #d1d5db', borderRadius: 8, fontSize: 14, color: '#111827', boxSizing: 'border-box', fontFamily: 'inherit', outline: 'none' }}
        />
      </div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid #e5e7eb' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '8px 16px', border: 'none',
            borderBottom: tab === t ? '2px solid #0a2540' : '2px solid transparent',
            background: 'none', fontSize: 13,
            fontWeight: tab === t ? 700 : 500,
            color: tab === t ? '#0a2540' : '#6b7280',
            cursor: 'pointer', textTransform: 'capitalize', fontFamily: 'inherit'
          }}>
            {t === 'all' ? 'All' : TYPE_STYLES[t].label + 's'}
          </button>
        ))}
      </div>

      {/* Client list */}
      {loading ? (
        <div style={{ color: '#6b7280', fontSize: 14 }}>Loading...</div>
      ) : clients.length === 0 ? (
        <div style={{ color: '#6b7280', fontSize: 14 }}>No clients found.</div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                {['Name', 'Contact', 'Type', 'Org', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map((c, idx) => {
                const ts = TYPE_STYLES[c.type]
                return (
                  <tr key={c.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f9fafb', borderTop: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '13px 16px' }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{c.name}</div>
                    </td>
                    <td style={{ padding: '13px 16px' }}>
                      <div style={{ fontSize: 13, color: '#374151' }}>{c.email}</div>
                      {c.phone && <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 1 }}>{c.phone}</div>}
                    </td>
                    <td style={{ padding: '13px 16px' }}>
                      <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: ts.bg, color: ts.color }}>{ts.label}</span>
                    </td>
                    <td style={{ padding: '13px 16px', fontSize: 13, color: '#6b7280' }}>{c.org_name ?? '—'}</td>
                    <td style={{ padding: '13px 16px' }}>
                      <button
                        onClick={() => router.push(`/clients/${c.id}`)}
                        style={{ padding: '5px 14px', background: '#f3f4f6', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, color: '#374151', cursor: 'pointer' }}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Client Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowAddModal(false)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', background: '#fff', borderRadius: 12, padding: 28, width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
            <button onClick={() => setShowAddModal(false)} style={{ position: 'absolute', top: 14, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#6b7280' }}>&times;</button>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 20 }}>Add Client</h2>
            <form onSubmit={handleAddClient}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Type *</label>
                  <select required value={addForm.type} onChange={e => setAddForm(f => ({ ...f, type: e.target.value as ClientType }))} style={inputStyle}>
                    <option value="parent">Parent</option>
                    <option value="program">Program</option>
                    <option value="school">School</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Full Name *</label>
                  <input required value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} placeholder="First Last" />
                </div>
                <div>
                  <label style={labelStyle}>Email *</label>
                  <input required type="email" value={addForm.email} onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))} style={inputStyle} placeholder="email@example.com" />
                </div>
                <div>
                  <label style={labelStyle}>Phone</label>
                  <input value={addForm.phone} onChange={e => setAddForm(f => ({ ...f, phone: e.target.value }))} style={inputStyle} placeholder="(555) 000-0000" />
                </div>
                {(addForm.type === 'program' || addForm.type === 'school') && (
                  <div>
                    <label style={labelStyle}>Organization Name</label>
                    <input value={addForm.org_name} onChange={e => setAddForm(f => ({ ...f, org_name: e.target.value }))} style={inputStyle} placeholder="Team or school name" />
                  </div>
                )}
                <div>
                  <label style={labelStyle}>Notes</label>
                  <textarea value={addForm.notes} onChange={e => setAddForm(f => ({ ...f, notes: e.target.value }))} style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} placeholder="Optional notes..." />
                </div>
              </div>
              {addError && <div style={{ marginTop: 12, color: '#dc2626', fontSize: 13 }}>{addError}</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowAddModal(false)} style={{ padding: '8px 16px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', fontSize: 14, cursor: 'pointer', color: '#374151' }}>Cancel</button>
                <button type="submit" disabled={adding} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: adding ? 'not-allowed' : 'pointer', opacity: adding ? 0.7 : 1 }}>
                  {adding ? 'Adding...' : 'Add Client'}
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
  display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 5,
}
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px 12px', border: '1.5px solid #d1d5db', borderRadius: 7,
  fontSize: 14, color: '#111827', background: '#fff', boxSizing: 'border-box', fontFamily: 'inherit', outline: 'none',
}
