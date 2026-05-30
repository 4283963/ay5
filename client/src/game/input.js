export class InputManager {
  constructor() {
    this.keys = {
      up: false,
      down: false,
      left: false,
      right: false,
      fire: false
    }
    this._onKeyDown = this._onKeyDown.bind(this)
    this._onKeyUp = this._onKeyUp.bind(this)
  }

  start() {
    window.addEventListener('keydown', this._onKeyDown)
    window.addEventListener('keyup', this._onKeyUp)
  }

  stop() {
    window.removeEventListener('keydown', this._onKeyDown)
    window.removeEventListener('keyup', this._onKeyUp)
  }

  _onKeyDown(e) {
    this._setKey(e.code, true)
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) {
      e.preventDefault()
    }
  }

  _onKeyUp(e) {
    this._setKey(e.code, false)
  }

  _setKey(code, pressed) {
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        this.keys.up = pressed
        break
      case 'ArrowDown':
      case 'KeyS':
        this.keys.down = pressed
        break
      case 'ArrowLeft':
      case 'KeyA':
        this.keys.left = pressed
        break
      case 'ArrowRight':
      case 'KeyD':
        this.keys.right = pressed
        break
      case 'Space':
        this.keys.fire = pressed
        break
    }
  }

  getInput() {
    return { ...this.keys }
  }
}
