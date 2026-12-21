import { canvasLabel } from './language'
import type {
  AdventureScene,
  GameEffect,
  GameEntity,
  GamePlayer,
  GameState,
} from './types'
import { distance } from './types'

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  color: string
  text?: string
}
export interface Viewport {
  x: number
  y: number
  zoom: number
  width: number
  height: number
}
const TAU = Math.PI * 2
const palettes = [
  '#083f53',
  '#131332',
  '#15392f',
  '#102c3a',
  '#343440',
  '#783d2d',
]

function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
  ctx.fill()
}
function round(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}
function polygon(
  ctx: CanvasRenderingContext2D,
  points: number[][],
  color: string,
) {
  ctx.fillStyle = color
  ctx.beginPath()
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
  ctx.closePath()
  ctx.fill()
}
function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  const gradient = ctx.createRadialGradient(x, y, 1, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, 'transparent')
  ctx.fillStyle = gradient
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
}

function explorer(
  ctx: CanvasRenderingContext2D,
  time: number,
  moving: boolean,
  color = '#9274ef',
) {
  const stride = moving ? Math.sin(time * 15) * 5 : 0
  ellipse(ctx, 0, 12, 17, 8, '#02081666')
  round(ctx, -12, -8, 24, 28, 8, '#26374d')
  round(ctx, -11, 8 + stride, 9, 18, 4, '#182a42')
  round(ctx, 2, 8 - stride, 9, 18, 4, '#182a42')
  round(ctx, -17, -8 - stride * 0.5, 8, 21, 4, '#ffcb9d')
  round(ctx, 9, -8 + stride * 0.5, 8, 21, 4, '#ffcb9d')
  round(ctx, -13, -10, 26, 27, 8, color)
  round(ctx, -9, -6, 18, 8, 3, '#ffffff33')
  ellipse(ctx, 0, -18, 14, 15, '#efba8c')
  ellipse(ctx, 0, -25, 16, 8, '#302643')
  round(ctx, -15, -25, 30, 8, 4, '#413351')
  round(ctx, -11, -25, 22, 4, 2, '#ad8ef6')
  ellipse(ctx, -5, -17, 2, 2, '#25243a')
  ellipse(ctx, 5, -17, 2, 2, '#25243a')
  round(ctx, -4, -8, 8, 3, 1, '#d88d6d')
  round(ctx, -4, 1, 8, 6, 2, '#f9d36b')
}

