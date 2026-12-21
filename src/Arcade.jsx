import React, { useEffect, useState, useRef } from 'react'
import {
  ArrowLeft,
  Play,
  RotateCcw,
  Trophy,
  Music,
  ScanEye,
  Shuffle,
  Zap,
  Cog,
  Route,
} from 'lucide-react'
import { games, boardFor, play, cells } from './boards'
import { Avatar } from './Avatar'
import { challenge } from './adventure/game-runtime/challenge'
import { tierName } from './QuestFit'
import { dateKey } from './season'
import './arcade.css'
const icons = [Music, ScanEye, Shuffle, Zap, Cog, Route]
const arrows = ['↑', '→', '↓', '←']
export default function Arcade({ t, L, person, twin, arcade, saveArcade }) {
  const [d, choose] = useState(null)
  const [s, set] = useState(null)
  const [paused, pause] = useState(false)
  const since = useRef(0),
    done = useRef(false),
    spent = useRef(0)
  const rules = [
    L(
      'Watch the tiles, then replay the sequence in order.',
      'Observez puis reproduisez la séquence.',
      'شاهد المربعات ثم كرر التسلسل بالترتيب.',
    ),
    L(
      'Find the ring with a small dot inside.',
      'Trouvez le cercle avec un point.',
      'اعثر على الدائرة التي بداخلها نقطة.',
    ),
    L(
      'Follow the arrow or choose its opposite as the rule changes.',
      'Suivez la flèche ou choisissez son opposé selon la règle.',
      'اتبع السهم أو اختر عكسه حسب القاعدة.',
    ),
    L(
      'Catch the lightning bolt before it jumps. Three misses end the run.',
      'Attrapez l’éclair avant son déplacement. Trois erreurs terminent la partie.',
      'التقط البرق قبل انتقاله. ثلاث أخطاء تنهي الجولة.',
    ),
    L(
      'Turn off every light. Each tap toggles a tile and its horizontal and vertical neighbors.',
      'Éteignez les lumières. Chaque appui inverse la case et ses voisines horizontales et verticales.',
      'أطفئ الأضواء. كل ضغطة تعكس حالة المربع وجيرانه أفقياً وعمودياً.',
    ),
    L(
      'Pick up ◆ and reach ⚑. Move one tile at a time, avoiding walls.',
      'Prenez ◆ et rejoignez ⚑. Avancez case par case sans traverser les murs.',
      'اجمع ◆ ثم صِل إلى ⚑. انتقل مربعاً واحداً وتجنب الجدران.',
    ),
  ]
  const tier = d === null ? null : challenge(twin[d])
  const level = ['guided', 'steady', 'stretch'].indexOf(tier)
  function begin() {
    done.current = false
    spent.current = 0
    since.current = Date.now()
    pause(false)
    set(boardFor(d, level))
  }
  useEffect(() => {
    const stop = () => {
      if (document.hidden || document.querySelector('dialog[open]')) pause(true)
    }
    const observer = new MutationObserver(stop)
    document
      .querySelectorAll('dialog')
      .forEach((x) =>
        observer.observe(x, { attributes: true, attributeFilter: ['open'] }),
      )
    document.addEventListener('visibilitychange', stop)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', stop)
    }
  }, [])
  useEffect(() => {
    if (!s) return
    if (paused) {
      spent.current += Date.now() - since.current
      return
    }
    if (s.phase === 'watch') {
      const id = setTimeout(
        () =>
          set(
            s.turn + 1 === s.sequence.length
              ? { ...s, turn: 0, phase: 'play' }
              : { ...s, turn: s.turn + 1 },
          ),
        1000 - s.level * 180,
      )
      return () => clearTimeout(id)
    }
    if (s.phase === 'play' && d === 3) {
      const id = setTimeout(() => set(play(s, -1)), 2400 - 600 * s.level)
      return () => clearTimeout(id)
    }
    if (s.phase !== 'play' && !done.current) {
      done.current = true
      const prev = arcade[d] || {}
      const won = s.phase === 'won'
      const key = dateKey(Date.now())
      const daily = { ...prev.daily }
      daily[key] =
        (daily[key] || 0) +
        Math.max(1, (spent.current + Date.now() - since.current) / 1000)
      saveArcade({
        ...arcade,
        [d]: {
          runs: (prev.runs || 0) + 1,
          wins: (prev.wins || 0) + Number(won),
          daily,
        },
      })
    }
  }, [s, paused])
  const back = () => {
    choose(null)
    set(null)
  }
  const ended = s && ['won', 'lost'].includes(s.phase)
  const win = s?.phase === 'won'
  return (
    <div className="arc">
      <a href="#quests" className="link">
        <ArrowLeft size={18} />
        {L('All quests', 'Toutes les quêtes', 'المغامرات')}
      </a>
      {d === null ? (
        <>
          <h1>{L('Pocket arcade', 'Mini-jeux', 'ألعاب سريعة')}</h1>
          <p>
            {L(
              'Six short challenges. First win in each earns 20 XP. Only practice answers update your estimates.',
              'Six défis courts. La première victoire de chaque jeu rapporte 20 XP. Seuls les exercices modifient vos estimations.',
              'ستة تحديات قصيرة. أول فوز في كل لعبة يمنحك 20 نقطة. التدريب فقط يحدث تقديراتك.',
            )}
          </p>
          <div className="arc-list">
            {games.map((name, i) => {
              const Icon = icons[i]
              return (
                <button key={name} onClick={() => choose(i)}>
                  <span className={'badge b' + i}>
                    <Icon />
                  </span>
                  <small>
                    {t(5 + i)} · {tierName(challenge(twin[i]), L)}
                  </small>
                  <strong>{name}</strong>
                  <span>{rules[i]}</span>
                  <b>
                    <Trophy size={16} /> {arcade[i]?.wins || 0} /{' '}
                    {arcade[i]?.runs || 0} {L('wins', 'victoires', 'انتصارات')}
                  </b>
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <section>
          <button className="link" onClick={back}>
            <ArrowLeft size={16} />
            {L('Arcade', 'Mini-jeux', 'ألعاب')}
          </button>
          <div className="arc-info">
            <Avatar person={person} mood={win ? 8 : 0} />
            <div>
              <small>
                {t(5 + d)} · {tierName(tier, L)}
              </small>
              <h2>{games[d]}</h2>
            </div>
          </div>
          <p>{rules[d]}</p>
          {!s || ended ? (
            <>
              <h2 aria-live="polite">
                {ended
                  ? win
                    ? L('Challenge cleared', 'Défi réussi', 'نجحت')
                    : L('Try again', 'Réessayez', 'حاول مجدداً')
                  : ''}
              </h2>
              <button className="primary" onClick={begin}>
                {s ? <RotateCcw size={18} /> : <Play size={18} />}
                {L('Play', 'Jouer', 'العب')}
              </button>
            </>
          ) : paused ? (
            <button
              className="primary"
              onClick={() => {
                since.current = Date.now()
                pause(false)
              }}
            >
              {L('Resume', 'Reprendre', 'استئناف')}
            </button>
          ) : (
            <>
              <div className="line">
                <b aria-live="polite">
                  {s.phase === 'watch'
                    ? L('Watch', 'Observez', 'شاهد')
                    : d < 4
                      ? s.hits +
                        ' / ' +
                        (d === 0 ? s.sequence.length : 5 + level * 2) +
                        ' · ' +
                        '♥'.repeat(3 - s.misses)
                      : (d === 5 ? 10 - level * 2 : s.sequence.length + 4) -
                        s.turn +
                        ' ' +
                        L('moves', 'coups', 'حركات')}
                </b>
                <button onClick={() => pause(true)}>
                  {L('Pause', 'Pause', 'توقف')}
                </button>
              </div>
              {d === 2 && (
                <h2 className="cue">
                  {s.reverse
                    ? L('Opposite', 'Inverse', 'عكس')
                    : L('Follow', 'Suivre', 'اتبع')}{' '}
                  <b>{arrows[s.arrow]}</b>
                </h2>
              )}
              <div dir="ltr" className={'matrix mode' + d}>
                {(d === 2 ? [0, 1, 2, 3] : cells).map((i) => {
                  const on =
                    s.phase === 'watch'
                      ? s.sequence[s.turn] === i
                      : d === 4
                        ? s.board[i]
                        : false
                  const mark =
                    d === 0 ? (
                      i + 1
                    ) : d === 1 ? (
                      i === s.target ? (
                        '⊙'
                      ) : (
                        '○'
                      )
                    ) : d === 2 ? (
                      arrows[i]
                    ) : d === 3 ? (
                      i === s.target ? (
                        'ϟ'
                      ) : (
                        '·'
                      )
                    ) : d === 4 ? (
                      on ? (
                        '✦'
                      ) : (
                        '·'
                      )
                    ) : s.position === i ? (
                      <Avatar person={person} />
                    ) : s.blocked.includes(i) ? (
                      '▧'
                    ) : i === s.supply && !s.collected ? (
                      '◆'
                    ) : i === 15 ? (
                      '⚑'
                    ) : (
                      '·'
                    )
                  return (
                    <button
                      className={on ? 'lit' : ''}
                      disabled={s.phase === 'watch'}
                      key={i}
                      onClick={() => set(play(s, i))}
                    >
                      {mark}
                    </button>
                  )
                })}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}
