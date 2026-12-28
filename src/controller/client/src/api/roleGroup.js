/**
 * 角色组管理 API
 * 操作表：role_group
 */

import { apiClient, normalizeError } from './axios.js'
import { parseIdentities, isBuiltin, identityPayload } from '../utils/subject.js'

const catalogPath = '/policy/admin/role-group/business-identities'

export async function listBusinessIdentities() {
  const {data} = await apiClient.get(catalogPath)
  return parseIdentities(data)
}

export async function createBusinessIdentity(form) {
  const body = identityPayload(form)
  const {data} = await apiClient.post(catalogPath, body)
  if (data?.code !== 200 || data.success === false) {
    throw Error(data?.code === 403 ? '没有创建业务身份的权限' : '创建未确认，请检查标识是否重复并刷新目录')
  }
  const [item] = parseIdentities([data.data])
  if (item.code !== body.businessIdentity || Number(item.score) !== body.initialTrustScore) throw Error('创建结果不一致，请刷新目录')
  return item
}

export async function listOrdinaryRoles() {
  const [res, identities] = await Promise.all([listRoleGroups(), listBusinessIdentities()])
  const roles = Array.isArray(res) ? res : res.code === 200 && res.success !== false && (res.data?.list ?? res.data)
  if (!Array.isArray(roles)) throw new Error('角色组加载失败')
  return {
    identities: identities.map(item => ({
      ...item,
      roleName: roles.find(role => String(role.id) === String(item.roleId))?.name
    })),
    roles: roles.filter(role => !isBuiltin(role, identities))
  }
}

export async function listRoleGroups() {
  try {
    const res = await apiClient.get('/policy/admin/role-group/list')
    return res.data
  } catch (err) {
    return normalizeError(err)
  }
}

export async function getRoleGroupDetail(id) {
  try {
    const res = await apiClient.get(`/policy/admin/role-group/detail/${id}`)
    return res.data
  } catch (err) {
    return normalizeError(err)
  }
}

export async function saveRoleGroup(data) {
  try {
    const res = await apiClient.post('/policy/admin/role-group/save', data)
    return res.data
  } catch (err) {
    return normalizeError(err)
  }
}

export async function assignUsersToRoleGroup(data) {
  try {
    const res = await apiClient.post('/policy/admin/role-group/assign-users', data)
    return res.data
  } catch (err) {
    return normalizeError(err)
  }
}

export async function deleteRoleGroup(id) {
  try {
    const res = await apiClient.delete(`/policy/admin/role-group/delete/${id}`)
    return res.data
  } catch (err) {
    return normalizeError(err)
  }
}
