import { getIronSession, IronSession } from 'iron-session'
import { cookies } from 'next/headers'

export interface SessionData {
  adminId?: string
  email?: string
  name?: string
}

const sessionOptions = {
  password: process.env.SESSION_SECRET ?? 'change-this-secret-in-production-32-chars',
  cookieName: 'np-media-session',
  cookieOptions: { secure: process.env.NODE_ENV === 'production', httpOnly: true },
}

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies()
  return getIronSession<SessionData>(cookieStore, sessionOptions)
}

export async function requireAuth(): Promise<SessionData | null> {
  const session = await getSession()
  if (!session.adminId) return null
  return session
}
