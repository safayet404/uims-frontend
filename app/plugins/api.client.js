import { readInstitutionCode } from '~/composables/useInstitution'

export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  const router = useRouter()
  // The API answers in this language (messages and validation errors)
  const { locale } = useLang()

  const api = $fetch.create({
    baseURL: config.public.apiBase,

    onRequest({ options }) {
      const token = localStorage.getItem('unicore_token')
      if (token) {
        options.headers = {
          ...options.headers,
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        }
      }
      if (options.headers instanceof Headers) options.headers.set('Accept-Language', locale.value)
      else options.headers = { ...options.headers, 'Accept-Language': locale.value }

      // Guardians: the child whose portal is shown
      const child = localStorage.getItem('unicore_student')
      if (child) {
        if (options.headers instanceof Headers) options.headers.set('X-Student', child)
        else options.headers = { ...options.headers, 'X-Student': child }
      }

      // Sign-in pages name the institution; signed-in requests use the user's own
      const code = readInstitutionCode()
      const hasCode = options.headers instanceof Headers ? options.headers.has('X-Institution') : 'X-Institution' in options.headers
      if (code && !hasCode) {
        if (options.headers instanceof Headers) options.headers.set('X-Institution', code)
        else options.headers = { ...options.headers, 'X-Institution': code }
      }
    },

    onResponseError({ response }) {
      if (response.status === 401) {
        localStorage.removeItem('unicore_token')
        localStorage.removeItem('unicore_user')
        router.push('/login')
      }
      if (response.status === 403 && response._data?.code === 'institution_suspended') {
        useAuthStore().clearAuth()
        router.push('/login?suspended=1')
        return
      }
      if (response.status === 403 && response._data?.code === 'password_change_required') {
        router.push('/change-password')
        return
      }
      // Other 403s are not redirected: page access is checked by the route middleware,
      // and a refused action (e.g. saving in the read-only demo) should show
      // its message on the current page instead of leaving it
    },
  })

  return {
    provide: {
      api,
    },
  }
})
