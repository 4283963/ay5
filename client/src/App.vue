<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { Game } from './game/index'
import { CANVAS_W, CANVAS_H } from './game/constants'

const status = ref('idle')
const serverUrl = ref('ws://localhost:3001')
const game = ref(null)
const canvasRef = ref(null)

async function connect() {
  if (status.value === 'connecting' || status.value === 'waiting') return

  status.value = 'connecting'

  const g = new Game(canvasRef.value)
  game.value = g

  g.onStatusChange = (s) => {
    status.value = s
  }

  g.onGameOver = () => {
    status.value = 'gameOver'
  }

  try {
    await g.connect(serverUrl.value)
  } catch {
    status.value = 'error'
  }
}

onMounted(() => {
  const ctx = canvasRef.value.getContext('2d')
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  ctx.fillStyle = '#333'
  ctx.font = '20px monospace'
  ctx.textAlign = 'center'
  ctx.fillText('Tank Battle', CANVAS_W / 2, CANVAS_H / 2 - 20)
  ctx.font = '14px monospace'
  ctx.fillText('Connect to server to start', CANVAS_W / 2, CANVAS_H / 2 + 10)
  ctx.textAlign = 'left'
})

onUnmounted(() => {
  if (game.value) game.value.stop()
})
</script>

<template>
  <div class="game-container">
    <div style="position: relative;">
      <canvas ref="canvasRef" :width="CANVAS_W" :height="CANVAS_H"></canvas>

      <div v-if="status === 'idle' || status === 'error'" class="overlay">
        <h2>坦克大战</h2>
        <div v-if="status === 'error'" style="color: #F44336; margin-bottom: 12px;">
          连接失败，请检查服务器地址
        </div>
        <div class="connect-form">
          <input
            v-model="serverUrl"
            placeholder="WebSocket Server URL"
            @keyup.enter="connect"
          />
          <button @click="connect">连接服务器</button>
        </div>
      </div>

      <div v-if="status === 'connecting'" class="overlay">
        <h2>连接中...</h2>
      </div>

      <div v-if="status === 'connected'" class="overlay">
        <h2>已连接</h2>
        <p>正在匹配对手...</p>
      </div>

      <div v-if="status === 'waiting'" class="overlay">
        <h2>等待对手加入</h2>
        <p class="waiting-anim">● ● ●</p>
      </div>
    </div>

    <div v-if="status === 'playing'" class="status-bar">
      <span>你是 <span class="highlight">P{{ game?.playerIndex + 1 }}</span></span>
      &nbsp;|&nbsp;
      <span>帧同步 <span class="highlight">30Hz</span></span>
    </div>

    <div class="controls-hint">
      <template v-if="status === 'playing' || status === 'gameOver'">
        ↑↓←→ / WASD 移动 &nbsp;|&nbsp; 空格 开火
      </template>
    </div>
  </div>
</template>
