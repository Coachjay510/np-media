import { NextResponse } from 'next/server'
import sql from '@/lib/db'

export async function POST(req: Request) {
  const body = await req.json()
  const { name, email, phone, org_name, type, package_id, event_name, event_date, notes } = body

  if (!name || !email || !type) {
    return NextResponse.json({ error: 'name, email, and type are required' }, { status: 400 })
  }

  // Upsert client — match on email, update contact info if they return
  const [client] = await sql`
    INSERT INTO clients (type, name, email, phone, org_name)
    VALUES (${type}, ${name}, ${email}, ${phone ?? null}, ${org_name ?? null})
    ON CONFLICT (email) DO UPDATE SET
      name     = EXCLUDED.name,
      phone    = COALESCE(EXCLUDED.phone, clients.phone),
      org_name = COALESCE(EXCLUDED.org_name, clients.org_name),
      updated_at = now()
    RETURNING id
  `

  // Optionally create an event if enough info was provided
  let eventId: string | null = null
  if (event_name && event_date) {
    const [event] = await sql`
      INSERT INTO events (name, type, event_date, status)
      VALUES (${event_name}, 'game', ${event_date}, 'scheduled')
      RETURNING id
    `
    eventId = event.id
  }

  // Fetch package price so we can snapshot it on the booking
  let price: number | null = null
  if (package_id) {
    const [pkg] = await sql`SELECT price FROM packages WHERE id = ${package_id} AND active = true`
    price = pkg?.price ?? null
  }

  // Create a pending booking
  await sql`
    INSERT INTO bookings (client_id, package_id, event_id, status, price, notes)
    VALUES (
      ${client.id},
      ${package_id ?? null},
      ${eventId},
      'pending',
      ${price},
      ${notes ?? null}
    )
  `

  return NextResponse.json({ ok: true })
}
