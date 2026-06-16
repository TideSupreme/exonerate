'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useCallback, useEffect, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { colors, typeScale, spacing, cardStyle, buttonPrimary, buttonSecondary, inputStyle, labelStyle, chipStyle } from '../../shared-styles'

const STORAGE_MOTIONS = 'exonerate:motions'

export default function CreateMotionPage() {
  const { logout, getValueFromIdToken, doEncrypt } = useTideCloak()
  const router = useRouter()
  const [username, setUsername] = useState('')

  const [caseName, setCaseName] = useState('')
  const [exoneree, setExoneree] = useState('')
  const [jurisdiction, setJurisdiction] = useState('')
  const [motionType, setMotionType] = useState('')
  const [description, setDescription] = useState('')
  const [signersNeeded, setSignersNeeded] = useState(3)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setUsername(getValueFromIdToken?.('preferred_username') || 'Advocate')
  }, [])

  const onLogout = useCallback(() => logout(), [logout])

  const onSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setStatus('')

    try {
      const motionData = JSON.stringify({
        caseName, exoneree, jurisdiction, motionType, description, signersNeeded,
        signersCurrent: 0,
        status: 'collecting',
        createdAt: new Date().toISOString().slice(0, 10),
      })

      // Encrypt the motion data — only the advocates with the motion tag can decrypt
      const [ct] = await doEncrypt([{ data: motionData, tags: ['motion'] }])

      const motion: any = {
        id: `m-${Date.now()}`,
        caseName, exoneree, signersNeeded, signersCurrent: 0,
        status: 'collecting',
        createdAt: new Date().toISOString().slice(0, 10),
        ciphertext: ct,
      }

      const existing = JSON.parse(localStorage.getItem(STORAGE_MOTIONS) || '[]')
      existing.push(motion)
      localStorage.setItem(STORAGE_MOTIONS, JSON.stringify(existing))

      setStatus('Motion sealed and stored. Redirecting...')
      setTimeout(() => router.push(`/motions/${motion.id}`), 800)
    } catch (err: any) {
      setError(err.message || 'Failed to create motion')
    } finally {
      setBusy(false)
    }
  }, [caseName, exoneree, jurisdiction, motionType, description, signersNeeded, doEncrypt, router])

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
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: colors.muted, marginRight: spacing.md }}>{username}</span>
            <button onClick={onLogout} style={{ ...buttonSecondary, padding: '6px 16px', fontSize: '13px' }}>Sign Out</button>
          </div>
        </div>
      </nav>

      <main style={styles.main}>
        <div style={{ marginBottom: spacing.lg }}>
          <Link href="/motions" style={{ fontSize: '13px', color: colors.brand, textDecoration: 'none', fontWeight: 500 }}>← Back to Motions</Link>
          <h1 style={{ ...typeScale.h1, margin: '8px 0 0', color: colors.brand }}>New Exoneration Motion</h1>
          <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>
            This motion will be cryptographically sealed. It unlocks only when the required number of advocates sign.
          </p>
        </div>

        <div style={cardStyle}>
          <form onSubmit={onSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.md }}>
              <div>
                <label style={labelStyle}>Case Name</label>
                <input name="caseName" value={caseName} onChange={e => setCaseName(e.target.value)} placeholder="e.g. State v. Marcus Williams" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>Exoneree Name</label>
                <input name="exoneree" value={exoneree} onChange={e => setExoneree(e.target.value)} placeholder="Full name of the person seeking exoneration" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>Jurisdiction</label>
                <input name="jurisdiction" value={jurisdiction} onChange={e => setJurisdiction(e.target.value)} placeholder="e.g. Cook County, Illinois" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>Motion Type</label>
                <input name="motionType" value={motionType} onChange={e => setMotionType(e.target.value)} placeholder="e.g. Actual Innocence, Brady Violation" style={inputStyle} required />
              </div>
            </div>

            <div style={{ marginTop: spacing.md }}>
              <label style={labelStyle}>Description of Grounds</label>
              <textarea
                name="description"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Summarize the exculpatory evidence and grounds for relief..."
                style={{ ...inputStyle, minHeight: '100px', resize: 'vertical' }}
                required
              />
            </div>

            <div style={{ marginTop: spacing.md }}>
              <label style={labelStyle}>Signatures Required (Quorum Threshold)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
                <input
                  name="signersNeeded"
                  type="number"
                  min={2}
                  max={10}
                  value={signersNeeded}
                  onChange={e => setSignersNeeded(Number(e.target.value))}
                  style={{ ...inputStyle, width: '80px' }}
                />
                <span style={{ ...typeScale.small, color: colors.muted }}>advocates must sign before the motion can be filed</span>
              </div>
            </div>

            <div style={{ marginTop: spacing.md, padding: spacing.md, background: colors.accentLight, borderRadius: '6px', display: 'flex', gap: spacing.sm, alignItems: 'flex-start' }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ marginTop: '1px', flexShrink: 0 }}>
                <circle cx="9" cy="9" r="8" stroke={colors.brand} strokeWidth="1.5"/>
                <line x1="9" y1="5" x2="9" y2="9" stroke={colors.brand} strokeWidth="1.5" strokeLinecap="round"/>
                <line x1="9" y1="12" x2="9" y2="12.5" stroke={colors.brand} strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              <div>
                <p style={{ ...typeScale.small, fontWeight: 600, color: colors.brand, margin: 0 }}>Powered by TideCloak IAM</p>
                <p style={{ ...typeScale.small, color: colors.muted, margin: '2px 0 0' }}>
                  This motion is sealed under a cryptographic policy. No single person holds the key — it unlocks only when {signersNeeded} advocates sign. Our servers can never read it.
                </p>
              </div>
            </div>

            <div style={{ marginTop: spacing.lg, display: 'flex', gap: spacing.sm }}>
              <button type="submit" style={buttonPrimary} disabled={busy}>
                {busy ? (
                  <>
                    <svg width="16" height="16" viewBox="0 0 16 16" style={{ animation: 'spin 1s linear infinite' }}>
                      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="28" strokeDashoffset="8"/>
                    </svg>
                    Sealing Motion…
                  </>
                ) : 'Create Motion'}
              </button>
              <Link href="/motions" style={{ ...buttonSecondary, textDecoration: 'none' }}>Cancel</Link>
            </div>

            {status && <p style={{ marginTop: spacing.md, color: colors.success, fontSize: '14px', fontWeight: 500 }}>{status}</p>}
            {error && <p style={{ marginTop: spacing.md, color: colors.danger, fontSize: '14px' }}>{error}</p>}
          </form>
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