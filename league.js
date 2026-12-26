export const RACERS = [
  { id: 0, name: 'Ember', color: '#ff4138' },
  { id: 1, name: 'Tide',  color: '#2573ff' },
  { id: 2, name: 'Honey', color: '#ffbf12' },
  { id: 3, name: 'Jade',  color: '#10ce87' },
  { id: 4, name: 'Iris',  color: '#a56aff' },
  { id: 5, name: 'Pearl', color: '#fff6df' },
  { id: 6, name: 'Rose',  color: '#ff4396' },
  { id: 7, name: 'Sky',   color: '#26ddf4' },
]

// A season lasts 12 races. Points go to all eight places in finishing order.
// Ties favor more season wins, then a faster lifetime best, then lower racer ID.
const POINTS = [10, 8, 6, 5, 4, 3, 2, 1]
const ROUNDS = 12
const HISTORY = 10
const KEY = 'marble-civilization:league:v1'
const seasonOf = heat => Math.floor((heat - 1) / ROUNDS) + 1
const roundOf = heat => ((heat - 1) % ROUNDS) + 1
const isRacer = id => Number.isInteger(id) && id >= 0 && id < RACERS.length
const isTime = value => Number.isFinite(value) && value > 0

function validSave(data) {
  if (!Number.isSafeInteger(data?.heat) || data.heat < 1) return false
  const { heat, champion, scores, history } = data
  const played = roundOf(heat) - 1
  return (heat <= ROUNDS ? champion === null : isRacer(champion)) &&
    Array.isArray(scores) && scores.length === RACERS.length &&
    scores.every((s, id) => s?.id === id &&
      Number.isInteger(s.points) && s.points >= played && s.points <= POINTS[0] * played &&
      Number.isInteger(s.wins) && s.wins >= 0 && s.wins <= played &&
      (heat === 1 ? s.best === null : isTime(s.best))) &&
    Array.isArray(history) && history.length === Math.min(heat - 1, HISTORY) &&
    history.every((h, i) => h?.heat === heat - i - 1 && isRacer(h.winner) &&
      isTime(h.time) && h.season === seasonOf(h.heat) && h.round === roundOf(h.heat))
}

export class League {
  heat = 1
  champion = null
  history = []
  #scores = RACERS.map(({ id }) => ({ id, points: 0, wins: 0, best: null }))
  #storage

  constructor(storage) {
    try {
      // Even reading the localStorage property can throw in private contexts.
      this.#storage = storage === undefined ? globalThis.localStorage : storage
      const saved = JSON.parse(this.#storage?.getItem(KEY) ?? 'null')
      if (validSave(saved)) {
        this.heat = saved.heat
        this.champion = saved.champion
        this.history = saved.history
        this.#scores = saved.scores
      }
    } catch {
      // A blocked store or unreadable save starts a fresh league.
    }
  }

  get season() { return seasonOf(this.heat) }
  get round() { return roundOf(this.heat) }

  standings() {
    return this.#scores.map(score => ({ ...score })).sort((a, b) =>
      b.points - a.points || b.wins - a.wins ||
      (a.best ?? Infinity) - (b.best ?? Infinity) || a.id - b.id)
  }

  record(finishers) {
    // Validate the entire result first so a partial race never affects standings.
    const seen = new Set()
    if (!Array.isArray(finishers) || finishers.length !== RACERS.length) {
      throw new TypeError('Expected eight finishers')
    }
    for (const f of finishers) {
      if (!isRacer(f?.id) || seen.has(f.id) || !isTime(f.finish)) {
        throw new TypeError('Each racer needs a unique ID and a positive finish time')
      }
      seen.add(f.id)
    }

    const { heat, round, season } = this
    const { id: winner, finish: time } = finishers[0]
    this.history = [{ heat, winner, time, season, round }, ...this.history].slice(0, HISTORY)
    finishers.forEach(({ id, finish }, place) => {
      const score = this.#scores[id]
      score.points += POINTS[place]
      if (place === 0) score.wins++
      score.best = Math.min(score.best ?? Infinity, finish)
    })

    const standings = this.standings()
    let champion = null
    if (round === ROUNDS) {
      champion = standings[0].id
      this.champion = champion
      for (const score of this.#scores) {
        score.points = 0
        score.wins = 0
      }
    }
    this.heat++
    try {
      this.#storage?.setItem(KEY, JSON.stringify({
        heat: this.heat, champion: this.champion, history: this.history, scores: this.#scores,
      }))
    } catch {
      // Continue the stream in memory if the origin is over quota.
    }
    return { champion, standings }
  }
}
