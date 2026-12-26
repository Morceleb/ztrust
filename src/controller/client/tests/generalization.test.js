import test from 'node:test'
import assert from 'node:assert/strict'
import {parseIdentities, subjectInfo, savePayload, identityPayload, permissionText} from '../src/utils/subject.js'
import {assignIdentity, personChoices} from '../src/utils/personIdentity.js'

const rows = [0, 37.25, 72, 88, 100].map((initialTrustScore, i) => ({
  name: '仓库审核员' + i, businessIdentity: 'AUDIT_' + i, roleGroupId: 91+i,
  initialTrustScore, permissions: [{resourceGroupId: 23, highestLevel: 3}]
}))
const catalog = parseIdentities({code:200, data:rows})
test('空、单项和多项目录按后端名称、分数与权限展示', () => {
  for (const n of [0,1,5]) assert.equal(parseIdentities(rows.slice(0,n)).length,n)
  assert.deepEqual(catalog.map(i => i.score), [0,37.25,72,88,100])
  assert.equal(catalog[1].name, '仓库审核员1')
  assert.equal(permissionText(catalog[1].permissions[0]), '资源组 23 · 最高3级')
})
test('创建定义只提交三字段，分值边界及格式校验', () => {
  assert.deepEqual(identityPayload({...rows[1],initialTrustScore:'37.25'}),
    {name:rows[1].name,businessIdentity:'AUDIT_1',initialTrustScore:37.25})
  for (const v of ['',null,100.01,-1,0.111]) assert.throws(()=>identityPayload({...rows[0],initialTrustScore:v}))
  for (const v of ['bad','2A','A'.repeat(33)]) assert.throws(()=>identityPayload({...rows[0],businessIdentity:v}))
})
test('三类主体选择同一标识，附加角色不写分值或身份角色', async () => {
  const form = {...rows[1],key:'example',secret:'fixture',roleGroupIds:[12,92]}
  for (const kind of ['api-clients','software-tools']) {
    const payload = savePayload(kind,form,[{id:12},{id:92}],catalog)
    assert.equal(payload.businessIdentity,'AUDIT_1')
    assert.deepEqual(payload.roleGroupIds,[12])
    assert.ok(!('initialTrustScore' in payload))
    assert.ok(!('businessIdentity' in savePayload(kind,{...form,id:18},[],catalog)))
    assert.throws(()=>savePayload(kind,form,[],[]))
  }
  await assignIdentity({post:async (path,body)=>{
    assert.equal(path,'/policy/admin/users/person/business-identity')
    assert.deepEqual(body,{businessIdentity:'AUDIT_1'})
    return {data:{code:200}}
  }},{id:'person'},'AUDIT_1',catalog)
})
test('快照独立于目录和动态分',()=>{
  const info=subjectInfo({...rows[1],initialTrustScore:31,currentTrustScore:0},catalog)
  assert.equal(info.initial,31)
  assert.equal(info.current,0)
  assert.equal(subjectInfo({businessIdentity:'AUDIT_1'},catalog).initial,'—')
})
test('目录不完整、越租户、禁用用户、业务拒绝',async()=>{
  for (const bad of [{code:403,data:rows},[rows[0],rows[0]],[{...rows[0],initialTrustScore:null}]])
    assert.throws(()=>parseIdentities(bad))
  assert.deepEqual(personChoices({id:'x',isForbidden:true},catalog),[])
  assert.deepEqual(personChoices({id:'x',tenantId:'one'},catalog),[])
  assert.deepEqual(personChoices({id:'x',tenantId:'one'},[{...catalog[0],tenantId:'two'}]),[])
  await assert.rejects(assignIdentity({post:async()=>({data:{code:403}})},{id:'x'},'AUDIT_1',catalog),/分配未确认/)
})

test('人员分配遵守 Policy 的 64 位上限，超长标识不截断也不发送', async () => {
  const sent = []
  const client = {post: async path => {
    sent.push(path)
    return {data: {code: 200}}
  }}
  const id = 'a'.repeat(64)
  await assignIdentity(client, {id}, catalog[0].code, catalog)
  for (const invalid of [id + 'b', '.', '..', 123, 'a/b']) {
    assert.deepEqual(personChoices({id: invalid}, catalog), [])
    await assert.rejects(assignIdentity(client, {id: invalid}, catalog[0].code, catalog))
  }
  assert.deepEqual(sent, ['/policy/admin/users/' + id + '/business-identity'])
})
