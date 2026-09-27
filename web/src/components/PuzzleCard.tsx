import type { CSSProperties } from 'react'
import { issueNumber } from '../game/copy'
import type { Puzzle } from '../game/types'
import { UNITS } from '../game/units'
import { ExternalLink } from './ExternalLink'

interface PuzzleCardProps {
  puzzle: Puzzle
  n: number
  // Before the end, the Commons file page stays unlinked: file names often spoil the answer.
  revealed: boolean
}

export function PuzzleCard({ puzzle, n, revealed }: PuzzleCardProps) {
  const { image } = puzzle
  // Set through the CSSOM by React, so the strict CSP (no inline styles) allows it.
  const frame = { '--ar': image.width / image.height } as CSSProperties
  const unitName = UNITS[puzzle.unit].name

  return (
    <>
      <figure className="figure">
        <div className="crop" style={frame}>
          <div className="photo">
            <img
              src={image.src}
              width={image.width}
              height={image.height}
              alt={image.alt}
              decoding="async"
              fetchPriority="high"
            />
          </div>
        </div>
        <figcaption className="caption">
          <span className="caption__fig">FIG. {issueNumber(n)}</span>
          <span aria-hidden="true">—</span>
          <span>
            Photo: {revealed && image.authorUrl ? <ExternalLink href={image.authorUrl}>{image.author}</ExternalLink> : image.author}
          </span>
          <span aria-hidden="true">·</span>
          <span>{image.licenseUrl ? <ExternalLink href={image.licenseUrl}>{image.license}</ExternalLink> : image.license}</span>
          <span aria-hidden="true">·</span>
          <span>{revealed ? <ExternalLink href={image.sourceUrl}>Wikimedia Commons</ExternalLink> : 'Wikimedia Commons'}</span>
        </figcaption>
      </figure>
      <h1 className="question">{puzzle.question}</h1>
      {unitName && <span className="label question-unit">Answer in {unitName}</span>}
    </>
  )
}