import type { PlayerArt } from './usePlayerArt'
function drawPilot(
  ctx: CanvasRenderingContext2D,
  art: PlayerArt,
  walking: boolean,
  moving: boolean,
  time: number,
) {
  const stride = moving ? Math.sin(time * 14) : 0
  if (walking) {
    ellipse(ctx, 0, 20, 18, 6, '#03142270')
    for (const side of [-1, 1]) {
      const step = side * stride
      round(ctx, side * 6 - 4, 8, 8, 14 + step * 4, 3, '#20243e')
      round(ctx, side * 6 - 5, 18 + step * 4, 10, 6, 3, '#edf4ff')
      ellipse(ctx, side * 17, 5 - step * 4, 4, 5, art.tone)
    }
    ctx.translate(0, -Math.abs(stride) * 2)
    ctx.rotate(stride * 0.05)
  } else {
    ellipse(ctx, 0, 0, 15, 10, '#101c38')
    ellipse(ctx, 0, 0, 13, 8, art.shirt)
    ctx.translate(0, moving ? Math.sin(time * 5) * 1.2 : 0)
  }
  const width = walking ? 47 : 37
  ctx.shadowColor = '#0009'
  ctx.shadowBlur = 3
  ctx.drawImage(art.image, -width / 2, walking ? -38 : -34, width, width * 1.13)
}
function craft(
  ctx: CanvasRenderingContext2D,
  player: GamePlayer,
  time: number,
  art?: PlayerArt | null,
) {
  const moving = Math.hypot(player.vx, player.vy) > 12
  if (player.kind === 'explorer') {
    if (art) drawPilot(ctx, art, true, moving, time)
    else explorer(ctx, time, moving)
    return
  }
  ctx.save()
  ctx.rotate(player.facing)
  if (player.kind === 'boat') {
    if (moving) {
      ctx.strokeStyle = '#c7fdff75'
      ctx.lineWidth = 3
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.ellipse(
          -26 - i * 9,
          0,
          12 + ((time * 12 + i * 5) % 12),
          18 + i * 5,
          0,
          -1.2,
          1.2,
        )
        ctx.stroke()
      }
    }
    ellipse(ctx, 0, 7, 37, 20, '#031b3660')
    polygon(
      ctx,
      [
        [-34, -17],
        [13, -20],
        [41, 0],
        [13, 20],
        [-34, 17],
      ],
      '#703f35',
    )
    polygon(
      ctx,
      [
        [-31, -14],
        [12, -17],
        [36, 0],
        [12, 17],
        [-31, 14],
      ],
      '#e6b270',
    )
    round(ctx, -22, -13, 33, 26, 5, '#285e78')
    round(ctx, -14, -10, 17, 20, 3, '#9be6eb')
    round(ctx, 10, -12, 11, 24, 3, '#f6e7bd')
    round(ctx, -29, -10, 6, 20, 2, '#fff0cb')
    ctx.strokeStyle = '#183444'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-7, 0)
    ctx.lineTo(-7, -28)
    ctx.stroke()
    polygon(
      ctx,
      [
        [-7, -28],
        [10, -22],
        [-7, -16],
      ],
      art?.shirt ?? '#e66c6c',
    )
  } else if (player.kind === 'rover') {
    ellipse(ctx, 0, 7, 38, 26, '#2f111a55')
    for (const x of [-23, 0, 23]) {
      round(ctx, x - 7, -29, 14, 13, 4, '#172536')
      round(ctx, x - 7, 16, 14, 13, 4, '#172536')
    }
    round(ctx, -33, -20, 66, 40, 10, art?.shirt ?? '#63778c')
    round(ctx, -29, -18, 58, 32, 8, '#e7e2ca')
    round(ctx, 3, -13, 19, 26, 5, '#3a9daf')
    round(ctx, 6, -10, 11, 20, 3, '#9dedee')
    round(ctx, -23, -12, 20, 24, 4, '#c39d72')
    ctx.fillStyle = '#fff6da'
    ctx.fillRect(-21, -9, 16, 2)
    round(ctx, 27, -13, 7, 8, 2, '#feea8b')
    round(ctx, 27, 5, 7, 8, 2, '#feea8b')
    ctx.strokeStyle = '#3b4f69'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-20, -12)
    ctx.lineTo(-26, -35)
    ctx.stroke()
    ellipse(ctx, -26, -35, 4, 4, '#81f8e3')
  } else {
    const cyan =
      art?.shirt ?? (player.kind === 'hovercraft' ? '#72e8de' : '#8fa9ff')
    if (moving) {
      glow(ctx, -35, 0, 25, '#65e6ff77')
      polygon(
        ctx,
        [
          [-29, -8],
          [-50 - Math.sin(time * 35) * 9, 0],
          [-29, 8],
        ],
        '#91efff',
      )
    }
    ellipse(ctx, 0, 12, 37, 20, '#03081e88')
    polygon(
      ctx,
      [
        [-29, -25],
        [0, -13],
        [35, 0],
        [0, 13],
        [-29, 25],
        [-19, 0],
      ],
      '#202d54',
    )
    polygon(
      ctx,
      [
        [-26, -20],
        [4, -9],
        [31, 0],
        [4, 9],
        [-26, 20],
        [-13, 0],
      ],
      cyan,
    )
    round(ctx, -13, -11, 25, 22, 8, '#ecf7ff')
    ellipse(ctx, 4, 0, 13, 8, '#274674')
    polygon(
      ctx,
      [
        [-24, -18],
        [-40, -27],
        [-33, -6],
      ],
      '#6387ac',
    )
    polygon(
      ctx,
      [
        [-24, 18],
        [-40, 27],
        [-33, 6],
      ],
      '#6387ac',
    )
  }
  ctx.restore()
  if (art) {
    const seat = player.kind === 'boat' ? -7 : player.kind === 'rover' ? 9 : 0
    ctx.translate(
      Math.cos(player.facing) * seat,
      Math.sin(player.facing) * seat,
    )
    drawPilot(ctx, art, false, moving, time)
  }
}

