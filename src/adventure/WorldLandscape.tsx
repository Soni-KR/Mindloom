import { useId } from 'react'
type WorldDefinition={name:string;color:string;terrain:string}

export function WorldLandscape({
  world,
  compact = false,
}: {
  world: WorldDefinition
  compact?: boolean
}) {
  const id = useId().replaceAll(':', '')
  return (
    <svg
      className={`world-landscape ${compact ? 'world-landscape--compact' : ''}`}
      viewBox="0 0 620 300"
      role="img"
      aria-label={`${world.name} landscape`}
    >
      <defs>
        <linearGradient id={`${id}-sky`} x2="0" y2="1">
          <stop stopColor={world.color} stopOpacity=".22" />
          <stop offset="1" stopColor={world.color} stopOpacity=".04" />
        </linearGradient>
      </defs>
      <rect width="620" height="300" rx="24" fill={`url(#${id}-sky)`} />
      <circle cx="475" cy="77" r="32" fill={world.color} opacity=".25" />
      <g fill="white" opacity=".8">
        <ellipse cx="139" cy="70" rx="54" ry="8" />
        <ellipse cx="515" cy="116" rx="44" ry="6" />
      </g>
      <path
        d="m0 204 84-64 66 38 93-92 85 72 84-44 99 74 109-40v152H0Z"
        fill={world.color}
        opacity=".22"
      />
      <path
        d="m0 253 93-49 102 30 98-41 95 34 127-42 105 56v59H0Z"
        fill={world.color}
        opacity=".35"
      />
      <ellipse
        cx="317"
        cy="249"
        rx="174"
        ry="26"
        fill="#25213c"
        opacity=".08"
      />
      <path
        d="m156 216 154-62 161 64-152 68Z"
        fill={world.color}
        stroke="white"
        strokeWidth="3"
      />
      <path
        d="m156 216 163 70v18l-163-69Zm163 70 152-68v18l-152 68Z"
        fill={world.color}
        opacity=".55"
      />
      <path
        d="m183 221 62-23 40 17 53-23 47 20 49-9"
        fill="none"
        stroke="#fff3cf"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="4 10"
      />
      {world.terrain === 'islands' && (
        <g stroke="#61516e" strokeWidth="2">
          <path d="M292 193v-72h38v72" fill="#f7f2e9" />
          <path d="m286 121 25-27 25 27Z" fill="#6d569e" />
          <rect x="288" y="131" width="46" height="19" fill="#f3d98b" />
          <path d="M303 193v-22h16v22" fill="#7760a5" />
          <path
            d="m297 139-91-28m120 28 77-23"
            stroke="#f3d98b"
            strokeWidth="6"
            opacity=".8"
          />
        </g>
      )}
      {world.terrain === 'observatory' && (
        <g stroke="#385b6c" strokeWidth="2">
          <path d="M281 196v-53a32 32 0 0 1 64 0v53Z" fill="#e9f0e9" />
          <path d="M281 148h64M313 111v37" fill="none" />
          <path d="m310 129 39-37 12 12-38 37Z" fill="#537b93" />
          <path d="m303 195 9-29 15 29" fill="#537b93" />
          <path
            d="m401 56 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"
            fill="#e2b76b"
            stroke="none"
          />
        </g>
      )}
      {world.terrain === 'forest' && (
        <g stroke="#6e654e" strokeWidth="2">
          {[237, 284, 336, 385].map((x, i) => (
            <g key={x} transform={`translate(${x} ${i % 2 ? 151 : 170})`}>
              <path d="M0 25V-20" />
              <path
                d="m-24 1 24-59L24 1Zm5-20 19-50 19 50Z"
                fill={i % 2 ? '#8da98a' : '#668c78'}
              />
            </g>
          ))}
        </g>
      )}
      {world.terrain === 'city' && (
        <g stroke="#92744d" strokeWidth="2">
          {[240, 279, 321, 365].map((x, i) => (
            <g key={x}>
              <path
                d={`M${x} 193v-${45 + i * 14}h30v${45 + i * 14}Z`}
                fill={i % 2 ? '#f1e2b6' : '#f7f1df'}
              />
              <path
                d={`m${x + 8} ${174 - i * 14}h14m-14 10h14`}
                stroke="#d2a841"
                strokeWidth="5"
              />
            </g>
          ))}
        </g>
      )}
      {world.terrain === 'ruins' && (
        <g fill="#f3e9d5" stroke="#617c9e" strokeWidth="2">
          <path d="M244 197v-74h20v74m70 0v-74h20v74M235 120l65-28 65 28ZM232 198h135v10H232Z" />
          <path d="M280 197v-39a20 20 0 0 1 40 0v39" fill="#59779c" />
          <path d="m300 152 9 15-9 16-9-16Z" fill="#f5d88f" />
        </g>
      )}
      {world.terrain === 'frontier' && (
        <g stroke="#805767" strokeWidth="2">
          <path d="m264 188 10-25h61l11 25v14h-82Z" fill="#f5e3d3" />
          <circle cx="280" cy="202" r="9" fill="#665b72" />
          <circle cx="331" cy="202" r="9" fill="#665b72" />
          <path d="M304 162v-27l28 9-28 8" fill="#db9b6e" />
          <path d="m377 180 15-25 15 25-7 28h-17Z" fill="#edc3b6" />
        </g>
      )}
      <circle cx="215" cy="226" r="6" fill="#fff1ce" />
      <circle cx="416" cy="216" r="6" fill="#fff1ce" />
    </svg>
  )
}

