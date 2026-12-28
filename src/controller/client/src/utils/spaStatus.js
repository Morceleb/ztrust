export function spaStatus(response) {
    const body = response?.data
    if (response?.status !== 200 || body?.code !== 200 || body.success === false) return 'unknown'
    switch (body.data) {
        case -1: case '-1': return 'none'
        case 0: case '0': return 'disabled'
        case 1: case '1': return 'issued'
        default: return 'unknown'
    }
}

export const canIssue = status => status === 'none' || status === 'issued'
export const canManage = status => status === 'issued' || status === 'disabled'
