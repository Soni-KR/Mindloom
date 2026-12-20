import { dateKey } from './season.js'
export const quests = [
  [
    'memory',
    'The Lighthouse Isles',
    'islands',
    '#287bc1',
    'Deliver cargo by boat and remember the island orders.',
    'Livrez les cargaisons en mémorisant les îles.',
    'قُد القارب وتذكر ترتيب الجزر لتسليم الشحنات.',
  ],
  [
    'attention-control',
    'Orbit Interceptor',
    'observatory',
    '#6952b9',
    'Inspect permits and tow cleared ships to their beacons.',
    'Vérifiez les permis et remorquez les vaisseaux autorisés.',
    'تحقق من التصاريح واسحب السفن المسموح بها إلى المنارات.',
  ],
  [
    'flexibility',
    'The Shifting Canopy',
    'forest',
    '#168465',
    'Collect runes in order as forest gates change.',
    'Rassemblez les runes dans l’ordre malgré les portes changeantes.',
    'اجمع الرموز بالترتيب مع تغيّر بوابات الغابة.',
  ],
  [
    'processing-speed',
    'Signal City Courier',
    'city',
    '#b45d2c',
    'Compare signals and steer into the matching lane.',
    'Comparez les signaux et prenez la bonne voie.',
    'قارن الإشارات واتجه إلى المسار المناسب.',
  ],
  [
    'reasoning',
    'The Clockwork Temple',
    'ruins',
    '#ae7431',
    'Rotate relics and unlock the temple gates.',
    'Faites pivoter les reliques pour ouvrir les portes.',
    'أدر القطع الأثرية وافتح أبواب المعبد.',
  ],
  [
    'planning',
    'Mars: Last Rescue Window',
    'frontier',
    '#ca5360',
    'Pack supplies and drive your rover to rescue the crew.',
    'Préparez le véhicule et sauvez l’équipage.',
    'جهز المركبة وانطلق لإنقاذ الطاقم.',
  ],
].map(([domain, name, terrain, color, ...description], d) => ({
  d,
  domain,
  name,
  terrain,
  color,
  description,
}))
export const stages = ['sprout', 'trailblazer', 'star-guide', 'constellation']
export function growth(xp) {
  const thresholds = [0, 400, 900, 1400]
  const stage = thresholds.filter((x) => xp >= x).length - 1
  return { stage, remaining: thresholds[stage + 1] - xp || 0 }
}
export function questProgress(old, save, audience, now = Date.now()) {
  const daily = { ...old?.daily }
  const previous = old?.save?.data
  const elapsed = save.data.elapsed || 0
  const delta =
    elapsed -
    (previous?.level === save.data.level && previous.elapsed <= elapsed
      ? previous.elapsed
      : 0)
  if (delta > 0) {
    const key = dateKey(now)
    daily[key] = (daily[key] || 0) + delta
  }
  const { level, score, phase } = save.data
  const cleared = Math.max(
    old?.cleared || 0,
    level + Number(phase === 'won' || save.complete),
  )
  return {
    save,
    daily,
    lastPlayed: delta > 0 ? now : old?.lastPlayed || 0,
    cleared,
    best: Math.max(score, old?.best || 0),
    audience,
    finished: !!(old?.finished || save.complete),
  }
}
export const bonus = (journal) =>
  Object.values(journal).reduce(
    (xp, x) => xp + x.cleared * 30 + (x.finished ? 50 : 0),
    0,
  )
