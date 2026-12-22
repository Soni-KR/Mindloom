import React from 'react'
import { Star } from 'lucide-react'
import { goals, tip } from './mastery'
export function Debrief({ entry, domain, phase, lang }) {
  const L = (...a) => a[lang]
  const r = entry?.attempts?.at(-1)
  const won = phase === 'won' || phase === 'complete'
  const finish = won || phase === 'failed'
  const show = finish && r
  return (
    <div className="medal-board">
      <strong>
        {show
          ? won
            ? L('Stars earned', 'Étoiles gagnées', 'النجوم المكتسبة')
            : L('Try this', 'Conseil', 'نصيحة')
          : L('Sector goals', 'Objectifs du secteur', 'أهداف المرحلة')}{' '}
        {show && won && r.stars ? r.stars + '/3' : ''}{' '}
        {show ? ' · ' + r.seconds + ' s' : ''}
      </strong>
      <div>
        {[
          [won, L('Clear', 'Terminer', 'أكمل')],
          ...goals(domain, r || {}, L),
        ].map(([hit, text]) => (
          <span key={text}>
            <Star size={15} fill={won && hit ? '#ffdc72' : 'none'} />
            {text}
          </span>
        ))}
      </div>
      {show && r.stars !== 3 && <small>{tip(domain, L)}</small>}
    </div>
  )
}
export function TrailHistory({ sky, L }) {
  const history = sky.history
  if (!history?.length) return null
  return (
    <section className="intel">
      <div className="line">
        <h2>Lantern Trail</h2>
        <a className="link" href="#trail">
          {L('Play', 'Jouer', 'العب')} →
        </a>
      </div>
      <p>
        {L(
          'Extra moves are measured against the shortest route for the same finish, with or without the gem. Undo removes a move from the route.',
          'Écart avec le trajet optimal pour la même arrivée, avec ou sans gemme. Annuler retire un pas.',
          'تُقارن الخطوات بأقصر طريق لنفس النهاية مع الجوهرة أو بدونها. التراجع يحذف خطوة.',
        )}
      </p>
      <div className="runs">
        {history.map((r, i) => (
          <article key={i}>
            <div>
              <b>
                {r.date} ·{' '}
                {r.id.length === 1
                  ? '#' + (+r.id + 1)
                  : L('Daily', 'Défi', 'يومي')}{' '}
                · {r.stars} ★
              </b>
              <small>
                {r.shard ? '◆ ' : ''}
                {r.moves} {L('moves', 'pas', 'خطوات')} · +{r.extra}{' '}
                {L('extra', 'en plus', 'زائدة')}
              </small>
            </div>
            <span>
              {r.hints} {L('hints', 'indices', 'تلميح')} · {r.undos}{' '}
              {L('undos', 'annulations', 'تراجع')}
            </span>
          </article>
        ))}
      </div>
    </section>
  )
}
