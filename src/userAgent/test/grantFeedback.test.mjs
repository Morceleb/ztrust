import test from 'node:test'
import assert from 'node:assert/strict'
import {accessibleResources, visit} from './src/renderer/src/utils/terminalVisit.mjs'
const item={resourceId:'WAREHOUSE_5'}
test('仅使用本人成功响应中的资源，拒绝错误响应夹带的数据',()=>{
  assert.deepEqual(accessibleResources({success:true,code:'0',data:[item]}),[item])
  assert.throws(()=>accessibleResources({success:false,code:'403',data:[item]}))
})
for (const status of [401,403,503]) test('授权失败反馈与手动再申请 '+status,async()=>{
  let calls=0
  const api={post:async()=>{
    if (++calls===1) throw {response:{status}}
    return {status:200,data:{success:true,data:{...item,status:200}}}
  }}
  assert.match(await visit(item,api),new RegExp(String(status)))
  assert.equal(calls,1)
  if (status!==401) assert.equal(await visit(item,api),'资源访问成功')
})