function terrainBarrier(ctx: CanvasRenderingContext2D, entity: GameEntity) {
  const { w, h } = entity
  const forest = entity.kind === 'tree'
  // Large entities are real rectangular walls. Fill their whole collision
  // footprint, then layer trees/boulders over it so apparently clear corners
  // never become invisible obstacles.
  round(ctx, -w / 2, -h / 2, w, h, 3, forest ? '#142e29' : '#373e49')
  ctx.strokeStyle = forest ? '#41745c' : '#81828a'
  ctx.lineWidth = 3
  ctx.strokeRect(-w / 2 + 1.5, -h / 2 + 1.5, w - 3, h - 3)
  const columns = Math.max(1, Math.ceil(w / 100))
  const rows = Math.max(1, Math.ceil(h / 100))
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const cellW = w / columns,
        cellH = h / rows
      const x = -w / 2 + (column + 0.5) * cellW
      const y = -h / 2 + (row + 0.5) * cellH
      if (forest) {
        ellipse(ctx, x + 3, y + 6, cellW * 0.49, cellH * 0.46, '#0f2928')
        ellipse(
          ctx,
          x - 3,
          y - 5,
          cellW * 0.44,
          cellH * 0.43,
          entity.color ?? '#3d7960',
        )
        ellipse(
          ctx,
          x - cellW * 0.13,
          y - cellH * 0.18,
          cellW * 0.2,
          cellH * 0.13,
          '#a2d47f25',
        )
      } else {
        polygon(
          ctx,
          [
            [x - cellW * 0.45, y + cellH * 0.3],
            [x - cellW * 0.4, y - cellH * 0.3],
            [x, y - cellH * 0.45],
            [x + cellW * 0.43, y - cellH * 0.26],
            [x + cellW * 0.45, y + cellH * 0.3],
          ],
          entity.color ?? '#706f78',
        )
        polygon(
          ctx,
          [
            [x - cellW * 0.4, y - cellH * 0.3],
            [x, y - cellH * 0.45],
            [x + cellW * 0.17, y - cellH * 0.12],
            [x - cellW * 0.12, y + cellH * 0.02],
          ],
          '#ffffff20',
        )
      }
    }
  }
}

