import assert from 'node:assert/strict'
import { test } from 'node:test'
import { command, flightTime, makeGame, order, recipe, saveData, targetBand, tick } from '../public/game.js'
import { validState } from '../public/validate.js'

test('the guest accepts all snapshots during a full day of cooperative play', () => {
  const s = makeGame()
  const check = () => assert.equal(validState(JSON.parse(JSON.stringify(s))), true, JSON.stringify(s))
  const send = (i, kind, value) => {
    command(s, i, { kind, value, id: s.act?.id, step: s.act?.step })
    check()
  }
  const advance = duration => {
    tick(s, duration)
    check()
  }
  const start = kind => {
    send(0, 'start', kind)
    advance(0.05)
    advance(5)
    assert.equal(s.act?.type, kind)
  }
  const finish = () => {
    assert.equal(s.act.phase, 'reward')
    send(0, 'quit')
  }
  check()
  for (const view of ['front', 'side', 'back']) {
    s.players[0].view = view
    check()
  }
  command(s, 1, { kind: 'walk', x: 42.7, y: 67.3 })
  advance(0.1)
  send(1, 'dress', 'flower')
  send(0, 'emote', 'heart')

  start('cook')
  for (let step = 0; step < 3; step++) {
    send(0, 'pick', recipe(s)[step + 1])
    advance(targetBand(step))
    send(1, 'pick')
  }
  finish()
  send(1, 'eat', 0)
  start('work')
  for (let step = 0; step < 4; step++) {
    const targets = order(s.day, step)
    send(0, 'pick', targets[0])
    send(1, 'pick', targets[1])
    advance(0.5)
  }
  finish()
  start('play')
  for (let step = 0; step < 4; step++) {
    send(step % 2, 'pick')
    advance(flightTime(step) * 0.8)
    send(1 - step % 2, 'pick')
  }
  finish()
  start('hug')
  advance(2.3)
  send(1, 'scene', 'home')
  start('sleep')
  advance(2.3)
  assert.equal(s.day, 2)
  assert.equal(validState(makeGame(saveData(s))), true)
})

test('invalid snapshots and unsafe renderer keys are rejected without throwing', () => {
  for (const state of [undefined, null, true, 4, NaN, 'abc', [], {}, { ...makeGame(), scene: ['home'] }]) {
    assert.equal(validState(state), false)
  }
  for (const change of [
    s => { s.day = 0 },
    s => { s.coins = '20' },
    s => { s.seq = Infinity },
    s => { s.scene = 'constructor' },
    s => { s.done = ['sleep'] },
    s => { s.owned = ['__proto__'] },
    s => { s.wear[0] = '<img>' },
    s => { s.diary = [{ day: 1, count: 9, hugged: true }] },
    s => { s.bag = new Array(4) },
    s => { s.bag[0] = -1 },
    s => { s.players.pop() },
    s => { s.players[1].x = NaN },
    s => { s.players[0].y = 110 },
    s => { s.players[0].dest = [1, 'x'] },
    s => { s.players[0].view = 'other' },
    s => { s.event = { id: 1, text: {}, sound: 'go' } },
    s => { s.event = { id: 1, text: '', sound: 'toString' } },
    s => { s.event = { id: 1, text: '', sound: 'pop', emote: [2, 'moon'] } },
    s => { s.event = { id: 1, text: '', sound: 'pop', emote: [1, 'other'] } }
  ]) {
    const s = makeGame()
    change(s)
    assert.equal(validState(s), false, String(change))
  }
})

test('round indexes, per-player readiness and rewards match the activity phase', () => {
  const s = makeGame()
  const check = (type, phase, step, extra = {}) => {
    s.act = { type, phase, step, id: 1, t: 0, ...extra }
    return validState(s)
  }
  for (const [type, phase, rounds] of [['cook', 'heat', 3], ['work', 'sort', 4], ['play', 'fly', 4]]) {
    const ready = { ready: [true, false] }
    assert.equal(check(type, phase, rounds - 1, ready), true)
    for (const index of [-1, 1.5, rounds, '1']) assert.equal(check(type, phase, index, ready), false)
    assert.equal(check(type, 'reward', rounds), false)
    assert.equal(check(type, 'reward', rounds, { coins: 20, hearts: 1 }), true)
    assert.equal(check(type, 'approach', 1), false)
  }
  assert.equal(check('work', 'sort', 0, { ready: [0, false] }), false)
  assert.equal(check('cook', 'fly', 0), false)
  assert.equal(check('hug', 'hugging', 1), false)
  assert.equal(check('sleep', 'sleeping', 0, { t: 'soon' }), false)
  assert.equal(check('unknown', 'approach', 0), false)
})
