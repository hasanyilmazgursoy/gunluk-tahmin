import type { CSSProperties } from 'react'
import { issueNumber } from '../game/copy'
import { localizedText } from '../game/puzzles'
import type { Puzzle } from '../game/types'
import { useI18n } from '../i18n/context'
import { ExternalLink } from './ExternalLink'

interface PuzzleCardProps {
  puzzle: Puzzle
  n: number
  // Before the end, the Commons file page stays unlinked: file names often spoil the answer.
  revealed: boolean
}

export function PuzzleCard({ puzzle, n, revealed }: PuzzleCardProps) {
  const { locale, t } = useI18n()
  const { image } = puzzle
  const text = localizedText(puzzle, locale)
  // Set through the CSSOM by React, so the strict CSP (no inline styles) allows it.
  const frame = { '--ar': image.width / image.height } as CSSProperties
  const answerIn = t.answerIn(puzzle.unit)

  return (
    <>
      <figure className="figure">
        <div className="crop" style={frame}>
          <div className="photo">
            <img
              src={image.src}
              width={image.width}
              height={image.height}
              alt={text.alt}
              decoding="async"
              fetchPriority="high"
            />
          </div>
        </div>
        <figcaption className="caption">
          <span className="caption__fig">
            {t.figure} {issueNumber(n)}
          </span>
          <span aria-hidden="true">—</span>
          <span>
            {t.photo}: {revealed && image.authorUrl ? <ExternalLink href={image.authorUrl}>{image.author}</ExternalLink> : image.author}
          </span>
          <span aria-hidden="true">·</span>
          <span>{image.licenseUrl ? <ExternalLink href={image.licenseUrl}>{image.license}</ExternalLink> : image.license}</span>
          <span aria-hidden="true">·</span>
          <span>{revealed ? <ExternalLink href={image.sourceUrl}>Wikimedia Commons</ExternalLink> : 'Wikimedia Commons'}</span>
        </figcaption>
      </figure>
      <h1 className="question">{text.question}</h1>
      {answerIn && <span className="label question-unit">{answerIn}</span>}
    </>
  )
}