function prop(
  ctx: CanvasRenderingContext2D,
  e: GameEntity,
  time: number,
  focused: boolean,
) {
  const w = e.w,
    h = e.h,
    c = e.color ?? '#a9c9f6'
  ctx.save()
  ctx.translate(e.x, e.y)
  if (e.rotation) ctx.rotate(e.rotation)
  ellipse(
    ctx,
    4,
    h * 0.3,
    Math.max(9, w * 0.46),
    Math.max(5, h * 0.2),
    '#02071940',
  )
  switch (e.kind) {
    case 'tree': {
      if (e.solid && Math.max(w, h) > 150) {
        terrainBarrier(ctx, e)
        break
      }
      round(ctx, -w * 0.1, -h * 0.05, w * 0.2, h * 0.4, 7, '#614c3a')
      for (const [x, y, r] of [
        [-0.2, -0.15, 0.35],
        [0.17, -0.24, 0.33],
        [0, -0.4, 0.36],
        [0.1, 0, 0.28],
      ]) {
        ellipse(ctx, x * w, y * h, w * r, h * r, '#143d38')
        ellipse(
          ctx,
          x * w - 4,
          y * h - 7,
          w * r * 0.87,
          h * r * 0.8,
          c === '#a9c9f6' ? '#3d7960' : c,
        )
      }
      ellipse(ctx, -w * 0.2, -h * 0.4, w * 0.12, h * 0.08, '#a2d47f55')
      break
    }
    case 'rock':
    case 'reef': {
      if (e.solid && Math.max(w, h) > 150) {
        terrainBarrier(ctx, e)
        break
      }
      const color = e.kind === 'reef' ? '#2d6671' : (e.color ?? '#7e767b')
      polygon(
        ctx,
        [
          [-w / 2, h * 0.28],
          [-w * 0.4, -h * 0.25],
          [-w * 0.05, -h * 0.48],
          [w * 0.43, -h * 0.25],
          [w / 2, h * 0.28],
          [0, h * 0.45],
        ],
        '#283647',
      )
      polygon(
        ctx,
        [
          [-w * 0.46, h * 0.1],
          [-w * 0.35, -h * 0.32],
          [0, -h * 0.5],
          [w * 0.43, -h * 0.26],
          [w * 0.44, h * 0.15],
          [0, h * 0.33],
        ],
        color,
      )
      polygon(
        ctx,
        [
          [-w * 0.35, -h * 0.32],
          [0, -h * 0.5],
          [w * 0.2, -h * 0.2],
          [-w * 0.14, -h * 0.03],
        ],
        '#ffffff20',
      )
      break
    }
    case 'gate': {
      round(ctx, -w / 2, -h / 2, w, h, 8, '#23354d')
      round(
        ctx,
        -w / 2 + 7,
        -h / 2 + 7,
        w - 14,
        h - 14,
        4,
        e.solid ? c : '#092a2b88',
      )
      if (e.solid) {
        glow(ctx, 0, 0, Math.max(w, h) * 0.7, c + '55')
        ctx.globalAlpha = 0.7 + Math.sin(time * 4) * 0.1
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.strokeRect(-w * 0.3, -h * 0.28, w * 0.6, h * 0.56)
      }
      break
    }
    case 'base':
    case 'console':
    case 'relay': {
      round(ctx, -w / 2, -h / 2 + 8, w, h, 11, '#1b2c43')
      round(ctx, -w / 2, -h / 2 - 5, w, h - 8, 10, '#465b75')
      round(ctx, -w * 0.38, -h * 0.35, w * 0.76, h * 0.5, 5, '#17384d')
      round(ctx, -w * 0.3, -h * 0.29, w * 0.6, h * 0.3, 3, c)
      for (let i = 0; i < 3; i++)
        round(
          ctx,
          -w * 0.28 + i * w * 0.22,
          h * 0.17,
          w * 0.12,
          4,
          2,
          '#9cf4dd',
        )
      glow(ctx, 0, 0, w * 0.75, c + '30')
      break
    }
    case 'beacon': {
      glow(ctx, 0, 0, w * 1.2, c + '55')
      ellipse(ctx, 0, 10, w * 0.5, h * 0.3, '#567c89')
      round(ctx, -w * 0.19, -h * 0.46, w * 0.38, h * 0.65, 5, '#e2ddd0')
      round(ctx, -w * 0.24, -h * 0.54, w * 0.48, h * 0.22, 4, c)
      polygon(
        ctx,
        [
          [-w * 0.3, -h * 0.54],
          [0, -h * 0.75],
          [w * 0.3, -h * 0.54],
        ],
        '#334660',
      )
      ctx.globalAlpha = 0.16
      ctx.rotate(time * 0.65)
      polygon(
        ctx,
        [
          [0, -h * 0.48],
          [w * 2, -h * 0.8],
          [w * 2, h * 0.5],
        ],
        c,
      )
      break
    }
    case 'rune':
    case 'artifact': {
      const bob = Math.sin(time * 2.5) * 3
      glow(ctx, 0, bob, w * 1.1, c + '40')
      polygon(
        ctx,
        [
          [0, -h * 0.48 + bob],
          [w * 0.4, bob],
          [0, h * 0.48 + bob],
          [-w * 0.4, bob],
        ],
        '#15263a',
      )
      polygon(
        ctx,
        [
          [0, -h * 0.4 + bob],
          [w * 0.3, bob],
          [0, h * 0.3 + bob],
          [-w * 0.3, bob],
        ],
        c,
      )
      ctx.strokeStyle = '#efffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-w * 0.13, bob)
      ctx.lineTo(0, -h * 0.17 + bob)
      ctx.lineTo(w * 0.13, bob)
      ctx.stroke()
      break
    }
    case 'socket':
    case 'portal': {
      glow(ctx, 0, 0, w * 1.2, c + '40')
      ctx.strokeStyle = c
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.ellipse(0, 0, w * 0.43, h * 0.4, 0, 0, TAU)
      ctx.stroke()
      ctx.setLineDash([4, 8])
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(0, 0, w * 0.3, h * 0.28, time * 0.3, 0, TAU)
      ctx.stroke()
      ctx.setLineDash([])
      break
    }
    case 'crew':
      explorer(ctx, time, false, c)
      break
    case 'crate':
    case 'packet': {
      round(ctx, -w / 2, -h / 2 + 5, w, h, 5, '#263b53')
      round(ctx, -w / 2, -h / 2, w, h - 5, 5, c)
      ctx.strokeStyle = '#081b3d55'
      ctx.lineWidth = 4
      ctx.strokeRect(-w * 0.3, -h * 0.3, w * 0.6, h * 0.6)
      ctx.strokeStyle = '#ffffff77'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-w * 0.35, -h * 0.34)
      ctx.lineTo(w * 0.35, -h * 0.34)
      ctx.stroke()
      break
    }
    case 'ship':
      craft(
        ctx,
        {
          x: 0,
          y: 0,
          vx: 60,
          vy: 0,
          facing: 0,
          speed: 0,
          radius: 12,
          kind: 'ship',
        },
        time,
      )
      break
    case 'storm': {
      glow(ctx, 0, 0, w * 0.7, '#8199bb33')
      for (let i = 0; i < 5; i++)
        ellipse(
          ctx,
          Math.sin(i * 2.1 + time * 0.2) * w * 0.25,
          Math.cos(i * 1.7) * h * 0.22,
          w * 0.28,
          h * 0.25,
          '#263a5977',
        )
      ctx.strokeStyle = '#a5d4ff66'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 0, w * 0.4, time, time + 4)
      ctx.stroke()
      break
    }
    case 'light':
      glow(ctx, 0, 0, w, c + '88')
      ellipse(ctx, 0, 0, w * 0.15, h * 0.15, c)
      break
    default:
      round(ctx, -w / 2, -h / 2, w, h, 8, c)
  }
  if (focused && e.interactive) {
    ctx.globalAlpha = 1
    ctx.strokeStyle = '#fff3b9'
    ctx.lineWidth = 2
    ctx.setLineDash([4, 5])
    ctx.beginPath()
    ctx.ellipse(0, h * 0.3, w * 0.6 + 8, h * 0.25 + 8, 0, 0, TAU)
    ctx.stroke()
    ctx.setLineDash([])
  }
  ctx.restore()
}

