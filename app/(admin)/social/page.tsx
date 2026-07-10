'use client'

import { useState, useEffect, useCallback } from 'react'
import type { SocialPlatform, SocialStatus, Client } from '@/types'

type PostRow = {
  id: string
  platform: SocialPlatform
  status: SocialStatus
  caption: string | null
  media_url: string | null
  scheduled_for: string | null
  published_at: string | null
  tags: string[] | null
  client_name: string | null
  team_name: string | null
  player_first_name: string | null
  player_last_name: string | null
  created_at: string
}

const PLATFORM_STYLES: Record<SocialPlatform, { bg: string; color: string; label: string }> = {
  instagram: { bg: '#fce7f3', color: '#db2777', label: 'Instagram' },
  tiktok: { bg: '#111827', color: '#ffffff', label: 'TikTok' },
  twitter: { bg: '#dbeafe', color: '#2563eb', label: 'Twitter' },
  youtube: { bg: '#fee2e2', color: '#dc2626', label: 'YouTube' },
  facebook: { bg: '#dbeafe', color: '#1d4ed8', label: 'Facebook' },
}

const STATUS_STYLES: Record<SocialStatus, { bg: string; color: string }> = {
  draft: { bg: '#f3f4f6', color: '#6b7280' },
  scheduled: { bg: '#fef3c7', color: '#d97706' },
  published: { bg: '#dcfce7', color: '#16a34a' },
}

const STATUS_TABS: (SocialStatus | 'all')[] = ['all', 'draft', 'scheduled', 'published']
const PLATFORMS: (SocialPlatform | 'all')[] = ['all', 'instagram', 'tiktok', 'twitter', 'youtube', 'facebook']

