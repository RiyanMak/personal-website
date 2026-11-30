import { Geist_Mono } from 'next/font/google'

const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

// Marks a page as terminal-styled, so globals.css gives it the salmon, single-screen body it always had.
export default function TerminalPage({ children }: { children: React.ReactNode }) {
  return <div className={`terminal-page ${geistMono.variable}`}>{children}</div>
}
