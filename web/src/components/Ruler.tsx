import { useId, useMemo } from 'react'
import { MAX_GUESSES, RULER } from '../config'
import { formatTick } from '../game/number'
import { type RulerInput, generateTicks, positionOf, rulerModel, rulerReadout } from '../game/ruler'
import type { UnitCode } from '../game/units'
import { useElementWidth } from '../hooks/useElementWidth'
import { useReducedMotion } from '../hooks/useMediaQuery'
import { useTweenedDomain } from '../hooks/useTweenedDomain'
import { useI18n } from '../i18n/context'

// Vertical layout of the 76px-high drawing.
const HEIGHT = 76
const FLAG_Y = 2
const FLAG = 9
const TAPE_TOP = 20
const TAPE_BOTTOM = 40
const LABEL_Y = 55
const EDGE_GAP = 14

const crisp = (x: number) => Math.round(x) + 0.5

// Tape outline; an open bound ends in a torn zigzag instead of a straight edge.
function tapePath(x0: number, x1: number, openLeft: boolean, openRight: boolean): string {
  const teeth = 8
  const step = (TAPE_BOTTOM - TAPE_TOP) / teeth
  let d = `M${x0},${TAPE_TOP} L${x1},${TAPE_TOP}`
  for (let i = 1; i <= teeth; i++) d += ` L${openRight && i % 2 ? x1 - 3 : x1},${TAPE_TOP + i * step}`
  d += ` L${x0},${TAPE_BOTTOM}`
  for (let i = 1; i <= teeth; i++) d += ` L${openLeft && i % 2 ? x0 + 3 : x0},${TAPE_BOTTOM - i * step}`
  return `${d} Z`
}

interface RulerProps {
  input: RulerInput
  unit: UnitCode
  showFeasible?: boolean
}

