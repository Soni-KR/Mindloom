import React from 'react'
import { Brain, ChevronRight, Map } from 'lucide-react'
import { challenge, tuning } from './adventure/game-runtime/challenge'
import { quests, needsSupport } from './journey'
export function tierName(tier, L) {
  return {
    guided: L('Guided', 'Guidé', 'موجّه'),
    steady: L('Steady', 'Normal', 'متوازن'),
    stretch: L('Stretch', 'Avancé', 'متقدم'),
  }[tier]
}
export function nextTier(entry, estimate) {
  return needsSupport(entry) ? 'guided' : challenge(estimate)
}
export function levelFor(entry, estimate) {
  return entry?.save
    ? (entry.save.data.tier ?? 'steady')
    : nextTier(entry, estimate)
}
function effect(d, tier, L) {
  const { seconds, pace, cost, hearts } = tuning[tier]
  const rate = Math.round(100 * pace)
  const fuel = tier === 'steady' ? 90 : Math.round(100 * cost)
  return [
    L('Chart recall', 'Rappel de carte', 'استرجاع الخريطة') +
      ' · ' +
      seconds +
      ' s',
    L('Convoy pace', 'Vitesse du convoi', 'سرعة القافلة') + ' · ' + rate + '%',
    tier === 'stretch'
      ? L(
          'Find runes without the guiding ring',
          'Runes sans anneau de guidage',
          'اعثر على الرموز دون حلقة التوجيه',
        )
      : L('Lantern use', 'Consommation de la lampe', 'استهلاك المصباح') +
        ' · ' +
        cost * 100 +
        '%',
    L('Signal pace', 'Vitesse des signaux', 'سرعة الإشارات') +
      ' · ' +
      rate +
      '%',
    tier === 'guided'
      ? L(
          'Two extra hearts and rotation clues',
          'Deux cœurs en plus et indices de rotation',
          'قلبان إضافيان وتلميحات للدوران',
        )
      : hearts === 0
        ? L('Standard hearts', 'Vies normales', 'قلوب عادية')
        : L('One fewer heart', 'Un cœur de moins', 'قلب أقل'),
    L('Fuel use', 'Consommation de carburant', 'استهلاك الوقود') +
      ' · ' +
      fuel +
      '%',
  ][d]
}
export function QuestFit({ entry, estimate, t, L }) {
  const tier = levelFor(entry, estimate),
    upcoming = nextTier(entry, estimate)
  const { n, score, spread, d } = estimate
  return (
    <details className="fit">
      <summary>
        <Brain size={18} />
        <b>{tierName(tier, L)}</b>
        <span>
          {entry?.save && !entry.save.data.tier
            ? L(
                'Original sector rules',
                'Règles d’origine',
                'قواعد المرحلة الأصلية',
              )
            : effect(d, tier, L)}
        </span>
        <ChevronRight size={17} />
      </summary>
      <div>
        <b>
          {t(5 + d)} · {n ? score + ' ± ' + spread : t(52)}
        </b>
        <p>
          {needsSupport(entry)
            ? L(
                'Two recent failed attempts unlock extra support for the next sector.',
                'Deux échecs récents activent une aide supplémentaire au prochain secteur.',
                'محاولتان غير ناجحتين تمنحانك دعماً إضافياً في المرحلة التالية.',
              )
            : n < 3 || estimate.sd > 0.88
              ? L(
                  'Limited evidence. New sectors start with more support.',
                  'Peu de données. Les nouveaux secteurs offrent plus d’aide.',
                  'البيانات محدودة. تبدأ المراحل الجديدة بدعم أكبر.',
                )
              : L(
                  'Your practice estimate and its uncertainty set the next challenge.',
                  'Votre estimation et son incertitude déterminent le prochain défi.',
                  'تحدّد نتائج التدريب ودرجة عدم اليقين التحدي التالي.',
                )}
        </p>
        <small>
          {L('New sectors', 'Nouveaux secteurs', 'المراحل الجديدة')} ·{' '}
          {tierName(upcoming, L)} · {effect(d, upcoming, L)}
        </small>
        <small>
          {L(
            'Resuming or retrying keeps this sector’s rules. Game points never change your estimates.',
            'La reprise et les essais gardent les mêmes règles. Les points ne modifient pas votre profil.',
            'تحتفظ المرحلة بقواعدها عند الاستئناف أو إعادة المحاولة. لا تغيّر نقاط اللعبة تقديراتك.',
          )}
        </small>
      </div>
    </details>
  )
}
export function Journal({ journal, L, t, change }) {
  const slots = Object.entries(journal)
    .filter(([, e]) => e.save)
    .sort((a, b) => (b[1].lastPlayed || 0) - (a[1].lastPlayed || 0))
  return (
    <section className="logbook">
      <h2>
        <Map size={20} />
        {L('Quest journal', 'Journal des quêtes', 'سجل المغامرات')}
      </h2>
      {!slots.length && (
        <a className="link" href="#quests">
          {L(
            'Explore the six worlds',
            'Découvrir les six mondes',
            'استكشف العوالم الستة',
          )}{' '}
          →
        </a>
      )}
      {slots.map(([key, e]) => {
        const q = quests.find((x) => x.domain === e.save.gameId)
        if (!q) return null
        return (
          <a
            key={key}
            href={'#quests/' + q.domain}
            onClick={() => change('audience', e.audience)}
          >
            <span>
              <b>{q.name}</b>
              <small>
                {t(5 + q.d)} · {e.audience === 'junior' ? 'Junior' : 'Standard'}{' '}
                · {tierName(e.save.data.tier || 'steady', L)}
              </small>
            </span>
            <span>
              {e.cleared}/{e.audience === 'junior' ? 2 : 3} ·{' '}
              {e.save.complete ? t(39) : L('Resume', 'Reprendre', 'استئناف')}
              <small>
                {L('Best', 'Record', 'الأفضل')} · {e.best}
              </small>
            </span>
            <ChevronRight size={18} />
          </a>
        )
      })}
    </section>
  )
}
