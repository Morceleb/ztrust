// Run against a fresh static build; no network or real account required.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseIdentities, ordinaryIds} from '../src/utils/subject.js'
import {personChoices} from '../src/utils/personIdentity.js'

const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8')
test('managed entry bundles the three subject routes and uses same-origin identity APIs', () => {
  const script = read('dist/index.html').match(/src="\/(assets\/[^"]+\.js)"/)[1]
  const bundle = read('dist/'+script)
  for (const path of ['api-clients','software-tools','users','/policy/admin/role-group/business-identities',
      '/admin/spa/users/','/api/policy/auth/check']) assert.ok(bundle.includes(path), path)
  assert.doesNotMatch(bundle, /\/policy\/api\/policy\/|\/decision-graphs|\/config\/login-items/)
  const proxy = read('deploy/managed-proxy.conf.example')
  assert.match(proxy, /:9000\/policy\/api\/policy\/;/)
  assert.match(proxy, /location \^~ \/identity\/admin\/spa\/users\/ \{\s+proxy_pass https:\/\/[^/]+:9000;/)
})
test('integrated catalog keeps tenant selection separate from ordinary role assignments', () => {
  const entry = {businessIdentity:'REVIEW',name:'审核',tenantId:'unit-a',roleGroupId:9,
    initialTrustScore:41.5,permissions:[{resourceGroupId:12,highestLevel:2}]}
  const catalog = parseIdentities({code:200,data:[entry]})
  const user = {id:'local-fixture',tenantId:'unit-a'}
  assert.equal(personChoices(user,catalog)[0].score,41.5)
  assert.deepEqual(personChoices({...user,tenantId:'unit-b'},catalog),[])
  assert.deepEqual(ordinaryIds([9,13],[{id:9},{id:13}],catalog),[13])
})
