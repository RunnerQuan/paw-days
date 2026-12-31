import { randomBytes, randomInt } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { open, realpath } from 'node:fs/promises'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { extname, isAbsolute, relative, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { WebSocket, WebSocketServer } from 'ws'

const publicRoot = realpathSync(fileURLToPath(new URL('./public/', import.meta.url)))
const mime = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
  '.ico': 'image/x-icon', '.avif': 'image/avif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
}))

export function lanAddresses(interfaces = networkInterfaces()) {
  const physical = Object.entries(interfaces).filter(([name])=>!/virtual|vmware|vethernet|wsl|docker|tailscale|zerotier|loopback|hamachi|vpn|vbox|tun\d/i.test(name))
  const result = physical.flatMap(([,entries])=>entries
    .filter(net=>net.family==='IPv4' && !net.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(net.address))
    .map(net=>net.address))
  return [...new Set(result)]
}

async function serve(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
  }
  if (req.url === '/lan.json') {
    const local = /^(::ffff:)?127\.0\.0\.1$|^::1$/.test(req.socket.remoteAddress) &&
      /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
    const listening = ['::','0.0.0.0'].includes(req.socket.server.address()?.address)
    return res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'})
      .end(JSON.stringify(local && listening ? lanAddresses() : []))
  }
  let file
  try {
    const path = decodeURIComponent(req.url.split('?')[0])
    if (!path.startsWith('/') || /[\u0000-\u001f\\:]/.test(path) ||
        path.split('/').some(part => part.startsWith('.'))) return res.writeHead(404).end()
    const target = await realpath(resolve(publicRoot, path === '/' ? 'index.html' : '.' + path))
    // Check the resolved path too, so a link inside public cannot serve a file outside it.
    const local = relative(publicRoot, target)
    const type = mime.get(extname(target).toLowerCase())
    if (!type || isAbsolute(local) || local.split(sep).some(part => part.startsWith('.'))) {
      return res.writeHead(404).end()
    }
    file = await open(target, 'r')
    const stat = await file.stat()
    if (!stat.isFile()) return res.writeHead(404).end()
    const tag = 'W/"' + stat.size + '-' + stat.mtimeMs + '"'
    res.setHeader('ETag', tag)
    res.setHeader('Cache-Control', 'no-cache')
    if (req.headers['if-none-match'] === tag) return res.writeHead(304).end()
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': stat.size })
    if (req.method === 'HEAD') return res.end()
    await pipeline(file.createReadStream({ autoClose: false }), res)
  } catch {
    if (!res.headersSent) res.writeHead(404).end()
    else res.destroy()
  } finally {
    await file?.close().catch(() => {})
  }
}

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const makeCode = () => Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('')
const other = role => role === 'host' ? 'guest' : 'host'
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value)

function validData(value, depth = 0) {
  if (depth > 16) return false
  if (typeof value === 'number') return Number.isFinite(value)
  if (!value || typeof value !== 'object') return true
  for (const key of Object.keys(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype' ||
        !validData(value[key], depth + 1)) return false
  }
  return true
}

// A short burst is fine, but sustained traffic must stay within the per-seat limit.
function allow(bucket, rate, capacity = rate) {
  const now = performance.now()
  bucket.credit = Math.min(capacity, (bucket.credit ?? capacity) + (now - (bucket.last ?? now)) * rate / 1000)
  bucket.last = now
  if (bucket.credit < 1) return false
  bucket.credit--
  return true
}

function sameOrigin(req) {
  if (!req.headers.origin) return true // Non-browser clients do not have an Origin.
  try {
    const origin = new URL(req.headers.origin)
    return ['http:', 'https:'].includes(origin.protocol) &&
      origin.host === new URL(origin.protocol + '//' + req.headers.host).host
  } catch { return false }
}

