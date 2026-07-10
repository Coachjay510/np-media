import { NextResponse } from 'next/server'
import sql from '@/lib/db'

// Public endpoint — no auth required
export async function GET() {
  const packages = await sql`SELECT id, name, type, description, deliverables, price FROM packages WHERE active = true ORDER BY price ASC`
  return NextResponse.json(packages)
}
