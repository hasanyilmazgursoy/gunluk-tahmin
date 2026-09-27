import { formatNumber } from '../game/number'
import { UNITS, type UnitCode } from '../game/units'

// The answer set like a dimension on a drawing: |⟋──── 227 m ────⟋|
export function DimensionLine({ value, unit }: { value: number; unit: UnitCode }) {
  const symbol = UNITS[unit].symbol
  return (
    <div className="dimension">
      <span className="dimension__line dimension__line--start" aria-hidden="true" />
      <span className="dimension__value">
        {formatNumber(value)}
        {symbol && <span className="dimension__unit">{symbol}</span>}
      </span>
      <span className="dimension__line dimension__line--end" aria-hidden="true" />
    </div>
  )
}