export function createGameServer({ hostGraceMs = 45000, guestGraceMs = 18000 } = {}) {
  const rooms = new Map()
  const attempts = new Map()
  const server = createServer(serve)
  const sockets = new WebSocketServer({ noServer: true, maxPayload: 65536, perMessageDeflate: false })

  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/ws' || req.method !== 'GET' || !sameOrigin(req)) {
      return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
    }
    const ip = socket.remoteAddress
    const bucket = attempts.get(ip) ?? {}
    attempts.set(ip, bucket)
    if (sockets.clients.size >= 512 || !allow(bucket, 2, 32)) {
      return socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n')
    }
    sockets.handleUpgrade(req, socket, head, ws => sockets.emit('connection', ws))
  })

  function send(ws, packet) {
    if (ws?.readyState !== WebSocket.OPEN) return
    if (ws.bufferedAmount > 262144) return ws.terminate()
    ws.send(typeof packet === 'string' ? packet : JSON.stringify(packet))
  }

  function reject(ws, reason) {
    if (!ws) return
    send(ws, { type: 'error', reason })
    ws.close(1008, reason)
  }

  function expire(room, role) {
    const seat = room[role]
    if (!seat) return
    clearTimeout(seat.timer)
    room[role] = null
    if (role === 'host') {
      rooms.delete(room.code)
      clearTimeout(room.guest?.timer)
      const guest = room.guest?.ws
      room.guest = null
      reject(guest, '房主已离开，房间已关闭')
    }
  }

  function detach(ws, intentional) {
    const { room, role } = ws
    const seat = room?.[role]
    // A late close from an old transport must never evict a resumed player.
    if (seat?.ws !== ws) return
    seat.ws = null
    if (role === 'guest' || !intentional) {
      send(room[other(role)]?.ws, { type: 'peer', peer: false })
    }
    if (intentional) expire(room, role)
    else {
      const grace = role === 'host' ? hostGraceMs : guestGraceMs
      seat.timer = setTimeout(() => expire(room, role), grace).unref()
    }
  }

  function admit(ws, msg) {
    let room, role
    if (msg.type === 'create') {
      if (rooms.size >= 256) return reject(ws, '房间已满，请稍后再试')
      let code
      do { code = makeCode() } while (rooms.has(code))
      room = { code, host: null, guest: null, state: null }
      rooms.set(code, room)
      role = 'host'
    } else {
      room = rooms.get(msg.code)
      if (!room) return reject(ws, '找不到房间，请检查房间码')
      if (msg.type === 'join') {
        if (!room.host.ws) return reject(ws, '房主正在重连，请稍后再试')
        if (room.guest) return reject(ws, room.guest.ws ? '这个房间已经有两只小狗了' : '伙伴正在重连，请稍后再试')
        role = 'guest'
      } else if (msg.type === 'resume') {
        role = msg.role
        if (!['host', 'guest'].includes(role) || !room[role] || room[role].token !== msg.token) {
          return reject(ws, '重连已过期，请重新建房或加入')
        }
      } else return reject(ws, '无效的联机请求')
    }
    const seat = room[role] ??= { token: randomBytes(24).toString('base64url') }
    const oldSocket = seat.ws
    clearTimeout(seat.timer)
    seat.ws = ws
    ws.room = room
    ws.role = role
    clearTimeout(ws.admissionTimer)
    const peer = room[other(role)]?.ws
    if (oldSocket) {
      send(peer, { type: 'peer', peer: false })
      oldSocket.terminate()
    }
    send(ws, { type: 'ready', role, code: room.code, token: seat.token, peer: !!peer })
    if (role === 'guest' && room.state) send(ws, room.state)
    send(peer, { type: 'peer', peer: true })
  }

  sockets.on('connection', ws => {
    ws.alive = true
    ws.admissionTimer = setTimeout(() => ws.terminate(), 7500).unref()
    ws.on('pong', () => { ws.alive = true })
    ws.on('error', () => ws.terminate())
    ws.on('close', code => {
      clearTimeout(ws.admissionTimer)
      detach(ws, [1000, 1001, 1008, 1009].includes(code))
    })
    const bucket = {}
    ws.on('message', (raw, binary) => {
      if (ws.readyState !== WebSocket.OPEN) return
      const { room, role } = ws
      if (binary || (role !== 'host' && raw.length > 4096)) return reject(ws, '联机消息格式或长度不合适')
      if (!allow(bucket, role === 'host' ? 35 : 65)) return reject(ws, '操作过于频繁，请稍后再试')
      let msg
      try { msg = JSON.parse(raw) } catch { return reject(ws, '联机消息无法识别') }
      if (!isObject(msg)) return reject(ws, '无效的联机请求')
      if (!room) return admit(ws, msg)
      if (room[role]?.ws !== ws) return ws.terminate()
      if (msg.type === 'leave') {
        detach(ws, true)
        return ws.close(1000)
      }
      if (msg.type !== (role === 'host' ? 'state' : 'input') ||
          !isObject(msg.data) || !validData(msg.data)) return reject(ws, '无效的游戏操作')
      // Never trust a client-supplied room, target, or role after admission.
      const packet = JSON.stringify({ type: msg.type, data: msg.data })
      if (role === 'host') room.state = packet
      send(room[other(role)]?.ws, packet)
    })
  })

  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) { ws.terminate(); continue }
      if (ws.readyState !== WebSocket.OPEN) continue
      ws.alive = false
      ws.ping()
      send(ws, { type: 'beat' })
    }
    for (const [ip, bucket] of attempts) {
      if (performance.now() - bucket.last > 60000) attempts.delete(ip)
    }
  }, 10000).unref()

  server.shutdown = async () => {
    clearInterval(heartbeat)
    for (const room of rooms.values()) expire(room, 'host')
    for (const ws of sockets.clients) ws.terminate()
    sockets.close()
    await new Promise(done => server.close(done))
  }
  return server
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createGameServer()
  const host = process.env.HOST || '0.0.0.0'
  server.listen(Number(process.env.PORT ?? 4173), host, () => {
    const { port } = server.address()
    const address = host.includes(':') ? '[' + host + ']' : host
    console.log('http://' + (host === '0.0.0.0' ? 'localhost' : address) + ':' + port + '/')
    if (host === '0.0.0.0') {
      for (const ip of lanAddresses()) console.log('http://' + ip + ':' + port + '/')
    }
  })
  process.once('SIGINT', server.shutdown)
  process.once('SIGTERM', server.shutdown)
}
