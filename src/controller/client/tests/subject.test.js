import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseIdentities, subjectInfo, savePayload, isBuiltin } from '../src/utils/subject.js'

const catalog = parseIdentities({ code: 200, data: [
  { businessIdentity: 'STUDENT', displayName: '学生', initialTrustScore: 50, roleGroupId: 8, permissions: [] }
] })
const roles = [{ id: '8' }, { id: 9 }, { id: 10, businessIdentity: 'TEACHER' }]
const form = { name: 'test', key: 'test', secret: 'fixture', roleGroupIds: [8, '9', 10],
  businessIdentity: 'STUDENT', initialTrustScore: 100, currentTrustScore: 0 }

for (const kind of ['api-clients', 'software-tools']) {
  test(kind + ' 创建只提交有效身份和普通角色', () => {
    const body = savePayload(kind, form, roles, catalog)
    assert.deepEqual(body.roleGroupIds, [9])
    assert.equal(body.businessIdentity, 'STUDENT')
    assert.equal(body[kind === 'api-clients' ? 'clientSecret' : 'token'], form.secret)
    assert.ok(!('initialTrustScore' in body || 'currentTrustScore' in body))
    assert.throws(() => savePayload(kind, { ...form, businessIdentity: '' }, roles, catalog))
  })
  test(kind + ' 编辑不提交身份、分数或空凭据', () => {
    const body = savePayload(kind, { ...form, id: 7, secret: '' }, roles, catalog)
    assert.equal(body.id, 7)
    for (const key of ['businessIdentity','initialTrustScore','clientSecret','token']) assert.ok(!(key in body))
  })
}
test('区分历史主体、初始快照与动态零分', () => {
  assert.deepEqual(subjectInfo({}, catalog), { name: '历史主体', initial: '—', current: '—' })
  assert.deepEqual(subjectInfo(form, catalog), { name: '学生', initial: 100, current: 0 })
  assert.equal(subjectInfo({ businessIdentity: 'STUDENT' }, catalog).current, '—')
})
test('内置角色不可编辑，缺少关联角色的目录不可用', () => {
  assert.ok(isBuiltin(roles[0], catalog))
  assert.ok(!isBuiltin(roles[1], catalog))
  assert.throws(() => parseIdentities([{ code: 'STUDENT', name: '学生', initialTrustScore: 50 }]))
})
