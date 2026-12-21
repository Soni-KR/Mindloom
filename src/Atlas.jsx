import React from 'react'
import {
  Check,
  Anchor,
  Orbit,
  Trees,
  Building2,
  Landmark,
  Rocket,
} from 'lucide-react'
import { quests } from './journey'
import './atlas.css'
const stops = [
  [17, 26],
  [50, 19],
  [83, 28],
  [83, 73],
  [50, 80],
  [17, 72],
]
const icons = [Anchor, Orbit, Trees, Building2, Landmark, Rocket]
export function Atlas({ L, levels, record, play, next }) {
  return (
    <div className="world-atlas">
      <svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern
            id="ripples"
            patternUnits="userSpaceOnUse"
            width="48"
            height="38"
          >
            <path
              d="M5 20q6 6 12 0t12 0"
              stroke="#ffffff66"
              strokeWidth="2"
              fill="none"
            />
          </pattern>
        </defs>
        <rect width="1000" height="500" fill="#b9e6f5" />
        <rect width="1000" height="500" fill="url(#ripples)" />
        <g stroke="#fff9" strokeWidth="8">
          <path
            fill="#76c7c2"
            d="M50 129Q8 70 89 58L114 29Q160 8 197 46Q284 28 277 106Q367 165 260 206Q190 271 88 205Q21 217 50 129Z"
          />
          <path
            fill="#b7afea"
            d="M431 16Q515 -31 566 30Q697 18 603 145Q585 201 464 174Q323 212 382 83Q360 39 431 16Z"
          />
          <path
            fill="#8bcfa5"
            d="M703 82Q754 39 793 57Q904 5 939 94Q1015 109 937 214Q908 257 795 210Q723 270 684 178Z"
          />
          <path
            fill="#e7b489"
            d="M682 338Q665 264 784 290Q830 221 902 290Q986 279 961 370Q994 461 893 449Q787 492 720 424Z"
          />
          <path
            fill="#e7cd83"
            d="M358 432Q332 349 437 337Q479 257 548 323Q615 309 634 376Q701 467 598 458Q532 521 412 482Z"
          />
          <path
            fill="#e99084"
            d="M60 314Q104 260 175 296Q253 244 291 332Q363 376 260 429Q228 492 98 441Q-2 439 60 314Z"
          />
        </g>
        <g
          fill="none"
          stroke="#344570"
          strokeWidth="4"
          strokeDasharray="6 11"
          strokeLinecap="round"
        >
          <path d="M170 130Q304 3 500 95Q650 220 830 140C1050 159 1013 384 830 365Q705 256 500 400Q353 465 170 360" />
        </g>
        <g fill="#ffffff88">
          {stops.map(([x, y], i) => (
            <g key={i} transform={'translate(' + x * 10 + ' ' + y * 5 + ')'}>
              <circle r="52" />
              <circle cx="-92" cy="-29" r="11" />
              <circle cx="97" cy="14" r="6" />
            </g>
          ))}
        </g>
      </svg>
      {quests.map((q, i) => {
        const Icon = icons[i],
          entry = record(q)
        return (
          <button
            key={q.domain}
            style={{
              left: stops[i][0] + '%',
              top: stops[i][1] + '%',
              '--pin': q.color,
            }}
            onClick={() => play(q)}
          >
            <span>
              <Icon size={26} />
            </span>
            <b>{q.name}</b>
            <small>
              {entry?.finished ? <Check size={14} /> : null}
              {entry?.cleared || 0}/{levels}
              {next.d === i ? ' · ' + L('Suggested', 'Suggéré', 'مقترح') : ''}
            </small>
          </button>
        )
      })}
    </div>
  )
}