export function createParticles(fx: GameEffect, reduced: boolean): Particle[] {
  const particles: Particle[] = []
  if (!reduced)
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU,
        speed = 40 + (i % 4) * 25
      particles.push({
        x: fx.x,
        y: fx.y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: 0.55 + (i % 3) * 0.12,
        max: 0.8,
        color: fx.color ?? (fx.type === 'hit' ? '#ff9d90' : '#b4fff2'),
      })
    }
  if (fx.text)
    particles.push({
      x: fx.x,
      y: fx.y - 35,
      vx: 0,
      vy: -22,
      life: 1.4,
      max: 1.4,
      color: fx.color ?? '#fff2b3',
      text: fx.text,
    })
  return particles
}

export function viewportFor(
  state: GameState,
  scene: AdventureScene,
  width: number,
  height: number,
  previous?: Viewport,
): Viewport {
  const fixed = scene.camera === 'fixed'
  const zoom = fixed
    ? Math.min(width / state.width, height / state.height)
    : Math.min(1.1, Math.max(0.72, width / 1000))
  const offset = (world: number, span: number, focus: number) =>
    world <= span
      ? -(span - world) / 2
      : Math.max(0, Math.min(world - span, focus - span / 2))
  const targetX = fixed
    ? -(width / zoom - state.width) / 2
    : offset(state.width, width / zoom, state.player.x)
  const targetY = fixed
    ? -(height / zoom - state.height) / 2
    : offset(state.height, height / zoom, state.player.y)
  const follow =
    previous &&
    previous.width === width &&
    previous.height === height &&
    previous.zoom === zoom
  return {
    x: follow ? previous.x + (targetX - previous.x) * 0.14 : targetX,
    y: follow ? previous.y + (targetY - previous.y) * 0.14 : targetY,
    zoom,
    width,
    height,
  }
}

