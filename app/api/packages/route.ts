import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET() {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const packages = await sql`SELECT * FROM packages WHERE active = true ORDER BY name`
  return NextResponse.json(packages)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.name || !body.type)
    return NextResponse.json({ error: 'name and type are required' }, { status: 400 })
  const [data] = await sql`INSERT INTO packages ${sql(body)} RETURNING *`
  return NextResponse.json(data, { status: 201 })
}
