// The institution this browser works with. One deployment serves many
// universities, schools and coaching centres; each is known by its code
// (slug), kept in localStorage and sent to the API as X-Institution.
// Signed in, the user's own institution decides; the platform admin has none.
const CODE_KEY = 'unicore_institution'

export const readInstitutionCode = () => (import.meta.client ? localStorage.getItem(CODE_KEY) || '' : '')

export const useInstitution = () => {
  const runtime = useRuntimeConfig()
  const config = useState('appConfig', () => ({
    institution_type: null,
    name: runtime.public.appName,
    platform_name: runtime.public.appName,
    institution: null,
    suspended: false,
    needs_institution: false,
    unknown_institution: false,
    demo_roles: [],
  }))
  const code = useState('institutionCode', () => readInstitutionCode() || runtime.public.institution || '')

  const type = computed(() => config.value.institution_type || 'university')
  const isUniversity = computed(() => type.value === 'university')
  const isSchool = computed(() => type.value === 'school')
  const isCoaching = computed(() => type.value === 'coaching')
  const name = computed(() => config.value.name || runtime.public.appName)
  const platformName = computed(() => config.value.platform_name || runtime.public.appName)

  const setCode = (value) => {
    code.value = (value || '').trim().toLowerCase()
    if (code.value) localStorage.setItem(CODE_KEY, code.value)
    else localStorage.removeItem(CODE_KEY)
  }

  // Ask the API about the institution with the current code (or the only one there is)
  const load = async () => {
    const { $api } = useNuxtApp()
    try {
      const res = await $api('/app-config', { headers: { 'X-Institution': code.value } })
      config.value = { ...config.value, ...res.data }
      // Single-institution deployments need no code: remember the one the API chose
      if (!code.value && res.data.institution?.slug) setCode(res.data.institution.slug)
    } catch {
      // Keep the defaults if the API is unreachable
    }
    return config.value
  }

  // After sign-in: the user's institution is the one that counts
  const useUserInstitution = (user) => {
    if (user?.institution) {
      setCode(user.institution.slug)
      config.value = {
        ...config.value,
        name: user.institution.name,
        institution_type: user.institution.type,
        institution: user.institution,
        needs_institution: false,
        unknown_institution: false,
      }
    } else if (user?.is_platform_admin) {
      config.value = { ...config.value, name: config.value.platform_name, institution_type: null, institution: null }
    }
  }

  // Words that differ between institutions, in the interface language
  const { t } = useLang()
  const terms = computed(() => ({
    teacher: isUniversity.value ? t('Faculty') : t('Teacher'),
    teachers: isUniversity.value ? t('Faculty') : t('Teachers'),
    group: isCoaching.value ? t('Batch') : t('Section'),
    groups: isCoaching.value ? t('Batches') : t('Sections'),
  }))

  return { config, code, type, isUniversity, isSchool, isCoaching, name, platformName, terms, setCode, load, useUserInstitution }
}
