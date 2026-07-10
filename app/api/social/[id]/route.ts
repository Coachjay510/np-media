import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const [post] = await sql`
    SELECT sp.*, c.name AS client_name, t.name AS team_name,
      pl.first_name AS player_first_name, pl.last_name AS player_last_name
    FROM social_posts sp
    LEFT JOIN clients c ON c.id = sp.client_id
    LEFT JOIN teams t ON t.id = sp.team_id
    LEFT JOIN players pl ON pl.id = sp.player_id
    WHERE sp.id = ${id}
    LIMIT 1
  `
  if (!post) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(post)
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()
  // Allow updating status, caption, scheduled_for, and other fields
  const [data] = await sql`
    UPDATE social_posts SET ${sql({ ...body, updated_at: new Date().toISOString() })}
    WHERE id = ${id}
    RETURNING *
  `
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await sql`DELETE FROM social_posts WHERE id = ${id}`
  return NextResponse.json({ ok: true })
}
