import { rating } from './mastery.js'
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
// One row per attempt. Autosaves replace the active row, even after reload.
export function attempts(old, state, now) {
  const rows = (old?.attempts || []).slice()
  const previous = old?.save?.data
  const same =
    previous?.metrics &&
    previous.elapsed > 0 &&
    previous.level === state.level &&
    previous.elapsed <= state.elapsed
  const last = rows.at(-1)
  if (!same && last?.outcome === 'open')
    rows[rows.length - 1] = { ...last, outcome: 'reset' }
  if (!state.metrics || !state.elapsed) return rows
  const m = state.metrics,
    data = state.data
  const outcome =
    state.phase === 'failed'
      ? 'failed'
      : state.complete || state.phase === 'won'
        ? 'won'
        : 'open'
  const row = {
    level: state.level,
    tier: state.tier || 'steady',
    seconds: Math.round(state.elapsed * 10) / 10,
    time: same && previous.elapsed === state.elapsed && last ? last.time : now,
    outcome,
    actions: m.actions,
    damage: state.maxHealth - state.health,
    distance: Math.round(m.distance),
    energy: Math.floor(state.energy),
    cruise: !!m.cruise,
    errors: m.errors,
    rotations: m.rotations,
    laneMs: data.laneCount ? Math.round(data.laneTotal / data.laneCount) : null,
    steps: data.step,
    aids: data.aidCount,
    missed: data.missed,
    alarms: data.falseAlarms,
    delivered: data.delivered,
    runes: data.collected,
    shifts: data.shifts,
    solved: data.solved,
    rescued: data.rescued?.length,
  }
  row.stars = rating(state.domain, row)
  if (same && last) rows.pop()
  return [...rows, row].slice(-60)
}
export function needsSupport(entry) {
  const completed = (entry?.attempts || [])
    .filter((x) => x.outcome === 'failed' || x.outcome === 'won')
    .slice(-3)
  return completed.filter((x) => x.outcome === 'failed').length >= 2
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
  const records = attempts(old, save.data, now)
  const medals = { ...old?.medals }
  const last = records.at(-1)
  if (last?.stars && last.level === level)
    medals[level] = Math.max(medals[level] || 0, last.stars)
  return {
    save,
    medals,
    attempts: records,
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
