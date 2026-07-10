import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const status = req.nextUrl.searchParams.get('status')
  const clientId = req.nextUrl.searchParams.get('client_id')

  let bookings
  if (status && clientId) {
    bookings = await sql`
      SELECT
        b.*,
        c.name AS client_name, c.email AS client_email, c.type AS client_type,
        p.name AS package_name, p.type AS package_type, p.price AS package_price,
        e.name AS event_name, e.event_date, e.event_time, e.location AS event_location, e.type AS event_type,
        t.name AS team_name, t.sport AS team_sport,
        COUNT(d.id) AS deliverable_count,
        COUNT(d.id) FILTER (WHERE d.status = 'delivered') AS delivered_count
      FROM bookings b
      LEFT JOIN clients c ON c.id = b.client_id
      LEFT JOIN packages p ON p.id = b.package_id
      LEFT JOIN events e ON e.id = b.event_id
      LEFT JOIN teams t ON t.id = b.team_id
      LEFT JOIN deliverables d ON d.booking_id = b.id
      WHERE b.status = ${status} AND b.client_id = ${clientId}
      GROUP BY b.id, c.name, c.email, c.type, p.name, p.type, p.price, e.name, e.event_date, e.event_time, e.location, e.type, t.name, t.sport
      ORDER BY b.created_at DESC
    `
  } else if (status) {
    bookings = await sql`
      SELECT
        b.*,
        c.name AS client_name, c.email AS client_email, c.type AS client_type,
        p.name AS package_name, p.type AS package_type, p.price AS package_price,
        e.name AS event_name, e.event_date, e.event_time, e.location AS event_location, e.type AS event_type,
        t.name AS team_name, t.sport AS team_sport,
        COUNT(d.id) AS deliverable_count,
        COUNT(d.id) FILTER (WHERE d.status = 'delivered') AS delivered_count
      FROM bookings b
      LEFT JOIN clients c ON c.id = b.client_id
      LEFT JOIN packages p ON p.id = b.package_id
      LEFT JOIN events e ON e.id = b.event_id
      LEFT JOIN teams t ON t.id = b.team_id
      LEFT JOIN deliverables d ON d.booking_id = b.id
      WHERE b.status = ${status}
      GROUP BY b.id, c.name, c.email, c.type, p.name, p.type, p.price, e.name, e.event_date, e.event_time, e.location, e.type, t.name, t.sport
      ORDER BY b.created_at DESC
    `
  } else if (clientId) {
    bookings = await sql`
      SELECT
        b.*,
        c.name AS client_name, c.email AS client_email, c.type AS client_type,
        p.name AS package_name, p.type AS package_type, p.price AS package_price,
        e.name AS event_name, e.event_date, e.event_time, e.location AS event_location, e.type AS event_type,
        t.name AS team_name, t.sport AS team_sport,
        COUNT(d.id) AS deliverable_count,
        COUNT(d.id) FILTER (WHERE d.status = 'delivered') AS delivered_count
      FROM bookings b
      LEFT JOIN clients c ON c.id = b.client_id
      LEFT JOIN packages p ON p.id = b.package_id
      LEFT JOIN events e ON e.id = b.event_id
      LEFT JOIN teams t ON t.id = b.team_id
      LEFT JOIN deliverables d ON d.booking_id = b.id
      WHERE b.client_id = ${clientId}
      GROUP BY b.id, c.name, c.email, c.type, p.name, p.type, p.price, e.name, e.event_date, e.event_time, e.location, e.type, t.name, t.sport
      ORDER BY b.created_at DESC
    `
  } else {
    bookings = await sql`
      SELECT
        b.*,
        c.name AS client_name, c.email AS client_email, c.type AS client_type,
        p.name AS package_name, p.type AS package_type, p.price AS package_price,
        e.name AS event_name, e.event_date, e.event_time, e.location AS event_location, e.type AS event_type,
        t.name AS team_name, t.sport AS team_sport,
        COUNT(d.id) AS deliverable_count,
        COUNT(d.id) FILTER (WHERE d.status = 'delivered') AS delivered_count
      FROM bookings b
      LEFT JOIN clients c ON c.id = b.client_id
      LEFT JOIN packages p ON p.id = b.package_id
      LEFT JOIN events e ON e.id = b.event_id
      LEFT JOIN teams t ON t.id = b.team_id
      LEFT JOIN deliverables d ON d.booking_id = b.id
      GROUP BY b.id, c.name, c.email, c.type, p.name, p.type, p.price, e.name, e.event_date, e.event_time, e.location, e.type, t.name, t.sport
      ORDER BY b.created_at DESC
    `
  }
  return NextResponse.json(bookings)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.client_id)
    return NextResponse.json({ error: 'client_id is required' }, { status: 400 })
  const [data] = await sql`INSERT INTO bookings ${sql(body)} RETURNING *`
  return NextResponse.json(data, { status: 201 })
}
