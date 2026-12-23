export function parseIdentities(response) {
  const rows = Array.isArray(response) ? response : response?.code === 200 && response.data
  if (!Array.isArray(rows) || !rows.length) throw new Error('身份目录不可用')
  const identities = rows.map(row => ({
    code: row.businessIdentity ?? row.code ?? row.identityCode,
    name: row.displayName ?? row.businessIdentityName ?? row.identityName ?? row.name,
    score: row.initialTrustScore,
    roleId: row.roleGroupId ?? row.roleId,
    permissions: row.basePermissions ?? row.permissions ?? row.resourcePermissions ?? row.baseResourcePermissions
  }))
  if (identities.some(i => !i.code || !i.name || i.score == null || i.roleId == null) ||
      new Set(identities.map(i => i.code)).size !== identities.length) {
    throw new Error('身份目录字段不完整')
  }
  return identities
}
