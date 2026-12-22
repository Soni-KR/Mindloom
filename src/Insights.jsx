import { compare } from './mastery'
import React, { useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesCombined,
  Download,
  Gamepad2,
  FlaskConical,
  Check,
} from 'lucide-react'
import { forecast, domains } from './model'
import { curriculum, slowdown, download } from './learning'
import { quests } from './journey'
import { tierName } from './QuestFit'
import './insights.css'
const pct = (n) => Math.round(n * 100) + '%'
export function LabLink({ L }) {
  return (
    <a href="#research" className="link">
      <FlaskConical size={18} />
      {L('Evaluation lab', 'Laboratoire d’évaluation', 'مختبر التقييم')}{' '}
      <ArrowRight size={16} />
    </a>
  )
}
export function Outlook({ t, L, next, twin, best, start, onExplore }) {
  const [domain, choose] = useState(next.d)
  const [gap, wait] = useState(7)
  const x = twin[domain],
    a = best(domain),
    f = forecast(x, a.l, gap)
  const factors = [
    L('Information', 'Information', 'المعلومات'),
    L('Challenge', 'Défi', 'التحدي'),
    L('Practice need', 'Besoin', 'الحاجة للتدريب'),
    L('Preference', 'Préférence', 'التفضيل'),
    L('Variety', 'Variété', 'التنوع'),
    L('Repeat penalty', 'Répétition', 'التكرار'),
  ]
  return (
    <section className="intel">
      <div className="line">
        <span className="eyebrow">
          <ChartNoAxesCombined size={18} />
          Brain Twin 2.1
        </span>
        {!onExplore && <LabLink L={L} />}
      </div>
      <div className="split">
        <div>
          <h2>
            {L(
              'Next practice forecast',
              'Prévision de réussite',
              'توقع التدريب القادم',
            )}
          </h2>
          <label>
            {L('Skill', 'Compétence', 'المهارة')}
            <select value={domain} onChange={(e) => choose(+e.target.value)}>
              {domains.map((d) => (
                <option value={d} key={d}>
                  {t(5 + d)}
                </option>
              ))}
            </select>
          </label>
          {x.n ? (
            <>
              <div className="line">
                <strong className="big">{pct(f.chance)}</strong>
                <span>
                  {t(25)} {a.l + 1} · {pct(f.low)} – {pct(f.high)}
                </span>
              </div>
              <div className="range" dir="ltr">
                <i style={{ left: pct(f.low), width: pct(f.high - f.low) }} />
                <b style={{ left: pct(f.chance) }} />
              </div>
              <label>
                {L(
                  'Days without practice',
                  'Jours sans exercice',
                  'أيام دون تدريب',
                )}
                <b>{gap}</b>
                <input
                  aria-label={L('Days', 'Jours', 'الأيام')}
                  type="range"
                  min="0"
                  max="60"
                  value={gap}
                  onChange={(e) => {
                    wait(+e.target.value)
                    onExplore?.()
                  }}
                />
              </label>
              <small>
                {L(
                  'Experimental forecast calibrated on simulations. The band transforms ±1 model SD. After a break, estimates move toward the starting distribution.',
                  'Prévision expérimentale calibrée sur simulations. La plage transforme ±1 écart type. Après une pause, le modèle revient vers la distribution initiale.',
                  'توقع تجريبي بمعايرة المحاكاة. النطاق تحويل لانحراف معياري واحد. بعد الانقطاع يعود التقدير تدريجياً إلى التوزيع الأولي.',
                )}
              </small>
              {x.change !== null && (
                <p>
                  {L(
                    'Score change over six unassisted answers',
                    'Évolution sur six réponses sans aide',
                    'تغير الدرجة خلال ست إجابات دون مساعدة',
                  )}{' '}
                  ·{' '}
                  <b>
                    {x.change > 0 ? '+' : ''}
                    {x.change}
                  </b>
                </p>
              )}
            </>
          ) : (
            <p>
              {L(
                'Complete practice without hints to unlock a personal forecast.',
                'Entraînez-vous sans indice pour obtenir une prévision.',
                'تدرّب دون تلميحات لعرض توقع شخصي.',
              )}
            </p>
          )}
          {start && (
            <button className="link" onClick={() => start(a)}>
              {t(11 + domain)} <ArrowRight size={16} />
            </button>
          )}
        </div>
        <div>
          <h2>
            {L('Why this level?', 'Pourquoi ce niveau ?', 'لماذا هذا المستوى؟')}
          </h2>
          <small>
            {t(5 + domain)} · {t(25)} {a.l + 1} ·{' '}
            {L('Ranking points', 'Points de classement', 'نقاط الترتيب')}
          </small>
          {a.parts.map((v, i) => (
            <div className="factor" key={i}>
              <span>{factors[i]}</span>
              <div>
                <i style={{ width: Math.abs(v) * 2 + '%' }} />
              </div>
              <b>{v.toFixed(1)}</b>
            </div>
          ))}
          <small>
            {L(
              'The highest total across 30 choices sets your next suggestion.',
              'Le total le plus élevé parmi 30 choix détermine la suggestion.',
              'الاقتراح التالي هو الأعلى مجموعاً بين 30 اختياراً.',
            )}
          </small>
        </div>
      </div>
    </section>
  )
}
export function WeekPlan({ history, s, locale, L, t, start }) {
  const week = curriculum(history, s)
  return (
    <section className="intel">
      <div className="line">
        <h2>
          <CalendarDays size={20} />
          {L('Your practice week', 'Votre semaine', 'أسبوع التدريب')}
        </h2>
        <b>{week.filter((x) => x.count >= 3).length} / 7</b>
      </div>
      <p>
        {L(
          'Three answers on the scheduled day complete each mission. Sunday revisits Monday’s skill. Difficulty follows your latest answers.',
          'Trois réponses le jour prévu valident la mission. Dimanche reprend la compétence du lundi. Le niveau suit vos réponses.',
          'أكمل ثلاث إجابات في اليوم المحدد. يوم الأحد لمراجعة مهارة الاثنين. يتغير المستوى حسب إجاباتك.',
        )}
      </p>
      <div className="schedule">
        {week.map(({ a, today, date, count }) => (
          <button
            key={+date}
            aria-current={today ? 'date' : undefined}
            onClick={() => start(a)}
          >
            <small>
              {date.toLocaleDateString(locale, {
                weekday: 'short',
                day: 'numeric',
              })}
            </small>
            <b>{t(5 + a.d)}</b>
            <small>
              {t(25)} {a.l + 1}
            </small>
            {count >= 3 ? (
              <Check size={18} aria-label={L('Done', 'Terminé', 'مكتمل')} />
            ) : (
              <span>{Math.min(count, 3)}/3</span>
            )}
          </button>
        ))}
      </div>
      {slowdown(history) && (
        <p>
          {L(
            'Your last answers took longer than usual at this level. Consider a short break.',
            'Vos dernières réponses sont plus lentes à ce niveau. Pensez à faire une pause.',
            'استغرقت إجاباتك الأخيرة وقتاً أطول. خذ استراحة قصيرة.',
          )}
        </p>
      )}
    </section>
  )
}
export function Telemetry({ journal, L, locale }) {
  const all = Object.entries(journal)
    .flatMap(([slot, e]) => (e.attempts || []).map((r) => ({ ...r, slot })))
    .sort((a, b) => b.time - a.time)
  const [filter, select] = useState('all')
  const rows = all.filter((r) => filter === 'all' || r.slot === filter)
  const pairs = compare(rows)
  const labels = [
    [
      L('Stops', 'Étapes', 'المحطات'),
      L('Order errors', 'Erreurs de commande', 'أخطاء الطلب'),
      L('Chart aids', 'Aides', 'مساعدات'),
    ],
    [
      L('Delivered', 'Livrés', 'تم التسليم'),
      L('Missed', 'Manqués', 'فائتة'),
      L('False alarms', 'Fausses alertes', 'إنذارات خاطئة'),
    ],
    [
      L('Runes', 'Runes', 'رموز'),
      L('Shifts', 'Changements', 'تحولات'),
      L('Order errors', 'Erreurs d’ordre', 'أخطاء الترتيب'),
    ],
    [
      L('Powered', 'Activés', 'تفعيل'),
      L('Missed', 'Manqués', 'فائتة'),
      L(
        'Avg. time to lane (ms)',
        'Délai moyen (ms)',
        'زمن المسار (مللي ثانية)',
      ),
    ],
    [
      L('Seals', 'Sceaux', 'أختام'),
      L('Rotations', 'Rotations', 'تدوير'),
      L('Damage', 'Dégâts', 'أضرار'),
    ],
    [
      L('Rescued', 'Secourus', 'إنقاذ'),
      L('Distance (px)', 'Distance (px)', 'المسافة (px)'),
      L('Fuel', 'Carburant', 'وقود'),
    ],
  ]
  const keys = [
    ['steps', 'errors', 'aids'],
    ['delivered', 'missed', 'alarms'],
    ['runes', 'shifts', 'errors'],
    ['delivered', 'missed', 'laneMs'],
    ['solved', 'rotations', 'damage'],
    ['rescued', 'distance', 'energy'],
  ]
  return (
    <section className="intel">
      <div className="line">
        <h2>
          <Gamepad2 />
          {L('Quest performance', 'Résultats des quêtes', 'أداء المغامرات')}
        </h2>
        {all.length > 0 && (
          <button className="link" onClick={() => download(all, 'quests')}>
            <Download size={16} />
            JSON
          </button>
        )}
      </div>
      <p>
        {L(
          'The latest 60 attempts per world and mode stay on this device. Two failures in three finished attempts give extra support in the next sector. Practice scores stay separate.',
          'Les 60 derniers essais par monde et mode restent ici. Deux échecs sur trois essais terminés activent une aide au prochain secteur sans modifier vos scores.',
          'تُحفظ آخر 60 محاولة لكل عالم ونمط على هذا الجهاز. إخفاقان في آخر ثلاث محاولات مكتملة يمنحانك دعماً في المرحلة التالية دون تغيير درجاتك.',
        )}
      </p>
      {!all.length ? (
        <a href="#quests" className="link">
          {L('Start a quest', 'Lancer une quête', 'ابدأ مغامرة')} →
        </a>
      ) : (
        <>
          <label>
            {L('World', 'Monde', 'العالم')}
            <select value={filter} onChange={(e) => select(e.target.value)}>
              <option value="all">{L('All', 'Tous', 'الكل')}</option>
              {[...new Set(all.map((x) => x.slot))].map((k) => (
                <option value={k} key={k}>
                  {quests.find((q) => k.startsWith(q.domain + ':'))?.name} ·{' '}
                  {journal[k].audience}
                </option>
              ))}
            </select>
          </label>
          <small>
            {rows.length} {L('attempts', 'essais', 'محاولات')} ·{' '}
            {rows.filter((r) => r.outcome === 'won').length}{' '}
            {L('cleared', 'réussis', 'مكتملة')} ·{' '}
            {Math.round(rows.reduce((n, r) => n + r.seconds, 0))} s
          </small>
          <details className="repeat-clears">
            <summary>
              {L(
                'Compare repeat clears',
                'Comparer les réussites',
                'مقارنة مرات النجاح',
              )}{' '}
              ({pairs.length})
            </summary>
            <p>
              {L(
                'Clear a sector twice to compare your two latest wins with the same mode, difficulty and cruise use.',
                'Termine un secteur deux fois pour comparer tes deux dernières victoires avec les mêmes réglages et le même usage du mode croisière.',
                'أنهِ المرحلة مرتين لمقارنة آخر فوزين بنفس الوضع والصعوبة واستخدام السرعة المخفّضة.',
              )}
            </p>
            {pairs.map(([current, prev]) => (
              <article
                key={[
                  current.slot,
                  current.level,
                  current.tier,
                  current.cruise,
                ].join('-')}
              >
                <div>
                  <b>
                    {
                      quests.find((q) =>
                        current.slot.startsWith(q.domain + ':'),
                      )?.name
                    }{' '}
                    · {current.level + 1}
                  </b>
                  <small>
                    {journal[current.slot].audience} ·{' '}
                    {tierName(current.tier, L)}{' '}
                    {current.cruise &&
                      L('· Cruise', '· Croisière', '· سرعة مخفّضة')}
                  </small>
                </div>
                <strong dir="ltr">
                  {prev.stars} ★ · {prev.seconds} s → {current.stars} ★ ·{' '}
                  {current.seconds} s
                </strong>
              </article>
            ))}
          </details>
          <div className="runs">
            {rows.map((r, i) => {
              const q = quests.find((q) => r.slot.startsWith(q.domain + ':'))
              if (!q) return null
              return (
                <article key={i}>
                  <div>
                    <b>
                      {q.name} · {r.level + 1}{' '}
                      {r.stars > 0 && ' · ' + r.stars + ' ★'}
                    </b>
                    <small>
                      {new Date(r.time).toLocaleDateString(locale)} ·{' '}
                      {journal[r.slot].audience} · {tierName(r.tier, L)} ·{' '}
                      {r.seconds} s ·{' '}
                      {
                        {
                          won: L('Cleared', 'Réussi', 'نجاح'),
                          failed: L('Failed', 'Échec', 'إخفاق'),
                          open: L('In progress', 'En cours', 'جارٍ'),
                          reset: L('Restarted', 'Repris', 'إعادة'),
                        }[r.outcome]
                      }
                    </small>
                  </div>
                  <div>
                    {keys[q.d].map((k, j) => (
                      <span key={k}>
                        {labels[q.d][j]} <b>{r[k] ?? '—'}</b>
                      </span>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
