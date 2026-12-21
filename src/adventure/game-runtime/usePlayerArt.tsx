import { useRef, useEffect } from 'react'
import { avatarDefaults } from '../../Avatar'
export type PlayerArt = { image: HTMLImageElement; shirt: string; tone: string }
export type Explorer = Parameters<typeof avatarDefaults>[0]

// Reuse the actual profile SVG. Decode once per appearance change, never per frame.
export function usePlayerArt(person: Explorer) {
  const source = useRef<SVGSVGElement>(null)
  const art = useRef<PlayerArt | null>(null)
  const {
    tone,
    shirt,
    hair,
    hairColor,
    headgear,
    glasses,
    number,
    scarf,
    stage,
  } = avatarDefaults(person)
  useEffect(() => {
    const svg = source.current
    if (!svg) return
    const copy = svg.cloneNode(true) as SVGSVGElement
    copy.removeAttribute('style')
    const image = new Image()
    const url = URL.createObjectURL(
      new Blob([new XMLSerializer().serializeToString(copy)], {
        type: 'image/svg+xml',
      }),
    )
    image.onload = () => {
      art.current = { image, shirt, tone }
      URL.revokeObjectURL(url)
    }
    image.src = url
    return () => {
      image.onload = null
      URL.revokeObjectURL(url)
    }
  }, [tone, shirt, hair, hairColor, headgear, glasses, number, scarf, stage])
  return { art, source }
}
