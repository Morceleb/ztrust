import capability from '../../../../src-tauri/capabilities/campus.json' with { type: 'json' }

// Keep the renderer and native HTTP scope on the same build-time allowlist.
export function readScope(allow) {
    const { origin, host } = new URL(allow[0].url)
    if (!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(origin)) throw Error('Invalid terminal origin')
    const routes = new Set()
    for (const { url } of allow) {
        const { pathname } = new URL(url)
        if (url !== origin + pathname ||
            !/^\/auth\/(?:login|logout|terminal\/(?:resources|visit\/[A-Za-z0-9_-]{1,128}))$/.test(pathname)) {
            throw Error('Invalid terminal scope')
        }
        routes.add((pathname === '/auth/terminal/resources' ? 'get ' : 'post ') + pathname)
    }
    return { origin, host, routes }
}

export const campus = readScope(capability.permissions.find(p => p.identifier === 'http:allow-fetch').allow)
