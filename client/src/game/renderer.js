import {
  CANVAS_W, CANVAS_H, TANK_SIZE, BULLET_SIZE, WALL_SIZE, WALL_MAP, TANK_COLORS
} from './constants'

const WALL_MISS_THRESHOLD = 3

export function render(ctx, state) {
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  renderWalls(ctx)

  if (!state) return

  for (const tank of state.tanks) {
    renderTank(ctx, tank)
  }

  for (const bullet of state.bullets) {
    renderBullet(ctx, bullet)
  }

  renderHUD(ctx, state)
}

function renderWalls(ctx) {
  for (let r = 0; r < WALL_MAP.length; r++) {
    for (let c = 0; c < WALL_MAP[r].length; c++) {
      if (WALL_MAP[r][c] === 1) {
        const x = c * WALL_SIZE
        const y = r * WALL_SIZE

        ctx.fillStyle = '#5c4033'
        ctx.fillRect(x, y, WALL_SIZE, WALL_SIZE)

        ctx.strokeStyle = '#3e2a1f'
        ctx.lineWidth = 1
        ctx.strokeRect(x + 0.5, y + 0.5, WALL_SIZE - 1, WALL_SIZE - 1)

        ctx.fillStyle = '#7a5a45'
        ctx.fillRect(x + 2, y + 2, WALL_SIZE - 4, 3)
        ctx.fillRect(x + 2, y + WALL_SIZE - 5, WALL_SIZE - 4, 3)
      }
    }
  }
}

function renderTank(ctx, tank) {
  if (tank.hp <= 0) {
    ctx.save()
    ctx.globalAlpha = 0.3
    ctx.fillStyle = '#666'
    ctx.fillRect(tank.x, tank.y, TANK_SIZE, TANK_SIZE)
    ctx.restore()
    return
  }

  const color = tank.color
  const cx = tank.x + TANK_SIZE / 2
  const cy = tank.y + TANK_SIZE / 2

  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate((tank.dir * Math.PI) / 2)

  if (tank.wallMissCount >= WALL_MISS_THRESHOLD) {
    ctx.strokeStyle = '#00FFFF'
    ctx.lineWidth = 3
    ctx.strokeRect(-TANK_SIZE / 2 - 2, -TANK_SIZE / 2 - 2, TANK_SIZE + 4, TANK_SIZE + 4)
  }

  ctx.fillStyle = color
  ctx.fillRect(-TANK_SIZE / 2, -TANK_SIZE / 2, TANK_SIZE, TANK_SIZE)

  ctx.fillStyle = '#333'
  ctx.fillRect(-3, -TANK_SIZE / 2 - 6, 6, 12)

  ctx.fillStyle = 'rgba(255,255,255,0.15)'
  ctx.fillRect(-TANK_SIZE / 2 + 2, -TANK_SIZE / 2 + 2, TANK_SIZE - 4, TANK_SIZE / 2 - 2)

  ctx.fillStyle = '#222'
  ctx.fillRect(-TANK_SIZE / 2 + 3, -TANK_SIZE / 2 + 3, 6, 6)
  ctx.fillRect(TANK_SIZE / 2 - 9, -TANK_SIZE / 2 + 3, 6, 6)
  ctx.fillRect(-TANK_SIZE / 2 + 3, TANK_SIZE / 2 - 9, 6, 6)
  ctx.fillRect(TANK_SIZE / 2 - 9, TANK_SIZE / 2 - 9, 6, 6)

  ctx.restore()
}

function renderBullet(ctx, bullet) {
  const cx = bullet.x + BULLET_SIZE / 2
  const cy = bullet.y + BULLET_SIZE / 2

  if (bullet.isBouncy) {
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, BULLET_SIZE * 2)
    gradient.addColorStop(0, 'rgba(0, 255, 255, 0.8)')
    gradient.addColorStop(0.5, 'rgba(138, 43, 226, 0.4)')
    gradient.addColorStop(1, 'rgba(0, 200, 255, 0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(cx, cy, BULLET_SIZE * 2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#00FFFF'
    ctx.beginPath()
    ctx.arc(cx, cy, BULLET_SIZE / 2 + 1, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#FFFFFF'
    ctx.beginPath()
    ctx.arc(cx, cy, BULLET_SIZE / 4, 0, Math.PI * 2)
    ctx.fill()

    if (bullet.bouncesLeft > 0) {
      ctx.fillStyle = '#00FFFF'
      ctx.font = 'bold 8px monospace'
      ctx.textAlign = 'center'
      ctx.fillText(`${bullet.bouncesLeft}`, cx, cy + 2)
      ctx.textAlign = 'left'
    }
  } else {
    ctx.fillStyle = 'rgba(255, 200, 0, 0.3)'
    ctx.beginPath()
    ctx.arc(cx, cy, BULLET_SIZE, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#FFD700'
    ctx.beginPath()
    ctx.arc(cx, cy, BULLET_SIZE / 2, 0, Math.PI * 2)
    ctx.fill()
  }
}

function renderHUD(ctx, state) {
  const padding = 10
  const barW = 120
  const barH = 14
  const bounceBarW = 60

  for (let i = 0; i < state.tanks.length; i++) {
    const tank = state.tanks[i]
    const x = i === 0 ? padding : CANVAS_W - padding - barW
    const y = padding

    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(x - 2, y - 2, barW + 4, barH + 4 + 16 + 18)

    ctx.fillStyle = '#fff'
    ctx.font = '12px monospace'
    ctx.fillText(`P${i + 1}`, x, y + 10)

    ctx.fillStyle = '#333'
    ctx.fillRect(x, y + 16, barW, barH)

    const hpRatio = Math.max(0, tank.hp) / 3
    ctx.fillStyle = tank.color
    ctx.fillRect(x, y + 16, barW * hpRatio, barH)

    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1
    ctx.strokeRect(x, y + 16, barW, barH)

    const bx = x
    const by = y + 16 + barH + 4
    ctx.font = '9px monospace'
    ctx.fillStyle = '#888'
    ctx.fillText('弹力球:', bx, by + 8)

    for (let d = 0; d < WALL_MISS_THRESHOLD; d++) {
      const dotX = bx + 35 + d * 10
      const dotY = by + 2
      ctx.beginPath()
      if (d < tank.wallMissCount) {
        ctx.fillStyle = '#00FFFF'
      } else {
        ctx.fillStyle = '#444'
      }
      ctx.arc(dotX, dotY, 4, 0, Math.PI * 2)
      ctx.fill()
    }

    if (tank.wallMissCount >= WALL_MISS_THRESHOLD) {
      ctx.fillStyle = '#00FFFF'
      ctx.font = 'bold 9px monospace'
      ctx.fillText('就绪!', bx + 35 + WALL_MISS_THRESHOLD * 10 + 4, by + 8)
    }
  }

  if (state.gameOver) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'
    ctx.fillRect(CANVAS_W / 2 - 160, CANVAS_H / 2 - 50, 320, 100)

    ctx.fillStyle = '#FFD700'
    ctx.font = 'bold 36px monospace'
    ctx.textAlign = 'center'
    ctx.fillText(
      state.winner >= 0 ? `P${state.winner + 1} WINS!` : 'DRAW!',
      CANVAS_W / 2,
      CANVAS_H / 2 + 10
    )

    ctx.fillStyle = '#ccc'
    ctx.font = '14px monospace'
    ctx.fillText('Refresh to play again', CANVAS_W / 2, CANVAS_H / 2 + 35)
    ctx.textAlign = 'left'
  }
}
