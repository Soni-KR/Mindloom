export type RadarEstimate = {
  domain: string
  estimate: number | null
  low: number | null
  high: number | null
}
export const RADAR_AXES = [
  { domain: 'memory', short: 'MEM', label: 'Memory' },
  { domain: 'attention-control', short: 'ATT', label: 'Attention & Control' },
  { domain: 'flexibility', short: 'FLX', label: 'Flexibility' },
  { domain: 'processing-speed', short: 'SPD', label: 'Processing Speed' },
  { domain: 'reasoning', short: 'RSN', label: 'Reasoning' },
  { domain: 'planning', short: 'PLN', label: 'Planning' },
] as const

export function radarPoint(index: number, value: number) {
  const angle = -Math.PI / 2 + (index * Math.PI) / 3
  const radius = Math.min(1, Math.max(0, value)) * 108
  return {
    x: Number((180 + Math.cos(angle) * radius).toFixed(2)),
    y: Number((168 + Math.sin(angle) * radius).toFixed(2)),
  }
}

export function radarGeometry(domains: readonly RadarEstimate[]) {
  const axes = RADAR_AXES.map((axis, index) => {
    const domain = domains.find((item) => item.domain === axis.domain)
    const estimate =
      domain?.estimate != null && Number.isFinite(domain.estimate)
        ? domain.estimate
        : null
    return {
      ...axis,
      estimate,
      point: estimate === null ? null : radarPoint(index, estimate),
      range:
        estimate !== null &&
        domain?.low != null &&
        domain.high != null &&
        Number.isFinite(domain.low) &&
        Number.isFinite(domain.high)
          ? [radarPoint(index, domain.low), radarPoint(index, domain.high)]
          : null,
    }
  })
  const complete = axes.every((axis) => axis.point !== null)
  const segments = axes.flatMap((axis, index) => {
    const next = axes[(index + 1) % axes.length]
    return axis.point && next.point
      ? [`M ${axis.point.x},${axis.point.y} L ${next.point.x},${next.point.y}`]
      : []
  })
  return {
    axes,
    complete,
    path: complete ? `${segments.join(' ')} Z` : segments.join(' '),
    polygon: complete
      ? axes.map((axis) => `${axis.point!.x},${axis.point!.y}`).join(' ')
      : null,
  }
}
