import { defineStore } from 'pinia'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: import.meta.client ? JSON.parse(localStorage.getItem('unicore_user') || 'null') : null,
    token: import.meta.client ? localStorage.getItem('unicore_token') || null : null,
    // Guardians: whose portal they are looking at (student profile id)
    childId: import.meta.client ? Number(localStorage.getItem('unicore_student')) || null : null,
    loading: false,
  }),

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    isOnline: (state) => state.user?.is_online || false,
    isDemo: (state) => state.user?.is_demo || false,
    roles: (state) => state.user?.roles || [],
    permissions: (state) => state.user?.permissions || [],

    hasRole: (state) => (role) => {
      if (Array.isArray(role)) return role.some(r => state.user?.roles?.includes(r))
      return state.user?.roles?.includes(role) || false
    },

    hasPermission: (state) => (permission) => {
      if (state.user?.roles?.includes('super-admin')) return true
      return state.user?.permissions?.includes(permission) || false
    },

    isSuperAdmin: (state) => state.user?.roles?.includes('super-admin') || false,
    // Runs the whole platform (every institution); belongs to none
    isPlatformAdmin: (state) => state.user?.is_platform_admin || false,
    isAdmin: (state) => state.user?.roles?.includes('admin') || false,
    isFaculty: (state) => state.user?.roles?.includes('faculty') || false,
    isStudent: (state) => state.user?.roles?.includes('student') || false,
    isGuardian: (state) => state.user?.roles?.includes('guardian') || false,
    // Sees a student's portal: their own, or as a guardian their chosen child's
    isPortalUser: (state) => ['student', 'guardian'].some(r => state.user?.roles?.includes(r)),
    children: (state) => state.user?.children || [],
    currentChild: (state) => {
      const children = state.user?.children || []
      return children.find(c => c.id === state.childId) || children[0] || null
    },

    dashboardRoute: (state) => {
      if (state.user?.is_platform_admin) return '/platform'
      const role = state.user?.roles?.[0]
      const routes = {
        'super-admin': '/dashboard',
        'admin': '/dashboard',
        'faculty': '/dashboard',
        'student': '/dashboard',
        'staff': '/dashboard',
        'librarian': '/dashboard',
        'accountant': '/dashboard',
        'admission-officer': '/dashboard',
      }
      return routes[role] || '/dashboard'
    },
  },

  actions: {
    // institution: the code typed on the sign-in page ('' for platform admins
    // or when the deployment has a single institution)
    async login(email, password, institution = '') {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const data = await $api('/auth/login', {
          method: 'POST',
          body: { email, password, institution },
          headers: { 'X-Institution': institution },
        })
        this.setSession(data)
        return data
      } finally {
        this.loading = false
      }
    },

    async demoLogin(role) {
      const { $api } = useNuxtApp()
      this.loading = true
      try {
        const data = await $api('/auth/demo-login', {
          method: 'POST',
          body: { role },
        })
        this.setSession(data)
        return data
      } finally {
        this.loading = false
      }
    },

    async logout() {
      const { $api } = useNuxtApp()
      try {
        await $api('/auth/logout', { method: 'POST' })
      } catch { }
      finally {
        this.clearAuth()
      }
    },

    async fetchMe() {
      const { $api } = useNuxtApp()
      try {
        const data = await $api('/auth/me')
        this.user = data.user
        localStorage.setItem('unicore_user', JSON.stringify(data.user))
        useInstitution().useUserInstitution(data.user)
      } catch {
        this.clearAuth()
      }
    },

    setSession(data) {
      this.token = data.token
      this.user = data.user
      localStorage.setItem('unicore_token', data.token)
      localStorage.setItem('unicore_user', JSON.stringify(data.user))
      useInstitution().useUserInstitution(data.user)
    },

    // Guardians: switch to another child; the API is told with X-Student
    selectChild(id) {
      this.childId = id
      localStorage.setItem('unicore_student', String(id))
    },

    clearAuth() {
      this.token = null
      this.user = null
      this.childId = null
      localStorage.removeItem('unicore_student')
      localStorage.removeItem('unicore_token')
      localStorage.removeItem('unicore_user')
    },

    updateUser(user) {
      this.user = { ...this.user, ...user }
      localStorage.setItem('unicore_user', JSON.stringify(this.user))
    },
  },
})
