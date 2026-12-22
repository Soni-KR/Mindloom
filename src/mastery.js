// Each row is an attempt snapshot. Only a completed run earns stars.
export function goals(domain, r, L) {
  const reserve = r.energy
  switch (domain) {
    case 'memory':
      return [
        [
          r.errors === 0,
          L(
            'Correct delivery order',
            'Aucune erreur de livraison',
            'تسليم بلا أخطاء',
          ),
        ],
        [
          r.aids === 0,
          L('No chart recalls', 'Sans rappel de carte', 'دون تذكير بالخريطة'),
        ],
      ]
    case 'attention-control':
      return [
        [
          r.missed === 0,
          L('No missed ships', 'Aucun vaisseau manqué', 'لا سفن فائتة'),
        ],
        [
          r.alarms === 0,
          L('No false alarms', 'Aucune fausse alerte', 'دون إنذارات خاطئة'),
        ],
      ]
    case 'flexibility':
      return [
        [
          r.errors === 0,
          L('Runes in order', 'Runes dans l’ordre', 'الرموز بالترتيب'),
        ],
        [
          reserve >= 10,
          L(
            'Save 10 lantern units',
            'Garder 10 de lumière',
            'احتفظ بعشر وحدات ضوء',
          ),
        ],
      ]
    case 'processing-speed':
      return [
        [
          r.missed <= 1,
          L('At most one miss', 'Une erreur maximum', 'خطأ واحد كحد أقصى'),
        ],
        [
          r.missed === 0,
          L('Perfect crossings', 'Passages parfaits', 'عبور بلا أخطاء'),
        ],
      ]
    case 'reasoning':
      return [
        [
          r.damage === 0,
          L('Keep every heart', 'Garder tous les cœurs', 'حافظ على كل القلوب'),
        ],
        [
          r.rotations <= 12,
          L('At most 12 turns', '12 rotations maximum', '12 تدويرة كحد أقصى'),
        ],
      ]
    case 'planning':
      return [
        [
          reserve >= 10,
          L('Save 10 fuel', 'Garder 10 de carburant', 'احتفظ بعشر وحدات وقود'),
        ],
        [
          reserve >= 30,
          L(
            'Save 30 fuel',
            'Garder 30 de carburant',
            'احتفظ بثلاثين وحدة وقود',
          ),
        ],
      ]
    default:
      return []
  }
}
export function rating(domain, r) {
  return r.outcome === 'won'
    ? 1 + goals(domain, r, (x) => x).filter(([yes]) => yes).length
    : 0
}
export function compare(rows) {
  const groups = new Map()
  for (const r of rows) {
    if (!r.stars) continue
    const key = [r.slot, r.level, r.tier, r.cruise].join('|')
    const pair = groups.get(key) || []
    if (pair.length < 2) pair.push(r)
    groups.set(key, pair)
  }
  return [...groups.values()].filter((pair) => pair.length === 2)
}
export function tip(domain, L) {
  return {
    memory: L(
      'Match each crate to an island before leaving port. Q cycles your cargo.',
      'Associe caisses et îles avant le départ. Q change la cargaison.',
      'اربط كل صندوق بجزيرته قبل المغادرة وبدّل الحمولة باستخدام Q.',
    ),
    'attention-control': L(
      'Check the permit first. Intercept cleared ships near the center.',
      'Vérifie le permis et intercepte au centre.',
      'تحقق من التصريح واعترض السفن في الوسط.',
    ),
    flexibility: L(
      'After each rune, read the new gate rule before moving.',
      'Après chaque rune, relis la règle avant de bouger.',
      'راجع قاعدة البوابة بعد كل رمز.',
    ),
    'processing-speed': L(
      'Compare left to right. Hold your lane until the gate passes.',
      'Compare de gauche à droite et garde ta voie.',
      'قارن من اليسار إلى اليمين واثبت حتى تمر البوابة.',
    ),
    reasoning: L(
      'Plan the clockwise turns before you pick up a relic.',
      'Prévois les rotations avant de prendre la relique.',
      'خطط للتدوير مع عقارب الساعة قبل أخذ القطعة.',
    ),
    planning: L(
      'Check oxygen before launch. Rough ground uses twice the fuel.',
      'Vérifie l’oxygène. Le terrain accidenté double le coût.',
      'تحقق من الأكسجين. الأرض الوعرة تستهلك ضعف الوقود.',
    ),
  }[domain]
}
