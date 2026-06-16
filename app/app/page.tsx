'use client'

import { useCallback } from 'react'
import { useTideCloak } from '@tidecloak/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function LoginPage() {
  const { login, authenticated, isInitializing } = useTideCloak()
  const router = useRouter()

  const onLogin = useCallback(() => {
    login()
  }, [login])

  useEffect(() => {
    if (authenticated) {
      router.push('/home')
    }
  }, [authenticated])

  if (isInitializing) {
    return (
      <div style={styles.container}>
        <div style={{ textAlign: 'center' }}>
          <div style={styles.brandMark}>
            <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
              <rect width="48" height="48" rx="12" fill="#1B4332"/>
              <path d="M24 12L14 34H34L24 12Z" fill="#D4A373" opacity="0.9"/>
              <circle cx="24" cy="28" r="4" fill="#FAEDCD"/>
            </svg>
          </div>
          <p style={{ fontSize: '15px', color: '#6B6B6A' }}>Initializing secure connection…</p>
        </div>
      </div>
    )
  }

  return (
    <div style={styles.container}>
      <div style={styles.heroWrapper}>
        {/* Brand mark */}
        <div style={styles.brandMark}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect width="48" height="48" rx="12" fill="#1B4332"/>
            <path d="M24 12L14 34H34L24 12Z" fill="#D4A373" opacity="0.9"/>
            <circle cx="24" cy="28" r="4" fill="#FAEDCD"/>
            <path d="M22 28L24 30L28 26" stroke="#1B4332" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        <h1 style={styles.headline}>Exonerate</h1>
        <p style={styles.tagline}>
          Motions that file themselves when justice demands it.
        </p>
        <p style={styles.subtitle}>
          A cryptographic quorum of advocates unlocks the evidence.
          No gatekeeper. No delay. No key in anyone&apos;s pocket.
        </p>

        {/* Visual: quorum unlock illustration */}
        <div style={styles.illustration}>
          <div style={styles.quorumRow}>
            {['Advocate', 'Counsel', 'Exoneree'].map((role, i) => (
              <div key={role} style={{...styles.quorumSlot, opacity: 0.4 + i * 0.2}}>
                <div style={styles.quorumDot} />
                <span style={styles.quorumLabel}>{role}</span>
              </div>
            ))}
          </div>
          <div style={styles.arrowDown}>
            <svg width="24" height="32" viewBox="0 0 24 32">
              <line x1="12" y1="0" x2="12" y2="28" stroke="#D4A373" strokeWidth="2"/>
              <polyline points="4,20 12,30 20,20" fill="none" stroke="#D4A373" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div style={styles.unlockedBadge}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <rect x="4" y="8" width="12" height="10" rx="2" fill="#D4A373"/>
              <path d="M7 8V5C7 3.34 8.34 2 10 2C11.66 2 13 3.34 13 5" stroke="#D4A373" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="10" cy="13" r="1.5" fill="#1B4332"/>
            </svg>
            <span style={styles.unlockedText}>Motion Unsealed</span>
          </div>
        </div>

        <button onClick={onLogin} style={styles.loginButton}>
          Continue with Tide
        </button>

        <p style={styles.footerNote}>
          Your identity is your signing key. Only you will ever see your evidence.
        </p>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(160deg, #FAEDCD 0%, #FAFAF9 40%, #E8F0EB 100%)',
    padding: '24px',
  },
  heroWrapper: {
    textAlign: 'center' as const,
    maxWidth: '480px',
    width: '100%',
  },
  brandMark: {
    marginBottom: '24px',
    display: 'flex',
    justifyContent: 'center',
  },
  headline: {
    margin: 0,
    fontSize: '32px',
    fontWeight: 700,
    color: '#1B4332',
    letterSpacing: '-0.5px',
  },
  tagline: {
    margin: '8px 0 0',
    fontSize: '15px',
    lineHeight: 1.55,
    color: '#1B1B1A',
    fontWeight: 500,
  },
  subtitle: {
    margin: '16px 0 0',
    fontSize: '15px',
    lineHeight: 1.55,
    color: '#6B6B6A',
    maxWidth: '380px',
    marginLeft: 'auto',
    marginRight: 'auto',
  },
  illustration: {
    margin: '32px 0 24px',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: '8px',
  },
  quorumRow: {
    display: 'flex',
    gap: '16px',
    justifyContent: 'center',
  },
  quorumSlot: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: '6px',
    transition: 'opacity 0.3s',
  },
  quorumDot: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: '#1B4332',
    border: '3px solid #D4A373',
  },
  quorumLabel: {
    fontSize: '11px',
    color: '#6B6B6A',
    fontWeight: 500,
  },
  arrowDown: {
    display: 'flex',
    justifyContent: 'center',
  },
  unlockedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#F0F5F2',
    border: '1px solid #D4A373',
    borderRadius: '24px',
    padding: '8px 20px',
  },
  unlockedText: {
    fontSize: '13px',
    fontWeight: 600,
    color: '#1B4332',
  },
  loginButton: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '14px 40px',
    fontSize: '16px',
    fontWeight: 600,
    borderRadius: '12px',
    border: 'none',
    background: '#1B4332',
    color: '#FAEDCD',
    cursor: 'pointer',
    boxShadow: '0 2px 8px rgba(27, 67, 50, 0.25)',
    transition: 'background 0.2s, transform 0.1s',
  },
  footerNote: {
    margin: '24px 0 0',
    fontSize: '13px',
    color: '#9B9B9A',
    lineHeight: 1.55,
  },
}
