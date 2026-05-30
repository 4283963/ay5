import {
  TANK_SIZE, TANK_SPEED, BULLET_SPEED, BULLET_SIZE, FIRE_COOLDOWN,
  MAX_HP, DX, DY, DIR, SPAWN_POSITIONS, TANK_COLORS, CANVAS_W, CANVAS_H,
  WALL_SIZE, WALL_MAP
} from './constants'
import {
  tankWallCollision, tankTankCollision, rectOverlap, clampToCanvas
} from './collision'

const WALL_MISS_THRESHOLD = 3
const MAX_BOUNCES = 2

function getWallCell(x, y) {
  const col = Math.floor(x / WALL_SIZE)
  const row = Math.floor(y / WALL_SIZE)
  if (row < 0 || row >= WALL_MAP.length || col < 0 || col >= WALL_MAP[0].length) return 1
  return WALL_MAP[row][col]
}

function checkBulletWallCollision(bx, by, bw, bh) {
  const left = Math.floor(bx / WALL_SIZE)
  const right = Math.floor((bx + bw - 1) / WALL_SIZE)
  const top = Math.floor(by / WALL_SIZE)
  const bottom = Math.floor((by + bh - 1) / WALL_SIZE)

  const hitCells = []
  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) {
      if (r >= 0 && r < WALL_MAP.length && c >= 0 && c < WALL_MAP[0].length) {
        if (WALL_MAP[r][c] === 1) {
          hitCells.push({ col: c, row: r })
        }
      }
    }
  }
  return hitCells
}

function reflectDirection(dir, hitHorizontal, hitVertical) {
  if (hitHorizontal && hitVertical) {
    return (dir + 2) % 4
  } else if (hitHorizontal) {
    if (dir === DIR.UP) return DIR.DOWN
    if (dir === DIR.DOWN) return DIR.UP
  } else if (hitVertical) {
    if (dir === DIR.LEFT) return DIR.RIGHT
    if (dir === DIR.RIGHT) return DIR.LEFT
  }
  return dir
}

export function createInitialState() {
  return {
    tanks: SPAWN_POSITIONS.map((sp, i) => ({
      x: sp.x,
      y: sp.y,
      dir: sp.dir,
      hp: MAX_HP,
      cooldown: 0,
      id: i,
      color: TANK_COLORS[i],
      wallMissCount: 0
    })),
    bullets: [],
    nextBulletId: 0,
    gameOver: false,
    winner: -1
  }
}

