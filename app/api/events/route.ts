import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const from = req.nextUrl.searchParams.get('from')
  const to = req.nextUrl.searchParams.get('to')
  const status = req.nextUrl.searchParams.get('status')

  let events
  if (from && to && status) {
    events = await sql`
      SELECT e.*,
        json_agg(DISTINCT jsonb_build_object('id', b.id, 'status', b.status, 'paid', b.paid, 'client_name', c.name, 'package_name', p.name))
        FILTER (WHERE b.id IS NOT NULL) AS bookings
      FROM events e
      LEFT JOIN bookings b ON b.event_id = e.id
      LEFT JOIN clients c ON c.id = b.client_id
      LEFT JOIN packages p ON p.id = b.package_id
      WHERE e.event_date BETWEEN ${from} AND ${to} AND e.status = ${status}
      GROUP BY e.id
      ORDER BY e.event_date, e.event_time
    `
  } else if (from && to) {
    events = await sql`
      SELECT e.*,
        json_agg(DISTINCT jsonb_build_object('id', b.id, 'status', b.status, 'paid', b.paid, 'client_name', c.name, 'package_name', p.name))
        FILTER (WHERE b.id IS NOT NULL) AS bookings
      FROM events e
      LEFT JOIN bookings b ON b.event_id = e.id
      LEFT JOIN clients c ON c.id = b.client_id
      LEFT JOIN packages p ON p.id = b.package_id
      WHERE e.event_date BETWEEN ${from} AND ${to}
      GROUP BY e.id
      ORDER BY e.event_date, e.event_time
    `
  } else {
    events = await sql`
      SELECT e.*,
        json_agg(DISTINCT jsonb_build_object('id', b.id, 'status', b.status, 'paid', b.paid, 'client_name', c.name, 'package_name', p.name))
        FILTER (WHERE b.id IS NOT NULL) AS bookings
      FROM events e
      LEFT JOIN bookings b ON b.event_id = e.id
      LEFT JOIN clients c ON c.id = b.client_id
      LEFT JOIN packages p ON p.id = b.package_id
      GROUP BY e.id
      ORDER BY e.event_date DESC, e.event_time
      LIMIT 100
    `
  }
  return NextResponse.json(events)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.name || !body.event_date || !body.type)
    return NextResponse.json({ error: 'name, event_date, and type are required' }, { status: 400 })
  const [data] = await sql`INSERT INTO events ${sql(body)} RETURNING *`
  return NextResponse.json(data, { status: 201 })
}
