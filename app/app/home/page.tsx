'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { colors, typeScale, spacing, radius, shadow, cardStyle, buttonPrimary, buttonSecondary, chipStyle } from '../shared-styles'

interface Motion {
  id: string
  caseName: string
  exoneree: string
  signersNeeded: number
  signersCurrent: number
  status: 'collecting' | 'ready' | 'filed'
  createdAt: string
}

interface EvidenceItem {
  id: string
  label: string
  type: string
  createdAt: string
}

const STORAGE_MOTIONS = 'exonerate:motions'
const STORAGE_EVIDENCE = 'exonerate:evidence'

export default function HomePage() {
  const { logout, getValueFromIdToken } = useTideCloak()
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [motions, setMotions] = useState<Motion[]>([])
  const [evidenceItems, setEvidenceItems] = useState<EvidenceItem[]>([])

  useEffect(() => {
    const name = getValueFromIdToken?.('preferred_username') || 'Advocate'
    setUsername(name)

    const stored = localStorage.getItem(STORAGE_MOTIONS)
    if (stored) setMotions(JSON.parse(stored))

    const storedEv = localStorage.getItem(STORAGE_EVIDENCE)
    if (storedEv) setEvidenceItems(JSON.parse(storedEv))
  }, [])

  const onLogout = useCallback(() => logout(), [logout])

  const statusChip = (status: Motion['status']) => {
    const map: Record<string, { bg: string; fg: string; label: string }> = {
      collecting: { bg: colors.accentLight, fg: colors.brand, label: 'Collecting Signatures' },
      ready: { bg: '#E8F0EB', fg: colors.success, label: 'Ready to File' },
      filed: { bg: '#E8F0EB', fg: colors.success, label: 'Filed' },
    }
    const s = map[status]
    return <span style={{ ...chipStyle, background: s.bg, color: s.fg }}>{s.label}</span>
  }

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <div style={styles.navInner}>
          <div style={styles.navBrand}>
            <svg width="28" height="28" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="#1B4332"/>
              <path d="M24 12L14 34H34L24 12Z" fill="#D4A373" opacity="0.9"/>
              <circle cx="24" cy="28" r="4" fill="#FAEDCD"/>
            </svg>
            <span style={{ fontWeight: 700, fontSize: '18px', color: colors.brand }}>Exonerate</span>
          </div>
          <div style={styles.navLinks}>
            <Link href="/home" style={styles.navLink}>Dashboard</Link>
            <Link href="/motions" style={styles.navLink}>Motions</Link>
            <Link href="/evidence" style={styles.navLink}>Evidence</Link>
          </div>
          <div style={styles.navRight}>
            <span style={{ fontSize: '13px', color: colors.muted, marginRight: spacing.md }}>{username}</span>
            <button onClick={onLogout} style={{ ...buttonSecondary, padding: '6px 16px', fontSize: '13px' }}>Sign Out</button>
          </div>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={styles.header}>
          <h1 style={{ ...typeScale.h1, margin: 0, color: colors.brand }}>Dashboard</h1>
          <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>
            Manage exoneration motions and sealed evidence
          </p>
        </div>

        <div style={styles.actionsRow}>
          <Link href="/motions/create" style={{ ...buttonPrimary, textDecoration: 'none' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <line x1="8" y1="2" x2="8" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            New Motion
          </Link>
          <Link href="/evidence/upload" style={{ ...buttonSecondary, textDecoration: 'none' }}>
            Upload Evidence
          </Link>
        </div>

        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={{ ...typeScale.h2, margin: 0, color: colors.nearBlack }}>Active Motions</h2>
            <Link href="/motions" style={{ fontSize: '13px', color: colors.brand, fontWeight: 500, textDecoration: 'none' }}>View all →</Link>
          </div>
          {motions.length === 0 ? (
            <div style={styles.emptyState}>
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect x="6" y="8" width="28" height="24" rx="3" stroke={colors.border} strokeWidth="2"/>
                <line x1="12" y1="16" x2="28" y2="16" stroke={colors.border} strokeWidth="1.5"/>
                <line x1="12" y1="21" x2="24" y2="21" stroke={colors.border} strokeWidth="1.5"/>
                <line x1="12" y1="26" x2="20" y2="26" stroke={colors.border} strokeWidth="1.5"/>
              </svg>
              <p style={{ ...typeScale.body, color: colors.muted }}>No motions yet. Create your first exoneration motion to begin collecting signatures.</p>
              <Link href="/motions/create" style={{ ...buttonPrimary, textDecoration: 'none', fontSize: '14px', padding: '8px 20px' }}>Create Motion</Link>
            </div>
          ) : (
            <div style={styles.cardGrid}>
              {motions.slice(0, 3).map(m => (
                <Link key={m.id} href={`/motions/${m.id}`} style={{ ...cardStyle, textDecoration: 'none', color: 'inherit', cursor: 'pointer' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm }}>
                    <h3 style={{ ...typeScale.body, fontWeight: 600, margin: 0, color: colors.nearBlack }}>{m.caseName}</h3>
                    {statusChip(m.status)}
                  </div>
                  <p style={{ ...typeScale.small, color: colors.muted, margin: 0 }}>Exoneree: {m.exoneree}</p>
                  <div style={{ marginTop: spacing.sm, display: 'flex', alignItems: 'center', gap: spacing.sm }}>
                    <div style={{ flex: 1, height: '6px', background: colors.border, borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${(m.signersCurrent / m.signersNeeded) * 100}%`, background: m.status === 'filed' ? colors.success : colors.accent, borderRadius: '3px', transition: 'width 0.3s' }} />
                    </div>
                    <span style={{ ...typeScale.caption, color: colors.muted, whiteSpace: 'nowrap' }}>{m.signersCurrent}/{m.signersNeeded}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div style={styles.section}>
          <div style={styles.sectionHeader}>
            <h2 style={{ ...typeScale.h2, margin: 0, color: colors.nearBlack }}>Sealed Evidence</h2>
            <Link href="/evidence" style={{ fontSize: '13px', color: colors.brand, fontWeight: 500, textDecoration: 'none' }}>View all →</Link>
          </div>
          {evidenceItems.length === 0 ? (
            <div style={styles.emptyState}>
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                <rect x="10" y="6" width="20" height="28" rx="3" stroke={colors.border} strokeWidth="2"/>
                <circle cx="20" cy="18" r="4" stroke={colors.border} strokeWidth="2"/>
                <path d="M12 30C12 26 16 24 20 24C24 24 28 26 28 30" stroke={colors.border} strokeWidth="2"/>
              </svg>
              <p style={{ ...typeScale.body, color: colors.muted }}>No evidence uploaded. Sealed evidence is encrypted so only you can read it.</p>
              <Link href="/evidence/upload" style={{ ...buttonPrimary, textDecoration: 'none', fontSize: '14px', padding: '8px 20px' }}>Upload Evidence</Link>
            </div>
          ) : (
            <div style={styles.cardGrid}>
              {evidenceItems.slice(0, 3).map(e => (
                <Link key={e.id} href={`/evidence/${e.id}`} style={{ ...cardStyle, textDecoration: 'none', color: 'inherit', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: spacing.md }}>
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                    <rect x="4" y="2" width="24" height="28" rx="3" stroke={colors.accent} strokeWidth="2"/>
                    <line x1="10" y1="10" x2="22" y2="10" stroke={colors.accent} strokeWidth="1.5" strokeLinecap="round"/>
                    <line x1="10" y1="15" x2="18" y2="15" stroke={colors.accent} strokeWidth="1.5" strokeLinecap="round"/>
                    <line x1="10" y1="20" x2="14" y2="20" stroke={colors.accent} strokeWidth="1.5" strokeLinecap="round"/>
                  </svg>
                  <div>
                    <h3 style={{ ...typeScale.body, fontWeight: 600, margin: 0, color: colors.nearBlack }}>{e.label}</h3>
                    <p style={{ ...typeScale.caption, color: colors.muted, margin: '2px 0 0' }}>{e.type} · {e.createdAt}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: colors.offWhite,
  },
  nav: {
    background: colors.surface,
    borderBottom: `1px solid ${colors.border}`,
    padding: `0 ${spacing.lg}`,
    position: 'sticky' as const,
    top: 0,
    zIndex: 10,
  },
  navInner: {
    maxWidth: '960px',
    margin: '0 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: '56px',
  },
  navBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.sm,
  },
  navLinks: {
    display: 'flex',
    gap: spacing.lg,
  },
  navLink: {
    fontSize: '14px',
    color: colors.muted,
    textDecoration: 'none',
    fontWeight: 500,
    padding: `${spacing.xs} 0`,
    borderBottom: '2px solid transparent',
  },
  navRight: {
    display: 'flex',
    alignItems: 'center',
  },
  main: {
    maxWidth: '960px',
    margin: '0 auto',
    padding: spacing.xl,
  },
  header: {
    marginBottom: spacing.lg,
  },
  actionsRow: {
    display: 'flex',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  cardGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
    gap: spacing.md,
  },
  emptyState: {
    ...cardStyle,
    textAlign: 'center' as const,
    padding: spacing.xl,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: spacing.md,
  },
}