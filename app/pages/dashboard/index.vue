<template>
  <StudentDashboard v-if="auth.isPortalUser && isUniversity" />
  <SchoolStudentDashboard v-else-if="auth.isPortalUser" />
  <FacultyDashboard v-else-if="auth.isFaculty && isUniversity" />
  <div v-else-if="auth.isFaculty" class="space-y-4">
    <h2 class="text-xl font-bold text-gray-900">{{ greeting }} 👋</h2>
    <TeachingGroups />
  </div>
  <div v-else class="space-y-6">
    <!-- Welcome banner -->
    <div class="bg-linear-to-r from-indigo-600 to-blue-600 rounded-2xl p-6 text-white">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-2xl font-bold">{{ greeting }} 👋</h2>
          <p class="text-indigo-100 mt-1">{{ $t("Here's what's happening today.") }}</p>
        </div>
        <div class="hidden sm:block text-right">
          <p class="text-indigo-200 text-sm">{{ today }}</p>
          <p class="text-white font-semibold capitalize">{{ $t(auth.roles[0] || '') }}</p>
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div v-if="loadingStats || hasStats" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="stat in stats" :key="stat.label" class="bg-white rounded-xl p-5 border border-gray-200">
        <div class="flex items-center gap-4">
          <div :class="['w-12 h-12 rounded-xl flex items-center justify-center', stat.bg]">
            <UIcon :name="stat.icon" :class="['w-6 h-6', stat.color]" />
          </div>
          <div v-if="loadingStats" class="space-y-2">
            <USkeleton class="h-6 w-14" />
            <USkeleton class="h-3 w-20" />
          </div>
          <div v-else>
            <p class="text-2xl font-bold text-gray-900">{{ stat.value }}</p>
            <p class="text-sm text-gray-500">{{ $t(stat.label) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Recent activity + Quick actions -->
    <div class="grid lg:grid-cols-2 gap-6">
      <div class="bg-white rounded-xl border border-gray-200 p-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-semibold text-gray-900">{{ $t('Recent Activity') }}</h3>
          <NuxtLink to="/activity-logs" class="text-sm text-indigo-600 hover:underline">{{ $t('View all') }}</NuxtLink>
        </div>
        <div v-if="loadingLogs" class="space-y-4">
          <div v-for="i in 5" :key="i" class="flex items-center gap-3">
            <USkeleton class="w-8 h-8 rounded-full shrink-0" />
            <div class="flex-1 space-y-2">
              <USkeleton class="h-3" :style="{ width: `${50 + ((i * 13) % 35)}%` }" />
              <USkeleton class="h-2.5 w-1/3" />
            </div>
            <USkeleton class="h-5 w-14 rounded-full" />
          </div>
        </div>
        <div v-else class="space-y-2">
          <div v-for="log in recentLogs" :key="log.id"
            class="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0">
            <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center shrink-0">
              <span class="text-xs font-bold text-indigo-700">{{ log.user?.name?.[0] || '?' }}</span>
            </div>
            <div class="flex-1 min-w-0">
              <p class="text-sm text-gray-900 truncate">{{ log.description }}</p>
              <p class="text-xs text-gray-400">{{ log.user?.name }} · {{ log.ip_address }}</p>
            </div>
            <span class="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{{ log.action }}</span>
          </div>
          <p v-if="!recentLogs.length" class="text-sm text-gray-400 text-center py-4">{{ $t('No activity yet') }}</p>
        </div>
      </div>

      <div class="bg-white rounded-xl border border-gray-200 p-5">
        <h3 class="font-semibold text-gray-900 mb-4">{{ $t('Quick Actions') }}</h3>
        <div class="grid grid-cols-2 gap-3">
          <NuxtLink v-for="action in quickActions" :key="action.label" :to="action.to"
            class="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50 transition-all text-center">
            <div :class="['w-10 h-10 rounded-lg flex items-center justify-center', action.bg]">
              <UIcon :name="action.icon" :class="['w-5 h-5', action.color]" />
            </div>
            <span class="text-xs font-medium text-gray-700">{{ $t(action.label) }}</span>
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import { useAuthStore } from '~/stores/auth'
import { useUiStore } from '~/stores/ui'

dayjs.extend(relativeTime)

definePageMeta({ layout: 'dashboard', middleware: 'auth' })

const auth = useAuthStore()
const { isUniversity, isCoaching } = useInstitution()
const ui = useUiStore()
const api = useApi()
const { t, isBn } = useLang()

ui.setPageTitle('Dashboard')

// Start in the loading state so placeholders, not zeros or "No activity", show first
const loadingStats = ref(true)
const loadingLogs = ref(true)
const hasStats = ref(false)
const recentLogs = ref([])
const dashStats = ref({
  total_users: 0,
  total_students: 0,
  total_faculty: 0,
  today_activity: 0,
})

const firstName = computed(() => auth.user?.name?.replace(/^(Dr|Prof)\.?\s+/i, '').split(' ')[0] || '')
const today = computed(() => new Date().toLocaleDateString(isBn.value ? 'bn-BD' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
const timeOfDay = computed(() => {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 17) return 'afternoon'
  return 'evening'
})
const greeting = computed(() => t(`Good ${timeOfDay.value}, {name}`, { name: firstName.value }))

const stats = computed(() => [
  { label: 'Total Users', value: dashStats.value.total_users || 0, icon: 'i-heroicons-users', color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { label: 'Students', value: dashStats.value.total_students || 0, icon: 'i-heroicons-user-group', color: 'text-blue-600', bg: 'bg-blue-50' },
  { label: isUniversity.value ? 'Faculty' : 'Teachers', value: dashStats.value.total_faculty || 0, icon: 'i-heroicons-briefcase', color: 'text-green-600', bg: 'bg-green-50' },
  { label: 'Today Activity', value: dashStats.value.today_activity || 0, icon: 'i-heroicons-bolt', color: 'text-amber-600', bg: 'bg-amber-50' },
])

// Schools and coaching centres take attendance and enter marks in a section or batch
const groupsPage = computed(() => (isCoaching.value ? '/batches' : '/classes'))
const quickActions = computed(() => [
  { label: 'Add Student', to: '/students', icon: 'i-heroicons-user-plus', color: 'text-blue-600', bg: 'bg-blue-50' },
  { label: 'Mark Attendance', to: isUniversity.value ? '/attendance' : groupsPage.value, icon: 'i-heroicons-check-circle', color: 'text-green-600', bg: 'bg-green-50' },
  { label: isUniversity.value ? 'Enter Grades' : 'Enter Marks', to: isUniversity.value ? '/grades' : '/term-exams', icon: 'i-heroicons-pencil-square', color: 'text-purple-600', bg: 'bg-purple-50' },
  { label: 'Collect Fee', to: isUniversity.value ? '/fees' : '/monthly-fees', icon: 'i-heroicons-banknotes', color: 'text-amber-600', bg: 'bg-amber-50' },
  { label: 'Issue Book', to: '/library', icon: 'i-heroicons-book-open', color: 'text-rose-600', bg: 'bg-rose-50' },
  { label: 'View Reports', to: '/reports', icon: 'i-heroicons-chart-pie', color: 'text-indigo-600', bg: 'bg-indigo-50' },
])

// Load each panel independently: roles without users.read or activity-logs.read
// get a 403 for that panel only, not for the whole dashboard
onMounted(() => {
  // Students and faculty get their own dashboards, which load their own data
  if (auth.isPortalUser || auth.isFaculty) return

  api.get('/users/stats')
    .then((res) => { if (res?.data) { dashStats.value = res.data; hasStats.value = true } })
    .catch(() => {})
    .finally(() => { loadingStats.value = false })

  api.get('/activity-logs', { per_page: 8 })
    .then((res) => { if (res?.data) recentLogs.value = res.data })
    .catch(() => {})
    .finally(() => { loadingLogs.value = false })
})
</script>
