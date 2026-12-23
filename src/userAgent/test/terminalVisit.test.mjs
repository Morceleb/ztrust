import {test} from 'node:test'
import assert from 'node:assert/strict'
import {isIsolated,visit} from './src/renderer/src/utils/terminalVisit.mjs'
const item = {resourceId:'RES_018',allowMethod:'GET'}
test('exact isolated entry',()=>{
    assert.ok(isIsolated('127.0.0.1:18900'))
    assert.ok(isIsolated('http://127.0.0.1:18900/'))
    assert.ok(!isIsolated('http://127.0.0.1:18900.example.org/'))
})
test('reject unsupported methods and paths before sending',async()=>{
    let calls=0
    const api={post(){calls++}}
    await visit({...item,allowMethod:'POST'},api)
    await visit({...item,resourceId:'../test'},api)
    assert.equal(calls,0)
})
test('concurrent click and RGW denial never replay', async()=>{
    const calls=[]
    const api={async post(...args){calls.push(args);throw {response:{status:403,data:{code:'RGW_403'}}}}}
    const results=await Promise.all([visit(item,api),visit(item,api)])
    assert.deepEqual(results,['访问被拒绝，授权可能已撤销。原票据已停用','正在申请，请稍候'])
    assert.deepEqual(calls,[['/auth/terminal/visit/RES_018',{},{timeout:18000}]])
})
test('unconfirmed 200 cannot indicate success',async()=>{
    assert.match(await visit(item,{post:async()=>({status:200,data:{}})}),/未能确认/)
})
test('expired ticket requires explicit action',async()=>{
    assert.match(await visit(item,{post:async()=>{throw {response:{status:410}}}}),/主动重新申请/)
})
test('manual logout requires acknowledged response',async()=>{
    const {revokeTerminal}=await import('./src/renderer/src/utils/terminalVisit.mjs')
    let n=0
    await assert.rejects(revokeTerminal({post:async()=>{n++;return {data:{success:false}}}},'127.0.0.1:18900'))
    assert.equal(n,1)
})
