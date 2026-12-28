import test from 'node:test'
import assert from 'node:assert/strict'
import {visit} from './src/renderer/src/utils/terminalVisit.mjs'

const item = {resourceId:'REPORT', allowMethod:'GET'}
for (const [code, expected] of [
    ['REVALIDATE_401', /登录认证失效/],
    ['REVALIDATE_403', /授权复验被拒绝.*原票据已停用/],
    ['REVALIDATE_503', /认证复验暂不可用.*手动重试/],
    ['RGW_403', /授权可能已撤销.*原票据已停用/],
    ['RGW_410', /资源授权已到期.*主动重新申请/]
]) {
    test(code + ' is displayed without automatic resubmission', async () => {
        let calls = 0
        const api = {post:async () => {
            calls++
            throw {response:{status:Number(code.slice(-3)),data:{code}}}
        }}
        assert.match(await visit(item,api), expected)
        assert.equal(calls,1)
    })
}

test('only confirmed RGW success can show access success after revalidation', async () => {
    const api = {post:async () => ({status:204})}
    assert.match(await visit(item,api),/未能确认/)
    api.post=async () => ({status:200,data:{success:true,data:{...item,status:200,revalidated:true}}})
    assert.match(await visit(item,api),/复验通过，资源访问成功/)
})

test('a closed view stops in-flight work and does not start a new visit', async () => {
    const view = new AbortController()
    let calls = 0
    const api = {post:async (_,body,{signal}) => {
        calls++
        assert.deepEqual(body,{})
        assert.equal(signal,view.signal)
        view.abort()
        throw Error('cancelled')
    }}
    assert.equal(await visit(item,api,view.signal),'访问已停止')
    assert.equal(await visit(item,api,view.signal),'访问已停止')
    assert.equal(calls,1)
})
