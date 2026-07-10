import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const [booking] = await sql`
    SELECT
      b.*,
      c.name AS client_name, c.email AS client_email, c.type AS client_type, c.phone AS client_phone,
      p.name AS package_name, p.type AS package_type, p.description AS package_description, p.deliverables AS package_deliverables,
      e.name AS event_name, e.event_date, e.event_time, e.location AS event_location, e.type AS event_type, e.status AS event_status,
      t.name AS team_name, t.sport AS team_sport, t.age_group AS team_age_group
    FROM bookings b
    LEFT JOIN clients c ON c.id = b.client_id
    LEFT JOIN packages p ON p.id = b.package_id
    LEFT JOIN events e ON e.id = b.event_id
    LEFT JOIN teams t ON t.id = b.team_id
    WHERE b.id = ${id}
    LIMIT 1
  `
  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const deliverables = await sql`SELECT * FROM deliverables WHERE booking_id = ${id} ORDER BY created_at ASC`
  return NextResponse.json({ ...booking, deliverables })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()

  // Support inline deliverable status update: { deliverable_id, deliverable_status }
  if (body.deliverable_id && body.deliverable_status) {
    const { deliverable_id, deliverable_status } = body
    const [deliverable] = await sql`
      UPDATE deliverables
      SET status = ${deliverable_status}, updated_at = ${new Date().toISOString()}
      WHERE id = ${deliverable_id} AND booking_id = ${id}
      RETURNING *
    `
    if (!deliverable) return NextResponse.json({ error: 'Deliverable not found' }, { status: 404 })
    return NextResponse.json(deliverable)
  }

  const [data] = await sql`
    UPDATE bookings SET ${sql({ ...body, updated_at: new Date().toISOString() })}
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
  await sql`DELETE FROM bookings WHERE id = ${id}`
  return NextResponse.json({ ok: true })
}
