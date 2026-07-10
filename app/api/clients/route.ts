import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const q = req.nextUrl.searchParams.get('q')?.trim()
  const type = req.nextUrl.searchParams.get('type')

  let data
  if (q && type) {
    data = await sql`SELECT * FROM clients WHERE type = ${type} AND (name ILIKE ${'%' + q + '%'} OR email ILIKE ${'%' + q + '%'} OR org_name ILIKE ${'%' + q + '%'}) ORDER BY name`
  } else if (q) {
    data = await sql`SELECT * FROM clients WHERE name ILIKE ${'%' + q + '%'} OR email ILIKE ${'%' + q + '%'} OR org_name ILIKE ${'%' + q + '%'} ORDER BY name`
  } else if (type) {
    data = await sql`SELECT * FROM clients WHERE type = ${type} ORDER BY name`
  } else {
    data = await sql`SELECT * FROM clients ORDER BY name`
  }
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.name || !body.email || !body.type)
    return NextResponse.json({ error: 'name, email, and type are required' }, { status: 400 })
  try {
    const [data] = await sql`INSERT INTO clients ${sql({ ...body, email: body.email.toLowerCase().trim() })} RETURNING *`
    return NextResponse.json(data, { status: 201 })
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Database error'
    if ((err as { code?: string }).code === '23505')
      return NextResponse.json({ error: 'A client with this email already exists' }, { status: 409 })
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
