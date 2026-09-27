// Geometry for the logarithmic ruler: which range to show, where ticks go and
// what the readout says. Pure functions; rendering lives in components/Ruler.

import { RULER } from '../config'
import { feasibleInterval, type Interval } from './feedback'
import { formatNumber, formatWithUnit } from './number'
import type { GuessResult } from './types'
import type { UnitCode } from './units'

// While playing, the ruler never sees the answer: the type has no field for it.
export type RulerInput =
  | { phase: 'playing'; results: readonly GuessResult[]; tolerance: number }
  | { phase: 'done'; results: readonly GuessResult[]; tolerance: number; answer: number }

// Visible range in log10 space.
export interface Domain {
  x0: number
  x1: number
}

export interface RulerModel {
  domain: Domain | null // null before the first guess
  tape: Interval // feasible range while playing, winning window when done
  answer: number | null
}

type RulerConfig = typeof RULER

export function rulerModel(input: RulerInput, cfg: RulerConfig = RULER): RulerModel {
  const last = input.results[input.results.length - 1]?.value ?? null
  if (input.phase === 'done') {
    const a = input.answer
    const tape = { lo: a * (1 - input.tolerance), hi: a * (1 + input.tolerance) }
    return { domain: domainFor(tape, last, cfg), tape, answer: a }
  }
  const tape = feasibleInterval(input.results, input.tolerance)
  return { domain: last === null ? null : domainFor(tape, last, cfg), tape, answer: null }
}

export function domainFor(core: Interval, lastGuess: number | null, cfg: RulerConfig = RULER): Domain | null {
  const open = cfg.openSpanDecades
  let x0: number
  let x1: number
  const hasLo = core.lo > 0
  const hasHi = Number.isFinite(core.hi)
  if (hasLo && hasHi) {
    x0 = Math.log10(core.lo)
    x1 = Math.log10(core.hi)
  } else if (hasLo) {
    x0 = Math.log10(core.lo)
    x1 = x0 + open
  } else if (hasHi) {
    x1 = Math.log10(core.hi)
    x0 = x1 - open
  } else if (lastGuess !== null) {
    const g = Math.log10(lastGuess)
    x0 = g - open / 2
    x1 = g + open / 2
  } else {
    return null
  }

  const span = x1 - x0
  if (span < cfg.minSpanDecades) {
    const mid = (x0 + x1) / 2
    x0 = mid - cfg.minSpanDecades / 2
    x1 = mid + cfg.minSpanDecades / 2
  }

  if (lastGuess !== null) {
    const g = Math.log10(lastGuess)
    x0 = Math.min(x0, g - 0.02)
    x1 = Math.max(x1, g + 0.02)
  }

  const pad = Math.max(cfg.padRatio * (x1 - x0), cfg.minPadDecades)
  return { x0: x0 - pad, x1: x1 + pad }
}

export function positionOf(value: number, domain: Domain, width: number): number {
  return ((Math.log10(value) - domain.x0) / (domain.x1 - domain.x0)) * width
}

const clean = (v: number) => Number(v.toPrecision(12))

// Candidate tick sets, roughly coarse to fine: decades, 1-2-5, 1..9, then linear steps.
function candidateSets(vmin: number, vmax: number): number[][] {
  const sets: number[][] = []
  const kMin = Math.floor(Math.log10(vmin))
  const kMax = Math.ceil(Math.log10(vmax))
  for (const mults of [[1], [1, 2, 5], [1, 2, 3, 4, 5, 6, 7, 8, 9]]) {
    const vals: number[] = []
    for (let k = kMin; k <= kMax; k++) {
      for (const d of mults) {
        const v = clean(d * 10 ** k)
        if (v >= vmin && v <= vmax) vals.push(v)
      }
    }
    sets.push(vals)
  }
  const eTop = Math.floor(Math.log10(vmax))
  for (let e = eTop; e >= eTop - 9; e--) {
    for (const s of [5, 2, 1]) {
      const step = clean(s * 10 ** e)
      const first = Math.ceil(vmin / step)
      const last = Math.floor(vmax / step)
      if (last - first + 1 > 400) return sets
      const vals: number[] = []
      for (let i = first; i <= last; i++) vals.push(clean(i * step))
      sets.push(vals)
    }
  }
  return sets
}

function minGapPx(vals: readonly number[], domain: Domain, width: number): number {
  if (vals.length < 2) return Infinity
  let gap = Infinity
  for (let i = 1; i < vals.length; i++) {
    gap = Math.min(gap, positionOf(vals[i], domain, width) - positionOf(vals[i - 1], domain, width))
  }
  return gap
}

const isSuperset = (sup: readonly number[], sub: readonly number[]) => {
  const s = new Set(sup)
  return sub.every((v) => s.has(v))
}

export interface Ticks {
  labels: number[]
  mids: number[]
  minors: number[]
}

// Finest set (most values) that keeps the given pixel gap, optionally containing `within`.
function pick(
  sets: number[][],
  domain: Domain,
  width: number,
  minPx: number,
  minCount: number,
  within: readonly number[],
): number[] | null {
  let best: number[] | null = null
  for (const vals of sets) {
    if (vals.length < minCount) continue
    if (minGapPx(vals, domain, width) < minPx) continue
    if (!isSuperset(vals, within)) continue
    if (!best || vals.length >= best.length) best = vals
  }
  return best
}

export function generateTicks(domain: Domain, width: number, cfg: RulerConfig = RULER): Ticks {
  const sets = candidateSets(10 ** domain.x0, 10 ** domain.x1)
  const labels = pick(sets, domain, width, cfg.labelMinPx, 2, []) ?? []
  const mids = pick(sets, domain, width, cfg.midMinPx, 1, labels) ?? labels
  const minors = pick(sets, domain, width, cfg.minorMinPx, 1, mids) ?? mids
  return { labels, mids, minors }
}

function roundSig(v: number, digits: number, mode: 'floor' | 'ceil'): number {
  const p = 10 ** (Math.floor(Math.log10(v)) - digits + 1)
  const q = mode === 'floor' ? Math.floor((v / p) * (1 + 1e-12)) : Math.ceil((v / p) * (1 - 1e-12))
  return clean(q * p)
}

// Rounded outward so the printed range always contains the real one.
export function rangeReadout(range: Interval, unit: UnitCode): string {
  const hasLo = range.lo > 0
  const hasHi = Number.isFinite(range.hi)
  if (!hasLo && !hasHi) return 'any value'
  if (!hasHi) return `over ${formatWithUnit(roundSig(range.lo, 2, 'floor'), unit)}`
  if (!hasLo) return `under ${formatWithUnit(roundSig(range.hi, 2, 'ceil'), unit)}`
  const digits = range.hi / range.lo < 1.3 ? 3 : 2
  const lo = roundSig(range.lo, digits, 'floor')
  const hi = roundSig(range.hi, digits, 'ceil')
  return `${formatNumber(lo)}–${formatWithUnit(hi, unit)}`
}

export function rulerReadout(model: RulerModel, unit: UnitCode): string {
  if (model.answer !== null) return `answer ${formatWithUnit(model.answer, unit)}`
  return rangeReadout(model.tape, unit)
}
