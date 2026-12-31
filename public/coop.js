const local = { role: 'local', code: '', connected: false, peer: false, reason: '' }
const codePattern = /^[A-HJ-NP-Z2-9]{6}$/
const noop = () => {}
const encoder = new TextEncoder()

// A room exists only for the lifetime of this page. Save data belongs to the game.
export class Coop {
  #socket = null
  #token = ''
  #timer = null
  #deadline = 0
  #attempt = 0
  #status = { ...local }
  #onStatus
  #onInput
  #onState

  constructor({ onStatus = noop, onInput = noop, onState = noop } = {}) {
    this.#onStatus = onStatus
    this.#onInput = onInput
    this.#onState = onState
  }

  get status() { return { ...this.#status } }

  create() { this.#start('host', '') }

  join(code) {
    const normalized = String(code ?? '').toUpperCase().replace(/\s+/g, '')
    if (!codePattern.test(normalized)) {
      this.#update({ reason: '请输入有效的 6 位房间码' })
      return
    }
    this.#start('guest', normalized)
  }

  leave() { this.#finish('') }

  sendState(state) { return this.#send('host', 'state', state, 65536) }

  sendInput(input) {
    return this.#status.peer && this.#send('guest', 'input', input, 4096)
  }

  #send(role, type, data, maxBytes) {
    const ws = this.#socket
    if (role !== this.#status.role || !this.#status.connected || ws?.readyState !== 1 ||
        !data || typeof data !== 'object' || Array.isArray(data)) return false
    try {
      const packet = JSON.stringify({ type, data })
      if (encoder.encode(packet).length > maxBytes) return false
      if (ws.bufferedAmount > 262144) {
        this.#lost(ws)
        return false
      }
      ws.send(packet)
      return true
    } catch { return false }
  }

  #update(change) {
    this.#status = { ...this.#status, reason: '', ...change }
    this.#onStatus(this.status)
  }

  #pageHide = event => {
    if (!event.persisted) this.leave()
  }

  #start(role, code) {
    this.#reset()
    globalThis.addEventListener?.('pagehide', this.#pageHide)
    this.#update({ ...local, role, code })
    if (this.#status.role === role && !this.#socket) this.#connect()
  }

  #disconnect(intentional) {
    clearTimeout(this.#timer)
    const ws = this.#socket
    this.#socket = null
    if (!ws || ws.readyState >= 2) return
    if (intentional && ws.readyState === 1) ws.send('{"type":"leave"}')
    ws.close(intentional ? 1000 : 4000)
  }

  #reset() {
    this.#disconnect(true)
    globalThis.removeEventListener?.('pagehide', this.#pageHide)
    this.#token = ''
    this.#deadline = this.#attempt = 0
  }

  #finish(reason) {
    this.#reset()
    this.#update({ ...local, reason })
  }

  #lost(ws) {
    if (ws !== this.#socket) return
    this.#disconnect(false)
    if (!this.#token) return this.#finish('连接失败，请确认两人打开了同一个游戏网址')
    const now = Date.now()
    this.#deadline ||= now + (this.#status.role === 'host' ? 40000 : 15000)
    if (now >= this.#deadline) return this.#finish('重连超时，请重新建房或加入')
    const delay = Math.min(350 * 2 ** this.#attempt++, 3000, this.#deadline - now)
    this.#timer = setTimeout(() => this.#connect(), delay)
    if (this.#status.connected) {
      this.#update({ connected: false, peer: false, reason: '网络中断，正在重连…' })
    }
  }

  #connect() {
    const { role, code } = this.#status
    if (this.#deadline && Date.now() >= this.#deadline) {
      return this.#finish('重连超时，请重新建房或加入')
    }
    let ws
    try {
      const url = new URL('/ws', location.href)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      ws = this.#socket = new WebSocket(url.href)
    } catch {
      return this.#finish('无法联机，请通过游戏服务器打开页面')
    }
    const armTimeout = delay => {
      clearTimeout(this.#timer)
      this.#timer = setTimeout(() => this.#lost(ws), delay)
    }
    armTimeout(this.#deadline ? Math.min(8000, this.#deadline - Date.now()) : 8000)
    ws.onopen = () => {
      if (ws !== this.#socket) return
      const hello = this.#token ? { type: 'resume', role, code, token: this.#token }
        : role === 'host' ? { type: 'create' } : { type: 'join', code }
      ws.send(JSON.stringify(hello))
    }
    ws.onerror = noop // A transport error is followed by a close event.
    ws.onclose = event => {
      if (ws !== this.#socket) return
      if ([1000, 1008, 1009].includes(event.code)) {
        return this.#finish(event.reason || '房间已关闭')
      }
      this.#lost(ws)
    }
    ws.onmessage = event => {
      if (ws !== this.#socket) return
      let msg
      try { msg = JSON.parse(event.data) } catch { return }
      if (!msg || typeof msg !== 'object') return
      if (msg.type === 'error') return this.#finish(msg.reason || '无法加入房间')
      if (msg.type === 'ready' && !this.#status.connected &&
          msg.role === role && codePattern.test(msg.code) && (!code || msg.code === code)) {
        this.#token = msg.token
        this.#deadline = this.#attempt = 0
        armTimeout(24000)
        return this.#update({ code: msg.code, connected: true, peer: !!msg.peer })
      }
      if (!this.#status.connected) return
      if (msg.type === 'beat') armTimeout(24000)
      if (msg.type === 'peer') this.#update({ peer: !!msg.peer })
      if (msg.type === 'state' && role === 'guest') this.#onState(msg.data)
      if (msg.type === 'input' && role === 'host') this.#onInput(msg.data)
    }
  }
}
