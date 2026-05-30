import { NetworkClient } from './network'
import { InputManager } from './input'
import { createInitialState, applyFrame } from './engine'
import { render } from './renderer'
import { FRAME_RATE } from './constants'

const SMOOTHING_SELF = 0.5
const SMOOTHING_OTHER = 0.15
const SMOOTHING_BULLET = 0.3
const MAX_PENDING_FRAMES = 10
const FRAME_TIMEOUT_MS = 200

export class Game {
  constructor(canvas) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.network = new NetworkClient()
    this.input = new InputManager()

    this.authState = null
    this.renderState = null
    this.lastFrame = -1

    this.pendingFrames = []
    this.running = false
    this.playerIndex = -1

    this.onStatusChange = null
    this.onGameOver = null
  }

  async connect(serverUrl) {
    this._setStatus('connecting')

    this.network.onConnected = () => {
      this._setStatus('connected')
    }

    this.network.onWaiting = () => {
      this._setStatus('waiting')
    }

    this.network.onStart = (msg) => {
      this.playerIndex = msg.playerIndex
      this._setStatus('playing')
      this._startGame(msg.players)
    }

    this.network.onFrame = (msg) => {
      this.pendingFrames.push(msg)
      if (this.pendingFrames.length > MAX_PENDING_FRAMES) {
        this.pendingFrames.shift()
      }
    }

    this.network.onPlayerLeft = () => {
      this._setStatus('disconnected')
      this.stop()
    }

    this.network.onDisconnect = () => {
      this._setStatus('disconnected')
      this.stop()
    }

    try {
      await this.network.connect(serverUrl)
    } catch (e) {
      this._setStatus('error')
    }
  }

  _setStatus(status) {
    if (this.onStatusChange) this.onStatusChange(status)
  }

  _startGame(players) {
    this.authState = createInitialState()
    this.renderState = createInitialState()
    this.lastFrame = -1
    this.lastFrameTime = performance.now()
    this.pendingFrames = []
    this.running = true
    this.input.start()
    this._inputTimer = setInterval(() => this.sendInput(), 1000 / FRAME_RATE)
    this._loop()
  }

  _loop() {
    if (!this.running) return

    const now = performance.now()
    const timeSinceLastFrame = now - this.lastFrameTime

    while (this.pendingFrames.length > 0) {
      const frame = this.pendingFrames[0]

      if (frame.frame <= this.lastFrame) {
        this.pendingFrames.shift()
        continue
      }

      const isConsecutive = frame.frame === this.lastFrame + 1
      const shouldCatchUp = timeSinceLastFrame > FRAME_TIMEOUT_MS && frame.frame > this.lastFrame + 1

      if (isConsecutive || shouldCatchUp) {
        this.pendingFrames.shift()

        if (shouldCatchUp) {
          console.warn(`Catching up from frame ${this.lastFrame} to ${frame.frame}`)
          for (let f = this.lastFrame + 1; f < frame.frame; f++) {
            this.authState = applyFrame(this.authState, [])
          }
        }

        const inputs = frame.inputs.map((inp) => ({
          playerIndex: inp.playerIndex,
          keys: inp.keys
        }))

        this.authState = applyFrame(this.authState, inputs)
        this.lastFrame = frame.frame
        this.lastFrameTime = now

        if (this.authState.gameOver) {
          this._syncRenderToAuth()
          render(this.ctx, this.renderState)
          if (this.onGameOver) this.onGameOver(this.authState.winner)
          this.running = false
          this.input.stop()
          if (this._inputTimer) {
            clearInterval(this._inputTimer)
            this._inputTimer = null
          }
          return
        }
      } else {
        break
      }
    }

    this._smoothRenderState()

    render(this.ctx, this.renderState)
    requestAnimationFrame(() => this._loop())
  }

  _syncRenderToAuth() {
    this.renderState = {
      tanks: this.authState.tanks.map((t) => ({ ...t })),
      bullets: this.authState.bullets.map((b) => ({ ...b })),
      gameOver: this.authState.gameOver,
      winner: this.authState.winner
    }
  }

  _smoothRenderState() {
    if (!this.authState || !this.renderState) return

    for (let i = 0; i < this.authState.tanks.length; i++) {
      const authTank = this.authState.tanks[i]
      const rendTank = this.renderState.tanks[i]
      const smoothing = i === this.playerIndex ? SMOOTHING_SELF : SMOOTHING_OTHER

      rendTank.x += (authTank.x - rendTank.x) * smoothing
      rendTank.y += (authTank.y - rendTank.y) * smoothing
      rendTank.dir = authTank.dir
      rendTank.hp = authTank.hp
      rendTank.cooldown = authTank.cooldown
    }

    const authBullets = new Map()
    for (const b of this.authState.bullets) {
      authBullets.set(b.id, b)
    }

    const newBullets = []
    for (const rb of this.renderState.bullets) {
      const ab = authBullets.get(rb.id)
      if (ab) {
        rb.x += (ab.x - rb.x) * SMOOTHING_BULLET
        rb.y += (ab.y - rb.y) * SMOOTHING_BULLET
        rb.dir = ab.dir
        newBullets.push(rb)
        authBullets.delete(rb.id)
      }
    }

    for (const ab of authBullets.values()) {
      newBullets.push({ ...ab })
    }

    this.renderState.bullets = newBullets
    this.renderState.gameOver = this.authState.gameOver
    this.renderState.winner = this.authState.winner
  }

  sendInput() {
    if (this.running) {
      this.network.sendInput(this.input.getInput())
    }
  }

  stop() {
    this.running = false
    this.input.stop()
    if (this._inputTimer) {
      clearInterval(this._inputTimer)
      this._inputTimer = null
    }
    this.network.disconnect()
  }
}
