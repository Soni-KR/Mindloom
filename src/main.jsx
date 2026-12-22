import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  Brain,
  Layers,
  Sparkles,
  ChartNoAxesColumn,
  Settings2,
  Clock3,
  ArrowRight,
  ChevronRight,
  ScanEye,
  Shuffle,
  Zap,
  Shapes,
  Waypoints,
  Check,
  X,
  SlidersHorizontal,
  CalendarDays,
  Flower,
  Gamepad2,
} from 'lucide-react'
import '@fontsource-variable/manrope'
import './style.css'
import { activity } from './activity'
import {
  Avatar,
  People,
  Journey,
  MapPanel,
  ProgressPanel,
  local,
} from './explorer'
import { routeQuestion } from './intent'
import { version } from './calibration'
import {
  profile,
  plan,
  rank,
  accuracy,
  coachFacts,
  domains,
  forecast,
} from './model'
import { item, check } from './items'
import { words, locales } from './words'
import { Outlook, WeekPlan, LabLink, Telemetry } from './Insights.jsx'
import { skyXP } from './sky'
const Workshop = React.lazy(() => import('./Workshop.jsx'))
const Trail = React.lazy(() => import('./Trail'))
const Arcade = React.lazy(() => import('./Arcade'))
const Research = React.lazy(() => import('./Research'))
import { storage, demo } from './demoProfile'
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('/sw.js')
    .catch((e) => console.warn('Offline cache unavailable', e))
}
import { TrailHistory } from './Debrief'
import { Pilot } from './Pilot'
import { Journal } from './QuestFit'
import { Quests, QuestStrip } from './Quests'
import { Welcome, Friend, Themes } from './Companion'
import { bonus, growth, quests } from './journey'
import { setQuestOverlayPaused } from './adventure/quest-interruption'
import './play.css'
import { PlayerCard, Heatmap } from './Record'
const nav = [House, Brain, Layers, Sparkles, ChartNoAxesColumn, Gamepad2],
  icons = [Brain, ScanEye, Shuffle, Zap, Shapes, Waypoints]
const routes = [
  'home',
  'twin',
  'training',
  'coach',
  'progress',
  'quests',
  'research',
  'arcade',
  'trail',
  'workshop',
]
const route = () =>
  Math.max(0, routes.indexOf(location.hash.slice(1).split('/')[0]))
