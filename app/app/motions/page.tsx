'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { colors, typeScale, spacing, cardStyle, buttonPrimary, buttonSecondary, chipStyle } from '../shared-styles'

interface Motion {
  id: string
  caseName: string
  exoneree: string
  signersNeeded: number
  signersCurrent: number
  status: 'collecting' | 'ready' | 'filed'
  createdAt: string
}

const STORAGE_MOTIONS = 'exonerate:motions'

export default function MotionsPage() {
  const { logout, getValueFromIdToken } = useTideCloak()
  const [username, setUsername] = useState('')
  const [motions, setMotions] = useState<Motion[]>([])

  useEffect(() => {
    setUsername(getValueFromIdToken?.('preferred_username') || 'Advocate')
    const stored = localStorage.getItem(STORAGE_MOTIONS)
    if (stored) setMotions(JSON.parse(stored))
  }, [])

  const onLogout = useCallback(() => logout(), [logout])

  const statusChip = (status: Motion['status']) => {
    const map: Record<string, { bg: string; fg: string; label: string }> = {
      collecting: { bg: colors.accentLight, fg: colors.brand, label: 'Collecting' },
      ready: { bg: '#E8F0EB', fg: colors.success, label: 'Ready' },
      filed: { bg: '#E8F0EB', fg: colors.success, label: 'Filed' },
    }
    const s = map[status]
    return <span style={{ ...chipStyle, background: s.bg, color: s.fg }}>{s.label}</span>
  }

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <div style={styles.navInner}>
          <Link href="/home" style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, textDecoration: 'none' }}>
            <svg width="28" height="28" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="#1B4332"/>
              <path d="M24 12L14 34H34L24 12Z" fill="#D4A373" opacity="0.9"/>
              <circle cx="24" cy="28" r="4" fill="#FAEDCD"/>
            </svg>
            <span style={{ fontWeight: 700, fontSize: '18px', color: colors.brand }}>Exonerate</span>
          </Link>
          <div style={styles.navLinks}>
            <Link href="/home" style={styles.navLink}>Dashboard</Link>
            <Link href="/motions" style={{...styles.navLink, color: colors.brand, borderBottomColor: colors.brand}}>Motions</Link>
            <Link href="/evidence" style={styles.navLink}>Evidence</Link>
          </div>
          <div style={styles.navRight}>
            <span style={{ fontSize: '13px', color: colors.muted, marginRight: spacing.md }}>{username}</span>
            <button onClick={onLogout} style={{ ...buttonSecondary, padding: '6px 16px', fontSize: '13px' }}>Sign Out</button>
          </div>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg }}>
          <div>
            <h1 style={{ ...typeScale.h1, margin: 0, color: colors.brand }}>Motions</h1>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>All exoneration motions and their signature status</p>
          </div>
          <Link href="/motions/create" style={{ ...buttonPrimary, textDecoration: 'none' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <line x1="8" y1="2" x2="8" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            New Motion
          </Link>
        </div>

        {motions.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: spacing.md }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect x="8" y="10" width="32" height="28" rx="3" stroke={colors.border} strokeWidth="2"/>
              <line x1="16" y1="20" x2="32" y2="20" stroke={colors.border} strokeWidth="1.5"/>
              <line x1="16" y1="26" x2="28" y2="26" stroke={colors.border} strokeWidth="1.5"/>
              <line x1="16" y1="32" x2="24" y2="32" stroke={colors.border} strokeWidth="1.5"/>
            </svg>
            <p style={{ ...typeScale.body, color: colors.muted }}>No motions filed yet. Start by creating a new exoneration motion.</p>
            <Link href="/motions/create" style={{ ...buttonPrimary, textDecoration: 'none' }}>Create Your First Motion</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            {motions.map(m => (
              <Link key={m.id} href={`/motions/${m.id}`} style={{ ...cardStyle, textDecoration: 'none', color: 'inherit', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs }}>
                    <h3 style={{ ...typeScale.body, fontWeight: 600, margin: 0, color: colors.nearBlack }}>{m.caseName}</h3>
                    {statusChip(m.status)}
                  </div>
                  <p style={{ ...typeScale.small, color: colors.muted, margin: 0 }}>
                    Exoneree: {m.exoneree} · Created {m.createdAt}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, minWidth: '140px' }}>
                  <div style={{ flex: 1, height: '6px', background: colors.border, borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${(m.signersCurrent / m.signersNeeded) * 100}%`, background: colors.accent, borderRadius: '3px' }} />
                  </div>
                  <span style={{ ...typeScale.caption, color: colors.muted }}>{m.signersCurrent}/{m.signersNeeded}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: { minHeight: '100vh', background: colors.offWhite },
  nav: { background: colors.surface, borderBottom: `1px solid ${colors.border}`, padding: `0 ${spacing.lg}`, position: 'sticky' as const, top: 0, zIndex: 10 },
  navInner: { maxWidth: '960px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '56px' },
  navLinks: { display: 'flex', gap: spacing.lg },
  navLink: { fontSize: '14px', color: colors.muted, textDecoration: 'none', fontWeight: 500, padding: `${spacing.xs} 0`, borderBottom: '2px solid transparent' },
  navRight: { display: 'flex', alignItems: 'center' },
  main: { maxWidth: '960px', margin: '0 auto', padding: spacing.xl },
}