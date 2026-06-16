'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { colors, typeScale, spacing, cardStyle, buttonPrimary, buttonSecondary } from '../shared-styles'

interface EvidenceItem {
  id: string
  label: string
  type: string
  description: string
  createdAt: string
  ciphertext: string
}

const STORAGE_EVIDENCE = 'exonerate:evidence'

export default function EvidencePage() {
  const { logout, getValueFromIdToken } = useTideCloak()
  const [username, setUsername] = useState('')
  const [items, setItems] = useState<EvidenceItem[]>([])

  useEffect(() => {
    setUsername(getValueFromIdToken?.('preferred_username') || 'Advocate')
    const stored = localStorage.getItem(STORAGE_EVIDENCE)
    if (stored) setItems(JSON.parse(stored))
  }, [])

  const onLogout = useCallback(() => logout(), [logout])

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
            <Link href="/motions" style={styles.navLink}>Motions</Link>
            <Link href="/evidence" style={{...styles.navLink, color: colors.brand, borderBottomColor: colors.brand}}>Evidence</Link>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: colors.muted, marginRight: spacing.md }}>{username}</span>
            <button onClick={onLogout} style={{ ...buttonSecondary, padding: '6px 16px', fontSize: '13px' }}>Sign Out</button>
          </div>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg }}>
          <div>
            <h1 style={{ ...typeScale.h1, margin: 0, color: colors.brand }}>Sealed Evidence</h1>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>
              All evidence is encrypted so only you can read it. Our servers never see the plaintext.
            </p>
          </div>
          <Link href="/evidence/upload" style={{ ...buttonPrimary, textDecoration: 'none' }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <line x1="8" y1="2" x2="8" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
            Upload Evidence
          </Link>
        </div>

        {items.length === 0 ? (
          <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: spacing.md }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect x="10" y="6" width="28" height="36" rx="4" stroke={colors.border} strokeWidth="2"/>
              <circle cx="24" cy="20" r="5" stroke={colors.border} strokeWidth="2"/>
              <path d="M14 36C14 31 18 29 24 29C30 29 34 31 34 36" stroke={colors.border} strokeWidth="2"/>
            </svg>
            <p style={{ ...typeScale.body, color: colors.muted }}>
              No evidence uploaded yet. All evidence is cryptographically sealed — only you hold the key.
            </p>
            <Link href="/evidence/upload" style={{ ...buttonPrimary, textDecoration: 'none' }}>Upload Your First Piece of Evidence</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            {items.map(item => (
              <Link key={item.id} href={`/evidence/${item.id}`} style={{ ...cardStyle, textDecoration: 'none', color: 'inherit', cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: spacing.md }}>
                  <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                    <rect x="5" y="3" width="26" height="30" rx="3" stroke={colors.accent} strokeWidth="2"/>
                    <line x1="11" y1="12" x2="25" y2="12" stroke={colors.accent} strokeWidth="1.5" strokeLinecap="round"/>
                    <line x1="11" y1="17" x2="20" y2="17" stroke={colors.accent} strokeWidth="1.5" strokeLinecap="round"/>
                    <line x1="11" y1="22" x2="16" y2="22" stroke={colors.accent} strokeWidth="1.5" strokeLinecap="round"/>
                    <circle cx="30" cy="28" r="5" fill={colors.accentLight} stroke={colors.accent} strokeWidth="1.5"/>
                    <path d="M29 28L30 29L32 27" stroke={colors.brand} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ ...typeScale.body, fontWeight: 600, margin: 0, color: colors.nearBlack }}>{item.label}</h3>
                    <p style={{ ...typeScale.small, color: colors.muted, margin: '2px 0 0' }}>{item.type} · {item.description?.slice(0, 80)}{(item.description?.length || 0) > 80 ? '...' : ''}</p>
                  </div>
                  <span style={{ ...typeScale.caption, color: colors.muted }}>{item.createdAt}</span>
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
  main: { maxWidth: '960px', margin: '0 auto', padding: spacing.xl },
}