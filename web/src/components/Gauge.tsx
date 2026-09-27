import type { Band } from '../game/types'

const LEVEL: Record<Band, number> = { hit: 4, near: 3, close: 2, far: 1 }

// 1–4 rising bars: closeness as shape, readable without colour.
export function Gauge({ band }: { band: Band }) {
  return (
    <span className="gauge" data-band={band} data-level={LEVEL[band]} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}
