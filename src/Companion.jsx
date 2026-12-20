import React, { useState, useEffect } from 'react'
import { Studio } from './Avatar'
import { growth } from './journey'
import { Heart, Star, Sun, Moon, Gamepad2, Leaf } from 'lucide-react'
export const stageNames = (L) => [
  L('Sprout', 'Pousse', 'برعم'),
  L('Trailblazer', 'Pionnier', 'رائد'),
  L('Star Guide', 'Guide stellaire', 'دليل النجوم'),
  L('Constellation', 'Constellation', 'كوكبة'),
]
export function Friend({ person, xp, L, Avatar, customize, still }) {
  const [mood, set] = useState(null)
  const [stars, catchStar] = useState(0)
  const { stage, remaining } = growth(xp)
  const names = stageNames(L)
  return (
    <section className="friend">
      <div className="line">
        <h2>{person.name}</h2>
        <button className="link" onClick={customize}>
          {L('Customize', 'Personnaliser', 'تخصيص')}
        </button>
      </div>
      <div className="friendbody">
        <button
          className="pet"
          aria-label={L('High five', 'Tape là', 'حيّني')}
          onClick={() => set(mood === 1 ? 8 : 1)}
        >
          <Avatar
            person={person}
            mood={mood === 8 && stars < 3 ? [3, 2, 4][stars] : mood}
            live={mood == null}
            still={still}
          />
        </button>
        <div>
          <b>{names[stage]}</b>
          <small>
            {remaining
              ? remaining + ' XP → ' + names[stage + 1]
              : L('Final form', 'Forme finale', 'المرحلة النهائية')}
          </small>
          <p role="status">
            {mood === 1
              ? L('High five!', 'Tape là !', 'أحسنت!')
              : mood === 6
                ? L(
                    'Let’s rest a little.',
                    'Une petite pause.',
                    'لنسترح قليلًا.',
                  )
                : mood === 8
                  ? stars === 3
                    ? L(
                        'Three stars! We did it!',
                        'Trois étoiles ! Bravo !',
                        'ثلاث نجوم! أحسنت!',
                      )
                    : L(
                        'Catch three stars with me!',
                        'Attrape trois étoiles avec moi !',
                        'التقط ثلاث نجوم معي!',
                      )
                  : L(
                      'I grow as we practice and explore.',
                      'Je grandis avec tes progrès et tes aventures.',
                      'أنمو مع التدريب والمغامرات.',
                    )}
          </p>
        </div>
      </div>
      <div className="kit">
        {[
          [Heart, 1, L('Cheer', 'Bravo', 'شجّع')],
          [Gamepad2, 8, L('Play', 'Jouer', 'العب')],
          [Moon, 6, L('Rest', 'Repos', 'راحة')],
        ].map(([Icon, v, label]) => (
          <button
            key={v}
            aria-pressed={mood === v}
            onClick={() => {
              catchStar(0)
              set(mood === v ? null : v)
            }}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>
      {mood === 8 && (
        <div className="starplay">
          {stars < 3 ? (
            <button
              aria-label={L('Catch star', 'Attraper', 'التقط نجمة')}
              style={{ marginInlineStart: [10, 68, 35][stars] + '%' }}
              onClick={() => catchStar(stars + 1)}
            >
              <Star fill="#ffce54" />
            </button>
          ) : (
            <button onClick={() => catchStar(0)}>
              {L('Play again', 'Rejouer', 'العب مجددًا')}
            </button>
          )}
          <small>{stars}/3</small>
        </div>
      )}
    </section>
  )
}
export function Themes({ s, change, L }) {
  return (
    <div className="themes">
      <b>{L('Theme', 'Thème', 'المظهر')}</b>
      <div className="kit">
        {['Focus', 'Arcade', 'Spark'].map((v, i) => {
          const Icon = [Leaf, Gamepad2, Sun][i]
          return (
            <button
              type="button"
              key={v}
              aria-pressed={(s.theme || 0) === i}
              onClick={() => change('theme', i)}
            >
              <Icon size={18} />
              {v}
            </button>
          )
        })}
      </div>
    </div>
  )
}
export function Welcome({ person, setPeople, people, s, save, L, t, Avatar }) {
  const step = s.tour || 0
  const [draft, edit] = useState(person)
  useEffect(() => {
    if (step === 1) edit(person)
  }, [step, person.id])
  const update = (key, v) => save({ ...s, [key]: v })
  if (step === 3) return null
  return (
    <section className="tour">
      {step === 0 ? (
        <div className="line">
          <b>
            {L('Create your explorer', 'Créez votre explorateur', 'صمّم شخصيتك')}
          </b>
          <button
            className="link"
            onClick={() => {
              edit(person)
              update('tour', 1)
            }}
          >
            {L('Get started', 'Découvrir', 'ابدأ')}
          </button>
        </div>
      ) : step === 1 ? (
        <>
          <h2>1 / 2 · {L('Your explorer', 'Votre explorateur', 'شخصيتك')}</h2>
          <div className="friendbody">
            <div>
              {[['name', L('Your name', 'Votre nom', 'اسمك')]].map(
                ([k, label]) => (
                  <label key={k}>
                    {label}
                    <input
                      type="text"
                      value={draft[k]}
                      maxLength={16}
                      onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                    />
                  </label>
                ),
              )}
            </div>
          </div>
          <Studio {...{ draft, edit, L }} />
          <button
            className="primary"
            disabled={!draft.name.trim()}
            onClick={() => {
              setPeople({
                ...people,
                list: people.list.map((p) =>
                  p.id === person.id
                    ? {
                        ...draft,
                        name: draft.name.trim(),
                      }
                    : p,
                ),
              })
              update('tour', 2)
            }}
          >
            {t(60)}
          </button>
        </>
      ) : (
        <>
          <h2>2 / 2 · {L('Make it yours', 'Votre espace', 'مساحتك')}</h2>
          <Themes s={s} change={update} L={L} />
          <label>
            {t(31)}
            <select
              value={s.lang}
              onChange={(e) => update('lang', +e.target.value)}
            >
              {['English', 'Français', 'العربية'].map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t(33)}
            <select
              value={s.mode}
              onChange={(e) => update('mode', +e.target.value)}
            >
              {[34, 35, 36].map((x, i) => (
                <option key={i} value={i}>
                  {t(x)}
                </option>
              ))}
            </select>
          </label>
          <p>
            {L(
              'Play quests for XP. Practice to update your Brain Twin. Use checkpoints to compare fixed-level results.',
              'Jouez pour gagner des XP. Les exercices actualisent le profil. Comparez vos bilans à niveau fixe.',
              'العب لكسب النقاط وتدرّب لتحديث ملفك وقارن نتائج الاختبارات على مستوى ثابت.',
            )}
          </p>
          <button className="primary" onClick={() => update('tour', 3)}>
            {t(39)}
          </button>
        </>
      )}
      <button className="skip" onClick={() => update('tour', 3)}>
        {L('Skip', 'Passer', 'تخطّ')}
      </button>
    </section>
  )
}
