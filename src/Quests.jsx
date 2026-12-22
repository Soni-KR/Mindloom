import React, { lazy, Suspense, useState, useRef } from 'react'
import {
  Gamepad2,
  ArrowRight,
  Check,
  ChevronLeft,
  RotateCcw,
  Compass,
} from 'lucide-react'
import { quests, questProgress } from './journey'
import { SkyBackdrop, Lantern } from './SkyArt'
import { Portrait } from './Avatar'
import './sky.css'
import { Atlas } from './Atlas'
import { WorldLandscape } from './adventure/WorldLandscape'
import { expeditionSeed } from './adventure/expedition-games/types'
import { Avatar } from './explorer'
import { nextTier } from './QuestFit'
import { QuestFit, tierName, levelFor } from './QuestFit'
const Canvas = lazy(() =>
  import('./adventure/game-runtime/CanvasAdventureGame').then((m) => ({
    default: m.CanvasAdventureGame,
  })),
)
export function Quests({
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
}) {
  const [map, showMap] = useState(false)
  const [retry, reset] = useState(0)
  const generation = useRef(0)
  const audience = s.audience || 'junior',
    levels = audience === 'junior' ? 2 : 3
  const chosen = quests.find((q) => q.domain === slug)
  const key = (q) => q.domain + ':' + audience
  const play = (q) => {
    location.hash = 'quests/' + q.domain
    window.scrollTo(0, 0)
  }
  const record = (q) => journal[key(q)]
  const badge = (q) =>
    record(q)?.save?.complete
      ? L('Complete', 'Terminé', 'مكتمل')
      : record(q)?.save
        ? L('Resume', 'Reprendre', 'استئناف')
        : L('Play', 'Jouer', 'العب')
  if (chosen) {
    const slot = key(chosen),
      entry = record(chosen)
    const practice = () => start(best(chosen.d))
    return (
      <div className="questgame">
        <div className="line">
          <a href="#quests">
            <ChevronLeft />
            {L('All quests', 'Toutes les quêtes', 'كل المغامرات')}
          </a>
          <b>
            {t(5 + chosen.d)} · {audience === 'junior' ? 'Junior' : 'Standard'}
          </b>
        </div>
        <QuestFit entry={entry} estimate={twin[chosen.d]} {...{ t, L }} />
        {entry?.save?.complete && (
          <section className="finish">
            <Avatar person={person} mood={8} />
            <h2>
              {t(39)} · {entry.best} {L('points', 'points', 'نقطة')}
            </h2>
            <button className="primary" onClick={practice}>
              {t(11 + chosen.d)}
              <ArrowRight />
            </button>
            <button
              onClick={() => {
                saveQuest(slot, () => ({ ...entry, save: null }))
                generation.current++
                reset((x) => x + 1)
              }}
            >
              <RotateCcw />
              {L('Replay', 'Rejouer', 'إعادة اللعب')}
            </button>
          </section>
        )}
        <div dir="ltr" lang={['en', 'fr', 'ar'][s.lang]}>
          <Suspense fallback={<p>…</p>}>
            <Canvas
              key={slot + retry}
              person={person}
              lang={s.lang}
              tier={nextTier(entry, twin[chosen.d])}
              tierName={tierName(levelFor(entry, twin[chosen.d]), L)}
              practice={practice}
              practiceLabel={t(2) + ' · ' + t(11 + chosen.d)}
              domain={chosen.domain}
              audience={audience}
              seed={expeditionSeed(person.id + slot)}
              entry={entry}
              saved={entry?.save}
              reducedMotion={s[29]}
              onSave={(save) =>
                generation.current === retry &&
                saveQuest(slot, (old) => questProgress(old, save, audience))
              }
            />
          </Suspense>
        </div>
        <p>
          {chosen.description[s.lang]}{' '}
          {L(
            'Move with WASD or arrows. E interacts, Q uses the second action, Esc pauses.',
            'Flèches pour avancer, E pour agir, Q pour la seconde action, Échap pour la pause.',
            'تحرك بالأسهم واستخدم E للتفاعل وQ للإجراء الثاني وEsc للإيقاف.',
          )}
        </p>
        <button className="link" onClick={practice}>
          {t(2)} · {t(11 + chosen.d)}
          <ArrowRight />
        </button>
      </div>
    )
  }
  return (
    <>
      <div className="line questheading">
        <h1>{L('Quests', 'Quêtes', 'المغامرات')}</h1>
        <div className="toggle">
          {['junior', 'standard'].map((v, i) => (
            <button
              key={v}
              aria-pressed={v === audience}
              onClick={() => change('audience', v)}
            >
              {i ? 'Standard' : 'Junior'} · {i + 2}
            </button>
          ))}
        </div>
      </div>
      <a href="#trail" className="sky-promo">
        <SkyBackdrop banner />
        <svg className="artwork" viewBox="0 0 200 180" aria-hidden="true">
          <path
            d="M13 118 90 88 190 115 137 164 89 177 40 155Z"
            fill="#142d51"
          />
          <path
            d="M13 118 90 88 190 115 112 154Z"
            fill="#56ba9d"
            stroke="#bcf8d7"
            strokeWidth="3"
          />
          <g transform="translate(130 126) scale(1.6)">
            <Lantern lit />
          </g>
          <g transform="translate(6 16) scale(.95)">
            <Portrait person={person} mood={8} />
          </g>
        </svg>
        <div>
          <small>
            {L(
              '9 islands · Daily puzzle',
              '9 îles · Défi quotidien',
              '9 جزر · لغز يومي',
            )}
          </small>
          <h2>Lantern Trail</h2>
          <span className="invitation">
            {sky?.runs
              ? L('Continue', 'Continuer', 'متابعة')
              : L('Start the trail', 'Commencer', 'ابدأ الدرب')}{' '}
            <ArrowRight size={17} />
          </span>
        </div>
      </a>
      <div className="guide">
        <Avatar person={person} live still={s[29]} />
        <div>
          <b>
            {person.name} · {L('Try this world', 'Mon choix', 'جرب هذا العالم')}
          </b>
          <p>{quests[next.d].description[s.lang]}</p>
        </div>
        <button className="primary" onClick={() => play(quests[next.d])}>
          <Gamepad2 />
          {badge(quests[next.d])}
        </button>
      </div>
      <p>
        {L(
          'Your Brain Twin picks a world and adjusts each new sector. Each new sector cleared earns 30 XP and a first finish adds 50 XP. Only separate practice changes your estimates.',
          'Votre profil propose un monde et adapte chaque nouveau secteur. Chaque nouveau secteur rapporte 30 XP, plus 50 XP à la première victoire. Seuls les exercices modifient vos estimations. Certains messages restent en anglais.',
          'يقترح ملفك عالمًا ويكيّف كل مرحلة جديدة. تحصل على 30 نقطة لكل مرحلة جديدة و50 لأول إتمام. التدريب المنفصل فقط يغيّر تقديراتك. بعض الرسائل بالإنجليزية.',
        )}
      </p>
      <div className="line" style={{ flexWrap: 'wrap' }}>
        <a className="link" href="#arcade">
          <Gamepad2 size={20} />
          {L(
            'Pocket arcade · 6 quick games',
            'Mini-jeux · 6 défis rapides',
            'ألعاب سريعة · 6 تحديات',
          )}{' '}
          <ArrowRight size={16} />
        </a>
        <a href="#workshop" className="link">
          {L('Design an island', 'Créer une île', 'صمّم جزيرة')}{' '}
          <ArrowRight size={16} />
        </a>
        <button
          aria-pressed={map}
          className="link"
          onClick={() => showMap(!map)}
        >
          <Compass size={18} />
          {map
            ? L('List view', 'Liste', 'القائمة')
            : L('World map', 'Carte des mondes', 'خريطة العوالم')}
        </button>
      </div>
      {map ? (
        <Atlas {...{ L, record, levels, play, next }} />
      ) : (
        <div className="worlds">
          {quests.map((q) => (
            <button className="world" key={q.domain} onClick={() => play(q)}>
              <WorldLandscape world={q} />
              <div>
                <small>
                  {t(5 + q.d)} · {record(q)?.cleared || 0}/{levels} ·{' '}
                  {tierName(levelFor(record(q), twin[q.d]), L)}{' '}
                  {record(q)?.finished && <Check size={16} />}
                  {record(q)?.cleared > 0 && (
                    <b>
                      {' '}
                      ·{' '}
                      {Object.values(record(q)?.medals || {}).reduce(
                        (n, x) => n + x,
                        0,
                      )}
                      /{levels * 3} ★
                    </b>
                  )}
                </small>
                <h2>{q.name}</h2>
                <p>{q.description[s.lang]}</p>
                <span className="line">
                  <strong>{badge(q)} →</strong>
                  {record(q) && (
                    <small>
                      {L('Best', 'Record', 'الأفضل')} · {record(q).best}
                    </small>
                  )}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  )
}
export function QuestStrip({ journal, s, L, next }) {
  const mode = s.audience || 'junior'
  const q = quests[next.d]
  return (
    <a href="#quests" className="queststrip">
      <Gamepad2 size={27} />
      <span>
        {L('Play a quest', 'Lancer une quête', 'ابدأ مغامرة')}
        <small>{q.name}</small>
      </span>
      <span>
        <Compass size={18} />{' '}
        {quests.filter((q) => journal[q.domain + ':' + mode]?.finished).length}
        /6
      </span>
      <ArrowRight size={20} />
    </a>
  )
}