export function drawGameMap(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  viewport: Viewport,
) {
  if (viewport.width < 280 || viewport.height < 180) return
  const scale = Math.min(
    Math.min(190, viewport.width * 0.33) / state.width,
    (viewport.height * 0.3) / state.height,
  )
  const width = state.width * scale,
    height = state.height * scale
  const x = viewport.width - width - 23,
    y = viewport.height - height - 23
  ctx.save()
  round(ctx, x - 10, y - 25, width + 20, height + 35, 9, '#061328e8')
  ctx.font = '600 9px Inter, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillStyle = '#b2c8de'
  ctx.fillText(canvasLabel(ctx, 'WORLD MAP'), x, y - 11)
  ctx.beginPath()
  ctx.rect(x, y, width, height)
  ctx.clip()
  ctx.fillStyle = '#13253a'
  ctx.fillRect(x, y, width, height)
  const signals = new Set([
    'base',
    'beacon',
    'rune',
    'crew',
    'relay',
    'console',
    'portal',
    'crate',
    'artifact',
    'socket',
  ])
  for (const entity of state.entities) {
    if (entity.active === false) continue
    if (entity.solid) {
      ctx.fillStyle = entity.kind === 'gate' ? '#c9a168' : '#486371'
      ctx.fillRect(
        x + (entity.x - entity.w / 2) * scale,
        y + (entity.y - entity.h / 2) * scale,
        entity.w * scale,
        entity.h * scale,
      )
    } else if (signals.has(entity.kind)) {
      ellipse(
        ctx,
        x + entity.x * scale,
        y + entity.y * scale,
        2.3,
        2.3,
        '#efc982',
      )
    }
  }
  ctx.strokeStyle = '#c7dfec66'
  ctx.lineWidth = 1
  ctx.strokeRect(
    x + viewport.x * scale,
    y + viewport.y * scale,
    (viewport.width / viewport.zoom) * scale,
    (viewport.height / viewport.zoom) * scale,
  )
  const playerX = x + state.player.x * scale,
    playerY = y + state.player.y * scale
  ellipse(ctx, playerX, playerY, 5, 5, '#09263b')
  ellipse(ctx, playerX, playerY, 3, 3, '#8ffff0')
  ctx.restore()
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  scene: AdventureScene,
  view: Viewport,
  atlas: HTMLImageElement | null,
  particles: Particle[],
  reduced: boolean,
  shake = 0,
  showMap = false,
  art?: PlayerArt | null,
) {
  const { width, height, zoom } = view,
    time = reduced ? 0 : state.elapsed
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#070f24'
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(
    reduced ? 0 : Math.sin(time * 71) * shake,
    reduced ? 0 : Math.cos(time * 59) * shake,
  )
  ctx.scale(zoom, zoom)
  ctx.translate(-view.x, -view.y)
  ctx.fillStyle = palettes[scene.biome]
  ctx.fillRect(0, 0, state.width, state.height)
  if (atlas?.complete && atlas.naturalWidth) {
    const cellW = atlas.naturalWidth / 3,
      cellH = atlas.naturalHeight / 2
    ctx.globalAlpha = 0.72
    ctx.drawImage(
      atlas,
      (scene.biome % 3) * cellW,
      Math.floor(scene.biome / 3) * cellH,
      cellW,
      cellH,
      0,
      0,
      state.width,
      state.height,
    )
    ctx.globalAlpha = 1
  }
  const shade = ctx.createRadialGradient(
    state.player.x,
    state.player.y,
    60,
    state.player.x,
    state.player.y,
    900,
  )
  shade.addColorStop(0, '#04082100')
  shade.addColorStop(1, '#03081955')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, state.width, state.height)
  scene.draw?.(ctx, state, time)
  const visible = state.entities
    .filter(
      (e) =>
        e.active !== false &&
        e.x + e.w > view.x &&
        e.y + e.h > view.y &&
        e.x - e.w < view.x + width / zoom &&
        e.y - e.h < view.y + height / zoom,
    )
    .sort((a, b) => a.y - b.y)
  let playerDrawn = false
  for (const entity of visible) {
    if (!playerDrawn && entity.y > state.player.y) {
      ctx.save()
      ctx.translate(state.player.x, state.player.y)
      craft(ctx, state.player, time, art)
      ctx.restore()
      playerDrawn = true
    }
    prop(ctx, entity, time, distance(entity, state.player) < 110)
  }
  if (!playerDrawn) {
    ctx.save()
    ctx.translate(state.player.x, state.player.y)
    craft(ctx, state.player, time, art)
    ctx.restore()
  }
  for (const entity of visible) {
    if (
      !entity.label ||
      (!entity.interactive && !entity.data?.alwaysLabel) ||
      (distance(entity, state.player) > 190 && !entity.data?.alwaysLabel)
    )
      continue
    let y = entity.y - entity.h * 0.5 - 20
    if (
      Math.abs(entity.x - state.player.x) < 76 &&
      Math.abs(y - state.player.y + 12) < 42
    )
      y = state.player.y - 52
    ctx.font = '600 12px Inter, sans-serif'
    const text = canvasLabel(ctx, entity.label).slice(0, 46),
      w = ctx.measureText(text).width + 20
    round(ctx, entity.x - w / 2, y - 15, w, 23, 7, '#09162fe6')
    ctx.textAlign = 'center'
    ctx.fillStyle = '#f2f7ff'
    ctx.fillText(text, entity.x, y + 1)
  }
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max)
    ctx.fillStyle = p.color
    if (p.text) {
      ctx.font = 'bold 15px Inter,sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(canvasLabel(ctx, p.text), p.x, p.y)
    } else {
      ctx.beginPath()
      ctx.arc(p.x, p.y, 2.8, 0, TAU)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  ctx.restore()
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    width * 0.15,
    width / 2,
    height / 2,
    width * 0.7,
  )
  vignette.addColorStop(0, 'transparent')
  vignette.addColorStop(1, '#02091677')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, width, height)
  if (showMap && scene.camera !== 'fixed') drawGameMap(ctx, state, view)
}
