import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'
import bcrypt from 'bcryptjs'
import { getSession } from '@/lib/session'

export async function POST(req: NextRequest) {
  const { email, password } = await req.json()
  const [admin] = await sql`SELECT id, email, name, password_hash FROM admin_users WHERE email = ${email.toLowerCase().trim()} LIMIT 1`
  if (!admin) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
  const valid = await bcrypt.compare(password, admin.password_hash)
  if (!valid) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
  const session = await getSession()
  session.adminId = admin.id
  session.email = admin.email
  session.name = admin.name
  await session.save()
  return NextResponse.json({ ok: true })
}
