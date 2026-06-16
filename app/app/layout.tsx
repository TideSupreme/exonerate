import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import {
  TideCloakProvider
} from '@tidecloak/nextjs'
import tcConfig from '../tidecloak.json'


export const metadata: Metadata = {
  title: 'Exonerate — Justice, unlocked by quorum',
  description: 'Exoneration motions that file themselves when a cryptographic threshold of advocates signs off. Powered by TideCloak.',
}

interface RootLayoutProps {
  children: ReactNode
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <head>
        <style>{`
          button:hover { filter: brightness(0.92); }
          button:active { transform: scale(0.98); }
          a:hover { opacity: 0.85; }
          input:focus, textarea:focus { border-color: #1B4332 !important; box-shadow: 0 0 0 3px rgba(27,67,50,0.1) !important; }
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        `}</style>
      </head>
      <body style={{ margin: 0, fontFamily: "'Inter', system-ui, -apple-system, sans-serif", background: '#FAFAF9', color: '#1B1B1A' }}>
        <TideCloakProvider config={tcConfig}>
          {children}
        </TideCloakProvider>
      </body>
    </html>
  )
}
