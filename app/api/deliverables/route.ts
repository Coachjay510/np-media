import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.booking_id || !body.type) {
    return NextResponse.json({ error: 'booking_id and type are required' }, { status: 400 })
  }
  const [data] = await sql`INSERT INTO deliverables ${sql(body)} RETURNING *`
  return NextResponse.json(data, { status: 201 })
}
