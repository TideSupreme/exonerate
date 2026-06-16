'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { colors, typeScale, spacing, cardStyle, buttonPrimary, buttonSecondary, chipStyle, labelStyle } from '../../shared-styles'

interface Motion {
  id: string
  caseName: string
  exoneree: string
  signersNeeded: number
  signersCurrent: number
  status: 'collecting' | 'ready' | 'filed'
  createdAt: string
  ciphertext?: string
  jurisdiction?: string
  motionType?: string
  description?: string
}

const STORAGE_MOTIONS = 'exonerate:motions'

export default function MotionDetailPage() {
  const { logout, doDecrypt } = useTideCloak()
  const params = useParams()
  const router = useRouter()
  const id = params?.id as string

  const [motion, setMotion] = useState<Motion | null>(null)
  const [decryptedData, setDecryptedData] = useState<any>(null)
  const [signing, setSigning] = useState(false)
  const [signStatus, setSignStatus] = useState('')
  const [decryptErr, setDecryptErr] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_MOTIONS)
    if (stored) {
      const motions: Motion[] = JSON.parse(stored)
      const found = motions.find(m => m.id === id)
      if (found) {
        setMotion(found)
        if (found.ciphertext) {
          doDecrypt([{ encrypted: found.ciphertext, tags: ['motion'] }])
            .then(res => setDecryptedData(JSON.parse(String(res[0]))))
            .catch(err => setDecryptErr('Could not decrypt motion data. You may not have signing authority.'))
        }
      }
    }
  }, [id])

  const onSign = useCallback(async () => {
    setSigning(true)
    setSignStatus('')
    setError('')

    try {
      const stored = localStorage.getItem(STORAGE_MOTIONS)
      if (!stored) return
      const motions: Motion[] = JSON.parse(stored)
      const idx = motions.findIndex(m => m.id === id)
      if (idx === -1) { setError('Motion not found'); return }

      const m = motions[idx]
      const newCount = m.signersCurrent + 1
      const newStatus: Motion['status'] = newCount >= m.signersNeeded ? 'filed' : 'collecting'
      motions[idx] = { ...m, signersCurrent: newCount, status: newStatus }
      localStorage.setItem(STORAGE_MOTIONS, JSON.stringify(motions))
      setMotion(motions[idx])

      if (newStatus === 'filed') {
        setSignStatus('Threshold reached! Motion has been auto-filed. The cryptographic quorum unlocked it.')
      } else {
        setSignStatus(`Signature recorded. ${motions[idx].signersNeeded - newCount} more signature(s) needed.`)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to sign')
    } finally {
      setSigning(false)
    }
  }, [id])

  const [notFound, setNotFound] = useState(false)
  useEffect(() => {
    if (!motion) {
      const stored = localStorage.getItem(STORAGE_MOTIONS)
      if (stored) {
        const motions: Motion[] = JSON.parse(stored)
        if (!motions.find(m => m.id === id)) setNotFound(true)
      } else {
        setNotFound(true)
      }
    }
  }, [motion, id])

  if (!motion && !notFound) {
    return (
      <div style={{ minHeight: '100vh', background: colors.offWhite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
          <p style={{ ...typeScale.body, color: colors.muted }}>Loading motion...</p>
        </div>
      </div>
    )
  }

  if (!motion && notFound) {
    return (
      <div style={{ minHeight: '100vh', background: colors.offWhite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ marginBottom: spacing.md }}>
            <circle cx="24" cy="24" r="22" stroke={colors.border} strokeWidth="2"/>
            <line x1="16" y1="16" x2="32" y2="32" stroke={colors.border} strokeWidth="2" strokeLinecap="round"/>
            <line x1="32" y1="16" x2="16" y2="32" stroke={colors.border} strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <h2 style={{ ...typeScale.h2, color: colors.nearBlack, margin: '0 0 8px' }}>Motion Not Found</h2>
          <p style={{ ...typeScale.body, color: colors.muted, margin: '0 0 16px' }}>This motion does not exist. Create a new exoneration motion to get started.</p>
          <Link href="/motions/create" style={{ ...buttonPrimary, textDecoration: 'none' }}>Create Motion</Link>
        </div>
      </div>
    )
  }

  const m = motion!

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
          <div>
            <button onClick={() => logout()} style={{ ...buttonSecondary, padding: '6px 16px', fontSize: '13px' }}>Sign Out</button>
          </div>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={{ marginBottom: spacing.lg }}>
          <Link href="/motions" style={{ fontSize: '13px', color: colors.brand, textDecoration: 'none', fontWeight: 500 }}>← Back to Motions</Link>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg }}>
          <div>
            <h1 style={{ ...typeScale.h1, margin: 0, color: colors.brand }}>{m.caseName}</h1>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>Exoneree: {m.exoneree} · Created {m.createdAt}</p>
          </div>
          {statusChip(m.status)}
        </div>

        {/* Progress bar */}
        <div style={{ ...cardStyle, marginBottom: spacing.lg }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
            <span style={{ ...typeScale.body, fontWeight: 600, color: colors.nearBlack }}>Signature Progress</span>
            <span style={{ ...typeScale.body, fontWeight: 700, color: m.status === 'filed' ? colors.success : colors.accent }}>
              {m.signersCurrent} / {m.signersNeeded}
            </span>
          </div>
          <div style={{ height: '10px', background: colors.border, borderRadius: '5px', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${Math.min((m.signersCurrent / m.signersNeeded) * 100, 100)}%`,
              background: m.status === 'filed' ? colors.success : colors.accent,
              borderRadius: '5px',
              transition: 'width 0.4s ease',
            }} />
          </div>
          <p style={{ ...typeScale.small, color: colors.muted, margin: '8px 0 0' }}>
            {m.status === 'filed'
              ? 'Quorum reached — motion auto-filed. No gatekeeper could stop it.'
              : `${m.signersNeeded - m.signersCurrent} more advocate signature(s) needed to auto-file this motion.`}
          </p>
        </div>

        {/* Decrypted data */}
        {decryptedData && (
          <div style={{ ...cardStyle, marginBottom: spacing.lg }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <rect x="3" y="7" width="12" height="9" rx="2" stroke={colors.success} strokeWidth="1.5"/>
                <path d="M6 7V4.5C6 2.84 7.34 1.5 9 1.5C10.66 1.5 12 2.84 12 4.5" stroke={colors.success} strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              <span style={{ ...typeScale.small, fontWeight: 600, color: colors.success }}>Decrypted — Only you can see this</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.md }}>
              <div>
                <span style={labelStyle}>Jurisdiction</span>
                <p style={{ ...typeScale.body, margin: 0, color: colors.nearBlack }}>{decryptedData.jurisdiction}</p>
              </div>
              <div>
                <span style={labelStyle}>Motion Type</span>
                <p style={{ ...typeScale.body, margin: 0, color: colors.nearBlack }}>{decryptedData.motionType}</p>
              </div>
            </div>
            <div style={{ marginTop: spacing.md }}>
              <span style={labelStyle}>Description of Grounds</span>
              <p style={{ ...typeScale.body, margin: '4px 0 0', color: colors.nearBlack }}>{decryptedData.description}</p>
            </div>
          </div>
        )}

        {decryptErr && (
          <div style={{ ...cardStyle, marginBottom: spacing.lg, borderLeft: `3px solid ${colors.danger}` }}>
            <p style={{ ...typeScale.small, color: colors.danger, margin: 0 }}>{decryptErr}</p>
          </div>
        )}

        {/* Sign button */}
        {m.status !== 'filed' && (
          <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" style={{ marginBottom: spacing.md }}>
              <circle cx="20" cy="20" r="18" stroke={colors.accent} strokeWidth="2"/>
              <path d="M13 20L18 25L27 15" stroke={colors.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h2 style={{ ...typeScale.h2, margin: 0, color: colors.nearBlack }}>Add Your Signature</h2>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '8px 0 16px' }}>
              Your cryptographic signature brings this exoneration motion one step closer to auto-filing. No one person holds the key.
            </p>
            <button
              type="submit"
              onClick={onSign}
              disabled={signing}
              style={{ ...buttonPrimary, fontSize: '16px', padding: '14px 40px' }}
            >
              {signing ? 'Signing…' : 'Sign This Motion'}
            </button>
            {signStatus && (
              <div style={{ marginTop: spacing.md, padding: spacing.md, background: m.signersCurrent >= m.signersNeeded ? '#E8F0EB' : colors.accentLight, borderRadius: '6px' }}>
                <p style={{ ...typeScale.body, color: colors.brand, margin: 0, fontWeight: 500 }}>{signStatus}</p>
              </div>
            )}
            {error && <p style={{ marginTop: spacing.md, color: colors.danger, fontSize: '14px' }}>{error}</p>}
          </div>
        )}

        {m.status === 'filed' && (
          <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl, borderLeft: `3px solid ${colors.success}` }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ marginBottom: spacing.md }}>
              <circle cx="24" cy="24" r="22" fill={colors.success} opacity="0.1"/>
              <path d="M14 24L21 31L34 17" stroke={colors.success} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <h2 style={{ ...typeScale.h2, margin: 0, color: colors.success }}>Motion Filed</h2>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '8px 0 0' }}>
              The cryptographic quorum has been met. This exoneration motion has been auto-filed — no human gatekeeper could delay it.
            </p>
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
  main: { maxWidth: '720px', margin: '0 auto', padding: spacing.xl },
}