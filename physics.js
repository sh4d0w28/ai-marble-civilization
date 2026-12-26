// Coordinates follow the broadcast view: +y is down; positive spin is clockwise.
export const RADIUS = 0.42
export const FINISH = 15.15
const DT = 1 / 120
const GRAVITY = 1.4
const SPIN = 2.5 / RADIUS  // inverse inertia times contact radius for a solid sphere

function rng(seed) {
  // Scramble adjacent heat numbers so the left wheel starts at a new phase.
  let state = Math.imul(seed, 0x9e3779b9) >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function makeRails() {
  const rails = []
  for (const sign of [-1, 1]) {
    for (const path of [
      [[5, 2.35], [4.78, 2.97], [4.34, 3.52], [3.65, 3.94]],
      [[5, 8.28], [4.8, 9.05], [4.36, 9.65], [3.02, 10.55]],
      [[5, 12.2], [4.76, 13.02], [4.12, 13.66], [3.10, 14.07]],
    ]) {
      for (let i = 1; i < path.length; i++) {
        const [x1, y1] = path[i - 1]
        const [x2, y2] = path[i]
        rails.push({ x1: sign * x1, y1, x2: sign * x2, y2, r: .145 })
      }
    }
  }
  return rails
}

function makePegs() {
  const rows = [
    [2.15, -3.29, -1.1, 1.1, 3.29],
    [3.43, -2.19, 0, 2.19],
    [8.85, -3.35, -1.05, 1.05, 3.35],
    [9.97, -1.65, 1.65],
    [11.98, -3.55, 3.55],
  ]
  return rows.flatMap(([y, ...xs]) => xs.map(x => ({ x, y, r: .155 })))
}

// A contact is either with another equal-mass ball or with a driven surface.
// Resolve penetration, then restitution and friction at the point of contact.
function contact(b, x, y, r, vx, vy, bounce, other = null) {
  const dx = b.x - x
  const dy = b.y - y
  const distance2 = dx * dx + dy * dy
  const gap = RADIUS + r
  if (distance2 >= gap * gap) return

  const distance = Math.sqrt(distance2)
  const nx = distance ? dx / distance : 0
  const ny = distance ? dy / distance : -1
  const share = other ? .5 : 1
  const shift = (gap - distance) * share
  b.x += shift * nx
  b.y += shift * ny
  if (other) {
    other.x -= shift * nx
    other.y -= shift * ny
  }

  const relativeX = b.vx - vx
  const relativeY = b.vy - vy
  const normal = relativeX * nx + relativeY * ny
  if (normal >= 0) return
  if (normal < -.68) b.onImpact?.(other ? "glass" : "peg", b.id, -normal * .55)
  const impulse = -normal * share * (normal < -.22 ? 1 + bounce : 1)
  const slip = -relativeX * ny + relativeY * nx - RADIUS * (b.omega + (other ? other.omega : 0))
  const friction = Math.max(-.28 * impulse, Math.min(.28 * impulse, -slip * share / 3.5))
  const jx = impulse * nx - friction * ny
  const jy = impulse * ny + friction * nx
  b.vx += jx
  b.vy += jy
  b.omega -= friction * SPIN
  if (other) {
    other.vx -= jx
    other.vy -= jy
    other.omega -= friction * SPIN
  }
}

function segment(b, x, y, dx, dy, r, speed = 0) {
  const t = Math.max(0, Math.min(1, ((b.x - x) * dx + (b.y - y) * dy) / (dx * dx + dy * dy)))
  contact(b, x + t * dx, y + t * dy, r, -speed * t * dy, speed * t * dx, speed ? .41 : .53)
}

export class Race {
  constructor(seed = 1) {
    const rand = rng(seed)
    const slots = [0,1,2,3,4,5,6,7]
    this.time = 0
    this.done = false
    this.remainder = 0
    this.rails = makeRails()
    this.pegs = makePegs()
    this.rotors = [
      { x: -2.32, y: 6.25, r: .14, length: 1.45, angle: rand() * 2.1, arms: 3, speed: .68 },
      { x:  2.32, y: 6.25, r: .14, length: 1.45, angle: rand() * 2.1, arms: 3, speed: -.68 },
      { x: 0, y: 12.7, r: .16, length: 1.64, angle: rand() * 1.57, arms: 4, speed: rand() < .5 ? -.7 : .7 },
    ]
    for (const rotor of this.rotors) {
      rotor.tips = Array.from({ length: rotor.arms }, () => ({ dx: 0, dy: 0 }))
    }
    this.balls = Array.from({ length: 8 }, (_, id) => {
      const slot = slots.splice(Math.floor(rand() * slots.length), 1)[0]
      return {
        id, x: (slot - 3.5) * 1.15, y: .9, angle: rand() * Math.PI * 2,
        vx: (rand() - .5) * 1.2, vy: rand() * .4, omega: 0, finish: null,
        bestY: .9, lastProgress: 0, nudges: 0,
      }
    })
  }

  step(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return
    this.remainder += seconds
    while (this.remainder >= DT - 1e-12) {
      this.tick()
      this.remainder -= DT
    }
  }

  tick() {
    this.time += DT
    for (const rotor of this.rotors) {
      rotor.angle += DT * rotor.speed
      for (let i = 0; i < rotor.arms; i++) {
        const a = rotor.angle + i * 2 * Math.PI / rotor.arms
        rotor.tips[i].dx = rotor.length * Math.cos(a)
        rotor.tips[i].dy = rotor.length * Math.sin(a)
      }
    }
    for (const b of this.balls) {
      b.prevY = b.y
      if (b.y > 18) continue
      b.vy += GRAVITY * DT
      b.vx *= .998
      b.vy *= .995
      b.x += b.vx * DT
      b.y += b.vy * DT
      b.angle += b.omega * DT
      b.omega *= .999
    }
    for (let pass = 0; pass < 3; pass++) {
      for (const b of this.balls) {
        if (b.finish !== null) continue
        for (const p of this.pegs) contact(b, p.x, p.y, p.r, 0, 0, .66)
        for (const s of this.rails) {
          if (b.y < s.y1 - .6 || b.y > s.y2 + .6) continue
          segment(b, s.x1, s.y1, s.x2 - s.x1, s.y2 - s.y1, s.r)
        }
        for (const rot of this.rotors) {
          const reach = rot.length + rot.r + RADIUS
          if (Math.abs(b.y - rot.y) > reach || Math.abs(b.x - rot.x) > reach) continue
          contact(b, rot.x, rot.y, .29, 0, 0, .35)
          for (const tip of rot.tips) {
            segment(b, rot.x, rot.y, tip.dx, tip.dy, rot.r, rot.speed)
          }
        }
        for (let i = 0; i < b.id; i++) {
          const other = this.balls[i]
          if (other.finish === null) contact(b, other.x, other.y, RADIUS, other.vx, other.vy, .72, other)
        }
        if (b.x < -5 + RADIUS) contact(b, -5, b.y, 0, 0, 0, .68)
        if (b.x > 5 - RADIUS) contact(b, 5, b.y, 0, 0, 0, .68)
        if (b.y < RADIUS) contact(b, b.x, 0, 0, 0, 0, .45)
      }
    }
    for (const b of this.balls) {
      if (b.finish !== null) continue
      if (b.y >= FINISH) {
        b.finish = this.time - DT * (b.y - FINISH) / (b.y - b.prevY)
      } else if (b.y > b.bestY + .25) {
        b.bestY = b.y
        b.lastProgress = this.time
      } else if (this.time - b.lastProgress > 3.5) {
        // Release jams with a small kick, keeping all contacts and scoring live.
        b.vx += (b.x > 0 ? -1 : 1) * 1.5
        b.vy -= .85
        b.lastProgress = this.time
        b.nudges++
      }
    }
    this.done = this.balls.every(b => b.finish !== null)
  }
}
