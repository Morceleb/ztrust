import {test} from 'node:test'
import assert from 'node:assert/strict'
import {isManaged,visit} from './src/renderer/src/utils/terminalVisit.mjs'
const item = {resourceId:'file_7',allowMethod:'GET'}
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
    assert.deepEqual(calls,[['/auth/terminal/visit/file_7',{},{timeout:18000}]])
})
test('unconfirmed 200 cannot indicate success',async()=>{
    assert.match(await visit(item,{post:async()=>({status:200,data:{}})}),/未能确认/)
})
test('expired ticket requires explicit action',async()=>{
    assert.match(await visit(item,{post:async()=>{throw {response:{status:410}}}}),/主动重新申请/)
})
test('no managed entry cannot send logout to an arbitrary address',async()=>{
    const {revokeTerminal}=await import('./src/renderer/src/utils/terminalVisit.mjs')
    let n=0
    await revokeTerminal({post:async()=>{n++}},'not-trusted.invalid')
    assert.equal(n,0)
})
