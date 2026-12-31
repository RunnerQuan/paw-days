import assert from 'node:assert/strict'
import { once } from 'node:events'
import { request } from 'node:http'
import { test } from 'node:test'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { Coop } from '../public/coop.js'
import { createGameServer } from '../server.mjs'

async function eventually(check, label) {
  const deadline = Date.now() + 3500
  while (!check()) {
    if (Date.now() > deadline) assert.fail('Timed out waiting for ' + label)
    await wait(5)
  }
}

async function setup(t, options) {
  const server = createGameServer(options)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const port = server.address().port
  const url = 'ws://127.0.0.1:' + port + '/ws'
  const clients = []
  const transports = []
  const previousWS = globalThis.WebSocket
  const previousLocation = globalThis.location
  globalThis.location = { href: 'http://127.0.0.1:' + port + '/' }
  globalThis.WebSocket = class extends WebSocket {
    constructor(endpoint) {
      super(endpoint)
      transports.push(this)
    }
  }
  t.after(async () => {
    for (const client of clients) client.leave()
    globalThis.WebSocket = previousWS
    globalThis.location = previousLocation
    await server.shutdown()
  })

  function player() {
    const inputs = [], states = [], changes = []
    const coop = new Coop({
      onInput: data => inputs.push(data), onState: data => states.push(data),
      onStatus: data => changes.push(data)
    })
    clients.push(coop)
    return { coop, inputs, states, changes }
  }
  async function connect(hello) {
    const ws = new WebSocket(url)
    const messages = []
    ws.on('message', data => messages.push(JSON.parse(data)))
    await once(ws, 'open')
    const send = packet => ws.send(JSON.stringify(packet))
    const read = async type => {
      await eventually(() => messages.some(m => m.type === type), type)
      return messages.splice(messages.findIndex(m => m.type === type), 1)[0]
    }
    send(hello)
    return { ws, send, read, messages }
  }
  function http(path, method = 'GET', headers = {}) {
    return new Promise((resolve, reject) => {
      const req = request({ host: '127.0.0.1', port, path, method, headers, agent: false }, res => {
        let body = ''
        res.setEncoding('utf8')
        res.on('data', chunk => { body += chunk })
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }))
      })
      req.on('error', reject)
      req.end()
    })
  }
  return { connect, player, transports, http, url }
}

test('static files are confined to public and websocket upgrades check Origin', async t => {
  const { http, url } = await setup(t)
  const script = await http('/coop.js?v=1')
  assert.equal(script.status, 200)
  assert.match(script.headers['content-type'], /javascript/)
  assert.match(script.body, /export class Coop/)
  assert.equal((await http('/coop.js', 'GET', { 'If-None-Match': script.headers.etag })).status, 304)
  assert.equal((await http('/coop.js', 'HEAD')).body, '')
  assert.equal((await http('/coop.js', 'POST')).status, 405)
  for (const path of ['/package.json', '/../package.json', '/%2e%2e%2fpackage.json',
    '/..%5cpackage.json', '/%00', '/%ff', '/.env', '/coop.js:extra']) {
    assert.equal((await http(path)).status, 404, path)
  }
  const badOrigin = new WebSocket(url, { origin: 'https://other.example' })
  const [error] = await once(badOrigin, 'error')
  assert.match(error.message, /403/)
})

test('Coop supports a late guest, bidirectional play, graceful leave and rejoin', async t => {
  const { player } = await setup(t)
  const host = player(), guest = player(), third = player()
  guest.coop.join('x')
  assert.equal(guest.coop.status.role, 'local')
  assert.match(guest.coop.status.reason, /6/)
  host.coop.create()
  assert.equal(host.coop.status.connected, false)
  await eventually(() => host.coop.status.connected, 'host')
  const { code } = host.coop.status
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/)
  const state = { day: 4, items: [{ name: '牛奶', n: 1 }] }
  assert.equal(host.coop.sendState(state), true)
  guest.coop.join('  ' + code.toLowerCase() + '  ')
  await eventually(() => guest.states.length && host.coop.status.peer, 'cached state')
  assert.deepEqual(guest.states, [state])
  assert.equal(guest.coop.status.peer, true)
  assert.equal(host.coop.sendInput({}), false)
  assert.equal(guest.coop.sendState({}), false)
  assert.equal(guest.coop.sendInput({ note: 'x'.repeat(4096) }), false)
  assert.equal(guest.coop.sendInput({ move: [0, 1] }), true)
  assert.equal(host.coop.sendState({ day: 5 }), true)
  await eventually(() => host.inputs.length && guest.states.length === 2, 'gameplay')
  assert.deepEqual(host.inputs, [{ move: [0, 1] }])
  assert.deepEqual(guest.states[1], { day: 5 })
  third.coop.join(code)
  await eventually(() => third.coop.status.reason, 'full room')
  assert.equal(third.coop.status.role, 'local')
  assert.equal(host.coop.status.peer, true)
  guest.coop.leave()
  await eventually(() => !host.coop.status.peer, 'guest leaving')
  third.coop.join(code)
  await eventually(() => third.states.length && host.coop.status.peer, 'next guest')
  assert.deepEqual(third.states, [{ day: 5 }])
  host.coop.leave()
  await eventually(() => third.coop.status.role === 'local', 'host leaving')
  assert.match(third.coop.status.reason, /房主/)
})

