// Design system for Exonerate
// Brand: #1B4332 (dark green), accent: #D4A373 (gold), near-black: #1B1B1A, off-white: #FAFAF9, muted: #6B6B6A

export const colors = {
  brand: '#1B4332',
  brandLight: '#2D6A4F',
  accent: '#D4A373',
  accentLight: '#FAEDCD',
  nearBlack: '#1B1B1A',
  offWhite: '#FAFAF9',
  muted: '#6B6B6A',
  mutedLight: '#9B9B9A',
  surface: '#FFFFFF',
  border: '#E8E8E6',
  danger: '#C1292E',
  success: '#2D6A4F',
  warning: '#D4A373',
}

export const typeScale = {
  h1: { fontSize: '32px', fontWeight: 700, letterSpacing: '-0.5px' },
  h2: { fontSize: '24px', fontWeight: 600, letterSpacing: '-0.3px' },
  body: { fontSize: '15px', lineHeight: 1.55 },
  small: { fontSize: '13px', lineHeight: 1.5 },
  caption: { fontSize: '11px', lineHeight: 1.4 },
}

export const spacing = { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '40px' }
export const radius = { sm: '6px', md: '12px', lg: '24px' }
export const shadow = '0 2px 8px rgba(27, 67, 50, 0.08)'

export const buttonPrimary: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: spacing.sm,
  padding: '12px 28px',
  fontSize: '15px',
  fontWeight: 600,
  borderRadius: radius.md,
  border: 'none',
  background: colors.brand,
  color: colors.accentLight,
  cursor: 'pointer',
  boxShadow: shadow,
  transition: 'background 0.2s, transform 0.1s',
}

export const buttonSecondary: React.CSSProperties = {
  ...buttonPrimary,
  background: 'transparent',
  color: colors.brand,
  border: `1.5px solid ${colors.border}`,
  boxShadow: 'none',
}

export const cardStyle: React.CSSProperties = {
  background: colors.surface,
  borderRadius: radius.md,
  boxShadow: shadow,
  padding: spacing.lg,
  border: `1px solid ${colors.border}`,
}

export const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px',
  fontSize: '15px',
  borderRadius: radius.sm,
  border: `1.5px solid ${colors.border}`,
  background: colors.offWhite,
  color: colors.nearBlack,
  boxSizing: 'border-box',
  fontFamily: 'inherit',
  outline: 'none',
}

export const labelStyle: React.CSSProperties = {
  fontSize: '13px',
  fontWeight: 600,
  color: colors.muted,
  marginBottom: '4px',
  display: 'block',
}

export const chipStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '4px 12px',
  fontSize: '12px',
  fontWeight: 500,
  borderRadius: radius.lg,
  background: colors.accentLight,
  color: colors.brand,
}