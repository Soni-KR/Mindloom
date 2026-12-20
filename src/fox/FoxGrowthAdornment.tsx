type CompanionGrowthStage='sprout'|'trailblazer'|'star-guide'|'constellation'
import { foxPalette, type FoxLook, type FoxPalette } from './fox-look'
import { Pixelize } from './Pixelize'

/**
 * Cosmetic ornaments for LUMA's four forms. The fox art is never recolored or
 * replaced: these are art-owned overlays drawn over the same atlas frame in a
 * 100x100 box (head near the top, chest near y 76-90). They carry no meaning
 * for cognitive ratings, XP, or evidence.
 */

function Star({
  x,
  y,
  r,
  fill,
  palette,
}: {
  x: number
  y: number
  r: number
  fill?: string
  palette: FoxPalette
}) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.45
    const angle = (Math.PI / 5) * i - Math.PI / 2
    return `${(x + radius * Math.cos(angle)).toFixed(2)},${(y + radius * Math.sin(angle)).toFixed(2)}`
  }).join(' ')
  return (
    <polygon
      points={points}
      fill={fill ?? palette.gold}
      stroke={palette.goldLine}
      strokeWidth={0.5}
      strokeLinejoin="round"
    />
  )
}

export function FoxGrowthAdornment({
  stage,
  look = 'color',
}: {
  stage: CompanionGrowthStage
  look?: FoxLook
}) {
  const palette = foxPalette[look]
  const { leaf, leafLine, violet, scarf, scarfLine, goldLight } = palette
  const hasScarf = stage !== 'sprout'
  const hasPendant = stage === 'star-guide' || stage === 'constellation'
  return (
    <Pixelize
      enabled={look === 'pixel'}
      cacheKey={`adornment-${stage}`}
      outline={palette.line}
    >
      <svg
        className="fox-growth-adornment"
        data-growth-stage={stage}
        viewBox="0 0 100 100"
        aria-hidden="true"
        focusable="false"
      >
        {stage === 'sprout' && (
          <g data-ornament="sprout">
            <path
              d="M50 14 C50 9 50 7 50 4"
              stroke={leaf}
              strokeWidth={1.4}
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M50 8 C44 3 38 6 40 11 C45 12 48 11 50 8Z"
              fill={leaf}
              stroke={leafLine}
              strokeWidth={0.5}
            />
            <path
              d="M50 7 C56 2 62 5 60 10 C55 11 52 10 50 7Z"
              fill={leaf}
              stroke={leafLine}
              strokeWidth={0.5}
            />
          </g>
        )}
        {stage === 'constellation' && (
          <g data-ornament="constellation">
            <polyline
              points="9,40 17,22 34,9 50,5 66,9 83,22 91,40"
              fill="none"
              stroke={violet}
              strokeWidth={0.9}
              strokeDasharray="2.2 2.2"
              strokeLinecap="round"
            />
            {[
              [9, 40, 2.2],
              [17, 22, 2.6],
              [34, 9, 2.4],
              [66, 9, 2.4],
              [83, 22, 2.6],
              [91, 40, 2.2],
            ].map(([x, y, r]) => (
              <Star
                key={`${x}-${y}`}
                x={x!}
                y={y!}
                r={r!}
                fill={goldLight}
                palette={palette}
              />
            ))}
            <Star x={50} y={5} r={3.6} palette={palette} />
          </g>
        )}
        {stage === 'star-guide' && (
          <g data-ornament="sparkles">
            <Star x={16} y={26} r={3.4} palette={palette} />
            <Star x={84} y={26} r={3.4} palette={palette} />
            <Star x={11} y={42} r={2} fill={goldLight} palette={palette} />
            <Star x={89} y={42} r={2} fill={goldLight} palette={palette} />
          </g>
        )}
        {hasScarf && (
          <g data-ornament="scarf">
            <path
              d="M33 78 Q50 90 67 78 L69 85 Q50 98 31 85Z"
              fill={scarf}
              stroke={scarfLine}
              strokeWidth={0.7}
              strokeLinejoin="round"
            />
            <path
              d="M58 88 L62 98 L55 96Z"
              fill={scarf}
              stroke={scarfLine}
              strokeWidth={0.7}
              strokeLinejoin="round"
            />
          </g>
        )}
        {hasPendant && <Star x={50} y={89} r={4.2} palette={palette} />}
      </svg>
    </Pixelize>
  )
}

