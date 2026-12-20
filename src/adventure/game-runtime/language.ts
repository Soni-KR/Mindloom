import type { CognitiveDomain } from '../audience-policy'
const rows = `SECTOR|SECTEUR|المرحلة
Game settings|Paramètres du jeu|إعدادات اللعبة
Toggle world map|Afficher ou masquer la carte|إظهار الخريطة أو إخفاؤها
Mute game audio|Couper le son|كتم الصوت
Enable game audio|Activer le son|تشغيل الصوت
How to play|Comment jouer|كيفية اللعب
Exit fullscreen|Quitter le plein écran|مغادرة ملء الشاشة
Enter fullscreen|Plein écran|ملء الشاشة
Pause game|Mettre en pause|إيقاف مؤقت
MISSION OBJECTIVE|OBJECTIF|الهدف
INTEGRITY|ÉNERGIE|الطاقة
FIELD MANUAL|GUIDE|الدليل
SECTOR SECURED|SECTEUR TERMINÉ|اكتملت المرحلة
RECOVERY REQUIRED|NOUVEL ESSAI|حاول مجددًا
EXPEDITION COMPLETE|EXPÉDITION TERMINÉE|اكتملت المغامرة
GAME PAUSED|PAUSE|إيقاف مؤقت
Your controls|Commandes|التحكم
A way forward.|En route !|تابع التقدم
Regroup. Replan.|Revoyez votre stratégie.|راجع خطتك
World restored.|Monde restauré !|استُعيد العالم
Take a breath.|Une petite pause.|استرح قليلًا
Your position and objectives are saved. Resume when you are ready.|Position et objectifs enregistrés. Reprenez à votre rythme.|حُفظ موقعك وأهدافك. تابع عندما تستعد.
Close manual|Fermer le guide|إغلاق الدليل
Play expedition|Jouer|ابدأ المغامرة
Resume game|Reprendre|استئناف اللعب
Complete expedition|Terminer l’expédition|إنهاء المغامرة
Enter next sector|Secteur suivant|المرحلة التالية
Retry sector|Réessayer|إعادة المحاولة
Restart sector|Recommencer le secteur|إعادة المرحلة
Move|Se déplacer|تحرك
Interact|Interagir|تفاعل
Secondary|Autre action|إجراء ثانٍ
Move up|Monter|لأعلى
Move down|Descendre|لأسفل
Move left|Aller à gauche|لليسار
Move right|Aller à droite|لليمين
Touch game controls|Commandes tactiles|تحكم باللمس
SCORE|POINTS|النقاط
Change cargo|Changer la cargaison|تغيير الحمولة
Recall chart · aid|Revoir la carte|تذكير بالخريطة
Replay radio|Réécouter la radio|إعادة الرسالة
Rotate relic|Tourner la relique|تدوير القطعة
Read inscriptions|Lire les inscriptions|قراءة النقوش
Launch rover|Démarrer le véhicule|تشغيل المركبة
Leave route view|Fermer le trajet|إغلاق المسار
Plot route|Tracer le trajet|رسم المسار
Run route|Suivre le trajet|اتباع المسار
Clear route|Effacer le trajet|مسح المسار
Deliver at beacon|Déposer à la balise|التسليم عند المنارة
Attach tow|Remorquer|اسحب
Release tow|Détacher|حرّر
Patrol pace|Vitesse de patrouille|سرعة الدورية
Cruise pace|Mode lent|سرعة بطيئة
Courier speed|Vitesse normale|السرعة العادية
Deliveries|Livraisons|التسليمات
On deck|À bord|الحمولة
Destination|Destination|الوجهة
Runes|Runes|الرموز
Lantern|Lanterne|المصباح
Gate rule|Règle des portes|قاعدة البوابات
Crew|Équipage|الطاقم
Fuel|Carburant|الوقود
Oxygen|Oxygène|الأكسجين
Repair|Réparation|الإصلاح
Cargo|Cargaison|الحمولة
Seals|Sceaux|الأختام
Carrying|Objet porté|المحمول
Vault|Chambre|الغرفة
Escorts|Escortes|المرافقة
Safe holds|Attentes correctes|الانتظار الصحيح
False alarms|Fausses alertes|الإنذارات الخاطئة
Clearance|Autorisation|التصريح
Districts|Quartiers|الأحياء
Fuses|Fusibles|المصاهر
Streak|Série|السلسلة
Pace|Vitesse|السرعة
adventure points|points d’aventure|نقاط المغامرة
Adventure progress is saved on this device. Separate controlled tasks provide Brain Twin evidence.|La progression est enregistrée ici. Seuls les exercices dédiés modifient votre profil.|يُحفظ التقدم على هذا الجهاز. التمارين المنفصلة فقط تحدّث تقديراتك.`
const text = new Map(
  rows.split('\n').map((line) => {
    const parts = line.split('|')
    return [parts[0], parts] as const
  }),
)
export function translate(lang: number, key: string) {
  return text.get(key)?.[lang] ?? key
}
const manuals: Record<CognitiveDomain, [string, string]> = {
  memory: [
    'Mémorisez les commandes au port. Approchez des caisses et appuyez sur E pour charger ou livrer. Q change la cargaison. Évitez les récifs, suivez la radio et revenez au phare.',
    'احفظ الطلبات في الميناء. اقترب من الصناديق واضغط E للتحميل والتسليم وQ لتبديل الشحنة. تجنّب الصخور واتبع الراديو ثم عُد إلى المنارة.',
  ],
  'attention-control': [
    'Vérifiez le symbole autorisé. Évitez les vaisseaux rayés. Approchez et appuyez sur E pour remorquer, puis sur E à la balise indiquée par la flèche.',
    'تحقق من رمز التصريح وتجنب السفن المخططة. اقترب واضغط E للسحب ثم E عند المنارة التي يشير إليها السهم.',
  ],
  flexibility: [
    'Prenez les trois runes dans l’ordre avec E. Les portes changent après chaque rune. Économisez votre lanterne en évitant les zones difficiles et rejoignez la sortie.',
    'اجمع الرموز الثلاثة بالترتيب باستخدام E. تتغير البوابات بعد كل رمز. تجنب الأرض الوعرة للحفاظ على طاقة المصباح ثم اتجه إلى المخرج.',
  ],
  'processing-speed': [
    'Comparez les deux séries. Choisissez SAME si elles sont identiques, DIFFERENT sinon. Restez dans la bonne voie au passage du signal. Le mode lent laisse plus de temps.',
    'قارن المجموعتين. اختر SAME للتطابق وDIFFERENT للاختلاف. ابق في المسار الصحيح عند عبور الإشارة. استخدم السرعة البطيئة لمزيد من الوقت.',
  ],
  reasoning: [
    'Étudiez la transformation de la première ligne et appliquez-la à la seconde. E prend ou dépose une relique. Q la tourne. Ouvrez les passages puis activez le cœur du temple.',
    'طبّق قاعدة السطر الأول على الثاني. استخدم E لأخذ القطعة ووضعها وQ لتدويرها. افتح الممرات وفعّل قلب المعبد.',
  ],
  planning: [
    'Chargez avec E une bouteille par astronaute, des batteries et les outils nécessaires. Q retire la dernière caisse avant le départ. Gardez du carburant pour rentrer avec tout l’équipage.',
    'استخدم E لتحميل أسطوانة لكل رائد مع البطاريات والأدوات اللازمة. استخدم Q لإزالة آخر صندوق قبل الانطلاق. احتفظ بوقود كافٍ للعودة مع الطاقم.',
  ],
}
export function manual(lang: number, domain: CognitiveDomain) {
  return manuals[domain][lang - 1]
}
