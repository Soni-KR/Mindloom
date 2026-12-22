import React from 'react'
import { Portrait } from './Avatar'
import { step, complete } from './sky'
const palettes = [
  [
    '#102652',
    '#466bb7',
    '#ffb393',
    '#0b2640',
    '#114453',
    '#4bae9e',
    '#236573',
    '#a8e2bc',
  ],
  [
    '#23164e',
    '#7c51ad',
    '#ffc37e',
    '#271c58',
    '#4d3273',
    '#ab78c8',
    '#7552a1',
    '#f2b5d3',
  ],
  [
    '#06183e',
    '#17698b',
    '#79efd9',
    '#081b3e',
    '#143959',
    '#4895c2',
    '#2c668b',
    '#9bf5ff',
  ],
]
function Pine({ x, y, size = 1, fill }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') scale(' + size + ')'}
      fill={fill}
    >
      <path d="M-3 0v-15l-19 1 12-20-8 2 12-20-6 1L0-79 12-51 6-52 18-32 10-34 22-14 3-15V0Z" />
    </g>
  )
}
export function SkyBackdrop({ theme = 0, banner = false }) {
  const [night, sky, dusk, ink, ridge] = palettes[theme]
  const k = banner ? 'cover' : 'trail'
  return (
    <svg
      viewBox="0 0 900 620"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="skybg"
    >
      <defs>
        <linearGradient id={k + 'sky'} x2="0" y2="1">
          <stop stopColor={night} />
          <stop offset=".56" stopColor={sky} />
          <stop offset=".76" stopColor={dusk} />
          <stop offset="1" stopColor={night} />
        </linearGradient>
        <radialGradient id={k + 'glow'}>
          <stop stopColor="#fff9c5" stopOpacity=".78" />
          <stop offset="1" stopColor="#ffc788" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="900" height="620" fill={'url(#' + k + 'sky)'} />
      <g transform={banner ? 'translate(-20 44)' : 'translate(0 0)'}>
        <circle cx="745" cy="224" r="206" fill={'url(#' + k + 'glow)'} />
        <circle cx="745" cy="224" r="52" fill="#fff4c9" />
        <g fill="#fffcf0" opacity=".36">
          <path d="M548 253q34-8 59-6 16-14 36-6 12-8 57 2 9-1 60 10Z" />
          <path d="M690 222q35-5 48-3 32-19 66-5 18-8 89 8Z" />
        </g>
      </g>
      {Array.from({ length: 105 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 181.3) % 900}
          cy={(i * i * 39.31) % 310}
          r={i % 5 === 1 ? 1.5 : 0.8}
          opacity={0.35 + (i % 6) * 0.1}
          fill="#fff"
        />
      ))}
      <path
        d="M0 310 110 170 158 263 185 244 315 398 515 277 614 336 688 298 734 318 836 188 907 307V620H0Z"
        fill={ridge}
        opacity=".57"
      />
      <path
        d="M0 391 87 240 146 319 166 310 269 446 624 399 735 335 782 358 853 259 900 303V620H0Z"
        fill={ridge}
      />
      <path
        d="M0 342Q120 374 211 481T635 479Q821 363 900 351V620H0Z"
        fill={ink}
        opacity=".7"
      />
      {Array.from({ length: 38 }, (_, i) => {
        const n = i % 19
        return (
          <Pine
            key={i}
            x={i < 19 ? n * 12 : 900 - n * 12}
            y={413 + n * 9}
            size={0.46 + ((i * 7) % 13) / 12}
            fill={ink}
          />
        )
      })}
      <path d="M0 399Q200 476 321 560T900 394V620H0Z" fill={ink} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Pine
          key={i}
          x={[7, 81, 138, 745, 865, 904][i]}
          y={618}
          size={[4, 2.5, 1.6, 1.4, 3.2, 4.5][i]}
          fill="#07172f"
        />
      ))}
      {Array.from({ length: 44 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 241.37) % 900}
          cy={390 + ((i * 57) % 220)}
          fill="#ffe597"
          r={(i % 3) + 1}
          className="firefly"
          style={{ animationDelay: -i * 0.7 + 's' }}
        />
      ))}
    </svg>
  )
}
export function Lantern({ lit = false, n }) {
  return (
    <g>
      <ellipse rx="23" ry="7" fill="#14314b" opacity=".35" />
      <path
        d="M-8-43V-50Q0-60 8-50V-43"
        stroke="#ffe9b2"
        fill="none"
        strokeWidth="3"
      />
      <path
        d="M-21-38H21L17-2H-17Z"
        fill={lit ? '#ffd052' : '#213254'}
        stroke="#ffeca7"
        strokeWidth="3"
      />
      <path
        d="M-25-37-14-47H14L25-37ZM-19-6H19L22 1H-22Z"
        fill="#f38947"
        stroke="#713957"
        strokeWidth="2"
      />
      <text
        y="-13"
        textAnchor="middle"
        fontSize="24"
        fontWeight="900"
        fill={lit ? '#44234a' : 'white'}
      >
        {lit ? '✓' : n}
      </text>
    </g>
  )
}
export function Gem() {
  return (
    <g>
      <path fill="#fff" d="M0-46 19-22 0 3-19-22Z" />
      <path fill="#f04d91" d="M0-42 16-22 0 0-16-22Z" />
      <path fill="#ffd0ea" d="M0-42V-22H-16Z" />
      <path fill="#ff87ce" d="M0 0V-22H16Z" />
    </g>
  )
}
const hex = 'M0-42 48-21 48 21 0 42-48 21-48-21Z'
export function SkyBoard({
  b,
  s,
  person,
  hint,
  move,
  L,
  trail,
  editing = false,
}) {
  const theme = Math.floor(b.stage / 3),
    [, , , , , grass, edge, light] = palettes[theme]
  const scale = b.radius === 2 ? 1.32 : 1
  const x = (t) => t.x * 101,
    y = (t) => t.y * 68
  const here = b.cells[s.at]
  const ended = complete(b, s)
  const label = (t) => L('Tile', 'Case', 'بلاطة') + ' ' + (t.id + 1)
  const cells = b.cells.filter((t) => !b.holes.includes(t.id))
  return (
    <div className="sky-scene" dir="ltr">
      <SkyBackdrop theme={theme} />
      <svg
        className="skyboard"
        viewBox="0 0 760 600"
        aria-label={L('Lantern trail', 'Sentier des lanternes', 'درب الفوانيس')}
      >
        <defs>
          <radialGradient id="lightpool">
            <stop stopColor="#fff56d" stopOpacity=".75" />
            <stop offset="1" stopColor="#ffde50" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={'translate(380 318) scale(' + scale + ')'}>
          {cells.map((t) => (
            <g transform={'translate(' + x(t) + ' ' + y(t) + ')'} key={t.id}>
              <path
                d="M-48-19H48V40L23 64 8 65 0 78-16 60-38 57-48 40Z"
                fill="#102541"
                stroke="#102541"
                strokeWidth="2"
              />
              <path d="M-48 3 0 25V65L-48 42Z" fill={edge} />
              <path d="M0 25 48 3V41L0 65Z" fill="#193b5e" />
              <path
                d="M-36 30v12m15-4v13M28 31v16"
                stroke="#b1ffe9"
                opacity=".27"
                strokeWidth="4"
              />
            </g>
          ))}
          {(editing ? b.cells : cells).map((t) => {
            const i = t.id,
              at = i === s.at,
              can = editing ? !at && i !== b.exit : !at && !!step(b, s, i)
            const hole = b.holes.includes(i)
            const lamp = b.lamps.indexOf(i),
              glow = lamp >= 0 && lamp <= s.lit,
              gate = b.gates.indexOf(i)
            const blocked = gate !== -1 && gate % 2 !== s.phase
            const desc = hole
              ? L('Gap', 'Vide', 'فراغ')
              : lamp >= 0
                ? L('Lantern', 'Lanterne', 'فانوس') + ' ' + (lamp + 1)
                : i === b.exit
                  ? L('Arch', 'Arche', 'البوابة')
                  : i === b.shard && !s.shard
                    ? L('Gem', 'Gemme', 'جوهرة')
                    : b.warps.includes(i)
                      ? L('Portal', 'Portail', 'نفق')
                      : gate >= 0
                        ? gate % 2
                          ? '☾'
                          : '☀'
                        : ''
            return (
              <g
                key={i}
                transform={'translate(' + x(t) + ' ' + y(t) + ')'}
                role="button"
                aria-label={label(t) + ' ' + desc + (hint === i ? ' ★' : '')}
                tabIndex={can ? 0 : -1}
                aria-disabled={!can}
                data-tile={i}
                className={
                  'sky-tile' +
                  (can ? ' valid' : '') +
                  (hint === i ? ' clue' : '')
                }
                onClick={() => {
                  if (!editing || can) move(i)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    if (!editing || can) move(i)
                  }
                }}
              >
                <path
                  d={hex}
                  className="tiletop"
                  strokeDasharray={hole ? '7 6' : undefined}
                  stroke={
                    hint === i
                      ? '#ffdb59'
                      : can
                        ? 'white'
                        : at
                          ? '#ffdf76'
                          : light
                  }
                  fill={
                    hole
                      ? '#12295090'
                      : at
                        ? '#efbc65'
                        : blocked
                          ? '#34395e'
                          : can
                            ? light
                            : grass
                  }
                  strokeWidth={can || at ? 3.5 : 1.25}
                />
                <path
                  d="M-40 15 0 33 39 16M-35-18-4-32"
                  stroke="white"
                  strokeOpacity=".3"
                  strokeWidth="2"
                  fill="none"
                />
                {can && !editing && <circle r="6" fill={edge} />}
                {!desc && !at && !can && (
                  <path
                    d="M-22 5l-5-9 7 5 3-9 3 13Z M14 9l4-9 3 6 5-5-4 10Z"
                    fill={edge}
                    opacity=".7"
                  />
                )}
                {i === b.exit && (
                  <g
                    stroke="#fbe5a7"
                    strokeWidth="4"
                    fill={s.lit === b.lamps.length ? '#fff7a2' : '#443769'}
                  >
                    <path d="M-26 1V-34Q0-87 26-34V1Z" />
                    <path
                      d="M-18 0V-32Q0-66 18-32V0"
                      fill={s.lit === b.lamps.length ? '#fffce0' : '#1b2150'}
                    />
                    <path d="M0-68 8-56 0-45-8-56Z" fill="#ff9b58" />
                  </g>
                )}
                {b.warps.includes(i) && (
                  <g stroke="#f0dfff" strokeWidth="3">
                    <ellipse rx="32" ry="19" fill="#6326ce" />
                    <ellipse rx="20" ry="11" fill="#1d1640" />
                  </g>
                )}
                {gate >= 0 && (
                  <g>
                    <circle
                      r="21"
                      fill={blocked ? '#1f2649' : '#424572'}
                      stroke={blocked ? '#ff938b' : '#faffff'}
                      strokeWidth="2"
                    />
                    <text
                      textAnchor="middle"
                      fontSize="27"
                      y="9"
                      fill="#ffed95"
                    >
                      {gate % 2 ? '☾' : '☀'}
                    </text>
                    {blocked && (
                      <path
                        d="M-21 20 21-20"
                        stroke="#ff938b"
                        strokeWidth="5"
                      />
                    )}
                  </g>
                )}
                {glow && (
                  <circle
                    r="45"
                    cy="-20"
                    fill="url(#lightpool)"
                    pointerEvents="none"
                  />
                )}
                {lamp >= 0 && !at && (
                  <Lantern n={lamp + 1} lit={lamp < s.lit} />
                )}
                {i === b.shard && !s.shard && <Gem />}
              </g>
            )
          })}
          {trail && (
            <polyline
              points={trail
                .map((i) => [x(b.cells[i]), y(b.cells[i])].join(','))
                .join(' ')}
              stroke="#ffe998"
              strokeDasharray="6 8"
              strokeWidth="5"
              fill="none"
              pointerEvents="none"
            />
          )}
          <g
            pointerEvents="none"
            className="skywalker"
            style={{
              transform: 'translate(' + x(here) + 'px,' + y(here) + 'px)',
            }}
          >
            <ellipse rx="29" ry="11" fill="#14213e" opacity=".36" />
            <path
              d="M-9-21V-4M9-21V-4"
              stroke="#222443"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <g transform="translate(-30 -78) scale(.60)">
              <Portrait person={person} mood={ended ? 8 : 0} />
            </g>
          </g>
        </g>
      </svg>
    </div>
  )
}
