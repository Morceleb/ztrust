import test from 'node:test'
import assert from 'node:assert/strict'
import { spaStatus, canIssue, canManage } from '../src/utils/spaStatus.js'

test('only confirmed states allow appropriate operations', () => {
    for (const [value, expected, issue, manage] of [[-1,'none',true,false],[0,'disabled',false,true],[1,'issued',true,true]]) {
        for (const data of [value, String(value)]) {
            const s = spaStatus({ status: 200, data: { code: 200, data } })
            assert.equal(s, expected)
            assert.equal(canIssue(s), issue)
            assert.equal(canManage(s), manage)
        }
    }
})

test('failed or malformed status blocks viewing and mutation', () => {
    for (const res of [null, {status:503,data:{code:200,data:-1}}, ...[
        null, {code:403,data:-1}, {code:200,success:false,data:-1},
        ...[null,true,[-1],{},2,' -1'].map(data => ({code:200,data}))
    ].map(data => ({status:200,data}))]) {
        assert.equal(spaStatus(res), 'unknown')
        assert.equal(canIssue(spaStatus(res)), false)
        assert.equal(canManage(spaStatus(res)), false)
    }
})
