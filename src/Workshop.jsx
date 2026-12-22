import React, { useState, useMemo } from 'react'
import { ArrowLeft, Play, Undo2, RotateCcw, Copy, Shuffle } from 'lucide-react'
import { SkyBoard } from './SkyArt'
import { initial } from './sky'
import { decode, starter, swap, encode } from './islandCodes.js'
import Trail from './Trail'

export default function Workshop({ sky, saveSky, person, L }) {
  const [selected, pick] = useState(null),
    [history, setHistory] = useState([]),
    [game, test] = useState(null),
    [message, tell] = useState(''),
    [input, type] = useState('')
  const b = useMemo(
    () => decode(sky.design) || decode(starter(0)),
    [sky.design],
  )
  const current = encode(b)
  function change(next, undo = false) {
    if (next !== current) {
      setHistory(undo ? history.slice(0, -1) : [...history.slice(-29), current])
      saveSky({ ...sky, design: next })
    }
    tell('')
    pick(null)
  }
  function move(id) {
    if (selected === null) {
      pick(id)
      tell('')
    } else change(swap(b, selected, id))
  }
  function load() {
    const next = input.trim().toUpperCase()
    const parsed = decode(next)
    if (!parsed?.par) {
      tell(
        L(
          'Check the code. The island must be solvable.',
          'Vérifie le code et le trajet.',
          'تحقق من الرمز وإمكانية الحل.',
        ),
      )
      return
    }
    change(next)
    type('')
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(current)
      tell(L('Code copied', 'Code copié', 'نُسخ الرمز'))
    } catch {
      tell(
        L(
          'Select the code to copy it.',
          'Sélectionne le code à copier.',
          'اختر الرمز لنسخه.',
        ),
      )
    }
  }
  if (game)
    return (
      <Trail
        {...{ person, L }}
        custom={b}
        sky={game}
        saveSky={test}
        edit={() => test(null)}
      />
    )
  const names = [
    L('Grove', 'Bosquet', 'الغابة'),
    L('Gates', 'Portes', 'البوابات'),
    L('Portals', 'Portails', 'الأنفاق'),
  ]
  return (
    <div className="workshop trail">
      <div className="line">
        <a href="#trail" className="link">
          <ArrowLeft size={17} /> Lantern Trail
        </a>
        <div className="kits">
          {names.map((name, i) => (
            <button
              key={i}
              aria-pressed={b.stage === i * 3}
              onClick={() => {
                if (i * 3 !== b.stage) change(starter(i * 3))
              }}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="sky-shell">
        <div className="sky-play">
          <div className="sky-status" role="status">
            <span>
              {selected === null
                ? L('Pick a tile', 'Choisis une case', 'اختر بلاطة')
                : L(
                    'Pick a second tile',
                    'Choisis la seconde',
                    'اختر بلاطة أخرى',
                  )}
            </span>
          </div>
          <SkyBoard
            {...{ person, b, L, move }}
            editing
            s={initial(b)}
            hint={selected}
          />
          <div className="sky-tools">
            <button
              disabled={!history.length}
              onClick={() => change(history.at(-1), true)}
            >
              <Undo2 size={16} />
              {L('Undo', 'Annuler', 'تراجع')}
            </button>
            <button
              disabled={current === starter(b.stage)}
              onClick={() => change(starter(b.stage))}
            >
              <RotateCcw size={16} />
              {L('Reset', 'Réinitialiser', 'إعادة')}
            </button>
          </div>
        </div>
        <div className="sky-brief">
          <span className="eyebrow">
            <Shuffle size={16} /> {L('Workshop', 'Atelier', 'ورشة')}
          </span>
          <h1>{L('Design an island', 'Créer une île', 'صمّم جزيرة')}</h1>
          <p>
            {L(
              'Swap two tiles to move lanterns, the gem or gaps. Your start and arch stay fixed.',
              'Échange deux cases pour déplacer lanternes, gemme ou trous. Le départ et l’arche restent fixes.',
              'بدّل بلاطتين لتحريك الفوانيس والجوهرة والفراغات. البداية والنهاية ثابتتان.',
            )}
          </p>
          <div className="sky-goals" role="status">
            {b.par ? (
              <>
                <b>
                  {L('Shortest routes', 'Trajets optimaux', 'أقصر المسارات')}
                </b>
                <div>
                  {L('To the arch', 'Vers l’arche', 'إلى النهاية')} ·{' '}
                  {b.minimum}
                </div>
                <div>
                  {L('With gem', 'Avec gemme', 'مع الجوهرة')} · {b.par}
                </div>
                <small>
                  {b.par > b.minimum
                    ? L('Gem detour', 'Détour', 'خطوات إضافية') +
                      ' +' +
                      (b.par - b.minimum)
                    : L(
                        'The gem is on a shortest route.',
                        'La gemme est sur un trajet optimal.',
                        'الجوهرة في أقصر مسار.',
                      )}
                </small>
              </>
            ) : (
              <b>
                {L(
                  'No gem route. Move a gap or a portal to reconnect the path.',
                  'Trajet impossible. Déplace un trou ou un portail.',
                  'المسار مغلق. حرك فراغاً أو نفقاً.',
                )}
              </b>
            )}
          </div>
          <button
            className="primary"
            disabled={!b.par}
            onClick={() => {
              pick(null)
              test({})
            }}
          >
            <Play size={17} />
            {L('Test island', 'Tester l’île', 'جرّب الجزيرة')}
          </button>
          <small>
            {L(
              'Latest design saved on this profile. Test plays earn no XP.',
              'Dernière création conservée sur ce profil. Les tests ne donnent pas d’XP.',
              'يُحفظ آخر تصميم في هذا الملف. التجربة بلا نقاط.',
            )}
          </small>
        </div>
      </div>
      <section className="design-codes">
        <div>
          <label htmlFor="board-code">
            {L('Your island code', 'Code de ton île', 'رمز جزيرتك')}
          </label>
          <div>
            <input
              id="board-code"
              dir="ltr"
              value={current}
              readOnly
              onFocus={(e) => e.target.select()}
            />
            <button onClick={copy} disabled={!b.par}>
              <Copy size={16} />
              {L('Copy', 'Copier', 'نسخ')}
            </button>
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            load()
          }}
        >
          <label htmlFor="import-code">
            {L('Try another code', 'Essayer un autre code', 'جرّب رمزاً آخر')}
          </label>
          <div>
            <input
              id="import-code"
              dir="ltr"
              value={input}
              maxLength={40}
              onChange={(e) => type(e.target.value)}
              placeholder="L1-…"
            />
            <button disabled={!input.trim()}>
              {L('Load', 'Charger', 'تحميل')}
            </button>
          </div>
        </form>
        {message && <span role="status">{message}</span>}
      </section>
    </div>
  )
}
