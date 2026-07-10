import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const clientId = req.nextUrl.searchParams.get('client_id')

  let teams
  if (clientId) {
    teams = await sql`
      SELECT t.*, c.name AS client_name, c.email AS client_email, c.type AS client_type
      FROM teams t
      LEFT JOIN clients c ON c.id = t.client_id
      WHERE t.client_id = ${clientId}
      ORDER BY t.name
    `
  } else {
    teams = await sql`
      SELECT t.*, c.name AS client_name, c.email AS client_email, c.type AS client_type
      FROM teams t
      LEFT JOIN clients c ON c.id = t.client_id
      ORDER BY t.name
    `
  }
  return NextResponse.json(teams)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.name || !body.sport)
    return NextResponse.json({ error: 'name and sport are required' }, { status: 400 })
  const [data] = await sql`INSERT INTO teams ${sql(body)} RETURNING *`
  return NextResponse.json(data, { status: 201 })
}
