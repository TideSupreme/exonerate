'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { colors, typeScale, spacing, cardStyle, buttonPrimary, buttonSecondary, labelStyle, chipStyle } from '../../shared-styles'

interface EvidenceItem {
  id: string
  label: string
  type: string
  description: string
  createdAt: string
  ciphertext: string
}

const STORAGE_EVIDENCE = 'exonerate:evidence'

export default function EvidenceDetailPage() {
  const { logout, doDecrypt } = useTideCloak()
  const params = useParams()
  const id = params?.id as string

  const [item, setItem] = useState<EvidenceItem | null>(null)
  const [decrypted, setDecrypted] = useState<any>(null)
  const [decryptErr, setDecryptErr] = useState('')
  const [decrypting, setDecrypting] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_EVIDENCE)
    if (stored) {
      const items: EvidenceItem[] = JSON.parse(stored)
      const found = items.find(e => e.id === id)
      if (found) setItem(found)
    }
  }, [id])

  const onDecrypt = useCallback(async () => {
    if (!item?.ciphertext) return
    setDecrypting(true)
    setDecryptErr('')
    try {
      const [pt] = await doDecrypt([{ encrypted: item.ciphertext, tags: ['evidence'] }])
      setDecrypted(JSON.parse(String(pt)))
    } catch (err: any) {
      setDecryptErr('Could not decrypt. This evidence is sealed to your identity — verify you are the original uploader.')
    } finally {
      setDecrypting(false)
    }
  }, [item, doDecrypt])

  const [notFound, setNotFound] = useState(false)
  useEffect(() => {
    if (!item) {
      const stored = localStorage.getItem(STORAGE_EVIDENCE)
      if (stored) {
        const items: EvidenceItem[] = JSON.parse(stored)
        if (!items.find(e => e.id === id)) setNotFound(true)
      } else {
        setNotFound(true)
      }
    }
  }, [item, id])

  if (!item && !notFound) {
    return (
      <div style={{ minHeight: '100vh', background: colors.offWhite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
          <p style={{ ...typeScale.body, color: colors.muted }}>Loading evidence...</p>
        </div>
      </div>
    )
  }

  if (!item && notFound) {
    return (
      <div style={{ minHeight: '100vh', background: colors.offWhite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ marginBottom: spacing.md }}>
            <circle cx="24" cy="24" r="22" stroke={colors.border} strokeWidth="2"/>
            <line x1="16" y1="16" x2="32" y2="32" stroke={colors.border} strokeWidth="2" strokeLinecap="round"/>
            <line x1="32" y1="16" x2="16" y2="32" stroke={colors.border} strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <h2 style={{ ...typeScale.h2, color: colors.nearBlack, margin: '0 0 8px' }}>Evidence Not Found</h2>
          <p style={{ ...typeScale.body, color: colors.muted, margin: '0 0 16px' }}>This evidence item does not exist. Upload new evidence to get started.</p>
          <Link href="/evidence/upload" style={{ ...buttonPrimary, textDecoration: 'none' }}>Upload Evidence</Link>
        </div>
      </div>
    )
  }

  const evidence = item!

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
          <div>
            <button onClick={() => logout()} style={{ ...buttonSecondary, padding: '6px 16px', fontSize: '13px' }}>Sign Out</button>
          </div>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={{ marginBottom: spacing.lg }}>
          <Link href="/evidence" style={{ fontSize: '13px', color: colors.brand, textDecoration: 'none', fontWeight: 500 }}>← Back to Evidence</Link>
        </div>

        <div style={{ ...cardStyle, marginBottom: spacing.lg }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md }}>
            <div>
              <h1 style={{ ...typeScale.h1, margin: 0, color: colors.brand }}>{evidence.label}</h1>
              <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>
                {evidence.type} · Uploaded {evidence.createdAt}
              </p>
            </div>
            <span style={{ ...chipStyle, background: colors.accentLight, color: colors.brand }}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <rect x="2" y="4.5" width="8" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
                <path d="M4 4.5V3C4 1.895 4.895 1 6 1C7.105 1 8 1.895 8 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              </svg>
              Sealed
            </span>
          </div>

          {!decrypted && !decrypting && !decryptErr && (
            <div style={{ textAlign: 'center', padding: spacing.xl, background: colors.accentLight, borderRadius: '6px' }}>
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none" style={{ marginBottom: spacing.md }}>
                <rect x="8" y="16" width="24" height="18" rx="3" stroke={colors.brand} strokeWidth="2"/>
                <path d="M13 16V10C13 6.686 15.686 4 19 4C22.314 4 25 6.686 25 10" stroke={colors.brand} strokeWidth="2" strokeLinecap="round"/>
                <circle cx="20" cy="25" r="3" fill={colors.brand}/>
                <line x1="20" y1="26" x2="20" y2="30" stroke={colors.brand} strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <p style={{ ...typeScale.body, color: colors.brand, fontWeight: 500, margin: 0 }}>
                This evidence is encrypted. Only your identity can unlock it.
              </p>
              <button
                type="submit"
                onClick={onDecrypt}
                style={{ marginTop: spacing.md, padding: '10px 28px', fontSize: '14px', fontWeight: 600, borderRadius: '12px', border: 'none', background: colors.brand, color: colors.accentLight, cursor: 'pointer' }}
              >
                Decrypt Evidence
              </button>
            </div>
          )}

          {decrypting && (
            <div style={{ textAlign: 'center', padding: spacing.xl }}>
              <p style={{ ...typeScale.body, color: colors.muted }}>Decrypting with your identity key...</p>
            </div>
          )}

          {decryptErr && (
            <div style={{ padding: spacing.md, background: '#FDEDED', borderRadius: '6px', borderLeft: `3px solid ${colors.danger}` }}>
              <p style={{ ...typeScale.body, color: colors.danger, margin: 0 }}>{decryptErr}</p>
            </div>
          )}

          {decrypted && (
            <div style={{ background: '#F0F5F2', borderRadius: '6px', padding: spacing.md, borderLeft: `3px solid ${colors.success}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M3 8L7 12L13 4" stroke={colors.success} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span style={{ ...typeScale.small, fontWeight: 600, color: colors.success }}>Decrypted successfully</span>
              </div>
              <div>
                <span style={labelStyle}>Evidence Type</span>
                <p style={{ ...typeScale.body, margin: '2px 0', color: colors.nearBlack }}>{decrypted.type}</p>
              </div>
              <div style={{ marginTop: spacing.sm }}>
                <span style={labelStyle}>Description</span>
                <p style={{ ...typeScale.body, margin: '2px 0', color: colors.nearBlack, whiteSpace: 'pre-wrap' }}>{decrypted.description}</p>
              </div>
              <div style={{ marginTop: spacing.sm }}>
                <span style={labelStyle}>Timestamp</span>
                <p style={{ ...typeScale.small, margin: '2px 0', color: colors.muted }}>{decrypted.createdAt}</p>
              </div>
            </div>
          )}
        </div>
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
  main: { maxWidth: '720px', margin: '0 auto', padding: spacing.xl },
}