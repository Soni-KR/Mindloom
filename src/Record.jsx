import React, { useId, useRef, useState, useEffect } from 'react'
import { Download, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Portrait } from './Avatar'
import { domains, accuracy } from './model'
import { games } from './boards'
import { quests } from './journey'
import { dateKey, ledger, season } from './season'
import './record.css'
export function PlayerCard({
  t,
  L,
  person,
  twin,
  a,
  checks,
  locale,
  customize,
  journal,
}) {
  const ref = useRef(),
    id = useId().replaceAll(':', '')
  const [mode, view] = useState(0)
  const run = mode ? checks.at(-mode) : null
  const results = twin.map(({ d, n, score }) =>
    mode ? accuracy(run.filter((r) => r.d === d)) : n ? score : '—',
  )
  const label = mode
    ? L('Checkpoint', 'Bilan', 'اختبار')
    : L('Brain Twin', 'Profil', 'الملف')
  const path =
    'M150 6Q196 26 273 29L292 64 281 318Q272 362 150 397Q28 362 19 318L8 64 27 29Q104 26 150 6Z'
  const colors = [
    ['#fff6c5', '#e0a64c', '#64371b'],
    ['#e2f6ff', '#83acda', '#162c60'],
    ['#f6ebff', '#cf98ff', '#472778'],
    ['#c2ffec', '#55d3c9', '#143558'],
  ][person.stage]
  function download() {
    const blob = new Blob(
      [new XMLSerializer().serializeToString(ref.current)],
      { type: 'image/svg+xml;charset=utf-8' },
    )
    const url = URL.createObjectURL(blob),
      link = document.createElement('a')
    link.href = url
    link.download = 'Mindloom-' + person.name + '.svg'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  return (
    <section className="player">
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 300 405"
        role="img"
        aria-label={
          person.name +
          ' · ' +
          label +
          ' · ' +
          domains.map((d) => t(5 + d) + ' ' + results[d]).join(', ')
        }
        fontFamily="Arial,sans-serif"
        textAnchor="middle"
        fontWeight="800"
        fill={colors[2]}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {[1, 0, 1, 0, 1].map((c, i) => (
              <stop key={i} offset={i / 4} stopColor={colors[c]} />
            ))}
          </linearGradient>
          <clipPath id={id + 'cut'}>
            <path d={path} />
          </clipPath>
        </defs>
        <path
          d={path}
          fill={'url(#' + id + ')'}
          stroke={colors[2]}
          strokeWidth="3"
        />
        <g clipPath={'url(#' + id + 'cut)'}>
          {Array.from({ length: 19 }, (_, i) => (
            <path
              key={i}
              d={'M-30 ' + (30 + i * 17) + 'L315 ' + (350 - i * 18)}
              stroke="white"
              strokeOpacity=".28"
              strokeWidth="5"
            />
          ))}
          <circle cx="161" cy="145" r="101" fill="white" fillOpacity=".23" />
          <path
            d={path}
            transform="translate(6 8) scale(.96)"
            fill="none"
            stroke={colors[2]}
            strokeWidth="1.5"
          />
          <text x="57" y="84" fontSize="40">
            {a.level}
          </text>
          <text x="57" y="102" fontSize="13">
            {t(25)}
          </text>
          <text x="150" y="42" fontSize="11" letterSpacing="3">
            MINDLOOM
          </text>
          <g transform="translate(89 51) scale(1.46)">
            <Portrait person={person} />
          </g>
          <rect x="18" y="205" width="264" height="36" fill={colors[2]} />
          <text
            x="150"
            y="230"
            fontSize={person.name.length > 14 ? 17 : 22}
            fill="#fff"
          >
            {person.name}
          </text>
          <path d="M150 251v85M48 344h204" stroke={colors[2]} opacity=".5" />
          {results.map((r, i) => (
            <g
              key={i}
              transform={
                'translate(' +
                (i % 2 ? 207 : 90) +
                ' ' +
                (270 + Math.floor(i / 2) * 29) +
                ')'
              }
            >
              <text x="-28" fontSize="20">
                {r}
              </text>
              <text x="22" fontSize="14">
                {['MEM', 'ATT', 'FLX', 'SPD', 'RSN', 'PLN'][i]}
              </text>
            </g>
          ))}
          <text x="150" y="364" fontSize="13">
            {label} ·{' '}
            {mode
              ? new Date(run[0].id).toLocaleDateString(locale)
              : a.xp + ' XP'}
          </text>
        </g>
      </svg>
      <div>
        <div className="line">
          <h2>{L('Player card', 'Carte joueur', 'بطاقة اللاعب')}</h2>
          <button className="link" onClick={customize}>
            {L('Edit avatar', 'Modifier', 'تعديل الشخصية')}
          </button>
        </div>
        <label>
          {L('Card view', 'Affichage', 'عرض البطاقة')}
          <select value={mode} onChange={(e) => view(+e.target.value)}>
            <option value="0">{t(1)}</option>
            {checks
              .slice()
              .reverse()
              .map((rs, i) => (
                <option key={rs[0].id} value={i + 1}>
                  {L('Checkpoint', 'Bilan', 'اختبار')} ·{' '}
                  {new Date(rs[0].id).toLocaleString(locale)}
                </option>
              ))}
          </select>
        </label>
        <small>
          {mode
            ? L(
                'Fixed level 3 · accuracy on three rounds per skill',
                'Niveau 3 · précision sur trois tours par capacité',
                'المستوى الثالث · دقة ثلاث جولات لكل مهارة',
              )
            : L(
                'Training estimates out of 100. A dash means no evidence yet.',
                'Estimations sur 100. Un tiret indique une absence de données.',
                'تقديرات من 100. الشرطة تعني عدم توفر بيانات بعد.',
              )}
        </small>
        <div className="scores">
          {twin.map(({ d, n, spread }) => (
            <div key={d}>
              <span>{t(5 + d)}</span>
              <b dir="ltr">
                {results[d]}
                {!mode && n > 0 ? ' ± ' + spread : ''}
              </b>
            </div>
          ))}
        </div>
        <small>
          {Object.values(journal).filter((x) => x.finished).length}{' '}
          {L('quests completed', 'quêtes terminées', 'مغامرات مكتملة')} ·{' '}
          {checks.length} {L('checkpoints', 'bilans', 'اختبارات')}
        </small>
        <button className="link" onClick={download}>
          <Download size={17} />
          {L('Download card', 'Télécharger la carte', 'تحميل البطاقة')}
        </button>
      </div>
    </section>
  )
}
export function Heatmap({
  t,
  L,
  locale,
  history,
  checks,
  journal,
  arcade,
  sky,
}) {
  const [year, setYear] = useState(0),
    [key, select] = useState(dateKey(Date.now()))
  const days = ledger(history, checks, {
      ...journal,
      'Lantern Trail:Sky': sky || {},
      ...Object.fromEntries(
        Object.entries(arcade || {}).map(([i, x]) => [games[i] + ':Arcade', x]),
      ),
    }),
    cells = season(days, year)
  const now = dateKey(Date.now()),
    first = cells[0].date,
    offset = (first.getDay() + 6) % 7
  const cols = Math.ceil((cells.length + offset) / 7)
  const active = cells.filter((c) => c.count)
  const ix = cells.findIndex((c) => c.key === key),
    chosen = cells[ix] || cells.filter((c) => c.key <= now).at(-1) || cells[0]
  const box = useRef(),
    today = new Date().getFullYear()
  const years = Array.from(
    new Set([
      today,
      today - 1,
      ...Array.from(days.keys(), (x) => Number(x.slice(0, 4))),
    ]),
  ).sort((a, b) => b - a)
  useEffect(() => {
    const el = box.current
    el.scrollLeft = el.scrollWidth
  }, [year])
  function move(n, focus) {
    const i = cells.indexOf(chosen) + n
    if (!cells[i] || cells[i].key > now) return
    select(cells[i].key)
    if (focus)
      box.current.querySelector('[data-day="' + cells[i].key + '"]').focus()
  }
  const display = (d) =>
    d.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  return (
    <section className="season">
      <div className="line">
        <h2>
          <CalendarDays size={20} />
          {L('Daily activity', 'Activité quotidienne', 'النشاط اليومي')}
        </h2>
        <select
          aria-label={L('Period', 'Période', 'الفترة')}
          value={year}
          onChange={(e) => {
            setYear(+e.target.value)
            select(
              +e.target.value && +e.target.value !== today
                ? e.target.value + '-12-31'
                : now,
            )
          }}
        >
          <option value="0">
            {L('Last 365 days', '365 derniers jours', 'آخر 365 يومًا')}
          </option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
      <p>
        {active.length} {t(57)} · {cells.reduce((n, x) => n + x.count, 0)}{' '}
        {L('activities', 'activités', 'أنشطة')}
      </p>
      <div ref={box} className="calendar-window" dir="ltr">
        <div className="matrix" style={{ '--cols': cols }}>
          {[0, 2, 4, 6].map((n) => (
            <small key={n} style={{ gridColumn: 1, gridRow: n + 2 }}>
              {new Date(2026, 0, 5 + n).toLocaleDateString(locale, {
                weekday: 'short',
              })}
            </small>
          ))}
          {cells.map(({ key: k, date, count, tier }, i) => {
            const col = Math.floor((i + offset) / 7) + 2,
              desc =
                display(date) +
                ' · ' +
                count +
                ' ' +
                L('activities', 'activités', 'أنشطة')
            return (
              <React.Fragment key={k}>
                {date.getDate() === 1 && col < cols && (
                  <small style={{ gridRow: 1, gridColumn: col + ' / span 2' }}>
                    {date.toLocaleDateString(locale, { month: 'short' })}
                  </small>
                )}
                <button
                  data-day={k}
                  disabled={k > now}
                  title={desc}
                  aria-label={desc}
                  aria-pressed={k === chosen.key}
                  tabIndex={k === chosen.key ? 0 : -1}
                  data-tier={tier}
                  style={{ gridColumn: col, gridRow: ((i + offset) % 7) + 2 }}
                  onClick={() => select(k)}
                  onKeyDown={(e) => {
                    const step = {
                      ArrowRight: 7,
                      ArrowLeft: -7,
                      ArrowUp: -1,
                      ArrowDown: 1,
                    }[e.key]
                    if (step) {
                      e.preventDefault()
                      move(step, true)
                    }
                  }}
                />
              </React.Fragment>
            )
          })}
        </div>
      </div>
      <div className="legend">
        {['0', '1–2', '3–5', '6–9', '10+'].map((label, i) => (
          <small key={i}>
            <i data-tier={i} />
            {label}
          </small>
        ))}
      </div>
      <div className="dayline">
        <button
          aria-label={t(49)}
          disabled={chosen === cells[0]}
          onClick={() => move(-1)}
        >
          <ChevronLeft />
        </button>
        <div aria-live="polite">
          <b>{display(chosen.date)}</b>
          <small>
            {chosen.rows.length} {t(56)} · {accuracy(chosen.rows)} ·{' '}
            {L('Checkpoints', 'Bilans', 'اختبارات')} {chosen.checks.length} ·{' '}
            {L('Quests', 'Quêtes', 'مغامرات')} {chosen.games.length}
          </small>
          {domains.map((d) => {
            const group = chosen.rows.filter((x) => x.d === d)
            return group.length ? (
              <small key={d}>
                {t(5 + d)} · {group.length} · {accuracy(group)}
              </small>
            ) : null
          })}
          {chosen.games.map(({ slot, seconds }) => (
            <small key={slot}>
              {quests.find((q) => slot.startsWith(q.domain + ':'))?.name ||
                slot.split(':')[0]}{' '}
              · {slot.split(':')[1]} · {Math.ceil(seconds / 60)} {t(20)}
            </small>
          ))}
          {chosen.checks.map((rs) => (
            <small key={rs[0].id}>
              {L('Checkpoint', 'Bilan', 'اختبار')} · {accuracy(rs)}
            </small>
          ))}
        </div>
        <button
          aria-label={t(60)}
          disabled={chosen === cells.at(-1) || chosen.key === now}
          onClick={() => move(1)}
        >
          <ChevronRight />
        </button>
      </div>
      <small>
        {L(
          'Each answer, finished checkpoint and distinct quest mode played that day counts once.',
          'Chaque réponse, bilan terminé et mode de quête joué ce jour compte une fois.',
          'تُحسب كل إجابة واختبار مكتمل وكل نمط مغامرة لعبته في اليوم مرة واحدة.',
        )}
      </small>
    </section>
  )
}
