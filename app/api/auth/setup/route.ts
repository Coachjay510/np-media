import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(req: NextRequest) {
  const [existing] = await sql`SELECT id FROM admin_users LIMIT 1`
  if (existing) return NextResponse.json({ error: 'Admin already exists' }, { status: 409 })
  const { email, password, name } = await req.json()
  const hash = await bcrypt.hash(password, 10)
  const [admin] = await sql`INSERT INTO admin_users (email, name, password_hash) VALUES (${email}, ${name ?? null}, ${hash}) RETURNING id, email, name`
  return NextResponse.json(admin)
}
