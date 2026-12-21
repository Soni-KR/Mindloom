import React, { useRef, useState, useEffect } from 'react'
import { Shuffle } from 'lucide-react'
const tones = ['#ffdbba', '#efb284', '#ce885e', '#a56346', '#784533', '#502d26']
const hairColors = [
  '#29243d',
  '#673e32',
  '#bb623a',
  '#e7bb73',
  '#8249ba',
  '#d4d6ea',
]
const jerseys = [
  '#6450cb',
  '#05796c',
  '#c33d59',
  '#2970c6',
  '#ad5329',
  '#343452',
]
export function avatarDefaults(person) {
  let seed = 0
  for (const c of person.id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0
  if (person.id === 'first') seed = 0
  return {
    tone: tones[seed % 6],
    hairColor: hairColors[(seed >>> 4) % 6],
    hair: (seed >>> 7) % 5,
    shirt: person.tint || jerseys[(seed >>> 10) % 6],
    headgear: person.hat === 1 ? 4 : (seed >>> 14) % 4,
    glasses: person.hat === 3,
    number: 1 + (seed % 99),
    ...person,
  }
}
export function Portrait({ person, mood, dx = 0, dy = 0 }) {
  const {
    tone,
    hairColor: h,
    hair,
    shirt,
    headgear,
    glasses,
    number,
    stage = 0,
    scarf = 0,
  } = avatarDefaults(person)
  const ink = '#28243a'
  return (
    <g
      stroke={ink}
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {hair === 2 && (
        <path d="M18 48Q12 9 50 8Q86 8 82 49L88 83H12Z" fill={h} />
      )}
      <path
        d="M29 76L18 82 9 97 26 103 31 93 30 115H70L69 93 74 103 91 97 82 82 71 76 59 72H41Z"
        fill={shirt}
      />
      <path d="M41 63v11q9 16 18 0V63" fill={tone} />
      <path
        d="M33 76L50 88 67 76M14 92L26 97M86 92L74 97"
        stroke="white"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M32 85v28m36-28v28"
        stroke="white"
        strokeOpacity=".22"
        strokeWidth="4"
      />
      <text
        x="50"
        y="105"
        textAnchor="middle"
        fill="white"
        stroke="none"
        fontFamily="Arial"
        fontWeight="900"
        fontSize="16"
      >
        {number}
      </text>
      {[21, 79].map((x) => (
        <ellipse key={x} cx={x} cy="48" rx="6" ry="8" fill={tone} />
      ))}
      <path
        d="M21 40Q19 11 50 11Q81 11 79 40L77 54C74 67 60 74 50 74S26 67 23 54Z"
        fill={tone}
      />
      {hair !== 4 && (
        <path
          fill={h}
          d={
            [
              'M20 45Q11 15 28 14Q40 0 60 9Q86 7 80 44L73 31Q54 38 43 23L25 36Z',
              'M20 43Q10 34 18 26Q11 13 27 12Q31 1 42 7Q51 -2 60 7Q76 3 77 15Q90 18 81 31L79 43 72 28Q63 37 54 28Q44 36 36 28L26 33Z',
              'M21 54Q9 16 33 11Q55 -1 73 17Q88 25 78 55L72 32Q56 27 49 17Q42 32 26 39Z',
              'M20 43L14 23 23 25 19 8 36 13 45 3 55 12 75 7 71 17 86 20 79 43 69 26 61 32 50 21 29 33Z',
            ][hair]
          }
        />
      )}
      {headgear === 1 && (
        <g fill={shirt}>
          <path d="M17 26Q18 2 50 2T83 26Z" />
          <rect x="15" y="22" width="70" height="10" rx="4" />
          <path
            d="M23 25v4m7-4v4m7-4v4m7-4v4m7-4v4m7-4v4m7-4v4m7-4v4"
            opacity=".4"
          />
        </g>
      )}
      {headgear === 2 && (
        <g fill={shirt}>
          <path d="M17 26Q18 1 50 2T83 26Z" />
          <path d="M33 24H81L95 31Q59 37 33 24Z" />
          <path d="M50 4q10 8 9 18" fill="none" />
          <circle cx="42" cy="15" r="4" fill="white" />
        </g>
      )}
      {headgear === 3 && (
        <g fill="#ffc44d">
          <path d="M17 28Q18 2 50 3T83 28Z" />
          <rect x="12" y="25" width="76" height="7" rx="3" />
          <rect x="45" y="1" width="10" height="23" rx="3" />
        </g>
      )}
      {headgear === 4 && (
        <path d="M30 23 26 5 41 14 50 1 59 14 74 5 70 23Z" fill="#ffca4e" />
      )}
      {[37, 63].map((x, i) => (
        <g key={x}>
          <path d={'M' + (x - 6) + ' 40q6 -3 12 0'} fill="none" />
          {mood === 6 || mood === 8 || (mood === 4 && i === 1) ? (
            <path
              d={'M' + (x - 4) + ' 49q4 ' + (mood === 6 ? 4 : -5) + ' 8 0'}
              fill="none"
            />
          ) : (
            <g>
              <ellipse cx={x + dx} cy={49 + dy} rx="3" ry="4.3" fill={ink} />
              <circle
                cx={x + dx + 1}
                cy={47 + dy}
                r="1.25"
                fill="white"
                stroke="none"
              />
            </g>
          )}
          <ellipse
            cx={x + (i ? 4 : -4)}
            cy="56"
            rx="5"
            ry="2.4"
            stroke="none"
            fill="#ee6661"
            opacity=".4"
          />
        </g>
      ))}
      {glasses && (
        <g fill="#90d9ff22" strokeWidth="2.2">
          <circle cx="36" cy="49" r="10" />
          <circle cx="64" cy="49" r="10" />
          <path d="M46 48Q50 45 54 48M26 46l-5-2M74 46l5-2" fill="none" />
        </g>
      )}
      <path
        d={
          mood === 6
            ? 'M47 63h6'
            : mood === 8 || mood === 1
              ? 'M42 60Q50 64 58 60Q50 74 42 60Z'
              : 'M44 61q6 6 12 0'
        }
        fill={mood === 8 || mood === 1 ? '#dc5d69' : 'none'}
      />
      {scarf > 0 && scarf <= stage && (
        <g fill={['', '#f85b70', '#54e3d3', '#ffcb48'][scarf]}>
          <path d="M60 77L76 80L85 96L77 93L74 99L65 83Z" />
          <path d="M32 70Q50 79 68 70L70 79Q50 90 30 79Z" />
          <path
            d="M36 76Q50 82 64 76"
            fill="none"
            stroke="white"
            strokeWidth="1.3"
          />
        </g>
      )}
      {Array.from({ length: stage }, (_, i) => (
        <path
          key={i}
          transform={'translate(' + (31 + i * 9) + ' 85)'}
          d="M0 -4 1 -1 4 -1 2 1 3 4 0 2 -3 4 -2 1 -4 -1 -1 -1Z"
          fill="#ffdb69"
          strokeWidth=".6"
        />
      ))}
    </g>
  )
}
export function Avatar({ person, mood, live = false, still = false }) {
  const ref = useRef()
  const [gaze, set] = useState([0, 0])
  useEffect(() => {
    if (
      !live ||
      still ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    function follow(e) {
      const b = ref.current.getBoundingClientRect()
      set([
        Math.sign(e.clientX - b.left - b.width / 2) * 1.7,
        Math.sign(e.clientY - b.top - b.height / 2),
      ])
    }
    window.addEventListener('pointermove', follow)
    return () => window.removeEventListener('pointermove', follow)
  }, [live, still])
  return (
    <span className="avatar" ref={ref} aria-hidden="true">
      <svg aria-hidden="true" viewBox="0 -1 100 113">
        <Portrait
          person={person}
          mood={mood}
          dx={live && !still ? gaze[0] : 0}
          dy={live && !still ? gaze[1] : 0}
        />
      </svg>
    </span>
  )
}
export function Studio({ draft, edit, L }) {
  const v = avatarDefaults(draft)
  const field = (k, x) => edit({ ...v, [k]: x })
  const groups = [
    ['tone', L('Skin tone', 'Teint', 'لون البشرة'), tones],
    ['hairColor', L('Hair color', 'Cheveux', 'لون الشعر'), hairColors],
    ['shirt', L('Jersey', 'Maillot', 'القميص'), jerseys],
  ]
  const pick = (a) => a[Math.floor(Math.random() * a.length)]
  return (
    <div className="studio">
      <div className="preview">
        <Avatar person={v} />
        <button
          type="button"
          className="link"
          onClick={() =>
            edit({
              ...v,
              tone: pick(tones),
              hair: pick([0, 1, 2, 3, 4]),
              hairColor: pick(hairColors),
              shirt: pick(jerseys),
              headgear: pick([0, 1, 2, 3, 4]),
              glasses: Math.random() < 0.5,
            })
          }
        >
          <Shuffle size={17} />
          {L('Randomize', 'Aléatoire', 'عشوائي')}
        </button>
      </div>
      <div>
        {groups.map(([k, name, colors]) => (
          <div className="swatches" key={k}>
            <b>{name}</b>
            <div>
              {colors.map((c, i) => (
                <button
                  type="button"
                  key={c}
                  aria-label={name + ' ' + (i + 1)}
                  aria-pressed={v[k] === c}
                  style={{ '--swatch': c }}
                  onClick={() => field(k, c)}
                />
              ))}
              <input
                aria-label={name}
                type="color"
                value={v[k]}
                onChange={(e) => field(k, e.target.value)}
              />
            </div>
          </div>
        ))}
        {[
          [
            'hair',
            L('Hairstyle', 'Coiffure', 'التسريحة'),
            [
              L('Short', 'Court', 'قصير'),
              L('Curls', 'Boucles', 'مجعد'),
              L('Long', 'Long', 'طويل'),
              L('Spikes', 'Pointes', 'شائك'),
              L('Shaved', 'Rasé', 'حليق'),
            ],
          ],
          [
            'headgear',
            L('Headwear', 'Couvre-chef', 'غطاء الرأس'),
            [
              L('None', 'Aucun', 'بدون'),
              L('Beanie', 'Bonnet', 'قبعة صوفية'),
              L('Cap', 'Casquette', 'قبعة'),
              L('Helmet', 'Casque', 'خوذة'),
              L('Crown', 'Couronne', 'تاج'),
            ],
          ],
        ].map(([k, name, opts]) => (
          <label key={k}>
            {name}
            <select value={v[k]} onChange={(e) => field(k, +e.target.value)}>
              {opts.map((x, i) => (
                <option value={i} key={x}>
                  {x}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          {L('Scarf', 'Écharpe', 'وشاح')}
          <select
            value={v.scarf || 0}
            onChange={(e) => field('scarf', +e.target.value)}
          >
            {[
              L('None', 'Aucun', 'بدون'),
              L('Coral', 'Corail', 'مرجاني'),
              L('Jade', 'Jade', 'يشم'),
              L('Gold', 'Or', 'ذهبي'),
            ].map((name, i) => (
              <option key={i} value={i} disabled={i > (v.stage || 0)}>
                {name}
                {i ? ' · ' + [0, 400, 900, 1400][i] + ' XP' : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          {L('Glasses', 'Lunettes', 'نظارات')}
          <input
            type="checkbox"
            checked={v.glasses}
            onChange={(e) => field('glasses', e.target.checked)}
          />
        </label>
        <label>
          {L('Jersey number', 'Numéro', 'رقم القميص')}
          <select
            value={v.number}
            onChange={(e) => field('number', +e.target.value)}
          >
            {Array.from({ length: 99 }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
