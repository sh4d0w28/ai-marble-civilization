import test from 'node:test'
import assert from 'node:assert/strict'
import { League, RACERS } from './league.js'

const result = (first = 0, time = 20) => RACERS.map((_, i) => ({
  id: (first + i) % RACERS.length,
  finish: time + i,
}))

function store() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}

test('ranks by finish order and restores a completed heat', () => {
  const storage = store()
  const league = new League(storage)
  assert.deepEqual([league.heat, league.season, league.round], [1, 1, 1])
  assert.ok(league.standings().every(s => s.best === null))
  const { champion, standings } = league.record(result(3))
  assert.equal(champion, null)
  assert.deepEqual(standings.map(s => s.points), [10, 8, 6, 5, 4, 3, 2, 1])
  assert.deepEqual(standings[0], { id: 3, points: 10, wins: 1, best: 20 })
  assert.deepEqual(league.history, [{ heat: 1, winner: 3, time: 20, season: 1, round: 1 }])
  const restored = new League(storage)
  assert.equal(restored.heat, 2)
  assert.deepEqual(restored.standings(), standings)
  assert.deepEqual(restored.history, league.history)
})

test('breaks tied scores by season wins and lifetime best', () => {
  const league = new League(null)
  league.record(result())
  const next = result(0, 10)
  // 1st + 3rd ties 2nd + 2nd. The racer with a win ranks higher.
  next[0].id = 2
  next[2].id = 0
  league.record(next)
  assert.deepEqual(league.standings().slice(0, 3), [
    { id: 2, points: 16, wins: 1, best: 10 },
    { id: 0, points: 16, wins: 1, best: 12 },
    { id: 1, points: 16, wins: 0, best: 11 },
  ])
})

test('returns final standings and starts a new season with the previous champion and lifetime records', () => {
  const storage = store()
  const league = new League(storage)
  for (let i = 0; i < 11; i++) league.record(result(0, 15 + i))
  const final = league.record(result())
  assert.equal(final.champion, 0)
  assert.deepEqual(final.standings[0], { id: 0, points: 120, wins: 12, best: 15 })
  const restored = new League(storage)
  assert.deepEqual([restored.heat, restored.season, restored.round], [13, 2, 1])
  assert.deepEqual(restored.standings()[0], { id: 0, points: 0, wins: 0, best: 15 })
  assert.equal(restored.record(result(5)).champion, null)
  assert.equal(restored.champion, 0)
  assert.deepEqual(restored.history.map(h => h.heat), [13, 12, 11, 10, 9, 8, 7, 6, 5, 4])
  assert.deepEqual(restored.history[0], { heat: 13, winner: 5, time: 20, season: 2, round: 1 })
  assert.equal(new League(storage).champion, 0)
})

test('recovers from malformed saves and denied storage', () => {
  for (const storage of [
    { getItem() { throw Error('denied') }, setItem() { throw Error('quota') } },
    { getItem: () => '{' },
    { getItem: () => '{"heat":5,"champion":null,"scores":[]}' },
  ]) {
    const league = new League(storage)
    assert.equal(league.heat, 1)
    league.record(result())
    assert.equal(league.heat, 2)
    assert.equal(league.standings()[0].wins, 1)
  }
})

test('invalid or unfinished results do not mutate the league', () => {
  const league = new League(null)
  const initial = league.standings()
  for (const bad of [result().slice(1), [...result().slice(0, 7), result()[0]], result(1, NaN)]) {
    assert.throws(() => league.record(bad), TypeError)
  }
  assert.deepEqual(league.standings(), initial)
  assert.equal(league.heat, 1)
  assert.deepEqual(league.history, [])
})
