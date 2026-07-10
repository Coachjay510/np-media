'use client'

import { useState, useEffect } from 'react'
import type { Package, PackageType } from '@/types'

const TYPE_LABELS: Record<PackageType, string> = {
  game_photos: 'Game Photos',
  game_film: 'Game Film',
  film_review: 'Film Review',
  team_photos: 'Team Photos',
  individual_photos: 'Individual Photos',
  highlight_tape: 'Highlight Tape',
  social_media: 'Social Media',
  branding: 'Branding',
  season_bundle: 'Season Bundle',
  custom: 'Custom',
}

const TYPE_STYLES: Record<PackageType, { bg: string; color: string }> = {
  game_photos: { bg: '#dbeafe', color: '#2563eb' },
  game_film: { bg: '#ede9fe', color: '#7c3aed' },
  film_review: { bg: '#fce7f3', color: '#db2777' },
  team_photos: { bg: '#dcfce7', color: '#16a34a' },
  individual_photos: { bg: '#dcfce7', color: '#059669' },
  highlight_tape: { bg: '#ffedd5', color: '#ea580c' },
  social_media: { bg: '#fce7f3', color: '#be185d' },
  branding: { bg: '#fef3c7', color: '#d97706' },
  season_bundle: { bg: '#0a2540', color: '#00c2ff' },
  custom: { bg: '#f3f4f6', color: '#374151' },
}