test('unexpected transport loss automatically resumes the same two seats', async t => {
  const { player, transports } = await setup(t)
  const host = player(), guest = player()
  host.coop.create()
  await eventually(() => host.coop.status.connected, 'host')
  const { code } = host.coop.status
  guest.coop.join(code)
  await eventually(() => host.coop.status.peer && guest.coop.status.peer, 'guest')
  transports[0].terminate()
  await eventually(() => !host.coop.status.connected && !guest.coop.status.peer, 'host disconnected')
  assert.equal(host.coop.status.role, 'host')
  assert.equal(guest.coop.sendInput({ move: 'left' }), false)
  await eventually(() => host.coop.status.peer && guest.coop.status.peer, 'host resumed')
  assert.equal(host.coop.status.code, code)
  transports[1].terminate()
  await eventually(() => !guest.coop.status.connected && !host.coop.status.peer, 'guest disconnected')
  host.coop.sendState({ day: 9 })
  await eventually(() => guest.states.length && host.coop.status.peer, 'guest resumed')
  assert.deepEqual(guest.states, [{ day: 9 }])
  guest.coop.sendInput({ jump: true })
  await eventually(() => host.inputs.length, 'guest controls restored')
  assert.deepEqual(host.inputs, [{ jump: true }])
})

test('rooms isolate messages and only a host can publish state', async t => {
  const { connect } = await setup(t)
  const first = await connect({ type: 'create' }), second = await connect({ type: 'create' })
  const a = await first.read('ready'), b = await second.read('ready')
  assert.notEqual(a.code, b.code)
  const guest = await connect({ type: 'join', code: a.code })
  await guest.read('ready')
  guest.send({ type: 'input', code: b.code, role: 'host', data: { n: 1 } })
  assert.deepEqual(await first.read('input'), { type: 'input', data: { n: 1 } })
  guest.send({ type: 'state', data: { coins: 999 } })
  assert.match((await guest.read('error')).reason, /无效/)
  assert.ok(!first.messages.some(msg => msg.type === 'state'))
  assert.ok(!second.messages.length)
  const fake = await connect({ type: 'resume', role: 'host', code: a.code, token: b.token })
  assert.match((await fake.read('error')).reason, /过期/)
  assert.equal(first.ws.readyState, WebSocket.OPEN)
})

test('unexpectedly disconnected seats are reserved temporarily, then released', async t => {
  const { connect } = await setup(t, { guestGraceMs: 240, hostGraceMs: 240 })
  const host = await connect({ type: 'create' })
  const { code } = await host.read('ready')
  const guest = await connect({ type: 'join', code })
  await guest.read('ready')
  await host.read('peer')
  guest.ws.terminate()
  assert.equal((await host.read('peer')).peer, false)
  const early = await connect({ type: 'join', code })
  assert.match((await early.read('error')).reason, /重连/)
  await wait(260)
  const next = await connect({ type: 'join', code })
  await next.read('ready')
  host.ws.terminate()
  assert.equal((await next.read('peer')).peer, false)
  assert.match((await next.read('error')).reason, /关闭/)
  const late = await connect({ type: 'join', code })
  assert.match((await late.read('error')).reason, /找不到/)
})

test('invalid, oversized and excessive guest messages never reach the game unchecked', async t => {
  const { connect } = await setup(t)
  const host = await connect({ type: 'create' })
  const { code } = await host.read('ready')
  for (const data of [[], null, { text: 'a'.repeat(4096) }, { ['__proto__']: { x: 1 } }]) {
    const guest = await connect({ type: 'join', code })
    await guest.read('ready')
    assert.equal((await host.read('peer')).peer, true)
    guest.send({ type: 'input', data })
    await guest.read('error')
    assert.equal((await host.read('peer')).peer, false)
  }
  assert.ok(!host.messages.some(m => m.type === 'input'))
  const fast = await connect({ type: 'join', code })
  await fast.read('ready')
  for (let i = 0; i < 256; i++) fast.send({ type: 'input', data: { i } })
  assert.match((await fast.read('error')).reason, /频繁/)
  assert.ok(host.messages.filter(m => m.type === 'input').length < 256)
})
