import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const teamId = req.nextUrl.searchParams.get('team_id')

  let players
  if (teamId) {
    players = await sql`
      SELECT pl.*, t.name AS team_name, t.sport AS team_sport, t.age_group AS team_age_group
      FROM players pl
      LEFT JOIN teams t ON t.id = pl.team_id
      WHERE pl.team_id = ${teamId}
      ORDER BY pl.last_name, pl.first_name
    `
  } else {
    players = await sql`
      SELECT pl.*, t.name AS team_name, t.sport AS team_sport, t.age_group AS team_age_group
      FROM players pl
      LEFT JOIN teams t ON t.id = pl.team_id
      ORDER BY pl.last_name, pl.first_name
    `
  }
  return NextResponse.json(players)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.first_name || !body.last_name)
    return NextResponse.json({ error: 'first_name and last_name are required' }, { status: 400 })
  const [data] = await sql`INSERT INTO players ${sql(body)} RETURNING *`
  return NextResponse.json(data, { status: 201 })
}
