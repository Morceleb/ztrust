import capability from '../../../../src-tauri/capabilities/managed.json' with { type: 'json' }

// Keep the renderer and native HTTP scope on the same build-time allowlist.
export function readScope(allow) {
    if (!allow.length) return { origin: null, host: null, routes: new Set() }
    const { origin, host } = new URL(allow[0].url)
    if (host.endsWith(':0') || !/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(origin)) throw Error('Invalid terminal origin')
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

export function managedScope(config) {
    if (config.identifier !== 'managed' || config.windows.length !== 1 || config.windows[0] !== 'main' ||
        config.permissions.length > 1) throw Error('Invalid managed capability')
    if (!config.permissions.length) return readScope([])
    const rule = config.permissions[0]
    if (rule.identifier !== 'http:allow-fetch' || !Array.isArray(rule.allow) ||
        rule.allow.some(row => Object.keys(row).length !== 1)) throw Error('Invalid native scope')
    return readScope(rule.allow)
}

export const managed = managedScope(capability)