const day = (x) => new Date(x).toDateString()
function useSaved(key, initial) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(storage.getItem(key)) ?? initial
    } catch {
      return initial
    }
  })
  const [error, fail] = useState(false)
  useEffect(() => {
    try {
      storage.setItem(key, JSON.stringify(value))
    } catch {
      fail(true)
    }
  }, [value])
  return [value, set, error]
}
function Badge({ d }) {
  const Icon = icons[d]
  return (
    <span className={'badge b' + d}>
      <Icon />
    </span>
  )
}
const Review = React.lazy(() => import('./Review'))
const Study = React.lazy(() => import('./Study'))
function App() {
  if (new URLSearchParams(location.search).get('study') === '1')
    return (
      <React.Suspense fallback={<p>…</p>}>
        <Study Game={Game} />
      </React.Suspense>
    )
  if (new URLSearchParams(location.search).get('review') === '1')
    return (
      <React.Suspense fallback={<p>…</p>}>
        <Review />
      </React.Suspense>
    )
  return <Profiles />
}
function Profiles() {
  const [people, setPeople] = useSaved('mindloom.people', {
    active: 'first',
    list: [{ id: 'first', name: 'Explorer' }],
  })
  const person = people.list.find((p) => p.id === people.active)
  return <Workspace key={person.id} {...{ people, setPeople, person }} />
}
function Workspace({ people, setPeople, person: owner }) {
  const suffix = owner.id === 'first' ? '' : '.' + owner.id
  const storeKey = 'mindloom.quests' + suffix
  const [storageError, fail] = useState(false)
  const [journal, setJournal] = useState(() => {
    try {
      return JSON.parse(storage.getItem(storeKey)) || {}
    } catch {
      return {}
    }
  })
  const saves = useRef(journal)
  function saveQuest(slot, fn) {
    const updated = { ...saves.current, [slot]: fn(saves.current[slot]) }
    saves.current = updated
    try {
      storage.setItem(storeKey, JSON.stringify(updated))
    } catch {
      fail(true)
    }
    setJournal(updated)
  }
  const [slug, world] = useState(() => location.hash.split('/')[1])
  const [checks, storeChecks, checkError] = useSaved(
    'mindloom.checkpoints' + suffix,
    [],
  )
  const [pending, collect] = useState([])
  const [selected, setSelected] = useState(0)
  const [s, save] = useSaved('mindloom.settings' + suffix, {
    lang: 0,
    mode: 2,
    fav: -1,
    count: 3,
  })
  const [sky, saveSky, skyError] = useSaved('mindloom.sky' + suffix, {})
  const [arcade, saveArcade, arcadeError] = useSaved(
    'mindloom.arcade' + suffix,
    {},
  )
  const [history, record, error] = useSaved('mindloom.history' + suffix, [])
  const [page, setPage] = useState(route),
    [session, run] = useState(null),
    [topic, ask] = useState(41),
    [domain, choose] = useState(-1)
  const dialog = useRef(),
    t = words(s.lang),
    locale = locales[s.lang]
  const change = (k, v) => save({ ...s, [k]: v })
  const twin = profile(history),
    list = plan(history, s, s.count),
    next = list[0],
    facts = coachFacts(history, next)
  const best = (d) => rank(twin, history, s).find((a) => a.d === d)
  const open = () => {
    setQuestOverlayPaused(true)
    dialog.current.showModal()
  }
  useEffect(() => () => setQuestOverlayPaused(false), [])
  function go(i) {
    run(null)
    location.hash = routes[i]
    setPage(i)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    const sync = () => {
      run(null)
      setPage(route())
      world(location.hash.split('/')[1])
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = s.lang === 2 ? 'rtl' : 'ltr'
    document.documentElement.style.fontSize = s[27] ? '125%' : '100%'
  }, [s])
  function checkpoint() {
    collect([])
    run({
      id: Date.now(),
      a: { d: 0, l: 2 },
      total: 6,
      index: 0,
      turn: 0,
      used: [],
      checkpoint: true,
    })
    window.scrollTo(0, 0)
  }
  function start(a) {
    run({
      id: Date.now(),
      a: a || next,
      total: a ? 1 : s.count,
      index: 0,
      turn: 0,
      used: [],
    })
    window.scrollTo(0, 0)
  }
  const current = session?.checkpoint
    ? pending
    : history.filter((r) => r.id === session?.id)
  function advance() {
    const { turn, index, used, a, total } = session
    if (turn < 2) return run({ ...session, turn: turn + 1 })
    if (index + 1 === total) {
      if (session.checkpoint) storeChecks([...checks, pending])
      return run({ ...session, done: true })
    }
    if (session.checkpoint)
      return run({
        ...session,
        index: index + 1,
        turn: 0,
        a: { d: index + 1, l: 2 },
      })
    const skip = [...used, a.d]
    run({
      ...session,
      index: index + 1,
      turn: 0,
      used: skip,
      a: rank(twin, history, s).find((x) => !skip.includes(x.d)),
    })
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - 6 + i)
    return { date, n: history.filter((r) => day(r.time) === day(date)).length }
  })
  const active = days.filter((x) => x.n).length
  const note = (
    <>
      <b>{t(5 + next.d)}</b> · {t(25)} {facts.level}
      <p>
        {facts.reason === 'new'
          ? t(45) + ' ' + t(5 + next.d).toLocaleLowerCase(locale) + '.'
          : t(facts.reason === 'uncertain' ? 46 : 47) + '.'}{' '}
        {t(44)} <strong>{facts.expected}%</strong>.
      </p>
    </>
  )
  const rows = (items) =>
    items.map((a) => (
      <button key={a.d} className="row" onClick={() => start(a)}>
        <Badge d={a.d} />
        <span>
          <b>{t(11 + a.d)}</b>
          <small>{t(5 + a.d)}</small>
        </span>
        <small className="end">
          {t(25)} {a.l + 1}
        </small>
        <ChevronRight size={19} />
      </button>
    ))
  const weekly = (
    <section>
      <div className="line">
        <h2>{t(22)}</h2>
        <CalendarDays size={19} />
      </div>
      <div className="week">
        {days.map(({ date, n }, i) => (
          <div key={i} title={date.toLocaleDateString(locale) + ' · ' + n}>
            <small>
              {date.toLocaleDateString(locale, {
                weekday: s.lang === 2 ? 'short' : 'narrow',
              })}
            </small>
            <span className={(n ? 'filled ' : '') + (i === 6 ? 'today' : '')}>
              {n ? <Check size={16} /> : date.getDate()}
            </span>
          </div>
        ))}
      </div>
      <small>
        {t(57)} · {active} / 7
      </small>
    </section>
  )
  const L = local(s.lang),
    a = activity(history)
  a.xp +=
    skyXP(sky) +
    bonus(journal) +
    Object.values(arcade).filter((x) => x.wins).length * 20
  a.level = 1 + Math.floor(a.xp / 100)
  const person = { ...owner, stage: growth(a.xp).stage }
  const questsLabel = L('Quests', 'Quêtes', 'المغامرات')
  const checkTitle = L('Checkpoints', 'Bilans', 'اختبارات ثابتة')
  const customize = () => document.querySelector('.face').click()
  const checksPanel = (
    <section className="checks">
      <h2>{checkTitle}</h2>
      <p>
        {L(
          '18 rounds at level 3, without hints or adaptation. Only finished checks are saved. Results stay separate from XP and your Brain Twin.',
          '18 tours au niveau 3 sans aide ni adaptation. Seuls les bilans terminés sont enregistrés, sans modifier les XP ni le profil.',
          '18 جولة في المستوى الثالث دون مساعدة أو تكيّف. تُحفظ الاختبارات المكتملة فقط بمعزل عن النقاط والتقديرات.',
        )}
      </p>
      <button className="link" onClick={checkpoint}>
        {L('Start checkpoint', 'Commencer le bilan', 'ابدأ الاختبار')}
        <ArrowRight />
      </button>
      {checks
        .slice()
        .reverse()
        .map((rows, i) => (
          <details key={rows[0].id}>
            <summary>
              {new Date(rows[0].id).toLocaleString(locale)} · {accuracy(rows)}{' '}
              {checks.length - i > 1 &&
                ' · ' + t(49) + ' ' + accuracy(checks[checks.length - i - 2])}
            </summary>
            {domains.map((d) => (
              <p key={d}>
                {t(5 + d)} · {accuracy(rows.filter((r) => r.d === d))}
              </p>
            ))}
          </details>
        ))}
    </section>
  )
  const mapProps = {
    t,
    L,
    twin,
    selected,
    setSelected,
    person,
    start,
    best,
    icons,
  }
  const journey = <Journey {...{ a, t, L }} />
  const last = history.filter((r) => r.id === history.at(-1)?.id)
  const home = (
    <>
      <div className="line heading">
        <h1>
          {L('Hello', 'Bonjour', 'مرحبًا')}
          {s.lang === 2 ? '،' : ','} <bdi>{person.name}</bdi>
        </h1>
        <span>
          {new Date().toLocaleDateString(locale, {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })}
        </span>
      </div>
      {!s[30] && (
        <Welcome {...{ person, setPeople, people, s, save, L, t, Avatar }} />
      )}
      {!s[30] && journey}
      <div className={s[30] ? '' : 'dashboard'}>
        <section className="hero">
          <button
            className="host"
            aria-label={L(
              'Edit explorer',
              'Modifier le personnage',
              'تعديل الشخصية',
            )}
            onClick={() => document.querySelector('.face').click()}
          >
            <Avatar person={person} live still={s[29]} />
            <span>{person.name}</span>
          </button>
          <div className="eyebrow">
            <Sparkles size={17} />
            {t(87)}
          </div>
          <h2>{t(18)}</h2>
          <div className="meta">
            <Clock3 size={17} /> ~{s.count} {t(20)} <span>·</span>
            <Layers size={17} />
            {s.count} {t(21)}
          </div>
          <button className="primary" onClick={() => start()}>
            {t(19)}
            <ArrowRight size={19} />
          </button>
        </section>
        {!s[30] && <MapPanel {...mapProps} compact open={() => go(1)} />}
      </div>
      <QuestStrip {...{ journal, s, L, next }} />
      <div className="columns">
        <section>
          <div className="line">
            <h2>{t(2)}</h2>
            <button className="link" onClick={open}>
              <SlidersHorizontal size={16} />
              {t(82)}
            </button>
          </div>
          {rows(list)}
          {last.length > 0 && !s[30] && (
            <button className="last" onClick={() => go(4)}>
              <span>
                {L('Last session', 'Dernière séance', 'الجلسة الأخيرة')}
                <small>
                  {new Date(last[0].id).toLocaleDateString(locale)} ·{' '}
                  {last.length} {t(56)}
                </small>
              </span>
              <span>
                {accuracy(last)}
                <small>{t(55)}</small>
              </span>
              <ChevronRight size={18} />
            </button>
          )}
        </section>
        {!s[30] && (
          <aside>
            <Friend
              {...{ person, L, Avatar, customize }}
              xp={a.xp}
              still={s[29]}
            />
            <a className="cardlink" href="#progress">
              {L(
                'My player card & activity',
                'Ma carte et mon activité',
                'بطاقتي ونشاطي',
              )}
              <ArrowRight size={18} />
            </a>
            {weekly}
            <section className="note">
              <h2>
                <Avatar person={person} mood={4} />
                {t(23)}
              </h2>
              {note}
              <button
                className="link"
                onClick={() => {
                  ask(41)
                  go(3)
                }}
              >
                {t(24)}
                <ArrowRight size={16} />
              </button>
            </section>
          </aside>
        )}
      </div>
    </>
  )
  const sessions = [...new Set(history.map((r) => r.id))].reverse()
  const summary = (rs) => (
    <div className="stats">
      {[
        [56, rs.length],
        [55, accuracy(rs)],
        [
          103,
          (rs.reduce((x, r) => x + r.ms, 0) / 60000).toFixed(1) + ' ' + t(20),
        ],
      ].map(([k, v]) => (
        <div key={k}>
          <small>{t(k)}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  )
  const pages = [
    home,
    <>
      <Outlook {...{ t, L, next, twin, best, start }} />
      <MapPanel {...mapProps} />
      <PlayerCard
        key={checks.length}
        {...{ person, t, L, a, twin, checks, journal, locale, customize }}
      />
      <WeekPlan {...{ history, s, locale, L, t, start }} />
      <p>{t(51)}</p>
      <div className="grid">
        {twin.map(({ d, n, score, spread }) => (
          <section key={d}>
            <h2>
              <Badge d={d} />
              {t(5 + d)}
            </h2>
            <p>{t(95 + d)}</p>
            <a className="domainquest" href={'#quests/' + quests[d].domain}>
              <Gamepad2 size={17} />
              {quests[d].name}
            </a>
            <strong>{n ? score + ' ± ' + spread : t(52)}</strong>
            <div className="track">
              {n > 0 && <i style={{ width: score + '%' }} />}
            </div>
            <small>
              {t(50)} · {n}
            </small>
            <button className="link" onClick={() => start(best(d))}>
              {t(11 + d)} <ArrowRight size={16} />
            </button>
          </section>
        ))}
      </div>
      <p>{t(53)}</p>
      {checksPanel}
    </>,
    <section>
      <div className="line">
        <h2>{t(38)}</h2>
        <button className="link" onClick={open}>
          {t(82)}
        </button>
      </div>
      {rows(domains.map(best))}
      <button className="link" onClick={() => go(5)}>
        <Gamepad2 />
        {questsLabel}
      </button>
    </section>,
    <section className="coach">
      <div className="mentor">
        <Avatar person={person} live still={s[29]} />
        {person.name}
      </div>
      <h2>
        <Sparkles />
        {t(23)}
      </h2>
      <div className="options">
        {[41, 42, 43].map((k) => (
          <button key={k} aria-pressed={topic === k} onClick={() => ask(k)}>
            {t(k)}
          </button>
        ))}
      </div>
      <Ask t={t} ask={ask} topic={topic} />
      <div aria-live="polite">
        {topic === 41 ? (
          <>
            {note}
            <p>
              {t(50)} · {facts.count}
              <br />
              {t(112)} · {next.gain.toFixed(3)} bits
              <br />
              {t(33)} · {t(34 + s.mode)}
              {s.fav === next.d ? ' · ' + t(113) : ''}
            </p>
            <p>{t(114)}</p>
            {rows([next])}
          </>
        ) : topic === 42 ? (
          <>
            <p>{t(90)}</p>
            <select
              aria-label={t(37)}
              value={domain < 0 ? next.d : domain}
              onChange={(e) => choose(+e.target.value)}
            >
              {domains.map((d) => (
                <option key={d} value={d}>
                  {t(d + 5)}
                </option>
              ))}
            </select>
            {(() => {
              let f = coachFacts(history, domain < 0 ? next : best(domain))
              return (
                <p>
                  {f.count
                    ? t(48) + ' ' + f.recent + ' · ' + t(49) + ' ' + f.previous
                    : t(81)}
                </p>
              )
            })()}
          </>
        ) : (
          <>
            <p>{t(80)}</p>
            {rows(list)}
            <button className="primary" onClick={() => start()}>
              {t(19)}
            </button>
          </>
        )}
      </div>
    </section>,
    <>
      {journey}
      <Heatmap {...{ t, L, locale, history, checks, journal, arcade, sky }} />
      <PlayerCard
        key={checks.length}
        {...{ person, t, L, a, twin, checks, journal, locale, customize }}
      />
      <Journal {...{ journal, L, t, change }} />
      <Telemetry {...{ journal, L, locale }} />
      <TrailHistory {...{ sky, L }} />
      <LabLink L={L} />
      <Pilot {...{ t, L, twin, history, checks, journal, locale }} />
      {summary(history)}
      {checksPanel}
      <ProgressPanel {...{ history, t, L, a, locale, start, best }} />
      {sessions.length > 0 && (
        <section>
          <h2>{t(110)}</h2>
          <small>{t(111)}</small>
          {sessions
            .slice(0, 7)
            .reverse()
            .map((id) => {
              const rs = history.filter((r) => r.id === id && !r.hints)
              return (
                <div className="trend" key={id}>
                  <small>
                    {new Date(id).toLocaleString(locale, {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </small>
                  <div className="track">
                    <i style={{ width: rs.length ? accuracy(rs) : 0 }} />
                  </div>
                  <b>{accuracy(rs)}</b>
                </div>
              )
            })}
        </section>
      )}
      {weekly}
      <section>
        <h2>{t(83)}</h2>
        {!sessions.length && <p>{t(81)}</p>}
        {sessions.map((id) => {
          const rs = history.filter((r) => r.id === id)
          return (
            <details key={id}>
              <summary>
                {new Date(id).toLocaleString(locale)} · {accuracy(rs)} ·{' '}
                {rs.length} {t(56)}
              </summary>
              {rs.map((r, i) => (
                <p key={i}>
                  {t(5 + r.d)} · {t(25)} {r.l + 1} · {r.ok ? '✓' : '×'}{' '}
                  {r.hints ? t(59) : ''} · {r.ms} ms
                </p>
              ))}
            </details>
          )
        })}
      </section>
      <button
        className="link"
        onClick={() => {
          if (
            confirm(
              L(
                'Delete this profile’s practice, checkpoints and quest saves?',
                'Supprimer les exercices, bilans et quêtes de ce profil ?',
                'حذف التدريب والاختبارات والمغامرات لهذا الملف؟',
              ),
            )
          ) {
            saveSky({})
            saveArcade({})
            record([])
            storeChecks([])
            saves.current = {}
            setJournal({})
            storage.removeItem(storeKey)
          }
        }}
      >
        {L(
          'Clear practice, checkpoints and quests',
          'Effacer les exercices, bilans et quêtes',
          'مسح التدريب والاختبارات والمغامرات',
        )}
      </button>
    </>,
    <Quests
      {...{
        s,
        change,
        t,
        L,
        person,
        next,
        best,
        start,
        journal,
        saveQuest,
        twin,
        slug,
        sky,
      }}
    />,
    <React.Suspense fallback={<p>…</p>}>
      <Research {...{ L, t }} />
    </React.Suspense>,
    <React.Suspense fallback={<p>…</p>}>
      <Arcade {...{ L, t, twin, person, arcade, saveArcade }} />
    </React.Suspense>,
    <React.Suspense fallback={<p>…</p>}>
      <Trail {...{ sky, saveSky, twin, person, L }} />
    </React.Suspense>,
    <React.Suspense fallback={<p>…</p>}>
      <Workshop {...{ sky, saveSky, person, L }} />
    </React.Suspense>,
  ]
  return (
    <div
      data-theme={s.theme || 0}
      className={(s[28] ? 'contrast ' : '') + (s[29] ? 'still' : '')}
    >
      <header>
        <div className="bar">
          <button className="brand" onClick={() => go(0)}>
            <Flower size={35} strokeWidth={2.5} />
            Mindloom
          </button>
          {!session && (
            <nav>
              {nav.map((Icon, i) => (
                <a
                  key={i}
                  href={'#' + routes[i]}
                  aria-current={page === i ? 'page' : undefined}
                >
                  <Icon size={18} />
                  {i === 5 ? questsLabel : t(i)}
                </a>
              ))}
            </nav>
          )}
          <div className="actions">
            {!session && <People {...{ people, person, setPeople, t, L }} />}
            <button className="settings" aria-label={t(26)} onClick={open}>
              <Settings2 size={22} />
            </button>
          </div>
        </div>
      </header>
      <main>
        {demo && (
          <section className="line">
            <b>
              {L(
                'Synthetic demo · resets on reload',
                'Démo simulée · réinitialisée au rechargement',
                'عرض افتراضي · يعاد ضبطه عند التحديث',
              )}
            </b>
            <a href="/">{L('Exit demo', 'Quitter', 'خروج')}</a>
          </section>
        )}
        {(error || skyError || storageError || checkError || arcadeError) && (
          <p role="alert">{t(91)}</p>
        )}
        {session ? (
          session.done ? (
            <section className="game">
              <div className="celebrate">
                <Avatar person={person} mood={8} />
                <b>
                  {session.checkpoint
                    ? checkTitle
                    : person.name + ' · +' + current.length * 10 + ' XP'}
                </b>
              </div>
              <h1>{t(75)}</h1>
              {summary(current)}
              {page === 5 && slug && (
                <button
                  className="primary"
                  onClick={() => {
                    run(null)
                    window.scrollTo(0, 0)
                  }}
                >
                  {L('Back to quest', 'Retour à la quête', 'العودة للمغامرة')}
                  <ArrowRight />
                </button>
              )}
              <button className="primary" onClick={() => go(1)}>
                {t(1)}
              </button>
              <button onClick={() => go(0)}>{t(76)}</button>
            </section>
          ) : (
            <Game
              key={[session.id, session.index, session.turn].join('-')}
              {...{ session, t, advance, checkTitle }}
              prediction={
                session.checkpoint
                  ? null
                  : forecast(twin[session.a.d], session.a.l)
              }
              exit={() => run(null)}
              submit={(r) =>
                session.checkpoint
                  ? collect([
                      ...pending,
                      { ...r, id: session.id, time: Date.now() },
                    ])
                  : record([
                      ...history,
                      { ...r, id: session.id, time: Date.now(), settings: s },
                    ])
              }
            />
          )
        ) : (
          <>
            {page > 0 && page < 5 && <h1>{t(page)}</h1>}
            {pages[page]}
          </>
        )}
        <footer>{t(54)}</footer>
      </main>
      <dialog
        ref={dialog}
        onClose={() => setQuestOverlayPaused(false)}
        aria-label={t(26)}
      >
        <div className="line">
          <h2>{t(26)}</h2>
          <button aria-label={t(40)} onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        {[
          ['lang', 31, ['English', 'Français', 'العربية']],
          ['count', 32, [1, 2, 3, 4, 5, 6].map((n) => '~' + n + ' ' + t(20))],
          ['mode', 33, [34, 35, 36].map(t)],
          ['fav', 37, [38, 5, 6, 7, 8, 9, 10].map(t)],
        ].map(([k, label, opts]) => (
          <label key={k}>
            {t(label)}
            <select value={s[k]} onChange={(e) => change(k, +e.target.value)}>
              {opts.map((v, i) => (
                <option
                  key={i}
                  value={i + (k === 'count' ? 1 : k === 'fav' ? -1 : 0)}
                >
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
        <Themes {...{ s, change, L }} />
        {!session && (
          <button
            className="link"
            onClick={() => {
              save({ ...s, tour: 1, 30: false })
              dialog.current.close()
              go(0)
            }}
          >
            {L('Guided setup', 'Configuration guidée', 'الإعداد الموجّه')}
          </button>
        )}
        {[27, 28, 29, 30].map((k) => (
          <label key={k}>
            {t(k)}
            <input
              type="checkbox"
              checked={!!s[k]}
              onChange={() => change(k, !s[k])}
            />
          </label>
        ))}
        <button className="primary" onClick={() => dialog.current.close()}>
          {t(39)}
        </button>
      </dialog>
    </div>
  )
}
function Ask({ t, ask, topic }) {
  const [status, set] = useState(0)
  async function send(e) {
    e.preventDefault()
    const question = e.target.elements.question.value.trim()
    if (!question) return
    set(1)
    try {
      let intent = routeQuestion(question)
      if (!intent) {
        const r = await fetch('/api/coach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question }),
        })
        intent = (await r.json()).intent
      }
      const id = ['why', 'progress', 'routine', 'other'].indexOf(intent)
      if (id < 0) throw Error()
      if (id === 3) return set(108)
      ask(41 + id)
      set(41 + id)
    } catch {
      set(107)
    }
  }
  return (
    <form onSubmit={send}>
      <small>{t(109)}</small>
      <div className="line">
        <input
          type="text"
          name="question"
          maxLength={240}
          required
          aria-label={t(105)}
          placeholder={t(105)}
        />
        <button disabled={status === 1}>{t(106)}</button>
      </div>
      <p role="status">
        {status === 1
          ? '…'
          : status >= 107
            ? t(status)
            : status === topic
              ? t(status)
              : ''}
      </p>
    </form>
  )
}
function Game({ session, t, submit, advance, exit, checkTitle, prediction }) {
  const [before] = useState(prediction)
  const { a, turn, index, total } = session,
    { d, l } = a
  const [q] = useState(() =>
      item(a, turn, prediction == null ? null : session.id + index),
    ),
    [preview, show] = useState(!d),
    [digits, type] = useState([]),
    [hint, help] = useState(false),
    [result, set] = useState(null),
    [start] = useState(() => performance.now())
  const title = useRef(),
    forward = useRef()
  useEffect(() => {
    title.current.focus()
  }, [])
  useEffect(() => {
    if (result !== null) forward.current.focus()
  }, [result])
  const format = (x) =>
    x === 'odd'
      ? t(73)
      : x === 'even'
        ? t(74)
        : Array.isArray(x)
          ? x.join(' ')
          : x
  function answer(v) {
    if (result !== null) return
    if (!d) {
      v = [...digits, v]
      type(v)
      if (v.length < q.answer.length) return
    }
    const ok = check(q, v)
    set(ok)
    submit({
      ...(before && !hint
        ? { prediction: { version, raw: before.raw, chance: before.chance } }
        : {}),
      d,
      l,
      ok,
      ms: Math.round(performance.now() - start),
      hints: +hint,
      error: ok ? null : q.key,
      attempts: 1,
      input: v,
      expected: q.answer,
      stimulus: q.prompt,
    })
  }
  const last = turn === 2 && index + 1 === total
  return (
    <section className="game">
      <div className="line">
        <small>
          {session.checkpoint && checkTitle + ' · '}
          {index + 1}/{total} · {t(78)} {turn + 1}/3 · {t(25)} {l + 1}
        </small>
        <button onClick={exit}>
          {t(77)} <X size={17} />
        </button>
      </div>
      <h1 tabIndex="-1" ref={title}>
        {t(11 + d)}
      </h1>
      <p>
        {t([preview ? 65 : 66, 67, q.key === 'shape' ? 69 : 68, 70, 71, 72][d])}
      </p>
      <div className="prompt" dir="ltr">
        {!d && !preview
          ? q.answer.map((_, i) => digits[i] ?? '_').join(' ')
          : q.prompt}
      </div>
      {result !== null ? (
        <div role="status">
          <h2>
            {result ? t(62) : t(63) + ' · '}{' '}
            {!result && <b dir="ltr">{format(q.answer)}</b>}
          </h2>
          {q.explanation && <p dir="ltr">{q.explanation}</p>}
          <button ref={forward} className="primary" onClick={advance}>
            {t(last ? 61 : 60)}
            <ArrowRight />
          </button>
        </div>
      ) : preview ? (
        <button className="primary" onClick={() => show(false)}>
          {t(64)}
        </button>
      ) : (
        <>
          <div dir="ltr" className={'choices ' + (!d ? 'digits' : '')}>
            {q.options.map((v) => (
              <button key={v} onClick={() => answer(v)}>
                {format(v)}
              </button>
            ))}
          </div>
          {!d && (
            <button
              disabled={!digits.length}
              onClick={() => type(digits.slice(0, -1))}
            >
              {t(79)}
            </button>
          )}
          {!session.checkpoint && (
            <button onClick={() => help(true)}>{t(59)}</button>
          )}
          {hint && (
            <p role="status">
              {t(63)} · <b dir="ltr">{format(q.answer)}</b>
              <br />
              {t(89)}
            </p>
          )}
        </>
      )}
    </section>
  )
}
createRoot(document.getElementById('root')).render(<App />)