export function applyFrame(state, inputs) {
  if (state.gameOver) return state

  const tanks = state.tanks.map((t) => ({ ...t }))
  let bullets = state.bullets.map((b) => ({ ...b }))
  const newBullets = []

  for (const input of inputs) {
    const idx = input.playerIndex
    const tank = tanks[idx]
    if (tank.hp <= 0) continue

    const keys = input.keys

    if (keys.up) {
      tank.dir = DIR.UP
      const ny = tank.y - TANK_SPEED
      if (!tankWallCollision(tank.x, ny) && !tankTankCollision(tanks, idx, tank.x, ny)) {
        tank.y = ny
      }
    } else if (keys.down) {
      tank.dir = DIR.DOWN
      const ny = tank.y + TANK_SPEED
      if (!tankWallCollision(tank.x, ny) && !tankTankCollision(tanks, idx, tank.x, ny)) {
        tank.y = ny
      }
    } else if (keys.left) {
      tank.dir = DIR.LEFT
      const nx = tank.x - TANK_SPEED
      if (!tankWallCollision(nx, tank.y) && !tankTankCollision(tanks, idx, nx, tank.y)) {
        tank.x = nx
      }
    } else if (keys.right) {
      tank.dir = DIR.RIGHT
      const nx = tank.x + TANK_SPEED
      if (!tankWallCollision(nx, tank.y) && !tankTankCollision(tanks, idx, nx, tank.y)) {
        tank.x = nx
      }
    }

    const clamped = clampToCanvas(tank.x, tank.y, TANK_SIZE, TANK_SIZE)
    tank.x = clamped.x
    tank.y = clamped.y

    if (keys.fire && tank.cooldown === 0) {
      const cx = tank.x + TANK_SIZE / 2
      const cy = tank.y + TANK_SIZE / 2
      const isBouncy = tank.wallMissCount >= WALL_MISS_THRESHOLD

      newBullets.push({
        id: state.nextBulletId++,
        x: cx + DX[tank.dir] * (TANK_SIZE / 2) - BULLET_SIZE / 2,
        y: cy + DY[tank.dir] * (TANK_SIZE / 2) - BULLET_SIZE / 2,
        dir: tank.dir,
        ownerId: idx,
        isBouncy,
        bouncesLeft: isBouncy ? MAX_BOUNCES : 0
      })

      tank.cooldown = FIRE_COOLDOWN
      if (isBouncy) {
        tank.wallMissCount = 0
      }
    }
  }

  for (const tank of tanks) {
    if (tank.hp > 0 && tank.cooldown > 0) {
      tank.cooldown--
    }
  }

  bullets = bullets.concat(newBullets)

  const survivingBullets = []
  for (const b of bullets) {
    b.x += DX[b.dir] * BULLET_SPEED
    b.y += DY[b.dir] * BULLET_SPEED

    if (b.x < -BULLET_SIZE || b.x > CANVAS_W || b.y < -BULLET_SIZE || b.y > CANVAS_H) {
      continue
    }

    let hitSomeone = false
    for (let i = 0; i < tanks.length; i++) {
      if (i === b.ownerId) continue
      const t = tanks[i]
      if (t.hp <= 0) continue
      if (rectOverlap(b.x, b.y, BULLET_SIZE, BULLET_SIZE, t.x, t.y, TANK_SIZE, TANK_SIZE)) {
        t.hp--
        hitSomeone = true
        if (!b.isBouncy) {
          tanks[b.ownerId].wallMissCount = 0
        }
        break
      }
    }
    if (hitSomeone) continue

    const hits = checkBulletWallCollision(b.x, b.y, BULLET_SIZE, BULLET_SIZE)
    if (hits.length > 0) {
      if (b.isBouncy && b.bouncesLeft > 0) {
        const hitCell = hits[0]
        const cellLeft = hitCell.col * WALL_SIZE
        const cellRight = cellLeft + WALL_SIZE
        const cellTop = hitCell.row * WALL_SIZE
        const cellBottom = cellTop + WALL_SIZE

        const bcx = b.x + BULLET_SIZE / 2
        const bcy = b.y + BULLET_SIZE / 2
        const ccx = cellLeft + WALL_SIZE / 2
        const ccy = cellTop + WALL_SIZE / 2

        const dx = Math.abs(bcx - ccx)
        const dy = Math.abs(bcy - ccy)

        if (dx > dy) {
          if (b.dir === DIR.RIGHT) b.x = cellLeft - BULLET_SIZE
          else if (b.dir === DIR.LEFT) b.x = cellRight
          b.dir = reflectDirection(b.dir, false, true)
        } else if (dy > dx) {
          if (b.dir === DIR.DOWN) b.y = cellTop - BULLET_SIZE
          else if (b.dir === DIR.UP) b.y = cellBottom
          b.dir = reflectDirection(b.dir, true, false)
        } else {
          b.dir = reflectDirection(b.dir, true, true)
        }

        b.bouncesLeft--
        survivingBullets.push(b)
      } else {
        if (!b.isBouncy) {
          tanks[b.ownerId].wallMissCount = Math.min(
            tanks[b.ownerId].wallMissCount + 1,
            WALL_MISS_THRESHOLD
          )
        }
      }
      continue
    }

    survivingBullets.push(b)
  }

  let gameOver = false
  let winner = -1
  for (let i = 0; i < tanks.length; i++) {
    if (tanks[i].hp <= 0) {
      gameOver = true
      winner = 1 - i
    }
  }

  return {
    tanks,
    bullets: survivingBullets,
    nextBulletId: state.nextBulletId,
    gameOver,
    winner
  }
}
