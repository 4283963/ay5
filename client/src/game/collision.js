import { WALL_MAP, WALL_SIZE, TANK_SIZE, CANVAS_W, CANVAS_H } from './constants'

export function rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by
}

export function wallCollision(x, y, w, h) {
  const colStart = Math.floor(x / WALL_SIZE)
  const colEnd = Math.floor((x + w - 1) / WALL_SIZE)
  const rowStart = Math.floor(y / WALL_SIZE)
  const rowEnd = Math.floor((y + h - 1) / WALL_SIZE)

  for (let r = rowStart; r <= rowEnd; r++) {
    for (let c = colStart; c <= colEnd; c++) {
      if (r < 0 || r >= WALL_MAP.length || c < 0 || c >= WALL_MAP[0].length) return true
      if (WALL_MAP[r][c] === 1) return true
    }
  }
  return false
}

export function clampToCanvas(x, y, w, h) {
  return {
    x: Math.max(0, Math.min(CANVAS_W - w, x)),
    y: Math.max(0, Math.min(CANVAS_H - h, y))
  }
}

export function tankWallCollision(x, y) {
  return wallCollision(x, y, TANK_SIZE, TANK_SIZE)
}

export function bulletWallCollision(x, y) {
  return wallCollision(x, y, 4, 4)
}

export function tankTankCollision(tanks, idx, nx, ny) {
  const t = tanks[idx]
  for (let i = 0; i < tanks.length; i++) {
    if (i === idx) continue
    const o = tanks[i]
    if (o.hp <= 0) continue
    if (rectOverlap(nx, ny, TANK_SIZE, TANK_SIZE, o.x, o.y, TANK_SIZE, TANK_SIZE)) {
      return true
    }
  }
  return false
}
