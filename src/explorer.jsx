import React, { useState, useRef, useEffect } from 'react'
import {
  Plus,
  Check,
  X,
  Flame,
  Star,
  ArrowRight,
  Medal,
  Trophy,
  CalendarDays,
  Compass,
  LockKeyhole,
  Download,
} from 'lucide-react'
import { atlasCell } from './legacy/fox-atlas.ts'
import { REGIONS } from './legacy/regions'
import { RADAR_AXES, radarPoint, radarGeometry } from './legacy/radar.ts'
import { accuracy, domains } from './model'
import './explorer.css'
import { Outfit, StyleKit } from './Companion'
const colors = [
  '#9971e8',
  '#53a8a4',
  '#d7914e',
  '#d4a638',
  '#5d8acb',
  '#ce7791',
]
const styleNames = ['Spark', 'Calm', 'Pixel']
export const local = (lang) => (en, fr, ar) => [en, fr, ar][lang]
export function Fox({ person, mood, live = false, still = false }) {
  const ref = useRef()
  const [cell, look] = useState(4)
  const [pet, react] = useState(false)
  useEffect(() => {
    if (
      !live ||
      still ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    function follow(e) {
      const box = ref.current.getBoundingClientRect()
      const axis = (n, size) => (n < 0 ? 0 : n > size ? 2 : 1)
      look(
        axis(e.clientX - box.left, box.width) +
          3 * axis(e.clientY - box.top, box.height),
      )
    }
    window.addEventListener('pointermove', follow)
    return () => window.removeEventListener('pointermove', follow)
  }, [live, still])
  const reaction = pet ? 1 : mood
  const path = ['', 'calm/', 'pixel/'][person.skin]
  return (
    <span
      className={'fox ' + (live ? 'living' : '')}
      ref={ref}
      onPointerEnter={() => live && !still && react(true)}
      onPointerLeave={() => react(false)}
      aria-hidden="true"
      style={{
        ...atlasCell(reaction ?? (still ? 4 : cell)),
        backgroundImage:
          'url(/mascots/' +
          path +
          'fox-' +
          (reaction == null ? 'directions' : 'reactions') +
          '.webp)',
      }}
    >
      <Outfit person={person} />
    </span>
  )
}
export function People({ people, person, setPeople, t, L }) {
  const dialog = useRef()
  const [draft, edit] = useState(person)
  const open = () => {
    edit(person)
    dialog.current.showModal()
  }
  function select(p) {
    const list = people.list.some((x) => x.id === p.id)
      ? people.list.map((x) => (x.id === p.id ? p : x))
      : [...people.list, p]
    dialog.current.close()
    setPeople({ list, active: p.id })
  }
  return (
    <>
      <button
        className="face"
        aria-label={L('Profiles', 'Profils', 'الملفات الشخصية')}
        onClick={open}
      >
        <Fox person={person} />
      </button>
      <dialog ref={dialog} className="profiles">
        <div className="line">
          <h2>{L('Profiles', 'Profils', 'الملفات الشخصية')}</h2>
          <button aria-label={t(40)} onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        <small>
          {L(
            'Local profiles share this browser. Anyone here can switch.',
            'Profils locaux accessibles à tous sur ce navigateur.',
            'يمكن لأي شخص يستخدم هذا المتصفح تبديل الملفات المحلية.',
          )}
        </small>
        <div className="roster">
          {people.list.map((p) => (
            <button
              key={p.id}
              aria-pressed={p.id === person.id}
              onClick={() => (p.id === person.id ? edit(p) : select(p))}
            >
              <Fox person={p} />
              {p.name}
              {p.id === person.id && <Check size={16} />}
            </button>
          ))}
          <button
            onClick={() =>
              edit({ id: crypto.randomUUID(), name: '', fox: 'Luma', skin: 0 })
            }
          >
            <Plus size={18} />
            {L('New profile', 'Nouveau profil', 'ملف جديد')}
          </button>
        </div>
        <form
          key={draft.id}
          onSubmit={(e) => {
            e.preventDefault()
            if (draft.name.trim() && draft.fox.trim())
              select({
                ...draft,
                name: draft.name.trim(),
                fox: draft.fox.trim(),
              })
          }}
        >
          <label>
            {L('Your name', 'Votre nom', 'اسمك')}
            <input
              type="text"
              required
              pattern=".*\S.*"
              maxLength={20}
              value={draft.name}
              onChange={(e) => edit({ ...draft, name: e.target.value })}
            />
          </label>
          <label>
            {L('Fox name', 'Nom du renard', 'اسم الثعلب')}
            <input
              type="text"
              required
              pattern=".*\S.*"
              maxLength={16}
              value={draft.fox}
              onChange={(e) => edit({ ...draft, fox: e.target.value })}
            />
          </label>
          <div className="skins">
            {styleNames.map((name, skin) => (
              <button
                key={name}
                type="button"
                aria-pressed={draft.skin === skin}
                onClick={() => edit({ ...draft, skin })}
              >
                <Fox
                  person={{ skin }}
                  mood={skin === draft.skin ? 2 : undefined}
                />
                {name}
              </button>
            ))}
          </div>
          <StyleKit {...{ draft, edit, L }} />
          <div className="previewfox">
            <Fox person={draft} />
          </div>
          <button className="primary">
            {L('Save profile', 'Enregistrer', 'حفظ الملف')}
          </button>
        </form>
      </dialog>
    </>
  )
}
export function Journey({ a, L, t, person }) {
  return (
    <div className="journey">
      <div>
        <Star />
        <b>
          {t(25)} {a.level}
        </b>
        <span>{a.xp} XP</span>
        <progress value={a.xp % 100} max="100" aria-label="XP" />
      </div>
      <div>
        <Flame />
        <b>{a.streak}</b>
        {L('Day streak', 'Jours de suite', 'أيام متتالية')}
      </div>
      <div>
        <Compass />
        <b>{a.covered}/6</b>
        {L('Explored', 'Explorés', 'مجالات مجرّبة')}
      </div>
    </div>
  )
}
export function MapPanel({
  t,
  L,
  twin,
  selected,
  setSelected,
  person,
  compact = false,
  open,
  start,
  best,
  icons,
}) {
  const [radar, toggle] = useState(false)
  const [range, ranges] = useState(true)
  const mapped = twin.filter((x) => x.n).length
  const data = radarGeometry(
    twin.map(({ d, score, n, spread }) => ({
      domain: RADAR_AXES[d].domain,
      estimate: n ? score / 100 : null,
      low: (score - spread) / 100,
      high: (score + spread) / 100,
    })),
  )
  const a = twin[selected]
  const label = (d) =>
    t(5 + d) +
    ' · ' +
    (twin[d].n ? twin[d].score + ' ± ' + twin[d].spread : t(52))
  const point = (i, v) => {
    const { x, y } = radarPoint(i, v)
    return x + ',' + y
  }
  const choose = (d) => {
    setSelected(d)
    if (compact) open()
  }
  return (
    <section className={'atlas ' + (compact ? 'mini' : '')}>
      <div className="line">
        <h2>
          {compact
            ? t(1)
            : L('Skill map', 'Carte des capacités', 'خريطة المهارات')}
        </h2>
        {compact ? (
          <button className="link" onClick={open}>
            {t(101)}
            <ArrowRight size={16} />
          </button>
        ) : (
          <div className="toggle">
            {[
              L('Brain', 'Cerveau', 'الدماغ'),
              L('Radar', 'Radar', 'الرادار'),
            ].map((v, i) => (
              <button
                key={i}
                aria-pressed={radar === !!i}
                onClick={() => toggle(!!i)}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mapbody">
        <div className="plot">
          {!radar ? (
            <>
              <svg viewBox="65 26 586 408" role="group" aria-label={t(1)}>
                <ellipse
                  cx="358"
                  cy="406"
                  rx="195"
                  ry="20"
                  fill="#78639e"
                  opacity=".09"
                />
                {REGIONS.map(({ path, x, y, ridge }, d) => {
                  const Icon = icons[d]
                  return (
                    <g
                      key={d}
                      role="button"
                      tabIndex={0}
                      aria-label={label(d)}
                      aria-pressed={!compact && selected === d}
                      onClick={() => choose(d)}
                      onKeyDown={(e) => {
                        if (['Enter', ' '].includes(e.key)) {
                          e.preventDefault()
                          choose(d)
                        }
                      }}
                      style={{ '--zone': colors[d] }}
                    >
                      <path d={path} fill={colors[d]} className="zone" />
                      <path
                        d={path}
                        fill="white"
                        opacity={twin[d].n ? 0.18 : 0.45}
                      />
                      <path
                        d={ridge}
                        fill="none"
                        stroke={colors[d]}
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <circle cx={x} cy={y - 4} r="26" fill="white" />
                      <Icon x={x - 15} y={y - 19} size={30} stroke="#362c51" />
                      <rect
                        x={x - 73}
                        y={y + 27}
                        width="146"
                        height="31"
                        rx="15"
                        fill="white"
                      />
                      <text
                        x={x}
                        y={y + 48}
                        textAnchor="middle"
                        fontWeight="800"
                        fontSize={t(d + 5).length > 13 ? 15 : 18}
                        fill="#302849"
                      >
                        {t(d + 5)}
                      </text>
                    </g>
                  )
                })}
              </svg>
              <div className="mapfox">
                <Fox person={person} mood={mapped === 6 ? 2 : undefined} />
              </div>
            </>
          ) : (
            <svg viewBox="0 25 360 290" aria-label={t(1)}>
              {[0.25, 0.5, 0.75, 1].map((v) => (
                <polygon
                  key={v}
                  points={domains.map((d) => point(d, v)).join(' ')}
                  fill="none"
                  stroke="#b1acc8"
                />
              ))}
              {domains.map((d) => (
                <line
                  key={d}
                  x1={180}
                  y1={168}
                  x2={radarPoint(d, 1).x}
                  y2={radarPoint(d, 1).y}
                  stroke="#b1acc8"
                />
              ))}
              <path
                d={data.path}
                fill={data.complete ? '#7456c738' : 'none'}
                stroke="#6344bb"
                strokeWidth="2"
              />
              {data.axes.map(({ point: p, range: r }, d) => {
                const v = radarPoint(d, 1),
                  Icon = icons[d]
                const x = 180 + (v.x - 180) * 1.15,
                  y = 168 + (v.y - 168) * 1.15
                return (
                  <g
                    key={d}
                    tabIndex={0}
                    role="button"
                    aria-label={label(d)}
                    aria-pressed={selected === d}
                    onClick={() => choose(d)}
                    onKeyDown={(e) => {
                      if (['Enter', ' '].includes(e.key)) {
                        e.preventDefault()
                        choose(d)
                      }
                    }}
                  >
                    {range && r && (
                      <line
                        x1={r[0].x}
                        y1={r[0].y}
                        x2={r[1].x}
                        y2={r[1].y}
                        stroke={colors[d]}
                        strokeWidth="7"
                        strokeLinecap="round"
                        opacity=".65"
                      />
                    )}
                    {p && <circle cx={p.x} cy={p.y} r="5" fill="#5135ab" />}
                    <circle
                      className="zone"
                      cx={x}
                      cy={y}
                      r={16}
                      fill={colors[d]}
                    />
                    <Icon x={x - 10} y={y - 10} size={20} stroke="#211835" />
                  </g>
                )
              })}
            </svg>
          )}
        </div>
        {!compact && (
          <div className="detail" aria-live="polite">
            <h2>{t(5 + selected)}</h2>
            <p>{t(95 + selected)}</p>
            <strong>{a.n ? a.score + ' ± ' + a.spread : t(52)}</strong>
            <small>
              {t(50)} · {a.n}
            </small>
            {radar && (
              <label>
                {L('Show uncertainty', 'Voir l’incertitude', 'عرض عدم اليقين')}
                <input
                  type="checkbox"
                  checked={range}
                  onChange={() => ranges(!range)}
                />
              </label>
            )}
            <button className="primary" onClick={() => start(best(selected))}>
              {t(11 + selected)}
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
      <small>
        {mapped}/6 ·{' '}
        {L('Domains with evidence', 'Capacités évaluées', 'مجالات لها قياسات')}
      </small>
    </section>
  )
}
export function ProgressPanel({ history, L, t, a, locale, start, best }) {
  const [filter, choose] = useState(-1)
  const [offset, selectDay] = useState(27)
  const selected = a.calendar[offset]
  const rows = history.filter((r) => filter === -1 || r.d === filter)
  const sets = [...new Set(rows.map((r) => r.id))].reverse()
  const badges = [
    [
      Star,
      L('First practice', 'Premier exercice', 'أول تدريب'),
      history.length > 0,
    ],
    [CalendarDays, L('Three days', 'Trois jours', 'ثلاثة أيام'), a.days >= 3],
    [
      Compass,
      L('All six domains', 'Six domaines', 'المجالات الستة'),
      a.covered === 6,
    ],
    [
      Flame,
      L('Seven-day streak', 'Sept jours de suite', 'سبعة أيام متتالية'),
      a.longest >= 7,
    ],
    [Trophy, '500 XP', a.xp >= 500],
  ]
  return (
    <>
      <div className="columns analytics">
        <section>
          <h2>
            <CalendarDays size={20} />
            {L('Last 28 days', '28 derniers jours', 'آخر 28 يومًا')}
          </h2>
          <div className="heat">
            {a.calendar.slice(0, 7).map(({ date }, i) => (
              <small key={i}>
                {date.toLocaleDateString(locale, {
                  weekday: locale === 'ar' ? 'short' : 'narrow',
                })}
              </small>
            ))}
            {a.calendar.map(({ date, rows }, i) => (
              <button
                key={i}
                aria-label={
                  date.toLocaleDateString(locale) +
                  ' · ' +
                  rows.length +
                  ' ' +
                  t(56)
                }
                aria-pressed={i === offset}
                data-count={Math.min(3, Math.ceil(rows.length / 3))}
                onClick={() => selectDay(i)}
              >
                {date.getDate()}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <b>
              {selected.date.toLocaleDateString(locale, {
                month: 'long',
                day: 'numeric',
              })}
            </b>{' '}
            · {selected.rows.length} {t(56)} · {accuracy(selected.rows)}
            <small>
              {[...new Set(selected.rows.map((r) => t(r.d + 11)))].join(' · ')}
            </small>
          </div>
        </section>
        <section>
          <h2>
            <Medal size={20} />
            {L('Milestones', 'Étapes', 'الإنجازات')}
          </h2>
          {badges.map(([Icon, name, yes]) => (
            <div key={name} className={'award ' + (yes ? 'won' : '')}>
              <Icon size={20} />
              {name}
              {yes ? (
                <Check aria-label={t(39)} size={18} />
              ) : (
                <LockKeyhole
                  size={16}
                  aria-label={L('Locked', 'Verrouillé', 'مقفل')}
                />
              )}
            </div>
          ))}
        </section>
      </div>
      <section>
        <div className="line">
          <h2>
            {L(
              'Practice by domain',
              'Pratique par domaine',
              'التدريب حسب المجال',
            )}
          </h2>
          <select
            aria-label={t(37)}
            value={filter}
            onChange={(e) => choose(+e.target.value)}
          >
            {[-1, ...domains].map((d) => (
              <option value={d} key={d}>
                {d < 0 ? t(38) : t(5 + d)}
              </option>
            ))}
          </select>
        </div>
        {filter === -1 ? (
          domains.map((d) => {
            const group = history.filter((r) => r.d === d),
              clean = group.filter((r) => !r.hints)
            return (
              <button key={d} className="domainrow" onClick={() => choose(d)}>
                <b>{t(5 + d)}</b>
                <span className="track">
                  <i
                    style={{
                      background: colors[d],
                      width: clean.length ? accuracy(clean) : 0,
                    }}
                  />
                </span>
                <strong>{accuracy(clean)}</strong>
                <small>
                  {group.length} {t(56)}
                </small>
              </button>
            )
          })
        ) : (
          <>
            <p>
              {t(111)} · {accuracy(rows.filter((r) => !r.hints))} · {t(59)} ×{' '}
              {rows.filter((r) => r.hints).length}
            </p>
            {sets.slice(0, 10).map((id) => {
              const group = rows.filter((r) => r.id === id)
              return (
                <div className="trend" key={id}>
                  <small>
                    {new Date(id).toLocaleDateString(locale)} · {t(25)}{' '}
                    {group[0].l + 1}
                  </small>
                  <span className="track">
                    <i style={{ width: accuracy(group) }} />
                  </span>
                  <b>{accuracy(group)}</b>
                </div>
              )
            })}
            <button className="link" onClick={() => start(best(filter))}>
              {t(11 + filter)}
              <ArrowRight size={16} />
            </button>
          </>
        )}
        <small>{filter === -1 ? t(111) : t(55) + ' · ' + t(83)}</small>
      </section>
      <a
        className="link export"
        download="mindloom-history.json"
        href={
          'data:application/json;charset=utf-8,' +
          encodeURIComponent(JSON.stringify(history))
        }
      >
        <Download size={18} />
        {L('Export history', 'Exporter l’historique', 'تصدير السجل')}
      </a>
    </>
  )
}
