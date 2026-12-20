import React, { useState } from 'react'
import { FoxGrowthAdornment } from './fox/FoxGrowthAdornment'
import { stages, growth } from './journey'
import { Heart, Star, Sun, Moon, Gamepad2, Leaf } from 'lucide-react'
export const stageNames = (L) => [
  L('Sprout', 'Pousse', 'برعم'),
  L('Trailblazer', 'Pionnier', 'رائد'),
  L('Star Guide', 'Guide stellaire', 'دليل النجوم'),
  L('Constellation', 'Constellation', 'كوكبة'),
]
export function Outfit({ person }) {
  const color = person.tint || '#ad5bfa'
  return (
    <>
      <FoxGrowthAdornment
        key={person.stage + '-' + person.skin}
        stage={stages[person.stage || 0]}
        look={['color', 'calm', 'pixel'][person.skin]}
      />
      <svg
        viewBox="0 0 100 100"
        className="wear"
        aria-hidden="true"
        stroke="#442335"
        strokeWidth="1.25"
        strokeLinejoin="round"
      >
        {person.hat === 1 && (
          <g fill={color}>
            <path d="M38 21 35 8 44 14 50 5 56 14 65 8 62 21Z" />
            <rect x="38" y="20" width="24" height="4" rx="2" />
            <circle cx="50" cy="16" r="2.4" fill="#fff4bc" />
          </g>
        )}
        {person.hat === 2 && (
          <g fill={color}>
            <path d="M50 82Q27 68 35 91L50 85Q73 99 65 77Z" />
            <circle cx="50" cy="84" r="4" fill="#fff1ad" />
          </g>
        )}
        {person.hat === 3 && (
          <g fill="#dffaff40" stroke={color} strokeWidth="2.4">
            <circle cx="36" cy="51" r="11" />
            <circle cx="64" cy="51" r="11" />
            <path d="M47 50q3-3 6 0M25 49l-6-3M75 49l6-3" fill="none" />
          </g>
        )}
      </svg>
    </>
  )
}
export function StyleKit({ draft, edit, L }) {
  return (
    <>
      <div className="kit">
        {[
          L('Natural', 'Naturel', 'طبيعي'),
          L('Crown', 'Couronne', 'تاج'),
          L('Bow', 'Nœud', 'ربطة'),
          L('Glasses', 'Lunettes', 'نظارات'),
        ].map((v, hat) => (
          <button
            key={hat}
            type="button"
            aria-pressed={(draft.hat || 0) === hat}
            onClick={() => edit({ ...draft, hat })}
          >
            {v}
          </button>
        ))}
      </div>
      {draft.hat > 0 && (
        <label>
          {L('Accessory color', 'Couleur', 'لون الإكسسوار')}
          <input
            type="color"
            value={draft.tint || '#ad5bfa'}
            onChange={(e) => edit({ ...draft, tint: e.target.value })}
          />
        </label>
      )}
    </>
  )
}
export function Friend({ person, xp, L, Fox, customize, still }) {
  const [mood, set] = useState(null)
  const [stars, catchStar] = useState(0)
  const { stage, remaining } = growth(xp)
  const names = stageNames(L)
  return (
    <section className="friend">
      <div className="line">
        <h2>{person.fox}</h2>
        <button className="link" onClick={customize}>
          {L('Customize', 'Personnaliser', 'تخصيص')}
        </button>
      </div>
      <div className="friendbody">
        <button
          className="pet"
          aria-label={L('Pet your fox', 'Caresser', 'داعب الثعلب')}
          onClick={() => set(mood === 1 ? 8 : 1)}
        >
          <Fox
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
              ? L('That tickles!', 'Ça chatouille !', 'هذا يدغدغني!')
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
          [Heart, 1, L('Pet', 'Caresser', 'داعب')],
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
export function Welcome({ person, setPeople, people, s, save, L, t, Fox }) {
  const step = s.tour || 0
  const [draft, edit] = useState(person)
  const update = (key, v) => save({ ...s, [key]: v })
  if (step === 3) return null
  return (
    <section className="tour">
      {step === 0 ? (
        <div className="line">
          <b>
            {L(
              'Meet your fox and set up your space',
              'Rencontrez votre renard et personnalisez votre espace',
              'تعرّف على ثعلبك وخصّص مساحتك',
            )}
          </b>
          <button className="link" onClick={() => update('tour', 1)}>
            {L('Get started', 'Découvrir', 'ابدأ')}
          </button>
        </div>
      ) : step === 1 ? (
        <>
          <h2>1 / 2 · {L('Your companion', 'Votre compagnon', 'رفيقك')}</h2>
          <div className="friendbody">
            <Fox person={draft} mood={2} />
            <div>
              {[
                ['name', L('Your name', 'Votre nom', 'اسمك')],
                ['fox', L('Fox name', 'Nom du renard', 'اسم الثعلب')],
              ].map(([k, label]) => (
                <label key={k}>
                  {label}
                  <input
                    type="text"
                    value={draft[k]}
                    maxLength={16}
                    onChange={(e) => edit({ ...draft, [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
          </div>
          <div className="kit">
            {['Spark', 'Calm', 'Pixel'].map((v, skin) => (
              <button
                key={v}
                aria-pressed={draft.skin === skin}
                onClick={() => edit({ ...draft, skin })}
              >
                {v}
              </button>
            ))}
          </div>
          <StyleKit {...{ draft, edit, L }} />
          <button
            className="primary"
            disabled={!draft.name.trim() || !draft.fox.trim()}
            onClick={() => {
              setPeople({
                ...people,
                list: people.list.map((p) =>
                  p.id === person.id
                    ? {
                        ...draft,
                        name: draft.name.trim(),
                        fox: draft.fox.trim(),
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
