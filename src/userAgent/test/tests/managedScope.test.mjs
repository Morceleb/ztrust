import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { managedScope, managed } from '../src/renderer/src/utils/managedScope.mjs'
import { isManaged } from '../src/renderer/src/utils/terminalVisit.mjs'

const origin = 'http://127.0.0.1:43117'
const scope = (...urls) => ({
  identifier: 'managed', windows: ['main'],
  permissions: [{identifier:'http:allow-fetch', allow: urls.map(url => ({url}))}]
})

test('unprovisioned desktop has no network permission or legacy fallback', () => {
  assert.equal(managed.origin, null)
  assert.equal(isManaged(null), false)
  assert.equal(isManaged(origin), false)
  const defaults = JSON.parse(readFileSync(new URL('../src-tauri/capabilities/default.json', import.meta.url)))
  assert.ok(!defaults.permissions.some(p => ['http:default','http:allow-fetch'].includes(p.identifier ?? p)))
})
test('native and renderer use only the declared methods and paths', () => {
  const s = managedScope(scope(origin+'/auth/login', origin+'/auth/logout',
      origin+'/auth/terminal/resources', origin+'/auth/terminal/visit/file_7'))
  assert.deepEqual([...s.routes], ['post /auth/login','post /auth/logout',
      'get /auth/terminal/resources','post /auth/terminal/visit/file_7'])
  for (const url of ['http://example.invalid/auth/login',origin+'/auth/terminal/visit/*',
      origin+'/auth/terminal/../login', origin+'/auth/login?q=1','http://127.0.0.1:43118/auth/logout'])
    assert.throws(() => managedScope(scope(origin+'/auth/login',url)))
  assert.throws(() => managedScope({...scope(),windows:['*']}))
})
