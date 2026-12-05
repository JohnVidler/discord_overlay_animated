import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyMessage } from '../server/voice.ts'

const alice = { nick: 'Alice', user: { id: '1', username: 'alice' } }
const bob = { user: { id: '2', username: 'bob' } }
const dispatch = (evt: string, data: unknown) => ({ cmd: 'DISPATCH', evt, data })

test('lists the users already in the channel', () => {
  const users = applyMessage([], { cmd: 'GET_CHANNEL', data: { voice_states: [alice, bob] } })
  assert.deepEqual(users.map((u) => u.name), ['Alice', 'bob'])
})

test('tracks join, speaking, idle and leave', () => {
  let users = applyMessage([], dispatch('VOICE_STATE_CREATE', alice))
  users = applyMessage(users, dispatch('SPEAKING_START', { user_id: '1' }))
  assert.equal(users[0]?.speaking, true)
  users = applyMessage(users, dispatch('VOICE_STATE_UPDATE', alice))
  assert.equal(users[0]?.speaking, true, 'an update keeps the speaking flag')
  users = applyMessage(users, dispatch('SPEAKING_STOP', { user_id: '1' }))
  assert.equal(users[0]?.speaking, false)
  assert.deepEqual(applyMessage(users, dispatch('VOICE_STATE_DELETE', alice)), [])
})

test('tracks mute and deafen, where deafened implies muted', () => {
  const withState = (voice_state: object) =>
    applyMessage([], dispatch('VOICE_STATE_UPDATE', { ...alice, voice_state }))[0]!
  const flags = (state: object) => {
    const { muted, deafened } = withState(state)
    return [muted, deafened]
  }
  assert.deepEqual(flags({}), [false, false])
  assert.deepEqual(flags({ self_mute: true }), [true, false])
  assert.deepEqual(flags({ mute: true }), [true, false])
  assert.deepEqual(flags({ self_deaf: true }), [true, true])
  assert.deepEqual(flags({ deaf: true }), [true, true])
})

test('ignores errors and unknown speakers', () => {
  const users = applyMessage([], dispatch('VOICE_STATE_CREATE', alice))
  assert.equal(applyMessage(users, dispatch('SPEAKING_START', { user_id: '9' })), users)
  assert.equal(applyMessage(users, { cmd: 'GET_CHANNEL', evt: 'ERROR', data: {} }), users)
})
