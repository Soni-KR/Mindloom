import React, { useState, useEffect, useRef } from 'react'
import { Flower, ArrowRight, Download, ShieldCheck } from 'lucide-react'
import { words, locales } from './words'
import { local } from './explorer'
import { survey } from './Pilot'
import { Outlook } from './Insights'
import { profile, rank } from './model'
import { challenge } from './adventure/game-runtime/challenge'
import { tierName } from './QuestFit'
import { download } from './learning'
import { nextTrial, protocol, total, validateStudy } from './protocol'
import './study.css'
const Canvas = React.lazy(() =>
  import('./adventure/game-runtime/CanvasAdventureGame').then((m) => ({
    default: m.CanvasAdventureGame,
  })),
)
const empty = () => ({ seconds: 0, steps: 0, errors: 0, aids: 0, loaded: 0 })
const code = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
export default function Study({ Game }) {
  const [lang, setLang] = useState(0),
    [step, go] = useState(0),
    [session, setSession] = useState(null),
    [rows, setRows] = useState([]),
    [forecastUsed, explore] = useState(false),
    [ratings, rate] = useState(null),
    [saved, save] = useState(false)
  const quest = useRef(empty()),
    id = useRef(null)
  const L = local(lang),
    t = words(lang)
  useEffect(() => {
    document.documentElement.lang = locales[lang]
    document.documentElement.dir = lang === 2 ? 'rtl' : 'ltr'
  }, [lang])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step, session])
  function wipe() {
    setRows([])
    setSession(null)
    rate(null)
    quest.current = empty()
    id.current = null
    explore(false)
    save(false)
    go(7)
  }
  const exit = () => {
    if (
      confirm(
        L(
          'End this visit and discard the in-memory record?',
          'Terminer et effacer les données en mémoire ?',
          'إنهاء الجلسة وحذف بياناتها من الذاكرة؟',
        ),
      )
    )
      wipe()
  }
  function begin() {
    id.current = code()
    setSession({ a: nextTrial([]), index: 0, turn: 0, total: 12 })
    go(1)
  }
  function advance() {
    if (rows.length === total) {
      go(3)
      return
    }
    setSession({
      a: nextTrial(rows),
      index: Math.floor(rows.length / 3),
      turn: rows.length % 3,
      total: 12,
    })
    if (rows.length === 18) go(2)
  }
  const twin = profile(rows, 0),
    pool = rank(twin, rows)
  const tier = challenge(twin[0])
  const record = {
    protocol,
    code: id.current,
    lang: locales[lang],
    rows,
    forecastUsed,
    quest: quest.current,
    ratings,
  }
  const forward = L('Continue', 'Continuer', 'متابعة')
  const stop = L('Stop and discard', 'Arrêter et effacer', 'إنهاء وحذف')
  const labels = [
    L('Welcome', 'Bienvenue', 'مرحباً'),
    t(2),
    L('Halfway', 'À mi-parcours', 'منتصف التدريب'),
    t(1),
    L('Quest', 'Quête', 'مغامرة'),
    L('Feedback', 'Avis', 'تقييم'),
    L('Review', 'Vérification', 'مراجعة'),
  ]
  return (
    <div className="study">
      <header>
        <div className="bar">
          <b className="brand">
            <Flower />
            Mindloom
          </b>
          {step === 0 ? (
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(+e.target.value)}
            >
              <option value="0">English</option>
              <option value="1">Français</option>
              <option value="2">العربية</option>
            </select>
          ) : (
            step < 7 && (
              <button className="link" onClick={exit}>
                {stop}
              </button>
            )
          )}
        </div>
      </header>
      <main className="intel">
        {step < 7 && (
          <div className="studyline">
            <b>
              {L('Volunteer pilot', 'Étude pilote', 'الدراسة التجريبية')} ·{' '}
              {labels[step]}
            </b>
            <small>{step === 1 ? rows.length + ' / 36' : protocol}</small>
            <progress
              max={6}
              value={step === 1 ? 1 + rows.length / 36 : step}
            />
          </div>
        )}
        {step === 0 && (
          <section>
            <span className="eyebrow">
              <ShieldCheck size={18} />
              {L(
                'Adults · 15–20 minutes',
                'Adultes · 15 à 20 minutes',
                'للبالغين · 15–20 دقيقة',
              )}
            </span>
            <h1>
              {L(
                'Help test Mindloom',
                'Testez Mindloom',
                'ساعدنا في اختبار Mindloom',
              )}
            </h1>
            <p>
              {L(
                'We are checking how easy Mindloom is to use and how well it predicts answers. Try 36 untimed questions, inspect your forecast, then try a short game and rate the experience. This is a prototype. No diagnosis or benefit is promised.',
                'Nous étudions la facilité d’utilisation et les prévisions de réponse. Essayez 36 questions sans limite de temps, explorez la prévision, puis testez un jeu et donnez votre avis. Ce prototype ne propose ni diagnostic ni bénéfice garanti.',
                'نختبر سهولة الاستخدام ودقة توقع الإجابات. جرّب 36 سؤالاً بلا مؤقت واستكشف التوقع ثم جرّب لعبة وقيّم التجربة. هذا نموذج أولي دون تشخيص أو فائدة مضمونة.',
              )}
            </p>
            <p>
              {L(
                'Participation is voluntary. You may feel tired or frustrated. Pause or stop at any time. Closing or reloading clears this session. Your usual profile is untouched.',
                'La participation est volontaire. Vous pouvez ressentir de la fatigue ou de la frustration. Faites une pause ou arrêtez à tout moment. Fermer ou recharger efface cette session. Votre profil habituel reste intact.',
                'المشاركة طوعية. قد تشعر بالتعب أو الإحباط. يمكنك الاستراحة أو الانسحاب في أي وقت. الإغلاق أو التحديث يمسح الجلسة ولا يتغير ملفك المعتاد.',
              )}
            </p>
            <p>
              {L(
                'A random code links your language, difficulty, correctness, hints, time, predictions, forecast interaction, game counts and optional ratings. No name or typed answers are included. Only you can download and share this record.',
                'Un code aléatoire relie langue, niveau, réussite, indices, durée, prévisions, interaction, jeu et avis facultatifs. Aucun nom ni réponse saisie. Vous choisissez de télécharger et de partager le fichier.',
                'يربط رمز عشوائي اللغة والصعوبة وصحة الإجابات والتلميحات والوقت والتوقعات والتفاعل وإحصاءات اللعبة والتقييمات الاختيارية. لا يُحفظ الاسم أو نص الإجابات. أنت تختار تنزيل السجل ومشاركته.',
              )}
            </p>
            <p>
              {L(
                'Ask your facilitator about questions or removal before sharing. Keep your code. The team will delete individual files within 30 days and may publish grouped results.',
                'Contactez votre animateur pour toute question ou demande de retrait. Gardez votre code. L’équipe supprimera les fichiers individuels sous 30 jours et pourra publier des résultats groupés.',
                'تواصل مع المشرف لأي سؤال أو طلب حذف واحتفظ بالرمز. يحذف الفريق الملفات الفردية خلال 30 يوماً وقد ينشر النتائج المجمعة.',
              )}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                begin()
              }}
            >
              <label>
                <input type="checkbox" required />
                {L(
                  'I am at least 18 and voluntarily agree to take part.',
                  'J’ai au moins 18 ans et je participe librement.',
                  'عمري 18 سنة على الأقل وأوافق طوعاً على المشاركة.',
                )}
              </label>
              <button className="primary">
                {L('Begin pilot', 'Commencer', 'ابدأ التجربة')}
                <ArrowRight />
              </button>
            </form>
          </section>
        )}
        {step === 1 && (
          <Game
            key={session.index + '-' + session.turn}
            session={session}
            t={t}
            exit={exit}
            advance={advance}
            submit={(r) =>
              setRows([
                ...rows,
                {
                  ...session.a,
                  ok: r.ok,
                  hints: r.hints,
                  seconds: Math.min(3600, Math.round(r.ms / 1000)),
                },
              ])
            }
          />
        )}
        {step === 2 && (
          <section>
            <h1>
              {L('Take a short break', 'Faites une pause', 'خذ استراحة قصيرة')}
            </h1>
            <p>
              {L(
                '18 answers complete. The next six exercises revisit the same skills with updated levels.',
                '18 réponses enregistrées. Les six prochains exercices reprennent les mêmes compétences à des niveaux adaptés.',
                'أكملت 18 إجابة. تراجع التمارين الستة التالية المهارات نفسها بمستويات محدثة.',
              )}
            </p>
            <button className="primary" onClick={() => go(1)}>
              {forward}
            </button>
          </section>
        )}
        {step === 3 && (
          <>
            <p>
              {L(
                'Move the days slider. Explain to your facilitator what changes and why this level was suggested.',
                'Déplacez le curseur des jours. Expliquez ce qui change et pourquoi ce niveau est proposé.',
                'حرّك شريط الأيام واشرح للمشرف ما الذي تغير ولماذا اقتُرح هذا المستوى.',
              )}
            </p>
            <Outlook
              {...{
                L,
                t,
                twin,
                next: pool[0],
                best: (d) => pool.find((x) => x.d === d),
                onExplore: () => explore(true),
              }}
            />
            <button className="primary" onClick={() => go(4)}>
              {forward}
            </button>
          </>
        )}
        {step === 4 && (
          <>
            <div className="line">
              <p>
                {L(
                  'Try loading a crate in the harbor. Stop after about a minute or skip this task.',
                  'Essayez de charger une caisse au port. Arrêtez après une minute ou passez cette tâche.',
                  'حاول تحميل صندوق في الميناء. توقف بعد دقيقة تقريباً أو تخطَّ المهمة.',
                )}
              </p>
              <button className="primary" onClick={() => go(5)}>
                {forward}
              </button>
            </div>
            <div dir="ltr" className="questgame">
              <React.Suspense fallback={<p>…</p>}>
                <Canvas
                  pilot
                  domain="memory"
                  lang={lang}
                  person={{ id: 'pilot', name: 'Explorer' }}
                  tier={tier}
                  tierName={tierName(tier, L)}
                  audience="junior"
                  seed={73}
                  practice={() => go(5)}
                  practiceLabel={forward}
                  onSave={({ data: x }) => {
                    quest.current = {
                      loaded: Number(
                        Boolean(
                          quest.current.loaded ||
                          x.data.cargo?.length ||
                          x.data.step,
                        ),
                      ),
                      seconds: Math.min(86400, Math.round(x.elapsed)),
                      steps: x.data.step || 0,
                      errors: x.metrics?.errors || 0,
                      aids: x.data.aidCount || 0,
                    }
                  }}
                />
              </React.Suspense>
            </div>
          </>
        )}
        {step === 5 && (
          <section>
            <h1>{labels[5]}</h1>
            <p>
              {L(
                'All ratings are optional. 1 means strongly disagree and 5 means strongly agree.',
                'Avis facultatifs. 1 signifie pas du tout d’accord et 5 tout à fait d’accord.',
                'التقييم اختياري. 1 لا أوافق إطلاقاً و5 أوافق تماماً.',
              )}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                rate(
                  Object.fromEntries(
                    [...new FormData(e.currentTarget)].map(([k, v]) => [
                      k,
                      +v || null,
                    ]),
                  ),
                )
                go(6)
              }}
            >
              {survey(L).map(([k, v]) => (
                <label key={k}>
                  {v}
                  <select name={k} defaultValue="">
                    <option value="">—</option>
                    {[1, 2, 3, 4, 5].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ))}
              <button className="primary">{forward}</button>
            </form>
          </section>
        )}
        {step === 6 && (
          <section>
            <h1>
              {L(
                'Your data, your choice',
                'Vos données, votre choix',
                'بياناتك، قرارك',
              )}
            </h1>
            <p>
              {L(
                'Keep this code to request deletion. Download only if you wish to share with the facilitator. The app sends nothing automatically.',
                'Gardez ce code pour demander la suppression. Téléchargez uniquement si vous souhaitez partager le fichier avec votre animateur. Aucun envoi automatique.',
                'احتفظ بالرمز لطلب الحذف. نزّل الملف فقط إذا رغبت في مشاركته مع المشرف. لا يُرسل شيء تلقائياً.',
              )}
            </p>
            <b dir="ltr">{id.current}</b>
            <details>
              <summary>
                {L('Review file', 'Vérifier le fichier', 'مراجعة الملف')}
              </summary>
              <pre dir="ltr">{JSON.stringify(record, null, 2)}</pre>
            </details>
            <button
              className="primary"
              onClick={() => {
                if (!validateStudy(record)) return save('error')
                download(record, 'pilot-' + id.current)
                save(true)
              }}
            >
              <Download />
              {L('Download my record', 'Télécharger mes données', 'تنزيل سجلي')}
            </button>
            {saved && (
              <p role="status">
                {saved === 'error'
                  ? L(
                      'Record invalid. Please notify the facilitator.',
                      'Fichier invalide. Prévenez l’animateur.',
                      'السجل غير صالح. أخبر المشرف.',
                    )
                  : L(
                      'Download requested. Check your downloads. Ending clears this page, not downloaded files.',
                      'Téléchargement demandé. Vérifiez vos fichiers. La fermeture ne supprime pas les fichiers téléchargés.',
                      'تحقق من التنزيلات. إنهاء الجلسة لا يمسح الملفات المنزلة.',
                    )}
              </p>
            )}
            <button className="link" onClick={wipe}>
              {L('Finish and clear', 'Terminer et effacer', 'إنهاء ومسح')}
            </button>
          </section>
        )}
        {step === 7 && (
          <section>
            <h1>{L('Visit ended', 'Session terminée', 'انتهت الجلسة')}</h1>
            <p>
              {L(
                'The session has been cleared. You may now close this tab.',
                'Session effacée. Vous pouvez fermer cet onglet.',
                'تم مسح الجلسة. يمكنك الآن إغلاق الصفحة.',
              )}
            </p>
          </section>
        )}
      </main>
    </div>
  )
}
