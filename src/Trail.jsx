import React, { useEffect, useMemo, useState, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Lightbulb,
  RotateCcw,
  Undo2,
  Sun,
  Moon,
  Star,
  Check,
  Lock,
  Clock,
  Route,
  Medal,
  Compass,
} from 'lucide-react'
import { SkyBoard } from './SkyArt'
import {
  generate,
  replay,
  step,
  keys,
  solve,
  initial,
  complete,
  award,
  result,
  skyXP,
  count,
} from './sky'
import { dateKey } from './season'
import { challenge } from './adventure/game-runtime/challenge'
import { tierName } from './QuestFit'
import './sky.css'
const blank = (allowance) => ({ path: [], hints: 0, undos: 0, allowance })
const stars = (n) => (
  <span className="sky-stars" aria-label={n + '/3'}>
    {[1, 2, 3].map((i) => (
      <Star
        key={i}
        size={18}
        fill={i <= n ? '#ffcb51' : 'none'}
        color={i <= n ? '#ac6600' : 'currentColor'}
      />
    ))}
  </span>
)
export default function Trail({ sky, saveSky, twin, person, L, custom, edit }) {
  const [today, setToday] = useState(() => dateKey(Date.now()))
  const [hint, setHint] = useState(null),
    [notice, tell] = useState(''),
    [trace, show] = useState(false)
  const [daily, setDaily] = useState(sky.mode === 'daily')
  const timer = useRef(Date.now())
  const records = sky.records || {}
  const stage = custom?.stage ?? (daily ? 5 : sky.stage || 0)
  const id = daily ? today : String(stage)
  const b = useMemo(
    () => custom || generate(stage, daily ? id : 'campaign'),
    [id, stage, daily, custom],
  )
  const tier = custom ? 'stretch' : challenge(twin[5])
  const back = L('Back to editor', 'Retour à l’atelier', 'العودة للمحرر')
  // Keep the target fixed during a run. A fresh start uses the latest profile.
  const allowance = daily ? 0 : { guided: 4, steady: 2, stretch: 0 }[tier]
  const saved = daily ? sky.dailyRun?.id === id && sky.dailyRun : sky.runs?.[id]
  const restored =
    Array.isArray(saved?.path) &&
    (saved.path.length || saved.hints || saved.undos)
      ? replay(b, saved.path)
      : null
  const run = restored ? saved : blank(allowance)
  const s = restored || initial(b)
  const won = complete(b, s)
  const cap = b.par + run.allowance
  const previous = records[id]
  const summary = won ? result(b, run) : null
  const isGate = b.gates.length > 0
  const wait = L('Wait', 'Attendre', 'انتظر')
  const labels = [
    L('Dawn grove', 'Bois de l’aube', 'غابة الفجر'),
    L('Violet pass', 'Col violet', 'الممر البنفسجي'),
    L('Polar crown', 'Cime polaire', 'القمة القطبية'),
  ]
  const objective = won
    ? L('Trail restored', 'Sentier restauré', 'اكتمل الدرب')
    : s.lit === b.lamps.length
      ? L('Reach the arch', 'Rejoins l’arche', 'اعبر البوابة')
      : L('Light lantern', 'Allume la lanterne', 'أضئ الفانوس') +
        ' ' +
        (s.lit + 1) +
        ' / ' +
        b.lamps.length
  function clear() {
    setHint(null)
    tell('')
    show(false)
  }
  function store(update, dailyTime = sky.daily) {
    let data = { ...sky, daily: dailyTime }
    if (daily) data.dailyRun = { ...update, id }
    else data.runs = { ...sky.runs, [id]: update }
    const r = result(b, update)
    if (r) data = award(data, id, r, today)
    saveSky(data)
  }
  function choose(i) {
    clear()
    setDaily(i === 'daily')
    saveSky({
      ...sky,
      stage: i === 'daily' ? sky.stage : i,
      mode: i === 'daily' ? 'daily' : 'campaign',
    })
    window.scrollTo(0, 0)
  }
  function move(i) {
    if (won) return
    const next = step(b, s, i)
    if (!next) {
      tell(
        b.gates.includes(i)
          ? L(
              'Check the gate phase and move from a neighboring tile.',
              'Vérifie la phase et approche de la porte.',
              'تحقق من حالة البوابة واقترب منها.',
            )
          : L(
              'Choose a neighboring tile with a white rim.',
              'Choisis une case voisine bordée de blanc.',
              'اختر بلاطة مجاورة بإطار أبيض.',
            ),
      )
      return
    }
    clear()
    if (next.at !== i)
      tell(L('Portal crossed', 'Portail traversé', 'عبرت النفق'))
    else if (next.shard !== s.shard)
      tell(L('Gem recovered', 'Gemme récupérée', 'جمعت الجوهرة'))
    else if (b.lamps.indexOf(i) > s.lit)
      tell(
        L(
          'Light the earlier lanterns first.',
          'Allume les lanternes précédentes.',
          'أضئ الفوانيس السابقة أولاً.',
        ),
      )
    else if (i === b.exit && !complete(b, next))
      tell(
        L(
          'Light every lantern before returning here.',
          'Reviens après avoir allumé chaque lanterne.',
          'عد بعد إضاءة جميع الفوانيس.',
        ),
      )
    const now = Date.now()
    const dailyTime = {
      ...sky.daily,
      [today]:
        (sky.daily?.[today] || 0) +
        Math.max(0.1, Math.min(30, (now - timer.current) / 1000)),
    }
    timer.current = now
    const update = { ...run, path: [...run.path, i] }
    store(update, dailyTime)
  }
  function undo() {
    if (run.path.length && !won) {
      clear()
      store({ ...run, path: run.path.slice(0, -1), undos: run.undos + 1 })
    }
  }
  function advise() {
    const route = solve(b, s, true) || solve(b, s)
    if (!route?.length) {
      tell(
        L(
          'Undo a move to reopen the path.',
          'Annule le dernier déplacement.',
          'تراجع عن آخر خطوة.',
        ),
      )
      return
    }
    const to = route[0]
    setHint(to)
    tell(
      to === s.at
        ? wait
        : L('Follow the gold rim', 'Suis le bord doré', 'اتبع الإطار الذهبي') +
            ' · ' +
            keys[b.cells[s.at].links.indexOf(to)].toUpperCase(),
    )
    store({ ...run, hints: run.hints + 1 })
  }
  useEffect(() => {
    const check = () => {
      const now = dateKey(Date.now())
      if (today !== now) {
        setToday(now)
        clear()
      }
    }
    const interval = setInterval(check, 20000)
    return () => clearInterval(interval)
  }, [today])
  useEffect(() => {
    function input(e) {
      if (
        document.querySelector('dialog[open]') ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat
      )
        return
      const i = keys.indexOf(e.key.toLowerCase())
      if (i !== -1) move(b.cells[s.at].links[i])
      if (e.key.toLowerCase() === 'w' && isGate) move(s.at)
      if (e.key.toLowerCase() === 'u') undo()
    }
    window.addEventListener('keydown', input)
    return () => window.removeEventListener('keydown', input)
  })
  const path = trace ? solve(b, initial(b), s.shard) : null
  let pos = initial(b)
  const trail = path
    ? [
        b.start,
        ...path.flatMap((i) => {
          pos = step(b, pos, i)
          return pos.at === i ? [i] : [i, pos.at]
        }),
      ]
    : null
  return (
    <div className="trail">
      <div className="line">
        <a className="link" href="#quests">
          <ArrowLeft size={18} />
          {L('Quests', 'Quêtes', 'المغامرات')}
        </a>
        {custom ? (
          <button className="sky-daily" onClick={edit}>
            {back}
          </button>
        ) : (
          <>
            <a className="link" href="#workshop">
              {L('Design an island', 'Créer une île', 'صمّم جزيرة')}
            </a>
            <button
              className="sky-daily"
              aria-pressed={daily}
              onClick={() => choose(daily ? sky.stage || 0 : 'daily')}
            >
              <Clock size={17} />
              {daily
                ? L('Campaign', 'Campagne', 'الحملة')
                : L('Daily puzzle', 'Défi du jour', 'لغز اليوم')}{' '}
              {records[today] && <Check size={16} />}
            </button>
          </>
        )}
      </div>
      <div className="sky-shell">
        <div className="sky-play">
          <div className="sky-status">
            <span>
              {custom
                ? L('Test run', 'Test', 'تجربة')
                : daily
                  ? today
                  : labels[Math.floor(stage / 3)] + ' · ' + (stage + 1) + '/9'}
            </span>
            <span>
              {run.path.length} {L('moves', 'pas', 'خطوات')}
            </span>
          </div>
          <SkyBoard {...{ b, s, person, hint, move, L, trail }} />
          {!won && (
            <div className="sky-inputs" dir="ltr">
              {[0, 2, 4, 3, 5, 1].map((i) => {
                const to = b.cells[s.at].links[i]
                return (
                  <button
                    key={i}
                    className={hint === to ? 'lit' : ''}
                    disabled={!step(b, s, to)}
                    onClick={() => move(to)}
                  >
                    {['←', '→', '↖', '↗', '↙', '↘'][i]}
                  </button>
                )
              })}
            </div>
          )}
          <div className="sky-tools">
            <button onClick={undo} disabled={won || !run.path.length}>
              <Undo2 size={17} />
              {L('Undo', 'Annuler', 'تراجع')}
            </button>
            {isGate && (
              <button
                className={hint === s.at ? 'lit' : ''}
                onClick={() => move(s.at)}
                disabled={won}
              >
                {s.phase ? <Moon size={17} /> : <Sun size={17} />}
                {wait}
              </button>
            )}
            <button onClick={advise} disabled={won || hint !== null}>
              <Lightbulb size={17} />
              {L('Hint', 'Indice', 'تلميح')}
            </button>
            <button
              onClick={() => {
                clear()
                store(blank(allowance))
              }}
              disabled={!run.path.length && !run.hints && !run.undos}
            >
              <RotateCcw size={17} />
              {L('Reset', 'Rejouer', 'إعادة')}
            </button>
          </div>
        </div>
        <div className="sky-brief">
          <span className="eyebrow">
            <Compass size={16} /> Lantern Trail
          </span>
          <h1 aria-live="polite">{objective}</h1>
          {won ? (
            <>
              <div className="sky-results">
                {stars(summary.stars)}
                <b>
                  {summary.moves} {L('moves', 'pas', 'خطوات')}
                </b>
              </div>
              <p>
                {summary.extra === 0
                  ? L(
                      'Shortest route for this finish!',
                      'Trajet optimal pour cette arrivée !',
                      'أقصر مسار لهذه النهاية!',
                    )
                  : L(
                      'Extra moves above the shortest route',
                      'Pas de plus que le trajet optimal',
                      'خطوات زائدة عن المسار الأمثل',
                    ) +
                    ' · ' +
                    summary.extra}
              </p>
              <button className="link" onClick={() => show(!trace)}>
                <Route size={17} />
                {trace
                  ? L('Hide route', 'Masquer', 'إخفاء')
                  : L('Show shortest route', 'Trajet optimal', 'عرض أقصر مسار')}
              </button>
              {trace && (
                <small dir="ltr">
                  {path
                    .map((i, j) => {
                      let state = replay(b, path.slice(0, j))
                      return state.at === i
                        ? 'W'
                        : keys[b.cells[state.at].links.indexOf(i)].toUpperCase()
                    })
                    .join(' → ')}
                </small>
              )}
              {custom ? (
                <button className="primary" onClick={edit}>
                  {back}
                </button>
              ) : !daily && stage < 8 ? (
                <button className="primary" onClick={() => choose(stage + 1)}>
                  {L('Next island', 'Île suivante', 'الجزيرة التالية')}
                  <ArrowRight size={16} />
                </button>
              ) : (
                <a href="#quests" className="link">
                  {L(
                    'Return to quests',
                    'Retour aux quêtes',
                    'العودة للمغامرات',
                  )}{' '}
                  →
                </a>
              )}
            </>
          ) : (
            <>
              <p>
                {L(
                  'Hop to a white-edged tile. Light the lanterns in order, then enter the arch on the far side.',
                  'Saute sur une case bordée de blanc. Allume les lanternes dans l’ordre puis franchis l’arche en face.',
                  'انتقل إلى بلاطة بإطار أبيض. أضئ الفوانيس بالترتيب ثم اعبر البوابة المقابلة.',
                )}
              </p>
              {isGate && (
                <p>
                  {L(
                    'Sun and moon gates alternate after each move. Wait to switch.',
                    'Les portes soleil et lune alternent à chaque pas. Attends pour changer.',
                    'تتناوب بوابات الشمس والقمر بعد كل حركة. انتظر للتبديل.',
                  )}{' '}
                  <b>{s.phase ? '☾' : '☀'}</b>
                </p>
              )}
              {b.warps.length > 0 && (
                <p>
                  {L(
                    'Violet portals jump to their twin.',
                    'Les portails violets sont reliés.',
                    'الأنفاق البنفسجية تنقلك إلى نظيرها.',
                  )}
                </p>
              )}
              <div role="status" className="sky-tip">
                {notice}
              </div>
            </>
          )}
          <div className="sky-goals">
            {[
              [won, L('Finish the trail', 'Terminer le sentier', 'أكمل الدرب')],
              [
                s.shard,
                L('Collect the pink gem', 'Gemme rose', 'اجمع الجوهرة الوردية'),
              ],
              [
                summary?.stars === 3,
                L('Both in ≤', 'Les deux en ≤', 'كلاهما في ≤') +
                  ' ' +
                  cap +
                  ' · ' +
                  L('no hints', 'sans indice', 'دون تلميح'),
              ],
            ].map(([yes, text]) => (
              <div key={text}>
                <Star size={16} fill={yes ? '#fec84e' : 'none'} />
                {text}
              </div>
            ))}
          </div>
          <small>
            {custom
              ? L('Workshop · no XP', 'Atelier · sans XP', 'المحرر · بلا نقاط')
              : daily
                ? L(
                    'Daily · same route for everyone',
                    'Défi identique pour tous',
                    'لغز موحد للجميع',
                  )
                : L('Planning', 'Planification', 'التخطيط') +
                  ' · ' +
                  tierName(
                    ['stretch', 'steady', 'guided'][run.allowance / 2],
                    L,
                  ) +
                  ' · +' +
                  run.allowance}
          </small>
          {previous && (
            <small>
              {L('Personal best', 'Record', 'أفضل نتيجة')} · {previous.stars} ★
              · {previous.moves} {L('moves', 'pas', 'خطوات')}
            </small>
          )}
          <small dir="ltr">
            Q ↖ · E ↗ · A ← · D → · Z ↙ · C ↘ {isGate ? '· W ◷' : ''}
          </small>
        </div>
      </div>
      {!custom && (
        <section className="sky-path">
          <div className="line">
            <h2>
              <Medal size={20} />
              {L('Island trail', 'Parcours', 'مسار الجزر')}
            </h2>
            <b>{skyXP(sky)} XP</b>
          </div>
          <div>
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                disabled={i > 0 && !records[i - 1]}
                aria-current={!daily && i === stage ? 'step' : undefined}
                onClick={() => choose(i)}
              >
                <b>{i + 1}</b>
                {i > 0 && !records[i - 1] ? (
                  <Lock size={15} />
                ) : (
                  stars(records[i]?.stars || 0)
                )}
              </button>
            ))}
          </div>
          <small>
            {L(
              'Each new star earns 10 XP. The daily puzzle changes at local midnight.',
              'Chaque nouvelle étoile rapporte 10 XP. Nouveau défi à minuit.',
              'كل نجمة جديدة تمنحك 10 نقاط. يتغير اللغز عند منتصف الليل.',
            )}
          </small>
        </section>
      )}
    </div>
  )
}
