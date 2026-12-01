// What kind of institution this deployment serves (INSTITUTION_TYPE on the
// backend): university, school or coaching. Loaded once by plugins/app-config.
export const useInstitution = () => {
  const config = useState('appConfig', () => ({ institution_type: 'university', name: 'UniCore', demo_roles: [] }))

  const type = computed(() => config.value.institution_type || 'university')
  const isUniversity = computed(() => type.value === 'university')
  const isSchool = computed(() => type.value === 'school')
  const isCoaching = computed(() => type.value === 'coaching')

  // Words that differ between institutions, in the interface language
  const { t } = useLang()
  const terms = computed(() => ({
    teacher: isUniversity.value ? t('Faculty') : t('Teacher'),
    teachers: isUniversity.value ? t('Faculty') : t('Teachers'),
    group: isCoaching.value ? t('Batch') : t('Section'),
    groups: isCoaching.value ? t('Batches') : t('Sections'),
  }))

  return { config, type, isUniversity, isSchool, isCoaching, terms }
}
