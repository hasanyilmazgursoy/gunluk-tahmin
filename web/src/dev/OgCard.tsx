// Development-only 1200×630 link-preview card (?og). Screenshot it to
// public/og.png. No puzzle photo on purpose: no spoilers, no licence questions.

import { GAME_NAME } from '../config'

const W = 1200
const H = 630
const TAPE_Y = 470

export default function OgCard() {
  const ticks = Array.from({ length: W / 12 + 1 }, (_, i) => i * 12)
  return (
    <div
      style={{
        position: 'relative',
        width: W,
        height: H,
        overflow: 'hidden',
        background: '#f5f2e9',
        color: '#1b1a17',
        fontFamily: 'var(--font-sans)',
      }}
    >
      <div style={{ position: 'absolute', left: 72, top: 64, display: 'flex', alignItems: 'center', gap: 20 }}>
        <span style={{ font: '600 30px/1 var(--font-sans)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
          {GAME_NAME}
        </span>
        <span style={{ font: '500 26px/1 var(--font-mono)', background: '#ffcc1a', padding: '6px 10px 4px' }}>
          N{'º'} 001
        </span>
      </div>
      <p
        style={{
          position: 'absolute',
          left: 72,
          top: 150,
          margin: 0,
          font: '600 76px/1.08 var(--font-sans)',
          letterSpacing: '-0.02em',
        }}
      >
        One photo.
        <br />
        One number.
        <br />
        Five guesses.
      </p>
      <p
        style={{
          position: 'absolute',
          right: 72,
          top: 72,
          margin: 0,
          font: '400 22px/1 var(--font-mono)',
          color: '#56524a',
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        }}
      >
        A new puzzle every day
      </p>
      <svg width={W} height={H - TAPE_Y} style={{ position: 'absolute', left: 0, top: TAPE_Y }} aria-hidden="true">
        <defs>
          <pattern id="og-hatch" width={9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={9} stroke="#857e6e" strokeWidth={1.5} />
          </pattern>
        </defs>
        <rect x={0} y={40} width={W} height={56} fill="url(#og-hatch)" opacity={0.55} />
        <rect x={540} y={40} width={330} height={56} fill="#ffcc1a" />
        {ticks.map((x, i) => (
          <line
            key={x}
            x1={x + 0.5}
            x2={x + 0.5}
            y1={40}
            y2={40 + (i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11)}
            stroke={x >= 540 && x <= 870 ? '#1b1a17' : '#6a655a'}
            strokeWidth={1.5}
          />
        ))}
        <line x1={0} x2={W} y1={97} y2={97} stroke="#857e6e" strokeWidth={2} />
        <line x1={480.5} x2={480.5} y1={14} y2={108} stroke="#1b1a17" strokeWidth={2} />
        <rect x={470} y={4} width={21} height={21} fill="#c4561a" stroke="#1b1a17" strokeWidth={2} />
        <line x1={930.5} x2={930.5} y1={14} y2={108} stroke="#1b1a17" strokeWidth={2} />
        <rect x={920} y={4} width={21} height={21} fill="#dda400" stroke="#1b1a17" strokeWidth={2} />
      </svg>
    </div>
  )
}
