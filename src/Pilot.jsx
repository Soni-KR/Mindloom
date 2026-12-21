import React from 'react'
import { Printer, Download } from 'lucide-react'
import { download } from './learning'
import { score } from './metrics'
import { version } from './calibration'
import { demo } from './demoProfile'
export function survey(L) {
  return [
    ['ease', L('Easy to get started', 'Démarrage facile', 'سهولة البدء')],
    [
      'clarity',
      L('I understood my Brain Twin', 'Je comprends mon profil', 'فهمت ملفي'),
    ],
    [
      'challenge',
      L('Difficulty felt appropriate', 'Difficulté adaptée', 'الصعوبة مناسبة'),
    ],
    [
      'useful',
      L('Recommendations were useful', 'Conseils utiles', 'التوصيات مفيدة'),
    ],
    [
      'access',
      L(
        'I could use my preferred controls and language',
        'Langue et commandes adaptées',
        'اللغة وأدوات التحكم مناسبة',
      ),
    ],
    ['return', L('I would return', 'Je reviendrais', 'سأعود للتدريب')],
  ]
}
export function Pilot({ t, L, twin, history, checks, journal, locale }) {
  const fields = survey(L)
  const trials = history
    .filter((r) => !r.hints && r.prediction?.version === version)
    .map((r) => ({ ...r.prediction, ok: r.ok }))
  const current = score(trials, 'chance'),
    base = score(trials, 'raw')
  return (
    <section className="intel pilot">
      <div className="line">
        <h2>{L('Practice report', 'Rapport de pratique', 'تقرير التدريب')}</h2>
        <button className="link" onClick={() => window.print()}>
          <Printer size={18} />
          {L(
            'Print or save PDF',
            'Imprimer ou enregistrer en PDF',
            'طباعة أو حفظ PDF',
          )}
        </button>
      </div>
      {current && (
        <details>
          <summary>
            {L('Forecast history', 'Historique des prévisions', 'سجل التوقعات')}{' '}
            · {trials.length}
          </summary>
          <p>
            {L(
              'These predictions were recorded before your answers. Hinted and older unscored trials are excluded. Lower Brier scores mean smaller errors. Small samples fluctuate.',
              'Prévisions enregistrées avant les réponses, sans les indices ni les anciens essais non évalués. Un Brier plus faible est préférable. Les petits échantillons fluctuent.',
              'سُجلت التوقعات قبل الإجابة. تُستبعد المحاولات بمساعدة والقديمة غير المسجلة. انخفاض براير أفضل. العينات الصغيرة متقلبة.',
            )}
          </p>
          <b>
            Brier · 2.0 {base.brier.toFixed(4)} → 2.1 {current.brier.toFixed(4)}
          </b>
          <p>
            {L('Predicted / observed', 'Prévu / observé', 'المتوقع / الفعلي')}
          </p>
          {current.bins.map((b, i) => (
            <small key={i}>
              {Math.round(b.p * 100)}% / {Math.round(b.observed * 100)}% · n ={' '}
              {b.n}
            </small>
          ))}
        </details>
      )}
      <div className="printbody">
        <p>
          Mindloom · {demo ? 'DEMO · ' : ''}
          {new Date().toLocaleDateString(locale)} · {history.length} {t(56)} ·{' '}
          {checks.length} {L('checkpoints', 'bilans', 'اختبارات')} ·{' '}
          {Object.values(journal).reduce((s, r) => s + r.cleared, 0)}{' '}
          {L('sectors cleared', 'secteurs terminés', 'مراحل مكتملة')}
        </p>
        {twin.map((x) => (
          <div key={x.d} className="line">
            <b>{t(5 + x.d)}</b>
            <span>
              {x.n ? x.score + ' ± ' + x.spread : '—'} · n = {x.n}
            </span>
          </div>
        ))}
        <p>
          {L(
            'Practice estimates ± one model standard deviation. Only unassisted answers count.',
            'Estimations ± un écart type. Réponses sans aide uniquement.',
            'تقديرات التدريب ± انحراف معياري واحد. للإجابات دون مساعدة فقط.',
          )}
        </p>
        {checks.map((c, i) => (
          <div key={i}>
            {new Date(c[0].time).toLocaleDateString(locale)} ·{' '}
            {c.filter((x) => x.ok).length}/{c.length}
          </div>
        ))}
      </div>
      {!demo && (
        <details>
          <summary>
            {L(
              'Optional usability feedback',
              'Retour facultatif',
              'تقييم اختياري',
            )}
          </summary>
          <p>
            {L(
              'For adult volunteers. Rate each statement from 1 (strongly disagree) to 5 (strongly agree). Only your ratings and language are downloaded. Nothing is submitted automatically.',
              'Pour les adultes volontaires. De 1 (pas du tout d’accord) à 5 (tout à fait d’accord). Seules vos notes et la langue sont téléchargées. Aucun envoi automatique.',
              'للمتطوعين البالغين. من 1 (لا أوافق إطلاقاً) إلى 5 (أوافق تماماً). تُنزّل الدرجات واللغة فقط دون إرسال تلقائي.',
            )}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              download(
                {
                  language: locale,
                  ratings: Object.fromEntries(new FormData(e.currentTarget)),
                },
                'feedback',
              )
            }}
          >
            {fields.map(([k, v]) => (
              <label key={k}>
                {v}
                <select required name={k} defaultValue="">
                  <option value="">—</option>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            ))}
            <button className="primary">
              <Download size={16} />
              {L('Download feedback', 'Télécharger les notes', 'تنزيل التقييم')}
            </button>
          </form>
        </details>
      )}
    </section>
  )
}
