import {test} from 'node:test'
import assert from 'node:assert/strict'
import {assignIdentity} from './src/utils/personIdentity.js'
import {parseIdentities} from './src/utils/identityCatalog.js'
const choices=parseIdentities({code:200,data:[{businessIdentity:'STUDENT',displayName:'学生',initialTrustScore:42,roleGroupId:9}]})
test('read score from server and submit only selected identity',async()=>{
    assert.equal(choices[0].score,42)
    const calls=[]
    await assignIdentity({post(...args){ calls.push(args);return {data:{code:200}} }},
        {id:'Person:A',name:'other'},'STUDENT',choices)
    assert.deepEqual(calls,[['/policy/admin/users/Person%3AA/business-identity',{businessIdentity:'STUDENT'}]])
})
test('reject business failures even on HTTP 200',async()=>{
    for(const data of [{code:403},{code:200,success:false},{}])
        await assert.rejects(assignIdentity({post:async()=>({data})},{id:'A'},'STUDENT',choices))
})
test('no reclassification, missing id or unknown options',async()=>{
    let n=0
    for(const user of [{id:'A',businessIdentity:'GUEST'},{name:'A'},{id:'../'}])
        await assert.rejects(assignIdentity({post(){n++}},user,'STUDENT',choices))
    await assert.rejects(assignIdentity({post(){n++}},{id:'A'},'UNKNOWN',choices))
    assert.equal(n,0)
})
