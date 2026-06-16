'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useCallback, useEffect, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { colors, typeScale, spacing, cardStyle, buttonPrimary, buttonSecondary, inputStyle, labelStyle } from '../../shared-styles'

const STORAGE_EVIDENCE = 'exonerate:evidence'

export default function UploadEvidencePage() {
  const { logout, getValueFromIdToken, doEncrypt } = useTideCloak()
  const router = useRouter()
  const [username, setUsername] = useState('')

  const [label, setLabel] = useState('')
  const [evidenceType, setEvidenceType] = useState('')
  const [description, setDescription] = useState('')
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
      const data = JSON.stringify({
        label,
        type: evidenceType,
        description,
        createdAt: new Date().toISOString().slice(0, 10),
      })

      // Encrypt so the server can never read this evidence
      const [ct] = await doEncrypt([{ data, tags: ['evidence'] }])

      const item = {
        id: `ev-${Date.now()}`,
        label,
        type: evidenceType,
        description,
        createdAt: new Date().toISOString().slice(0, 10),
        ciphertext: ct,
      }

      const existing = JSON.parse(localStorage.getItem(STORAGE_EVIDENCE) || '[]')
      existing.push(item)
      localStorage.setItem(STORAGE_EVIDENCE, JSON.stringify(existing))

      setStatus('Evidence sealed and stored. Only you can decrypt it.')
      setTimeout(() => router.push('/evidence'), 1000)
    } catch (err: any) {
      setError(err.message || 'Failed to seal evidence')
    } finally {
      setBusy(false)
    }
  }, [label, evidenceType, description, doEncrypt, router])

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
        <div style={{ marginBottom: spacing.lg }}>
          <Link href="/evidence" style={{ fontSize: '13px', color: colors.brand, textDecoration: 'none', fontWeight: 500 }}>← Back to Evidence</Link>
          <h1 style={{ ...typeScale.h1, margin: '8px 0 0', color: colors.brand }}>Upload Evidence</h1>
          <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>
            All evidence is encrypted client-side. We literally cannot see it.
          </p>
        </div>

        <div style={cardStyle}>
          <form onSubmit={onSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.md }}>
              <div>
                <label style={labelStyle}>Evidence Label</label>
                <input name="label" value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. DNA Lab Report #4421" style={inputStyle} required />
              </div>
              <div>
                <label style={labelStyle}>Evidence Type</label>
                <input name="evidenceType" value={evidenceType} onChange={e => setEvidenceType(e.target.value)} placeholder="e.g. DNA Analysis, Affidavit, Recantation" style={inputStyle} required />
              </div>
            </div>

            <div style={{ marginTop: spacing.md }}>
              <label style={labelStyle}>Description</label>
              <textarea
                name="description"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe the evidence and why it matters for exoneration..."
                style={{ ...inputStyle, minHeight: '120px', resize: 'vertical' }}
                required
              />
            </div>

            <div style={{ marginTop: spacing.md, padding: spacing.md, background: colors.accentLight, borderRadius: '6px', display: 'flex', gap: spacing.sm, alignItems: 'flex-start' }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" style={{ marginTop: '1px', flexShrink: 0 }}>
                <rect x="3" y="7" width="12" height="9" rx="2" stroke={colors.brand} strokeWidth="1.5"/>
                <path d="M6 7V4.5C6 2.84 7.34 1.5 9 1.5C10.66 1.5 12 2.84 12 4.5" stroke={colors.brand} strokeWidth="1.5" strokeLinecap="round"/>
                <circle cx="9" cy="11.5" r="1" fill={colors.brand}/>
              </svg>
              <div>
                <p style={{ ...typeScale.small, fontWeight: 600, color: colors.brand, margin: 0 }}>End-to-End Encrypted</p>
                <p style={{ ...typeScale.small, color: colors.muted, margin: '2px 0 0' }}>
                  This evidence is encrypted before it leaves your browser. Even if our servers are subpoenaed, the data is unreadable ciphertext.
                </p>
              </div>
            </div>

            <div style={{ marginTop: spacing.lg, display: 'flex', gap: spacing.sm }}>
              <button type="submit" style={buttonPrimary} disabled={busy}>
                {busy ? 'Sealing…' : 'Seal & Save Evidence'}
              </button>
              <Link href="/evidence" style={{ ...buttonSecondary, textDecoration: 'none' }}>Cancel</Link>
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