import { redirect } from 'next/navigation'
import { requireAuth } from '@/lib/session'
import SidebarNav from './components/SidebarNav'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAuth()
  if (!session) redirect('/login')

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <SidebarNav adminName={session.name ?? session.email} />

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top header */}
        <header
          style={{
            height: 56,
            background: '#fff',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 28px',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="14" cy="14" r="14" fill="#0a2540" opacity="0.1" />
              <polygon points="10,8 22,14 10,20" fill="#0a2540" />
            </svg>
            <span
              style={{
                color: '#0a2540',
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: '-0.3px',
              }}
            >
              NP{' '}
              <span style={{ color: '#00c2ff' }}>Media</span>
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span
              style={{
                fontSize: 13,
                color: '#6b7280',
              }}
            >
              {session.name ?? session.email}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main
          style={{
            flex: 1,
            background: '#f8fafc',
            padding: '28px',
            overflowY: 'auto',
          }}
        >
          {children}
        </main>
      </div>
    </div>
  )
}
