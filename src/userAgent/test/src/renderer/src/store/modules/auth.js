import { revokeTerminal } from '@/utils/terminalVisit.mjs'
import request from '@/utils/request'
import activityMonitor from '@/utils/activityMonitorWrapper'
import { SecurityConfig } from '@/config/security'
import sessionActivityCollector from '@/utils/sessionActivityCollector'
import { clearSession, saveSession } from '@/api/auth'
import { saveDeviceToken } from '@/utils/deviceService'

const state = {
    isLoggedIn: false,
    user: null,
}

const getters = {
    isAuthenticated: state => state.isLoggedIn,
    user: state => state.user
}

const mutations = {
    SET_LOGGED_IN(state, value) {
        console.log('[Auth/Mutation] SET_LOGGED_IN:', value, '| 当前 state.isLoggedIn:', state.isLoggedIn);
        state.isLoggedIn = value
        console.log('[Auth/Mutation] SET_LOGGED_IN 后 state.isLoggedIn:', state.isLoggedIn);
    },
    SET_USER(state, user) {
        console.log('[Auth/Mutation] SET_USER:', user ? 'present' : 'null');
        state.user = user
    },
    LOGOUT(state) {
        console.log('[Auth/Mutation] LOGOUT | 当前 isLoggedIn:', state.isLoggedIn);
        state.isLoggedIn = false
        state.user = null
    }
}

const actions = {
    // 登录成功后调用
    loginSuccess({ commit }, user) {
        console.log('[Auth/Action] loginSuccess 被调用');
        commit('SET_LOGGED_IN', true)
        console.log('[Auth/Action] loginSuccess: SET_LOGGED_IN(true) 已提交');
        commit('SET_USER', user)
        console.log('[Auth/Action] loginSuccess: SET_USER 已提交, 当前 isLoggedIn:', this.state.auth.isLoggedIn);

        // 启动会话活动采集器（首次登录时）
        sessionActivityCollector.startPeriodicFlush();

        // 初始化并启动行为监控
        if (SecurityConfig.activityMonitor.enabled) {
            activityMonitor.init({
                id: user.id,
                name: user.name || user.displayName
            })
            activityMonitor.start()
            activityMonitor.setLoginState(true, {
                id: user.id,
                name: user.name || user.displayName
            })
        }
    },

    // 登出
    logout({ commit }) {
        // 先打点 logout（登出活动要在清掉 session_id 之前入队）
        sessionActivityCollector.record({
            type: 'logout',
            action: 'manual',
            payload: {
                username: this.state?.auth?.user?.name,
            },
        });

        // 立即 flushNow（不等 10s 周期）—— 登出时 buffer 里的活动要尽快上报
        sessionActivityCollector.flushNow().catch(() => {});

        // 先更新 Vuex 状态
        commit('LOGOUT')

        // 停止行为监控
        activityMonitor.stop()
        activityMonitor.performLogout('manual')
        // 重置登录状态，停止失活计时
        activityMonitor.setLoginState(false)

        // 清除会话凭证（session_id / auth_strength / token / user_info）
        clearSession()
    },

    // 超时自动注销
    async timeoutLogout({ commit }) {
        const revoke = revokeTerminal(request)
        try { await revoke }
        catch { console.warn('超时注销的服务端撤销未确认') }
        finally { clearSession() }
        commit('LOGOUT')
        activityMonitor.stop()
        activityMonitor.setLoginState(false)
    },

    async checkAuth({ commit, dispatch }) {
        try {
            const response = await request.get('/auth/test')
            commit('SET_LOGGED_IN', true)
            commit('SET_USER', response.data.user || response.data)

            // 登录成功后初始化监控
            if (SecurityConfig.activityMonitor.enabled) {
                const user = response.data.user || response.data
                activityMonitor.init({
                    id: user.id,
                    name: user.name || user.displayName
                })
                activityMonitor.start()
                // 设置登录状态，开始失活计时
                activityMonitor.setLoginState(true, {
                    id: user.id,
                    name: user.name || user.displayName
                })
            }
        } catch (err) {
            // 401/403 或其他错误 → 未登录
            // 只有当前是登录状态才需要登出操作
            if (state.isLoggedIn) {
                activityMonitor.stop()
                activityMonitor.performLogout('manual')
                activityMonitor.setLoginState(false)
            }

            // commit('LOGOUT')

            throw err
        }
    }
}

export default {
    namespaced: true,
    state,
    getters,
    mutations,
    actions
}
