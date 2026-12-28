import { managed } from './managedScope.mjs'
const inFlight = new Set()

export function isManaged(address) {
    return !!managed.host && [managed.host, managed.origin, managed.host + '/', managed.origin + '/'].includes(address)
}

export function accessibleResources(body) {
    if (body?.success !== true || body.code !== '0' || !Array.isArray(body.data)) {
        throw Error('资源列表未确认')
    }
    return body.data
}

export async function visit(item, request, signal) {
    const id = item.resourceId
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) return '资源标识无效'
    const method = item.allowMethod ?? item.allow_method
    if (method && String(method).toUpperCase() !== 'GET') return '本轮仅支持 GET 资源'
    if (signal?.aborted) return '访问已停止'
    if (inFlight.has(id)) return '正在申请，请稍候'
    inFlight.add(id)
    try {
        const result = await request.post('/auth/terminal/visit/' + id, {}, { timeout: 18000, signal })
        const body = result.data
        return result.status === 200 && body?.success === true &&
            body.data?.status === 200 && body.data.resourceId === id
            ? (body.data.revalidated === true ? '本窗口认证复验通过，资源访问成功' : '资源访问成功') : '未能确认资源访问结果'
    } catch (error) {
        const status = error.response?.status
        const code = error.response?.data?.code
        if (signal?.aborted) return '访问已停止'
        if (code === 'REVALIDATE_401') return '登录认证失效（401），本次访问已停止，请重新登录'
        if (code === 'REVALIDATE_403') return '授权复验被拒绝（403），原票据已停用，请核对授权状态'
        if (code === 'REVALIDATE_503') return '认证复验暂不可用（503），已暂停访问，请在下一分钟手动重试'
        if (status === 503) return '授权证据或后端服务暂不可用（503），恢复后请再次点击资源'
        if (status === 409) return '正在申请，请稍候'
        if (status === 410) return '资源授权已到期，请主动重新申请'
        if (code === 'RGW_401') return '资源票据已失效，请主动重新申请'
        if (status === 401) return '登录认证失效（401），请重新登录'
        if (status === 403) return code === 'RGW_403'
            ? '访问被拒绝，授权可能已撤销。原票据已停用' : '权限不足或策略拒绝授权（403），权限或策略更新后可再次点击申请'
        return '访问失败，未自动重试'
    } finally {
        inFlight.delete(id)
    }
}

export async function revokeTerminal(request, address = localStorage.getItem('companyAddress') || import.meta.env.VITE_API_BASE_URL) {
    if (!isManaged(address)) return
    const result = await request.post('/auth/logout', {}, {timeout:12000, terminalLogout:true})
    if (result.data?.success !== true) throw Error('revoke unconfirmed')
}
