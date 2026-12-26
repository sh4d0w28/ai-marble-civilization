import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, RADIUS, FINISH } from './physics.js'

test('races start in a shuffled row and replay across different frame rates', () => {
  const a = new Race(123)
  const b = new Race(123)
  assert.deepEqual(a.balls.map(ball => ball.id), [0, 1, 2, 3, 4, 5, 6, 7])
  assert.ok(a.balls.every(ball => ball.y === .9 && ball.finish === null))
  const slots = race => race.balls.map(ball => ball.x)
  assert.notDeepEqual(slots(a), slots(new Race(124)))
  for (let i = 0; i < 60 * 30; i++) a.step(1 / 60)
  for (let i = 0; i < 24 * 30; i++) b.step(1 / 24)
  assert.deepEqual(a.balls, b.balls)
  assert.deepEqual(a.rotors, b.rotors)
})

test('finish uses the center crossing time and the result stays fixed as balls exit', () => {
  const race = new Race(42)
  const b = race.balls[0]
  b.y = FINISH - .001
  b.vy = 2
  race.step(1 / 120)
  assert.ok(b.finish > 0 && b.finish < race.time)
  assert.equal(race.done, false)
  const finish = b.finish
  race.step(2)
  assert.ok(b.y > 16 + RADIUS)
  assert.equal(b.finish, finish)
})

test('a marble perfectly balanced on a peg is released without teleporting', () => {
  const race = new Race(0)
  const b = race.balls[0]
  const peg = race.pegs[0]
  for (const other of race.balls.slice(1)) {
    other.y = 19
    other.finish = 1
  }
  b.x = peg.x
  b.y = peg.y - RADIUS - peg.r
  b.vx = b.vy = 0
  race.step(3.4)
  assert.equal(b.x, peg.x)
  race.step(.15)
  assert.equal(b.nudges, 1)
  assert.ok(Math.abs(b.x - peg.x) < .1 && b.vx > 0)
  race.step(40)
  assert.ok(race.done)
})

test('seed sweep checks containment, completion, pacing, and winner variety', () => {
  const winners = new Set()
  const lengths = []
  for (let seed = 1; seed <= 64; seed++) {
    const race = new Race(seed)
    while (!race.done && race.time < 60) {
      race.step(.1)
      for (const b of race.balls) {
        assert.ok(Number.isFinite(b.angle + b.x + b.y))
        if (b.finish === null) assert.ok(Math.abs(b.x) <= 5 - RADIUS + .01)
      }
    }
    assert.ok(race.done, 'stalled seed ' + seed)
    const results = [...race.balls].sort((a, b) => a.finish - b.finish)
    assert.ok(results.every(b => b.finish > 0 && b.finish <= race.time))
    winners.add(results[0].id)
    lengths.push(results.at(-1).finish)
  }
  assert.equal(winners.size, 8)
  const median = lengths.sort((a, b) => a - b)[32]
  assert.ok(median >= 18 && median <= 35)
})
