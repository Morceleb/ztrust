export const subjectTypes = {
  'api-clients': { title: 'API 客户端', key: 'clientKey', secret: 'clientSecret', entity: 'client' },
  'software-tools': { title: '软件工具', key: 'toolKey', secret: 'token', entity: 'tool' }
}

// 接口适配集中在这里。身份、分数、基础权限均来自 Policy。
export function parseIdentities(response) {
  const rows = Array.isArray(response) ? response : response?.code === 200 && response.success !== false && response.data
  if (!Array.isArray(rows)) throw new Error('身份目录不可用')
  const identities = rows.map(row => ({
    code: row.businessIdentity ?? row.code ?? row.identityCode,
    name: row.displayName ?? row.businessIdentityName ?? row.identityName ?? row.name,
    score: row.initialTrustScore,
    tenantId: row.tenantId,
    roleId: row.roleGroupId ?? row.roleId,
    permissions: row.basePermissions ?? row.permissions ?? row.resourcePermissions ?? row.baseResourcePermissions
  }))
  if (identities.some(i => typeof i.code !== 'string' || !i.code.trim() || typeof i.name !== 'string' || !i.name.trim() ||
      !validScore(i.score) || i.roleId == null || !String(i.roleId).trim()) ||
      new Set(identities.map(i => i.code)).size !== identities.length ||
      new Set(identities.map(i => String(i.roleId))).size !== identities.length) {
    throw new Error('身份目录字段不完整')
  }
  return identities
}

function validScore(value) {
  return ['number','string'].includes(typeof value) && /^(?:0|[1-9]\d{0,2})(?:\.\d{1,2})?$/.test(String(value)) &&
    Number(value) <= 100
}

export function identityPayload(form) {
  const name = form.name?.trim()
  const {businessIdentity, initialTrustScore} = form
  if (!name || name.length > 64) throw Error('身份名称应为 1 至 64 个字符')
  if (!/^[A-Z][A-Z0-9_]{0,31}$/.test(businessIdentity ?? '')) throw Error('标识以大写字母开头，仅使用大写字母、数字和下划线，最多 32 位')
  if (!validScore(initialTrustScore)) throw Error('初始信任分应为 0 至 100，最多两位小数')
  return {name, businessIdentity, initialTrustScore: Number(initialTrustScore)}
}

export function isBuiltin(role, identities) {
  return Boolean(role.businessIdentity || role.businessIdentityCode || role.builtIn || role.builtin ||
    identities?.some(i => String(i.roleId) === String(role.id)))
}

export function permissionText(item) {
  if (typeof item === 'string') return item
  const name = item?.resourceGroupName ?? item?.resourceName ?? item?.name ??
    (item?.resourceGroupId != null ? '资源组 ' + item.resourceGroupId : null)
  const level = item?.highestLevel ?? item?.maxLevel
  return [name, level != null ? '最高' + level + '级' : null, item?.action].filter(Boolean).join(' · ') || '权限详情暂不可用'
}

export function subjectInfo(row, identities) {
  const code = row.businessIdentity
  const identity = code && identities.find(i => i.code === code)
  return {
    name: code ? (row.businessIdentityName || identity?.name || code) : '历史主体',
    initial: row.initialTrustScore ?? '—',
    current: row.currentTrustScore ?? row.dynamicTrustScore ?? '—'
  }
}

export function ordinaryIds(ids, roles, identities) {
  const selected = new Set(ids.map(String))
  return roles.filter(r => selected.has(String(r.id)) && !isBuiltin(r, identities)).map(r => r.id)
}

export function savePayload(kind, form, roles, identities) {
  const type = subjectTypes[kind]
  const payload = {
    name: form.name.trim(),
    [type.key]: form.key.trim(),
    description: form.description,
    status: form.status,
    roleGroupIds: ordinaryIds(form.roleGroupIds, roles, identities)
  }
  if (!payload.name || !payload[type.key]) throw new Error('请填写名称及标识')
  if (kind === 'software-tools') payload.toolType = form.toolType
  if (form.secret) payload[type.secret] = form.secret
  if (form.id != null) payload.id = form.id
  else {
    if (!form.secret?.trim()) throw new Error('请填写凭据')
    if (!identities.some(i => i.code === form.businessIdentity)) throw new Error('请选择业务身份')
    payload.businessIdentity = form.businessIdentity
  }
  return payload
}
