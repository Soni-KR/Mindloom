import { useEffect, useRef, useState, type ReactElement } from 'react'

/**
 * Renders an inline SVG normally, then (when `enabled`) rasterises it once to a
 * low-resolution grid, hard-thresholds the alpha, enforces a 1px outline and shows
 * the result with `image-rendering: pixelated`. Used so the LUMA Pixel tail, paw,
 * ornaments and costume share the pixel grid of the sprite sheet. Falls back to
 * the vector when canvas/Image are unavailable (jsdom) or on any failure.
 */
const GRID = 60
const cache = new Map<string, string>()

export function Pixelize({
  enabled,
  cacheKey,
  outline = '#2a1410',
  children,
}: {
  enabled: boolean
  /** Same key = same raster. Include everything that changes the artwork. */
  cacheKey: string
  outline?: string
  children: ReactElement<{ ref?: unknown }>
}) {
  const holder = useRef<HTMLSpanElement>(null)
  const [url, setUrl] = useState<string | null>(() =>
    enabled ? (cache.get(cacheKey) ?? null) : null,
  )

  useEffect(() => {
    if (!enabled || url) return
    const svg = holder.current?.querySelector('svg')
    if (!svg || typeof Image === 'undefined') return
    let cancelled = false
    try {
      const clone = svg.cloneNode(true) as SVGSVGElement
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      clone.removeAttribute('style')
      clone.setAttribute('width', String(GRID))
      clone.setAttribute('height', String(GRID))
      // Thin vector strokes would vanish at 60px; thicken them for the raster only.
      const style = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'style',
      )
      style.textContent = '*{stroke-width:2.1px !important}'
      clone.prepend(style)
      const blob = new Blob([new XMLSerializer().serializeToString(clone)], {
        type: 'image/svg+xml',
      })
      const objectUrl = URL.createObjectURL(blob)
      const image = new Image()
      image.onload = () => {
        URL.revokeObjectURL(objectUrl)
        if (cancelled) return
        try {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = GRID
          const context = canvas.getContext('2d', { willReadFrequently: true })
          if (!context) return
          context.imageSmoothingEnabled = false
          context.drawImage(image, 0, 0, GRID, GRID)
          const data = context.getImageData(0, 0, GRID, GRID)
          const alpha = new Uint8Array(GRID * GRID)
          for (let i = 0; i < alpha.length; i += 1)
            alpha[i] = data.data[i * 4 + 3]! > 120 ? 1 : 0
          const [or, og, ob] = [1, 3, 5].map((o) =>
            parseInt(outline.slice(o, o + 2), 16),
          )
          for (let y = 0; y < GRID; y += 1)
            for (let x = 0; x < GRID; x += 1) {
              const i = y * GRID + x
              const o = i * 4
              if (!alpha[i]) {
                data.data[o + 3] = 0
                continue
              }
              data.data[o + 3] = 255
              const edge =
                (x > 0 ? alpha[i - 1] : 0) === 0 ||
                (x < GRID - 1 ? alpha[i + 1] : 0) === 0 ||
                (y > 0 ? alpha[i - GRID] : 0) === 0 ||
                (y < GRID - 1 ? alpha[i + GRID] : 0) === 0
              if (edge) {
                data.data[o] = or!
                data.data[o + 1] = og!
                data.data[o + 2] = ob!
              }
            }
          context.putImageData(data, 0, 0)
          const result = canvas.toDataURL('image/png')
          cache.set(cacheKey, result)
          setUrl(result)
        } catch {
          // keep the vector
        }
      }
      image.onerror = () => URL.revokeObjectURL(objectUrl)
      image.src = objectUrl
    } catch {
      // keep the vector
    }
    return () => {
      cancelled = true
    }
  }, [cacheKey, enabled, outline, url])

  if (!enabled) return children
  return (
    <span
      ref={holder}
      style={{
        position: 'absolute',
        inset: 0,
        display: 'block',
        pointerEvents: 'none',
      }}
    >
      {url ? (
        <img
          src={url}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            imageRendering: 'pixelated',
          }}
        />
      ) : (
        <span style={{ position: 'absolute', inset: 0, visibility: 'hidden' }}>
          {children}
        </span>
      )}
    </span>
  )
}
