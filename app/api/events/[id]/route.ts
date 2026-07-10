import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const [event] = await sql`SELECT * FROM events WHERE id = ${id} LIMIT 1`
  if (!event) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const bookings = await sql`
    SELECT b.*, c.name AS client_name, p.name AS package_name, t.name AS team_name
    FROM bookings b
    LEFT JOIN clients c ON c.id = b.client_id
    LEFT JOIN packages p ON p.id = b.package_id
    LEFT JOIN teams t ON t.id = b.team_id
    WHERE b.event_id = ${id}
    ORDER BY b.created_at DESC
  `
  return NextResponse.json({ ...event, bookings })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()
  const [data] = await sql`UPDATE events SET ${sql({ ...body, updated_at: new Date().toISOString() })} WHERE id = ${id} RETURNING *`
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await sql`DELETE FROM events WHERE id = ${id}`
  return NextResponse.json({ ok: true })
}
