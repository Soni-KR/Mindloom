import React, { useState, useRef } from 'react'
import { download } from './learning'
import { analyze, protocol } from './protocol'
import { survey } from './Pilot'
import { local } from './explorer'
import { Download, FileCheck2 } from 'lucide-react'
import './insights.css'
import './study.css'
export function Scores({ result, L }) {
  if (!result)
    return (
      <p>
        {L(
          'No unassisted responses',
          'Aucune réponse sans aide',
          'لا إجابات دون مساعدة',
        )}
      </p>
    )
  return (
    <>
      <div className="scorewrap">
        <table>
          <thead>
            <tr>
              <th>{L('Predictor', 'Modèle', 'النموذج')}</th>
              <th>Brier ↓</th>
              <th>ECE ↓</th>
              <th>{L('Accuracy', 'Précision', 'الدقة')} ↑</th>
              <th>Log loss ↓</th>
            </tr>
          </thead>
          <tbody>
            {['raw', 'chance'].map((k) => (
              <tr key={k}>
                <th>Brain Twin {k === 'raw' ? '2.0' : '2.1'}</th>
                <td>{result[k].brier.toFixed(5)}</td>
                <td>{(result[k].ece * 100).toFixed(2)}%</td>
                <td>{(result[k].accuracy * 100).toFixed(2)}%</td>
                <td>{result[k].logLoss.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        {L(
          'Mean paired Brier change per learner',
          'Variation moyenne du Brier par personne',
          'متوسط فرق براير لكل متعلم',
        )}{' '}
        · <b dir="ltr">{result.delta.toFixed(5)}</b>{' '}
        {result.interval && result.learners >= 10 && (
          <bdi dir="ltr">
            {' '}
            · 95% CI [{result.interval.map((x) => x.toFixed(5)).join(', ')}]
          </bdi>
        )}
      </small>
    </>
  )
}
export default function Review() {
  const [report, set] = useState(null),
    [status, message] = useState(''),
    [lang, change] = useState(0),
    [part, show] = useState('all')
  const input = useRef(),
    L = local(lang)
  async function load(e) {
    const files = Array.from(e.target.files)
    set(null)
    show('all')
    if (!files.length) {
      message('')
      return
    }
    message('…')
    try {
      if (files.length > 100 || files.some((f) => f.size > 50000))
        throw Error('limit')
      const data = await Promise.all(
        files.map(async (f) => JSON.parse(await f.text())),
      )
      set(analyze(data))
      message('ok')
    } catch (err) {
      message(err.message === 'duplicate' ? 'duplicate' : 'invalid')
    } finally {
      input.current.value = ''
    }
  }
  return (
    <div className="study">
      <header>
        <div className="bar">
          <a href="/#research">Mindloom · {protocol}</a>
          <select
            aria-label="Language"
            value={lang}
            onChange={(e) => change(+e.target.value)}
          >
            <option value="0">English</option>
            <option value="1">Français</option>
            <option value="2">العربية</option>
          </select>
        </div>
      </header>
      <main className="intel lab">
        <h1>{L('Pilot review', 'Bilan du pilote', 'تحليل الدراسة')}</h1>
        <section>
          <h2>
            <FileCheck2 />
            {L(
              'Check volunteer files',
              'Vérifier les fichiers',
              'التحقق من الملفات',
            )}
          </h2>
          <p>
            {L(
              'Select the entire batch together. Files are checked in this tab and never uploaded. Each import replaces the previous report.',
              'Sélectionnez tout le lot. Vérification locale sans envoi. Chaque import remplace le rapport précédent.',
              'اختر جميع الملفات معاً. تُفحص محلياً دون رفع. كل استيراد يستبدل التقرير السابق.',
            )}
          </p>
          <input
            aria-label="JSON"
            type="file"
            multiple
            accept=".json"
            ref={input}
            disabled={status === '…'}
            onChange={load}
          />
          <p role="status">
            {status === 'ok'
              ? L('Validated', 'Validé', 'تم التحقق') +
                ' · ' +
                report.participants
              : status === 'duplicate'
                ? L(
                    'Duplicate code. Remove copies and retry.',
                    'Code en double. Retirez les copies.',
                    'رمز مكرر. أزل النسخ وأعد المحاولة.',
                  )
                : status === 'invalid'
                  ? L(
                      'Batch rejected. Check the protocol, file contents and limits of 100 files, 50 KB each.',
                      'Lot refusé. Vérifiez le protocole et les limites de 100 fichiers de 50 Ko.',
                      'تم الرفض. تحقق من الإصدار والحدود، 100 ملف بحجم 50 كيلوبايت لكل ملف.',
                    )
                  : status}
          </p>
        </section>
        {report && (
          <>
            <section>
              <div className="line">
                <h2>
                  {L(
                    'Paired forecasts',
                    'Prévisions appariées',
                    'التوقعات المقترنة',
                  )}
                </h2>
                <select
                  aria-label="Block"
                  value={part}
                  onChange={(e) => show(e.target.value)}
                >
                  <option value="all">{L('All', 'Tous', 'الكل')}</option>
                  <option value="first">1–18</option>
                  <option value="repeat">19–36</option>
                </select>
              </div>
              <p>
                {report[part]?.learners || 0}{' '}
                {L('participants', 'participants', 'مشاركين')} ·{' '}
                {report[part]?.raw.n || 0}{' '}
                {L(
                  'unassisted answers',
                  'réponses sans aide',
                  'إجابة دون مساعدة',
                )}
              </p>
              <Scores result={report[part]} L={L} />
              <p>
                {L(
                  'Exploratory results. Small samples can give unstable estimates. Lower Brier and calibration error are better.',
                  'Résultats exploratoires. Les petits échantillons sont instables. Brier et erreur de calibration plus bas sont préférables.',
                  'نتائج استكشافية. العينات الصغيرة غير مستقرة. انخفاض براير وخطأ المعايرة أفضل.',
                )}
              </p>
            </section>
            <section>
              <h2>
                {L('Task completion', 'Tâches réalisées', 'إكمال المهام')}
              </h2>
              {[
                [
                  L('Moved forecast slider', 'Curseur déplacé', 'تحريك الشريط'),
                  report.forecastUsed,
                ],
                [L('Played quest', 'Quête jouée', 'اللعب'), report.questPlayed],
                [
                  L('Loaded cargo', 'Caisse chargée', 'تحميل صندوق'),
                  report.crateLoaded,
                ],
              ].map(([name, n]) => (
                <p key={name}>
                  {name} · {n}/{report.participants}
                </p>
              ))}
              <table>
                <thead>
                  <tr>
                    <th>{L('Feedback', 'Avis', 'التقييم')}</th>
                    <th>n</th>
                    <th>1–5</th>
                  </tr>
                </thead>
                <tbody>
                  {survey(L).map(([key, name]) => (
                    <tr key={key}>
                      <td>{name}</td>
                      <td>{report.ratings[key].n}</td>
                      <td>{report.ratings[key].mean?.toFixed(2) ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="line">
                <button
                  className="link"
                  onClick={() => download(report, 'pilot-summary')}
                >
                  <Download />
                  {L(
                    'Download aggregate',
                    'Télécharger la synthèse',
                    'تنزيل الملخص',
                  )}
                </button>
                <button
                  onClick={() => {
                    set(null)
                    message('')
                  }}
                >
                  {L('Clear', 'Effacer', 'مسح')}
                </button>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  )
}
