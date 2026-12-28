import test from 'node:test'
import assert from 'node:assert/strict'
import { campus, readScope } from '../src/renderer/src/utils/campusScope.mjs'
import { isIsolated } from '../src/renderer/src/utils/terminalVisit.mjs'

test('exact native origin and methods only', () => {
    assert.ok(isIsolated(campus.host) && isIsolated(campus.origin + '/'))
    assert.ok(!isIsolated(campus.origin + '@example.org'))
    assert.ok(campus.routes.has('get /auth/terminal/resources'))
    assert.ok(!campus.routes.has('post /auth/terminal/resources'))
    const scope = readScope([{url:campus.origin + '/auth/terminal/visit/file_7'}])
    assert.deepEqual([...scope.routes], ['post /auth/terminal/visit/file_7'])
})
test('reject mixed hosts, wildcard resources, traversal and non-loopback', () => {
    const login = {url:campus.origin + '/auth/login'}
    for (const url of ['http://example.org/auth/login', campus.origin + '/auth/terminal/visit/*',
        campus.origin + '/auth/terminal/../login', campus.origin + '/auth/logout?q=1']) {
        assert.throws(() => readScope([login, {url}]))
    }
    assert.throws(() => readScope([{url:'http://example.org/auth/login'}]))
})
