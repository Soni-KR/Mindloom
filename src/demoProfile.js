export const demo = new URLSearchParams(location.search).get('demo') === '1'
const samples = new Map()
if (demo) {
  const people = {
    active: 'first',
    list: [
      {
        id: 'first',
        name: 'Sam · Demo',
        shirt: '#05796c',
        glasses: true,
        number: 23,
        headgear: 2,
      },
    ],
  }
  const rows = Array.from({ length: 126 }, (_, i) => {
    const block = Math.floor(i / 3),
      d = block % 6
    const id = Date.now() - (42 - block) * 86400000
    return {
      id,
      time: id + i * 1000,
      d,
      l: [3, 1, 2, 3, 2, 1][d],
      ok: (i * 7 + block) % 11 < [10, 4, 8, 7, 6, 9][d],
      ms: 1200 + ((i * 41) % 2000),
      hints: 0,
      attempts: 1,
    }
  })
  samples.set('mindloom.people', JSON.stringify(people))
  samples.set('mindloom.history', JSON.stringify(rows))
}
export const storage = demo
  ? {
      getItem: (k) => samples.get(k),
      setItem: (k, v) => samples.set(k, v),
      removeItem: (k) => samples.delete(k),
    }
  : {
      getItem: (k) => localStorage.getItem(k),
      setItem: (k, v) => localStorage.setItem(k, v),
      removeItem: (k) => localStorage.removeItem(k),
    }