function fmtDateTime(s: string | null) {
  if (!s) return null
  return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

const NEXT_STATUS: Record<SocialStatus, SocialStatus | null> = {
  draft: 'scheduled',
  scheduled: 'published',
  published: null,
}

export default function SocialPage() {
  const [statusTab, setStatusTab] = useState<SocialStatus | 'all'>('all')
  const [platformFilter, setPlatformFilter] = useState<SocialPlatform | 'all'>('all')
  const [posts, setPosts] = useState<PostRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showNewModal, setShowNewModal] = useState(false)
  const [editingPost, setEditingPost] = useState<PostRow | null>(null)

  // New post form
  const [clients, setClients] = useState<Client[]>([])
  const [clientSearch, setClientSearch] = useState('')
  const [newForm, setNewForm] = useState({
    platform: 'instagram' as SocialPlatform,
    client_id: '',
    caption: '',
    media_url: '',
    status: 'draft' as SocialStatus,
    scheduled_for: '',
    tags: '',
  })
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  // Edit modal
  const [editCaption, setEditCaption] = useState('')
  const [editStatus, setEditStatus] = useState<SocialStatus>('draft')
  const [editSaving, setEditSaving] = useState(false)

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusTab !== 'all') params.set('status', statusTab)
      if (platformFilter !== 'all') params.set('platform', platformFilter)
      const res = await fetch(`/api/social?${params}`)
      if (res.ok) setPosts(await res.json())
    } finally {
      setLoading(false)
    }
  }, [statusTab, platformFilter])

  useEffect(() => { fetchPosts() }, [fetchPosts])

  useEffect(() => {
    if (!showNewModal) return
    const t = setTimeout(async () => {
      const q = clientSearch.trim()
      const res = await fetch(q ? `/api/clients?q=${encodeURIComponent(q)}` : '/api/clients')
      if (res.ok) setClients(await res.json())
    }, 200)
    return () => clearTimeout(t)
  }, [clientSearch, showNewModal])

  async function handleAddPost(e: React.FormEvent) {
    e.preventDefault()
    setAddError(null)
    setAdding(true)
    try {
      const body: Record<string, unknown> = {
        platform: newForm.platform,
        status: newForm.status,
      }
      if (newForm.client_id) body.client_id = newForm.client_id
      if (newForm.caption) body.caption = newForm.caption
      if (newForm.media_url) body.media_url = newForm.media_url
      if (newForm.scheduled_for) body.scheduled_for = newForm.scheduled_for
      if (newForm.tags.trim()) body.tags = newForm.tags.split(',').map(t => t.trim()).filter(Boolean)
      const res = await fetch('/api/social', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setAddError(data.error ?? 'Failed'); return }
      setShowNewModal(false)
      setNewForm({ platform: 'instagram', client_id: '', caption: '', media_url: '', status: 'draft', scheduled_for: '', tags: '' })
      setClientSearch('')
      await fetchPosts()
    } catch {
      setAddError('Network error')
    } finally {
      setAdding(false)
    }
  }

  async function handleAdvanceStatus(post: PostRow) {
    const next = NEXT_STATUS[post.status]
    if (!next) return
    const body: Record<string, unknown> = { status: next }
    if (next === 'published') body.published_at = new Date().toISOString()
    await fetch(`/api/social/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    await fetchPosts()
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this post?')) return
    await fetch(`/api/social/${id}`, { method: 'DELETE' })
    await fetchPosts()
  }

  function openEdit(post: PostRow) {
    setEditingPost(post)
    setEditCaption(post.caption ?? '')
    setEditStatus(post.status)
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingPost) return
    setEditSaving(true)
    try {
      const body: Record<string, unknown> = { caption: editCaption, status: editStatus }
      if (editStatus === 'published' && editingPost.status !== 'published') body.published_at = new Date().toISOString()
      await fetch(`/api/social/${editingPost.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      setEditingPost(null)
      await fetchPosts()
    } finally {
      setEditSaving(false)
    }
  }

  return (
    <div style={{ padding: '24px', maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', margin: 0 }}>Social Media</h1>
          <p style={{ color: '#6b7280', fontSize: 14, marginTop: 4 }}>Track and publish content across platforms</p>
        </div>
        <button onClick={() => setShowNewModal(true)} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          + New Post
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid #e5e7eb' }}>
          {STATUS_TABS.map(s => (
            <button key={s} onClick={() => setStatusTab(s)} style={{
              padding: '7px 14px', border: 'none',
              borderBottom: statusTab === s ? '2px solid #0a2540' : '2px solid transparent',
              background: 'none', fontSize: 13, fontWeight: statusTab === s ? 700 : 500,
              color: statusTab === s ? '#0a2540' : '#6b7280',
              cursor: 'pointer', textTransform: 'capitalize', fontFamily: 'inherit'
            }}>{s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}</button>
          ))}
        </div>
        <select
          value={platformFilter}
          onChange={e => setPlatformFilter(e.target.value as SocialPlatform | 'all')}
          style={{ padding: '7px 12px', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 13, color: '#374151', background: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}
        >
          {PLATFORMS.map(p => <option key={p} value={p}>{p === 'all' ? 'All Platforms' : PLATFORM_STYLES[p as SocialPlatform]?.label ?? p}</option>)}
        </select>
      </div>

      {/* Posts grid */}
      {loading ? (
        <div style={{ color: '#6b7280', fontSize: 14 }}>Loading...</div>
      ) : posts.length === 0 ? (
        <div style={{ color: '#6b7280', fontSize: 14, textAlign: 'center', padding: 40 }}>No posts found.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {posts.map(post => {
            const ps = PLATFORM_STYLES[post.platform]
            const ss = STATUS_STYLES[post.status]
            const nextStatus = NEXT_STATUS[post.status]
            const playerName = post.player_first_name ? `${post.player_first_name} ${post.player_last_name}` : null
            return (
              <div key={post.id} style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', padding: '3px 10px', borderRadius: 8, fontSize: 12, fontWeight: 700, background: ps.bg, color: ps.color }}>{ps.label}</span>
                  <span style={{ display: 'inline-flex', padding: '3px 8px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: ss.bg, color: ss.color, textTransform: 'capitalize' }}>{post.status}</span>
                </div>

                {post.caption && (
                  <p style={{ fontSize: 14, color: '#374151', margin: 0, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {post.caption}
                  </p>
                )}

                <div style={{ fontSize: 12, color: '#9ca3af', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {post.client_name && <span>Client: <strong style={{ color: '#6b7280' }}>{post.client_name}</strong></span>}
                  {post.team_name && <span>Team: <strong style={{ color: '#6b7280' }}>{post.team_name}</strong></span>}
                  {playerName && <span>Player: <strong style={{ color: '#6b7280' }}>{playerName}</strong></span>}
                  {post.scheduled_for && <span>Scheduled: {fmtDateTime(post.scheduled_for)}</span>}
                  {post.published_at && <span>Published: {fmtDateTime(post.published_at)}</span>}
                </div>

                <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                  {nextStatus && (
                    <button
                      onClick={() => handleAdvanceStatus(post)}
                      style={{ padding: '5px 12px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}
                    >
                      {post.status === 'draft' ? 'Schedule' : 'Publish'}
                    </button>
                  )}
                  <button onClick={() => openEdit(post)} style={{ padding: '5px 12px', border: '1px solid #e5e7eb', borderRadius: 6, fontSize: 12, background: '#fff', cursor: 'pointer', color: '#374151' }}>Edit</button>
                  <button onClick={() => handleDelete(post.id)} style={{ padding: '5px 12px', border: '1px solid #fee2e2', borderRadius: 6, fontSize: 12, background: '#fff', cursor: 'pointer', color: '#dc2626' }}>Delete</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* New Post Modal */}
      {showNewModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowNewModal(false)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', background: '#fff', borderRadius: 12, padding: 28, width: '100%', maxWidth: 500, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
            <button onClick={() => setShowNewModal(false)} style={{ position: 'absolute', top: 14, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#6b7280' }}>&times;</button>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 20 }}>New Post</h2>
            <form onSubmit={handleAddPost}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Platform *</label>
                  <select required value={newForm.platform} onChange={e => setNewForm(f => ({ ...f, platform: e.target.value as SocialPlatform }))} style={inputStyle}>
                    <option value="instagram">Instagram</option>
                    <option value="tiktok">TikTok</option>
                    <option value="twitter">Twitter</option>
                    <option value="youtube">YouTube</option>
                    <option value="facebook">Facebook</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Search Client</label>
                  <input value={clientSearch} onChange={e => setClientSearch(e.target.value)} style={inputStyle} placeholder="Type to search..." />
                  {clients.length > 0 && !newForm.client_id && (
                    <div style={{ border: '1px solid #e5e7eb', borderRadius: 8, marginTop: 4, maxHeight: 140, overflowY: 'auto', background: '#fff' }}>
                      {clients.slice(0, 6).map(c => (
                        <div key={c.id} onClick={() => { setNewForm(f => ({ ...f, client_id: c.id })); setClientSearch(c.name) }} style={{ padding: '7px 12px', cursor: 'pointer', fontSize: 13, borderBottom: '1px solid #f3f4f6' }}>
                          <strong>{c.name}</strong> <span style={{ color: '#9ca3af' }}>{c.email}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {newForm.client_id && <div style={{ fontSize: 12, color: '#16a34a', marginTop: 3 }}>Client selected</div>}
                </div>
                <div>
                  <label style={labelStyle}>Caption</label>
                  <textarea value={newForm.caption} onChange={e => setNewForm(f => ({ ...f, caption: e.target.value }))} style={{ ...inputStyle, minHeight: 90, resize: 'vertical' }} placeholder="Write your caption..." />
                </div>
                <div>
                  <label style={labelStyle}>Media URL</label>
                  <input value={newForm.media_url} onChange={e => setNewForm(f => ({ ...f, media_url: e.target.value }))} style={inputStyle} placeholder="https://..." />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Status</label>
                    <select value={newForm.status} onChange={e => setNewForm(f => ({ ...f, status: e.target.value as SocialStatus }))} style={inputStyle}>
                      <option value="draft">Draft</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="published">Published</option>
                    </select>
                  </div>
                  {newForm.status === 'scheduled' && (
                    <div>
                      <label style={labelStyle}>Scheduled For</label>
                      <input type="datetime-local" value={newForm.scheduled_for} onChange={e => setNewForm(f => ({ ...f, scheduled_for: e.target.value }))} style={inputStyle} />
                    </div>
                  )}
                </div>
                <div>
                  <label style={labelStyle}>Tags (comma-separated)</label>
                  <input value={newForm.tags} onChange={e => setNewForm(f => ({ ...f, tags: e.target.value }))} style={inputStyle} placeholder="aau, basketball, highlights" />
                </div>
              </div>
              {addError && <div style={{ marginTop: 12, color: '#dc2626', fontSize: 13 }}>{addError}</div>}
              <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setShowNewModal(false)} style={{ padding: '8px 16px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', fontSize: 14, cursor: 'pointer', color: '#374151' }}>Cancel</button>
                <button type="submit" disabled={adding} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: adding ? 'not-allowed' : 'pointer', opacity: adding ? 0.7 : 1 }}>
                  {adding ? 'Creating...' : 'Create Post'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editingPost && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setEditingPost(null)}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />
          <div onClick={e => e.stopPropagation()} style={{ position: 'relative', background: '#fff', borderRadius: 12, padding: 28, width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <button onClick={() => setEditingPost(null)} style={{ position: 'absolute', top: 14, right: 16, background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#6b7280' }}>&times;</button>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 20 }}>Edit Post</h2>
            <form onSubmit={handleSaveEdit}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={labelStyle}>Caption</label>
                  <textarea value={editCaption} onChange={e => setEditCaption(e.target.value)} style={{ ...inputStyle, minHeight: 100, resize: 'vertical' }} />
                </div>
                <div>
                  <label style={labelStyle}>Status</label>
                  <select value={editStatus} onChange={e => setEditStatus(e.target.value as SocialStatus)} style={inputStyle}>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="published">Published</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setEditingPost(null)} style={{ padding: '8px 16px', border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff', fontSize: 14, cursor: 'pointer', color: '#374151' }}>Cancel</button>
                <button type="submit" disabled={editSaving} style={{ padding: '8px 18px', background: '#0a2540', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', opacity: editSaving ? 0.7 : 1 }}>
                  {editSaving ? 'Saving...' : 'Save'}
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
