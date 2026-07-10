import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const [client] = await sql`SELECT * FROM clients WHERE id = ${id} LIMIT 1`
  if (!client) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const teams = await sql`SELECT * FROM teams WHERE client_id = ${id} ORDER BY name`
  const bookings = await sql`
    SELECT b.*, p.name AS package_name, e.name AS event_name, e.event_date
    FROM bookings b
    LEFT JOIN packages p ON p.id = b.package_id
    LEFT JOIN events e ON e.id = b.event_id
    WHERE b.client_id = ${id}
    ORDER BY b.created_at DESC
  `
  return NextResponse.json({ ...client, teams, bookings })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()
  const [data] = await sql`UPDATE clients SET ${sql({ ...body, updated_at: new Date().toISOString() })} WHERE id = ${id} RETURNING *`
  if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(data)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  await sql`DELETE FROM clients WHERE id = ${id}`
  return NextResponse.json({ ok: true })
}