export function Ruler({ input, unit, showFeasible = RULER.showFeasible }: RulerProps) {
  const { locale, t } = useI18n()
  const model = useMemo(() => rulerModel(input), [input])
  const reduced = useReducedMotion()
  const domain = useTweenedDomain(model.domain, RULER.tweenMs, reduced)
  const [ref, width] = useElementWidth<HTMLElement>()
  const uid = useId().replace(/[^\w-]/g, '')
  const hatchId = `hatch-${uid}`
  const clipId = `tape-${uid}`

  const done = input.phase === 'done'
  const showTape = done || showFeasible
  const readout = showTape ? t.readout(rulerReadout(model), unit) : ''
  const tick = (v: number) => formatTick(v, locale)

  const spoken =
    input.phase === 'done'
      ? `${readout}.`
      : [...input.results.map((r, i) => t.spokenGuess(r, i, unit, MAX_GUESSES)), t.spokenRange(model.tape, unit)].join(' ')

  let drawing = null
  if (width > 0 && !domain) {
    // Before the first guess: a blank length of tape, deliberately unlabelled so
    // it does not anchor the first guess.
    const ticks = Array.from({ length: Math.floor(width / 8) + 1 }, (_, i) => i * 8)
    drawing = (
      <>
        <rect className="r-tape" x={0} y={TAPE_TOP} width={width} height={TAPE_BOTTOM - TAPE_TOP} />
        <g className="r-tick r-tick--on">
          {ticks.map((x, i) => (
            <line key={x} x1={crisp(x)} x2={crisp(x)} y1={TAPE_TOP} y2={TAPE_TOP + (i % 5 === 0 ? 10 : 4)} />
          ))}
        </g>
        <line className="r-base" x1={0} x2={width} y1={TAPE_BOTTOM + 0.5} y2={TAPE_BOTTOM + 0.5} />
        <text className="r-hint" x={0} y={LABEL_Y}>
          {t.rulerHint}
        </text>
      </>
    )
  } else if (width > 0 && domain) {
    const W = width
    const x = (v: number) => positionOf(v, domain, W)
    const vmin = 10 ** domain.x0
    const vmax = 10 ** domain.x1
    const { labels, mids, minors } = generateTicks(domain, W, tick)
    const labelSet = new Set(labels)
    const midSet = new Set(mids)

    const { lo, hi } = model.tape
    const tapeX0 = lo > vmin ? x(lo) : 0
    const tapeX1 = Number.isFinite(hi) && hi < vmax ? x(hi) : W
    const path = tapePath(tapeX0, tapeX1, lo === 0, !Number.isFinite(hi))

    const tickLines = (className: string) => (
      <g className={className}>
        {minors.map((v) => {
          const X = crisp(x(v))
          const len = labelSet.has(v) ? 10 : midSet.has(v) ? 7 : 4
          return <line key={v} x1={X} x2={X} y1={TAPE_TOP} y2={TAPE_TOP + len} />
        })}
      </g>
    )

    const answerX = model.answer !== null ? x(model.answer) : null
    const visibleLabels = labels.filter((v) => {
      const X = x(v)
      return X >= EDGE_GAP && X <= W - EDGE_GAP && (answerX === null || Math.abs(X - answerX) > 4)
    })

    const flags = input.results.map((r, i) => ({ i, X: x(r.value), band: r.feedback.band }))
    const inside = flags.filter((f) => f.X >= 0 && f.X <= W)
    const leftOut = flags.filter((f) => f.X < 0).map((f) => f.i + 1)
    const rightOut = flags.filter((f) => f.X > W).map((f) => f.i + 1)
    // Hide an older flag's number when a later flag sits on top of it.
    const numbered = inside.filter((f) => !inside.some((g) => g.i > f.i && Math.abs(g.X - f.X) < 16))

    drawing = (
      <>
        <defs>
          <pattern id={hatchId} width={5} height={5} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line className="r-hatch-line" x1={0} y1={0} x2={0} y2={5} />
          </pattern>
          <clipPath id={clipId}>
            <path d={path} />
          </clipPath>
        </defs>

        {showTape && !done && (
          <g className="r-ruled-out" fill={`url(#${hatchId})`}>
            {tapeX0 > 0 && <rect x={0} y={TAPE_TOP} width={tapeX0} height={TAPE_BOTTOM - TAPE_TOP} />}
            {tapeX1 < W && <rect x={tapeX1} y={TAPE_TOP} width={W - tapeX1} height={TAPE_BOTTOM - TAPE_TOP} />}
          </g>
        )}
        {showTape && <path className="r-tape" d={path} />}

        {tickLines('r-tick')}
        {showTape && <g clipPath={`url(#${clipId})`}>{tickLines('r-tick r-tick--on')}</g>}
        <line className="r-base" x1={0} x2={W} y1={TAPE_BOTTOM + 0.5} y2={TAPE_BOTTOM + 0.5} />

        {inside.map((f) => (
          <line key={f.i} className="r-guess" x1={crisp(f.X)} x2={crisp(f.X)} y1={FLAG_Y + FLAG} y2={TAPE_BOTTOM + 4} />
        ))}
        {answerX !== null && (
          <line className="r-answer" x1={answerX} x2={answerX} y1={FLAG_Y - 2} y2={TAPE_BOTTOM + 5} />
        )}
        {inside.map((f) => (
          <rect key={f.i} className="r-flag" data-band={f.band} x={crisp(f.X) - 4.5} y={FLAG_Y + 0.5} width={FLAG} height={FLAG} />
        ))}
        {numbered.map((f) => {
          // Keep the number clear of the answer line when it sits just to the right.
          const flipLeft = answerX !== null && answerX > f.X && answerX - f.X < 16
          return (
            <text
              key={f.i}
              className="r-flag-num"
              x={flipLeft ? f.X - 8 : f.X + 8}
              y={FLAG_Y + 8.5}
              textAnchor={flipLeft ? 'end' : 'start'}
            >
              {f.i + 1}
            </text>
          )
        })}
        {leftOut.length > 0 && (
          <text className="r-edge" x={0} y={FLAG_Y + 8.5}>
            ‹{leftOut.join('·')}
          </text>
        )}
        {rightOut.length > 0 && (
          <text className="r-edge" x={W} y={FLAG_Y + 8.5} textAnchor="end">
            {rightOut.join('·')}›
          </text>
        )}

        {visibleLabels.map((v) => (
          <text key={v} className="r-label" x={x(v)} y={LABEL_Y} textAnchor="middle">
            {tick(v)}
          </text>
        ))}
      </>
    )
  }

  return (
    <section aria-label={t.scale}>
      <div className="section-head">
        <span className="label">{t.scale}</span>
        <span className="section-head__rule" />
        <span className="section-head__value">{readout}</span>
      </div>
      <figure className="ruler" ref={ref}>
        <svg width={width || undefined} height={HEIGHT} viewBox={width ? `0 0 ${width} ${HEIGHT}` : undefined} aria-hidden="true">
          {drawing}
        </svg>
        <figcaption className="sr-only">{spoken}</figcaption>
      </figure>
    </section>
  )
}
