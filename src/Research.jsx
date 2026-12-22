import React, { useState } from 'react'
import { ArrowLeft, Download, FlaskConical } from 'lucide-react'
import boards from '../sky-audit.json'
import report from '../results.json'
import audit from '../calibration.json'
import { Scores } from './Review'
import { download } from './learning'
const pct = (n) => (100 * n).toFixed(1) + '%'
const dec = (n) => n.toFixed(3)
const interval = (a, format = pct) => format(a[1]) + ' – ' + format(a[2])
export default function Research({ L, t }) {
  const [slice, setSlice] = useState('all')
  const [group, filter] = useState('All'),
    [metric, measure] = useState('band'),
    [selected, select] = useState('Adaptive')
  const { rows, pairedBand } = report.cohorts[group]
  const active = rows.find((r) => r.policy === selected)
  const adaptive = rows.at(-1)
  const stats = {
    band: L('Target difficulty', 'Défi cible', 'الصعوبة المستهدفة'),
    mae: L(
      'Mean absolute error',
      'Erreur absolue moyenne',
      'متوسط الخطأ المطلق',
    ),
    brier: L('Brier score', 'Score de Brier', 'درجة براير'),
    accuracy: L('Prediction accuracy', 'Exactitude prédictive', 'دقة التنبؤ'),
    coverage: L('Within one SD', 'À un écart type', 'ضمن انحراف معياري'),
  }
  const groups = [
    L('All profiles', 'Tous les profils', 'كل الملفات'),
    L('Stable', 'Stable', 'ثابت'),
    L('Learning', 'Progression', 'تحسّن'),
    L('Returning', 'Après une pause', 'بعد انقطاع'),
    L('Slowing', 'Ralentissement', 'تباطؤ'),
    L('Variable', 'Variable', 'متغير'),
  ]
  const labels = [
    L('Fixed', 'Fixe', 'ثابت'),
    L('Random', 'Aléatoire', 'عشوائي'),
    L('Simple rule', 'Règle simple', 'قاعدة بسيطة'),
    L('No time decay', 'Sans oubli', 'دون تقادم'),
    L('No information gain', 'Sans gain', 'دون كسب معلومات'),
    L('No difficulty target', 'Sans cible', 'دون هدف'),
    L('Adaptive', 'Adaptatif', 'تكيفي'),
  ]
  const format = ['mae', 'brier'].includes(metric) ? dec : pct
  const max = Math.max(1, ...rows.map((r) => r[metric][2]))
  return (
    <div className="intel lab">
      <div className="line">
        <a className="link" href="#twin">
          <ArrowLeft size={16} />
          {t(1)}
        </a>
        <button className="link" onClick={() => download(report, 'evaluation')}>
          <Download size={18} />
          {L('Download results', 'Télécharger les résultats', 'تحميل النتائج')}
        </button>
      </div>
      <section className="labhead">
        <div className="eyebrow">
          <FlaskConical size={18} />
          {L('Held-out simulation', 'Simulation indépendante', 'محاكاة مستقلة')}
        </div>
        <h1>
          {L('Evaluation lab', 'Laboratoire d’évaluation', 'مختبر التقييم')}
        </h1>
        <div className="line">
          <a className="link" href="/?study=1">
            {L('Volunteer pilot', 'Étude pilote', 'دراسة المتطوعين')} →
          </a>
          <a className="link" href="/?review=1">
            {L('Review pilot files', 'Analyser les fichiers', 'تحليل الملفات')}{' '}
            →
          </a>
        </div>
      </section>
      <section className="audit">
        <h2>
          {L(
            'How reliable are the forecasts?',
            'Les prévisions sont-elles fiables ?',
            'ما مدى موثوقية التوقعات؟',
          )}
        </h2>
        <p>
          {L(
            'Trained on 600 synthetic learners and tested on 1,000 others. Both versions predicted the same answers before observing them. Human performance remains unverified.',
            'Entraînement sur 600 élèves simulés et test sur 1 000 autres. Les modèles prédisent les mêmes réponses avant observation. Aucune validation humaine.',
            'تدريب على 600 متعلم افتراضي واختبار على 1000 آخرين. توقع النموذجان الإجابات نفسها قبل رؤيتها. لم تُختبر النتائج على البشر.',
          )}
        </p>
        <div className="options" style={{ flexWrap: 'wrap' }}>
          {['all', 'cold', 'repeat'].map((k, i) => (
            <button
              key={k}
              aria-pressed={k === slice}
              onClick={() => setSlice(k)}
            >
              {
                [
                  L('All', 'Tous', 'الكل'),
                  L(
                    'First per skill',
                    'Première par compétence',
                    'الأولى لكل مهارة',
                  ),
                  L('Later answers', 'Réponses suivantes', 'الإجابات اللاحقة'),
                ][i]
              }
            </button>
          ))}
        </div>
        <Scores L={L} result={audit[slice]} />
        <p>
          {L(
            'Lower Brier means smaller probability errors. ECE compares predictions and observed rates in ten bins. Accuracy uses a 50% cutoff.',
            'Un Brier faible indique des prévisions plus proches. ECE compare les fréquences dans dix groupes. Seuil de décision de 50 %.',
            'انخفاض براير يعني خطأ أقل. يقارن ECE التوقعات والنتائج ضمن عشر فئات. عتبة التصنيف 50٪.',
          )}
        </p>
        <button className="link" onClick={() => download(audit, 'calibration')}>
          <Download size={16} />
          {audit[slice].raw.n}{' '}
          {L('paired answers', 'réponses appariées', 'إجابة مقترنة')} · JSON
        </button>
      </section>
      <section className="labhead">
        <div className="eyebrow">
          <FlaskConical size={18} />
          {L('Simulation only', 'Simulation uniquement', 'محاكاة فقط')} ·{' '}
          {report.seeds.length} {L('seeds', 'graines', 'بذور')}
        </div>
        <h2>
          {L(
            'Exercise selection · version 2.0',
            'Sélection · version 2.0',
            'اختيار التمرين · الإصدار 2.0',
          )}
        </h2>
        <div className="line">
          <span>
            {active.n}{' '}
            {L('synthetic learners', 'élèves simulés', 'متعلم اصطناعي')} ×{' '}
            {report.trials} {L('answers', 'réponses', 'إجابة')} × {rows.length}{' '}
            {L('strategies', 'stratégies', 'استراتيجيات')}
          </span>
          <select
            aria-label={L('Learner group', 'Groupe', 'المجموعة')}
            value={group}
            onChange={(e) => filter(e.target.value)}
          >
            {Object.keys(report.cohorts).map((k, i) => (
              <option key={k} value={k}>
                {groups[i]}
              </option>
            ))}
          </select>
        </div>
      </section>
      <section>
        <div className="line">
          <h2>
            {L(
              'Compare strategies',
              'Comparer les stratégies',
              'مقارنة الاستراتيجيات',
            )}
          </h2>
          <select
            aria-label={L('Metric', 'Mesure', 'المقياس')}
            value={metric}
            onChange={(e) => measure(e.target.value)}
          >
            {Object.entries(stats).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <p>
          {
            {
              band: L(
                'Share of trials with a true success chance of 60–85%. Higher is better.',
                'Part des essais avec une probabilité de réussite de 60 à 85 %. Plus haut est préférable.',
                'نسبة المحاولات باحتمال نجاح بين 60 و85٪. الأعلى أفضل.',
              ),
              mae: L(
                'Distance from simulated ability after 60 answers. Lower is better.',
                'Écart au niveau simulé après 60 réponses. Plus bas est préférable.',
                'الفرق عن القدرة المفترضة بعد 60 إجابة. الأقل أفضل.',
              ),
              accuracy: L(
                'Answers classified correctly at a 50% cutoff.',
                'Réponses correctement prédites au seuil de 50 %.',
                'التنبؤات الصحيحة عند عتبة 50٪.',
              ),
              brier: L(
                'Mean squared probability error. Lower is better.',
                'Erreur quadratique moyenne des probabilités. Plus bas est préférable.',
                'متوسط مربع خطأ الاحتمال. الأقل أفضل.',
              ),
              coverage: L(
                'Share of final estimates within one model SD of simulated ability.',
                'Part des estimations à un écart type du niveau simulé.',
                'نسبة التقديرات ضمن انحراف معياري من القدرة المفترضة.',
              ),
            }[metric]
          }
        </p>
        <small>
          {L(
            'Select a strategy to inspect calibration. Ranges show approximate 95% confidence intervals across learners.',
            'Sélectionnez une stratégie pour voir la calibration. Intervalles de confiance approximatifs à 95 % entre élèves.',
            'اختر استراتيجية لمراجعة المعايرة. النطاقات تمثل فواصل ثقة تقريبية 95٪ عبر المتعلمين.',
          )}
        </small>
        {rows.map((r, i) => (
          <button
            key={r.policy}
            aria-pressed={selected === r.policy}
            className="barrow"
            onClick={() => select(r.policy)}
          >
            <b>{labels[i]}</b>
            <span dir="ltr">
              <i style={{ width: pct(r[metric][0] / max) }} />
              <em
                style={{
                  left: pct(r[metric][1] / max),
                  width: pct((r[metric][2] - r[metric][1]) / max),
                }}
              />
            </span>
            <b>{format(r[metric][0])}</b>
            <small dir="ltr">{interval(r[metric], format)}</small>
          </button>
        ))}
        <p>
          {L(
            'Target difficulty difference, adaptive minus simple rule',
            'Écart sur le défi cible, adaptatif moins règle simple',
            'فرق الصعوبة المستهدفة بين التكيفي والقاعدة البسيطة',
          )}{' '}
          · <b dir="ltr">{(100 * pairedBand[0]).toFixed(1)} pp</b>{' '}
          <small dir="ltr">
            95% CI · {interval(pairedBand, (x) => (100 * x).toFixed(1))} pp
          </small>
        </p>
      </section>
      <div className="split">
        <section>
          <h2>
            {L('Calibration', 'Calibration', 'المعايرة')} ·{' '}
            {labels[rows.indexOf(active)]}
          </h2>
          <p>
            {L(
              'Predicted vs observed success, grouped by probability.',
              'Réussite prévue et observée par tranche de probabilité.',
              'النجاح المتوقع والفعلي حسب فئات الاحتمال',
            )}{' '}
            ECE {pct(active.ece)}
          </p>
          <table>
            <thead>
              <tr>
                <th>{L('Predicted', 'Prévu', 'متوقع')}</th>
                <th>{L('Observed', 'Observé', 'فعلي')}</th>
                <th>n</th>
              </tr>
            </thead>
            <tbody>
              {active.bins
                .filter((b) => b.n)
                .map((b, i) => (
                  <tr key={i}>
                    <td>{pct(b.p)}</td>
                    <td>{pct(b.observed)}</td>
                    <td>{b.n}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>
        <section>
          <h2>
            {L(
              'Memory quest experiment',
              'Expérience de mémoire',
              'تجربة الذاكرة',
            )}
          </h2>
          <p>
            {L(
              'Simulated chart reads completed within the time limit after adaptive practice.',
              'Lectures simulées terminées à temps après les exercices adaptatifs.',
              'قراءات الخريطة الافتراضية المكتملة في الوقت بعد تدريب تكيفي.',
            )}
          </p>
          <div className="factor">
            <b>{L('Fixed', 'Fixe', 'ثابت')} · 10 s</b>
            <div>
              <i style={{ width: pct(adaptive.fixedChart[0]) }} />
            </div>
            {pct(adaptive.fixedChart[0])}
          </div>
          <div className="factor">
            <b>
              {labels.at(-1)} · {adaptive.seconds[0].toFixed(1)} s
            </b>
            <div>
              <i style={{ width: pct(adaptive.chart[0]) }} />
            </div>
            {pct(adaptive.chart[0])}
          </div>
          <p>
            {L(
              'The adaptive setting changes the average time allowed. This tests a timing assumption, not learning or human performance.',
              'La durée moyenne varie. Ce test évalue une hypothèse de temps, sans mesurer l’apprentissage réel.',
              'يتغير متوسط الوقت المتاح. التجربة تفحص افتراضاً زمنياً ولا تقيس التعلم الفعلي.',
            )}
          </p>
          <small>
            {L(
              'Same synthetic profiles and response draws for each strategy. Each block contains three answers. No personal data is used.',
              'Mêmes profils et tirages pour chaque stratégie. Trois réponses par bloc. Aucune donnée personnelle.',
              'نفس الملفات والسحوبات لكل استراتيجية. ثلاث إجابات لكل مجموعة دون بيانات شخصية.',
            )}
          </small>
        </section>
      </div>
      <section className="board-audit">
        <h2>
          Lantern Trail ·{' '}
          {L('Puzzle audit', 'Test des parcours', 'اختبار المسارات')}
        </h2>
        <p>
          {L(
            'Two searches agreed on the shortest routes for every board, with and without a gem requirement. This checks puzzle design only.',
            'Deux recherches confirment les trajets optimaux de chaque plateau avec ou sans obligation de gemme. Ce test évalue uniquement les parcours.',
            'تطابق حسابان لأقصر طريق لكل لوحة مع اشتراط الجوهرة وبدونه. الاختبار خاص بتصميم الألغاز فقط.',
          )}
        </p>
        <small>
          {boards.total}{' '}
          {L(
            'boards · 9 islands and daily puzzles',
            'plateaux · 9 îles et défis quotidiens',
            'لوحة · ٩ جزر وألغاز يومية',
          )}{' '}
          ·{' '}
          <bdi>
            {boards.first} → {boards.last}
          </bdi>
        </small>
        <h3>
          {L(
            'Minimum moves by island',
            'Pas minimum par île',
            'أقل عدد خطوات لكل جزيرة',
          )}
        </h3>
        <p>
          {L(
            'Finish → finish with gem',
            'Arrivée → arrivée avec gemme',
            'النهاية ← النهاية بالجوهرة',
          )}
        </p>
        {boards.campaign.map(({ minimum, par }, index) => (
          <div className="factor" key={index}>
            <b>#{index + 1}</b>
            <div>
              <i
                style={{
                  width: pct(
                    par / Math.max(...boards.campaign.map((x) => x.par)),
                  ),
                }}
              />
            </div>
            <bdi dir="ltr">
              {minimum} → {par}
            </bdi>
          </div>
        ))}
        <p>
          {L(
            'Boards where the gem adds moves',
            'Plateaux où la gemme ajoute des pas',
            'لوحات تتطلب خطوات إضافية للجوهرة',
          )}{' '}
          · {boards.detours}/{boards.total}
        </p>
        <small>
          {L(
            'Every shortest gem route requires',
            'Nécessaire pour tout trajet optimal avec gemme',
            'لا غنى عنه في أقصر مسار بالجوهرة',
          )}{' '}
          · {L('portal', 'portail', 'نفق')} {boards.portal}/{boards.total} ·{' '}
          {L('wait', 'attente', 'انتظار')} {boards.wait}/{boards.total}
        </small>
      </section>
      {!new URLSearchParams(location.search).has('demo') && (
        <a className="link" href="/?demo=1#twin">
          {L(
            'Explore a synthetic profile',
            'Explorer un profil simulé',
            'استكشف ملفاً افتراضياً',
          )}{' '}
          →
        </a>
      )}
    </div>
  )
}
