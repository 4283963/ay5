const { WebSocketServer } = require('ws')

const PORT = 3001
const FRAME_RATE = 30
const FRAME_INTERVAL = 1000 / FRAME_RATE
const PLAYERS_PER_ROOM = 2

let nextPlayerId = 1
let nextRoomId = 1

const waitingQueue = []
const rooms = new Map()
const playerMap = new Map()

function createRoom(p1, p2) {
  const roomId = nextRoomId++
  const room = {
    id: roomId,
    players: [
      { ws: p1.ws, id: p1.id, playerIndex: 0 },
      { ws: p2.ws, id: p2.id, playerIndex: 1 }
    ],
    frameBuffer: [],
    started: false,
    frameTimer: null,
    currentFrame: 0
  }
  rooms.set(roomId, room)

  room.players.forEach((p) => {
    playerMap.set(p.ws, { roomId, playerId: p.id, playerIndex: p.playerIndex })
  })

  room.players.forEach((p) => {
    send(p.ws, {
      type: 'start',
      roomId,
      playerId: p.id,
      playerIndex: p.playerIndex,
      players: room.players.map((rp) => ({ id: rp.id, playerIndex: rp.playerIndex }))
    })
  })

  room.started = true
  startFrameLoop(room)
  console.log(`Room ${roomId} started with players ${p1.id} and ${p2.id}`)
}

function startFrameLoop(room) {
  room.frameTimer = setInterval(() => {
    const latest = new Map()
    for (const inp of room.frameBuffer) {
      latest.set(inp.playerIndex, inp)
    }
    const inputs = [...latest.values()]

    const frameData = {
      type: 'frame',
      frame: room.currentFrame,
      inputs
    }

    room.players.forEach((p) => {
      if (p.ws.readyState === 1) {
        send(p.ws, frameData)
      }
    })

    room.frameBuffer = []
    room.currentFrame++
  }, FRAME_INTERVAL)
}

function send(ws, data) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify(data))
  }
}

function handleDisconnect(ws) {
  const info = playerMap.get(ws)
  if (info) {
    const room = rooms.get(info.roomId)
    if (room) {
      clearInterval(room.frameTimer)
      room.players.forEach((p) => {
        if (p.ws !== ws && p.ws.readyState === 1) {
          send(p.ws, { type: 'playerLeft', playerId: info.playerId })
        }
      })
      rooms.delete(info.roomId)
      console.log(`Room ${info.roomId} closed (player ${info.playerId} disconnected)`)
    }
    playerMap.delete(ws)
  } else {
    const idx = waitingQueue.findIndex((p) => p.ws === ws)
    if (idx !== -1) {
      waitingQueue.splice(idx, 1)
      console.log(`Player removed from waiting queue`)
    }
  }
}

const wss = new WebSocketServer({ port: PORT }, () => {
  console.log(`Tank Battle Server running on ws://localhost:${PORT}`)
})

wss.on('connection', (ws) => {
  const playerId = nextPlayerId++
  console.log(`Player ${playerId} connected`)

  send(ws, { type: 'connected', playerId })

  waitingQueue.push({ ws, id: playerId })

  if (waitingQueue.length >= PLAYERS_PER_ROOM) {
    const p1 = waitingQueue.shift()
    const p2 = waitingQueue.shift()
    createRoom(p1, p2)
  } else {
    send(ws, { type: 'waiting' })
  }

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw)
      if (msg.type === 'input') {
        const info = playerMap.get(ws)
        if (info) {
          const room = rooms.get(info.roomId)
          if (room) {
            room.frameBuffer.push({
              playerId: info.playerId,
              playerIndex: info.playerIndex,
              keys: msg.keys
            })
          }
        }
      }
    } catch (e) {
      console.error('Invalid message:', e.message)
    }
  })

  ws.on('close', () => {
    console.log(`Player ${playerId} disconnected`)
    handleDisconnect(ws)
  })

  ws.on('error', (err) => {
    console.error(`WebSocket error for player ${playerId}:`, err.message)
    handleDisconnect(ws)
  })
})
