export class NetworkClient {
  constructor() {
    this.ws = null
    this.playerId = null
    this.playerIndex = -1
    this.roomId = null
    this.onConnected = null
    this.onWaiting = null
    this.onStart = null
    this.onFrame = null
    this.onPlayerLeft = null
    this.onDisconnect = null
  }

  connect(url) {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(url)

      this.ws.onopen = () => {
        console.log('WebSocket connected')
        resolve()
      }

      this.ws.onerror = (err) => {
        console.error('WebSocket error', err)
        reject(err)
      }

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)
          this._handleMessage(msg)
        } catch (e) {
          console.error('Parse error:', e)
        }
      }

      this.ws.onclose = () => {
        console.log('WebSocket closed')
        if (this.onDisconnect) this.onDisconnect()
      }
    })
  }

  _handleMessage(msg) {
    switch (msg.type) {
      case 'connected':
        this.playerId = msg.playerId
        if (this.onConnected) this.onConnected(msg)
        break
      case 'waiting':
        if (this.onWaiting) this.onWaiting(msg)
        break
      case 'start':
        this.roomId = msg.roomId
        this.playerIndex = msg.playerIndex
        if (this.onStart) this.onStart(msg)
        break
      case 'frame':
        if (this.onFrame) this.onFrame(msg)
        break
      case 'playerLeft':
        if (this.onPlayerLeft) this.onPlayerLeft(msg)
        break
    }
  }

  sendInput(keys) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'input', keys }))
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
  }
}
