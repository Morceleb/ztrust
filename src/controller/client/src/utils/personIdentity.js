// 租户未在接口投影时不推断归属，最终由 Policy 按登记关系校验。
function validPersonId(id) {
  return typeof id === 'string' && /^[A-Za-z0-9._:-]{1,64}$/.test(id) && id !== '.' && id !== '..'
}

export function personChoices(user, catalog) {
  if (!validPersonId(user?.id) || user.isForbidden || user.isDeleted || user.businessIdentity) return []
  return catalog.filter(i => (i.tenantId === undefined && user.tenantId === undefined) ||
    (typeof i.tenantId === 'string' && i.tenantId.trim() && i.tenantId === user.tenantId))
}

export async function assignIdentity(client, user, option, choices) {
  if (!option ||
      !personChoices(user, choices).some(i => i.code === option)) throw Error('人员或身份无效')
  const {data} = await client.post('/policy/admin/users/' + encodeURIComponent(user.id) +
    '/business-identity', {businessIdentity: option})
  if (data?.code !== 200 || data.success === false) throw Error('分配未确认')
}