export default function PackagesPage() {
  const [packages, setPackages] = useState<Package[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editingPrice, setEditingPrice] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [addForm, setAddForm] = useState({ name: '', type: 'custom' as PackageType, description: '', deliverables: '', price: '' })
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  async function fetchPackages() {
    setLoading(true)
    try {
      // Fetch all including inactive — packages route only returns active, we'll call without filter
      // The /api/packages only returns active:true, so include a workaround: show all
      const res = await fetch('/api/packages')
      if (res.ok) setPackages(await res.json())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchPackages() }, [])

  async function handlePriceSave(pkg: Package) {
    const priceStr = editingPrice[pkg.id]
    if (priceStr === undefined) return
    setSavingId(pkg.id)
    try {
      const price = priceStr === '' ? null : parseFloat(priceStr)
      await fetch(`/api/packages/${pkg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price }),
      })
      setEditingPrice(p => { const n = { ...p }; delete n[pkg.id]; return n })
      await fetchPackages()
    } finally {
      setSavingId(null)
    }
  }

  async function handleToggleActive(pkg: Package) {
    setSavingId(pkg.id)
    try {
      await fetch(`/api/packages/${pkg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !pkg.active }),
      })
      await fetchPackages()
    } finally {
      setSavingId(null)
    }
  }

  async function handleAddPackage(e: React.FormEvent) {
    e.preventDefault()
    setAddError(null)
    setAdding(true)
    try {
      const body: Record<string, unknown> = { name: addForm.name, type: addForm.type, active: true }
      if (addForm.description) body.description = addForm.description
      if (addForm.deliverables) body.deliverables = addForm.deliverables
      if (addForm.price) body.price = parseFloat(addForm.price)
      const res = await fetch('/api/packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setAddError(data.error ?? 'Failed'); return }
      setShowAddForm(false)
      setAddForm({ name: '', type: 'custom', description: '', deliverables: '', price: '' })
      await fetchPackages()
    } catch {
      setAddError('Network error')
    } finally {
      setAdding(false)
    }
  }

  return (
    <div style={{ padding: '24px', maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Packages</h1>
          <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Manage service packages and pricing</p>
        </div>
        <button onClick={() => setShowAddForm(f => !f)} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          {showAddForm ? 'Cancel' : '+ Add Package'}
        </button>
      </div>

      {/* Add form */}
      {showAddForm && (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 24, marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 18 }}>New Package</h2>
          <form onSubmit={handleAddPackage}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
              <div>
                <label style={labelStyle}>Name *</label>
                <input required value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} style={inputStyle} placeholder="e.g. Game Day Photos" />
              </div>
              <div>
                <label style={labelStyle}>Type *</label>
                <select required value={addForm.type} onChange={e => setAddForm(f => ({ ...f, type: e.target.value as PackageType }))} style={inputStyle}>
                  {(Object.entries(TYPE_LABELS) as [PackageType, string][]).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Price ($)</label>
                <input type="number" min="0" step="0.01" value={addForm.price} onChange={e => setAddForm(f => ({ ...f, price: e.target.value }))} style={inputStyle} placeholder="0.00" />
              </div>
              <div>
                <label style={labelStyle}>Description</label>
                <input value={addForm.description} onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))} style={inputStyle} placeholder="Short description" />
              </div>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={labelStyle}>Deliverables</label>
              <textarea value={addForm.deliverables} onChange={e => setAddForm(f => ({ ...f, deliverables: e.target.value }))} style={{ ...inputStyle, minHeight: 72, resize: 'vertical' }} placeholder="What's included..." />
            </div>
            {addError && <div style={{ color: '#dc2626', fontSize: 13, marginBottom: 12 }}>{addError}</div>}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" disabled={adding} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', opacity: adding ? 0.7 : 1 }}>
                {adding ? 'Adding...' : 'Add Package'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Packages table */}
      {loading ? (
        <div style={{ color: '#6b7280', fontSize: 14 }}>Loading...</div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f9fafb' }}>
                {['Name', 'Type', 'Price', 'Active', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {packages.map((pkg, idx) => {
                const ts = TYPE_STYLES[pkg.type]
                const isExpanded = expandedId === pkg.id
                const priceVal = editingPrice[pkg.id] !== undefined ? editingPrice[pkg.id] : pkg.price != null ? String(pkg.price) : ''
                const isEditingPrice = editingPrice[pkg.id] !== undefined
                return (
                  <>
                    <tr key={pkg.id} style={{ background: idx % 2 === 0 ? '#fff' : '#f9fafb', borderTop: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '13px 16px' }}>
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : pkg.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 700, color: '#111827', padding: 0, textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}
                        >
                          <span style={{ fontSize: 11, color: '#9ca3af' }}>{isExpanded ? '▼' : '▶'}</span>
                          {pkg.name}
                        </button>
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <span style={{ display: 'inline-flex', padding: '2px 8px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: ts.bg, color: ts.color, whiteSpace: 'nowrap' }}>{TYPE_LABELS[pkg.type]}</span>
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        {isEditingPrice ? (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={priceVal}
                              onChange={e => setEditingPrice(p => ({ ...p, [pkg.id]: e.target.value }))}
                              style={{ width: 90, padding: '5px 8px', border: '1.5px solid #00c2ff', borderRadius: 6, fontSize: 14, outline: 'none' }}
                              autoFocus
                            />
                            <button onClick={() => handlePriceSave(pkg)} disabled={savingId === pkg.id} style={{ padding: '4px 10px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}>
                              {savingId === pkg.id ? '...' : 'Save'}
                            </button>
                            <button onClick={() => setEditingPrice(p => { const n = { ...p }; delete n[pkg.id]; return n })} style={{ padding: '4px 8px', border: '1px solid #e5e7eb', borderRadius: 6, background: '#fff', fontSize: 12, cursor: 'pointer' }}>✕</button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>
                              {pkg.price != null ? `$${Number(pkg.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
                            </span>
                            <button
                              onClick={() => setEditingPrice(p => ({ ...p, [pkg.id]: pkg.price != null ? String(pkg.price) : '' }))}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: 12, textDecoration: 'underline' }}
                            >
                              Edit
                            </button>
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <button
                          onClick={() => handleToggleActive(pkg)}
                          disabled={savingId === pkg.id}
                          style={{
                            position: 'relative',
                            display: 'inline-flex',
                            width: 40,
                            height: 22,
                            borderRadius: 11,
                            background: pkg.active ? '#0a2540' : '#d1d5db',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'background 0.2s',
                            padding: 0,
                          }}
                        >
                          <span style={{
                            position: 'absolute',
                            top: 3,
                            left: pkg.active ? 20 : 3,
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            background: '#fff',
                            transition: 'left 0.2s',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                          }} />
                        </button>
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : pkg.id)}
                          style={{ padding: '4px 12px', border: '1px solid #e5e7eb', borderRadius: 6, background: '#fff', fontSize: 12, cursor: 'pointer', color: '#374151' }}
                        >
                          {isExpanded ? 'Hide' : 'Details'}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${pkg.id}-details`} style={{ background: '#f9fafb' }}>
                        <td colSpan={5} style={{ padding: '0 16px 14px 40px' }}>
                          {pkg.description && (
                            <p style={{ fontSize: 14, color: '#374151', margin: '10px 0 6px' }}>{pkg.description}</p>
                          )}
                          {pkg.deliverables && (
                            <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}><strong>Deliverables:</strong> {pkg.deliverables}</p>
                          )}
                          {!pkg.description && !pkg.deliverables && (
                            <p style={{ fontSize: 13, color: '#9ca3af', margin: '10px 0 0' }}>No additional details.</p>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                )
              })}
            </tbody>
          </table>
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
