import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/session'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const clientId = req.nextUrl.searchParams.get('client_id')
  const teamId = req.nextUrl.searchParams.get('team_id')
  const playerId = req.nextUrl.searchParams.get('player_id')
  const platform = req.nextUrl.searchParams.get('platform')
  const status = req.nextUrl.searchParams.get('status')

  // Build filters dynamically
  const filters: string[] = []
  const values: string[] = []

  if (clientId) { filters.push('sp.client_id = $' + (values.length + 1)); values.push(clientId) }
  if (teamId) { filters.push('sp.team_id = $' + (values.length + 1)); values.push(teamId) }
  if (playerId) { filters.push('sp.player_id = $' + (values.length + 1)); values.push(playerId) }
  if (platform) { filters.push('sp.platform = $' + (values.length + 1)); values.push(platform) }
  if (status) { filters.push('sp.status = $' + (values.length + 1)); values.push(status) }

  // Use postgres.js tagged template with conditional WHERE
  let posts
  if (clientId && teamId && playerId && platform && status) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.client_id = ${clientId} AND sp.team_id = ${teamId}
        AND sp.player_id = ${playerId} AND sp.platform = ${platform} AND sp.status = ${status}
      ORDER BY sp.created_at DESC
    `
  } else if (clientId && platform && status) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.client_id = ${clientId} AND sp.platform = ${platform} AND sp.status = ${status}
      ORDER BY sp.created_at DESC
    `
  } else if (clientId && status) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.client_id = ${clientId} AND sp.status = ${status}
      ORDER BY sp.created_at DESC
    `
  } else if (clientId && platform) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.client_id = ${clientId} AND sp.platform = ${platform}
      ORDER BY sp.created_at DESC
    `
  } else if (clientId) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.client_id = ${clientId}
      ORDER BY sp.created_at DESC
    `
  } else if (teamId) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.team_id = ${teamId}
      ORDER BY sp.created_at DESC
    `
  } else if (playerId) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.player_id = ${playerId}
      ORDER BY sp.created_at DESC
    `
  } else if (platform && status) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.platform = ${platform} AND sp.status = ${status}
      ORDER BY sp.created_at DESC
    `
  } else if (platform) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.platform = ${platform}
      ORDER BY sp.created_at DESC
    `
  } else if (status) {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      WHERE sp.status = ${status}
      ORDER BY sp.created_at DESC
    `
  } else {
    posts = await sql`
      SELECT sp.*, c.name AS client_name, t.name AS team_name,
        pl.first_name AS player_first_name, pl.last_name AS player_last_name
      FROM social_posts sp
      LEFT JOIN clients c ON c.id = sp.client_id
      LEFT JOIN teams t ON t.id = sp.team_id
      LEFT JOIN players pl ON pl.id = sp.player_id
      ORDER BY sp.created_at DESC
      LIMIT 100
    `
  }

  // Silence unused variable warning
  void filters
  void values

  return NextResponse.json(posts)
}

export async function POST(req: NextRequest) {
  const session = await requireAuth()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await req.json()
  if (!body.platform)
    return NextResponse.json({ error: 'platform is required' }, { status: 400 })
  const [data] = await sql`INSERT INTO social_posts ${sql(body)} RETURNING *`
  return NextResponse.json(data, { status: 201 })
}
