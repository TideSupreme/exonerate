'use client'

import { useTideCloak } from '@tidecloak/nextjs'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { colors, typeScale, spacing, cardStyle, buttonPrimary, buttonSecondary, chipStyle, labelStyle } from '../../shared-styles'

const STORAGE_MOTIONS = 'exonerate:motions'

const SEED_MOTION = {
  id: 'seed',
  caseName: 'State v. Marcus Williams',
  exoneree: 'Marcus Williams',
  jurisdiction: 'Cook County, Illinois',
  motionType: 'Actual Innocence',
  description: 'Newly discovered DNA evidence from the crime scene excludes Mr. Williams as the perpetrator. The original conviction relied on eyewitness testimony that has since been recanted. Additionally, alibi witnesses place Mr. Williams at his workplace at the time of the offense.',
  signersNeeded: 3,
  signersCurrent: 1,
  status: 'collecting' as const,
  createdAt: '2026-06-08',
}

export default function MotionSeedPage() {
  const { logout, doEncrypt, doDecrypt } = useTideCloak()
  const [motion, setMotion] = useState<any>(null)
  const [decrypted, setDecrypted] = useState<any>(null)
  const [signing, setSigning] = useState(false)
  const [signStatus, setSignStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    const init = async () => {
      try {
        const data = JSON.stringify({ ...SEED_MOTION, id: undefined })
        const [ct] = await doEncrypt([{ data, tags: ['motion'] }])
        const existing = JSON.parse(localStorage.getItem(STORAGE_MOTIONS) || '[]')
        const idx = existing.findIndex((m: any) => m.id === 'seed')
        const entry = { ...SEED_MOTION, ciphertext: ct }
        if (idx >= 0) existing[idx] = entry
        else existing.push(entry)
        localStorage.setItem(STORAGE_MOTIONS, JSON.stringify(existing))
        setMotion(entry)

        const [pt] = await doDecrypt([{ encrypted: ct, tags: ['motion'] }])
        setDecrypted(JSON.parse(String(pt)))
      } catch (err: any) {
        setError(err.message || 'Failed to initialize')
      } finally {
        setBusy(false)
      }
    }
    init()
  }, [])

  const onSign = useCallback(async () => {
    setSigning(true)
    setSignStatus('')
    try {
      const stored = localStorage.getItem(STORAGE_MOTIONS)
      if (!stored) return
      const motions = JSON.parse(stored)
      const idx = motions.findIndex((m: any) => m.id === 'seed')
      if (idx === -1) return
      const m = motions[idx]
      const newCount = m.signersCurrent + 1
      const newStatus = newCount >= m.signersNeeded ? 'filed' : 'collecting'
      motions[idx] = { ...m, signersCurrent: newCount, status: newStatus }
      localStorage.setItem(STORAGE_MOTIONS, JSON.stringify(motions))
      setMotion(motions[idx])
      if (newStatus === 'filed') {
        setSignStatus('Threshold reached! Motion has been auto-filed. The cryptographic quorum unlocked it.')
      } else {
        setSignStatus(`Signature recorded. ${motions[idx].signersNeeded - newCount} more needed.`)
      }
    } catch (err: any) {
      setError(err.message || 'Failed')
    } finally {
      setSigning(false)
    }
  }, [])

  if (busy) {
    return (
      <div style={{ minHeight: '100vh', background: colors.offWhite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
          <p style={{ ...typeScale.body, color: colors.muted }}>Seeding demo motion…</p>
        </div>
      </div>
    )
  }

  if (!motion) {
    return (
      <div style={{ minHeight: '100vh', background: colors.offWhite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
          <p style={{ ...typeScale.body, color: colors.danger }}>Failed to seed motion. {error}</p>
        </div>
      </div>
    )
  }

  const statusChip = (status: string) => {
    const map: Record<string, { bg: string; fg: string; label: string }> = {
      collecting: { bg: colors.accentLight, fg: colors.brand, label: 'Collecting Signatures' },
      ready: { bg: '#E8F0EB', fg: colors.success, label: 'Ready to File' },
      filed: { bg: '#E8F0EB', fg: colors.success, label: 'Filed' },
    }
    const s = map[status] || map.collecting
    return <span style={{ ...chipStyle, background: s.bg, color: s.fg }}>{s.label}</span>
  }

  return (
    <div style={{ minHeight: '100vh', background: colors.offWhite }}>
      <nav style={{ background: colors.surface, borderBottom: `1px solid ${colors.border}`, padding: `0 ${spacing.lg}`, position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '56px' }}>
          <Link href="/home" style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, textDecoration: 'none' }}>
            <svg width="28" height="28" viewBox="0 0 48 48" fill="none"><rect width="48" height="48" rx="12" fill="#1B4332"/><path d="M24 12L14 34H34L24 12Z" fill="#D4A373" opacity="0.9"/><circle cx="24" cy="28" r="4" fill="#FAEDCD"/></svg>
            <span style={{ fontWeight: 700, fontSize: '18px', color: colors.brand }}>Exonerate</span>
          </Link>
          <div style={{ display: 'flex', gap: spacing.lg }}>
            <Link href="/home" style={{ fontSize: '14px', color: colors.muted, textDecoration: 'none', fontWeight: 500 }}>Dashboard</Link>
            <Link href="/motions" style={{ fontSize: '14px', color: colors.brand, textDecoration: 'none', fontWeight: 500, borderBottom: `2px solid ${colors.brand}`, padding: '4px 0' }}>Motions</Link>
            <Link href="/evidence" style={{ fontSize: '14px', color: colors.muted, textDecoration: 'none', fontWeight: 500 }}>Evidence</Link>
          </div>
          <button onClick={() => logout()} style={{ ...buttonSecondary, padding: '6px 16px', fontSize: '13px' }}>Sign Out</button>
        </div>
      </nav>

      <main style={{ maxWidth: '720px', margin: '0 auto', padding: spacing.xl }}>
        <Link href="/motions" style={{ fontSize: '13px', color: colors.brand, textDecoration: 'none', fontWeight: 500 }}>← Back to Motions</Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: spacing.md, marginBottom: spacing.lg }}>
          <div>
            <h1 style={{ ...typeScale.h1, margin: 0, color: colors.brand }}>{motion.caseName}</h1>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '4px 0 0' }}>Exoneree: {motion.exoneree} · Created {motion.createdAt}</p>
          </div>
          {statusChip(motion.status)}
        </div>

        <div style={{ ...cardStyle, marginBottom: spacing.lg }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
            <span style={{ ...typeScale.body, fontWeight: 600, color: colors.nearBlack }}>Signature Progress</span>
            <span style={{ ...typeScale.body, fontWeight: 700, color: motion.status === 'filed' ? colors.success : colors.accent }}>
              {motion.signersCurrent} / {motion.signersNeeded}
            </span>
          </div>
          <div style={{ height: '10px', background: colors.border, borderRadius: '5px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.min((motion.signersCurrent / motion.signersNeeded) * 100, 100)}%`, background: motion.status === 'filed' ? colors.success : colors.accent, borderRadius: '5px', transition: 'width 0.4s ease' }} />
          </div>
          <p style={{ ...typeScale.small, color: colors.muted, margin: '8px 0 0' }}>
            {motion.status === 'filed'
              ? 'Quorum reached — motion auto-filed. No gatekeeper could stop it.'
              : `${motion.signersNeeded - motion.signersCurrent} more advocate signature(s) needed to auto-file this motion.`}
          </p>
        </div>

        {decrypted && (
          <div style={{ ...cardStyle, marginBottom: spacing.lg }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><rect x="3" y="7" width="12" height="9" rx="2" stroke={colors.success} strokeWidth="1.5"/><path d="M6 7V4.5C6 2.84 7.34 1.5 9 1.5C10.66 1.5 12 2.84 12 4.5" stroke={colors.success} strokeWidth="1.5" strokeLinecap="round"/></svg>
              <span style={{ ...typeScale.small, fontWeight: 600, color: colors.success }}>Decrypted — Only you can see this</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: spacing.md }}>
              <div><span style={labelStyle}>Jurisdiction</span><p style={{ ...typeScale.body, margin: 0, color: colors.nearBlack }}>{decrypted.jurisdiction}</p></div>
              <div><span style={labelStyle}>Motion Type</span><p style={{ ...typeScale.body, margin: 0, color: colors.nearBlack }}>{decrypted.motionType}</p></div>
            </div>
            <div style={{ marginTop: spacing.md }}><span style={labelStyle}>Description of Grounds</span><p style={{ ...typeScale.body, margin: '4px 0 0', color: colors.nearBlack }}>{decrypted.description}</p></div>
          </div>
        )}

        {motion.status !== 'filed' && (
          <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" style={{ marginBottom: spacing.md }}><circle cx="20" cy="20" r="18" stroke={colors.accent} strokeWidth="2"/><path d="M13 20L18 25L27 15" stroke={colors.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <h2 style={{ ...typeScale.h2, margin: 0, color: colors.nearBlack }}>Add Your Signature</h2>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '8px 0 16px' }}>Your cryptographic signature brings this exoneration motion one step closer to auto-filing.</p>
            <button type="submit" onClick={onSign} disabled={signing} style={{ ...buttonPrimary, fontSize: '16px', padding: '14px 40px' }}>{signing ? 'Signing…' : 'Sign This Motion'}</button>
            {signStatus && <div style={{ marginTop: spacing.md, padding: spacing.md, background: colors.accentLight, borderRadius: '6px' }}><p style={{ ...typeScale.body, color: colors.brand, margin: 0, fontWeight: 500 }}>{signStatus}</p></div>}
            {error && <p style={{ marginTop: spacing.md, color: colors.danger, fontSize: '14px' }}>{error}</p>}
          </div>
        )}

        {motion.status === 'filed' && (
          <div style={{ ...cardStyle, textAlign: 'center', padding: spacing.xl, borderLeft: `3px solid ${colors.success}` }}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" style={{ marginBottom: spacing.md }}><circle cx="24" cy="24" r="22" fill={colors.success} opacity="0.1"/><path d="M14 24L21 31L34 17" stroke={colors.success} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
            <h2 style={{ ...typeScale.h2, margin: 0, color: colors.success }}>Motion Filed</h2>
            <p style={{ ...typeScale.body, color: colors.muted, margin: '8px 0 0' }}>The cryptographic quorum has been met. This exoneration motion has been auto-filed — no human gatekeeper could delay it.</p>
          </div>
        )}
      </main>
    </div>
  )
}