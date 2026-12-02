<template>
  <div class="space-y-6">
    <!-- Welcome -->
    <div class="relative overflow-hidden rounded-2xl bg-linear-to-r from-emerald-700 to-teal-600 p-6 text-white">
      <div class="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10" />
      <div class="relative">
        <h2 class="text-2xl font-bold">{{ $t('Welcome back, {name}', { name: firstName }) }} 👋</h2>
        <p v-if="data" class="text-emerald-50/90 mt-1 text-sm">
          <template v-if="auth.isGuardian && auth.currentChild">{{ auth.currentChild.name }} · </template>
          <template v-if="data.groups.length">
            <span v-for="(g, i) in data.groups" :key="g.id">{{ i ? ' · ' : '' }}{{ $t(g.display_name) }}<template v-if="g.roll_number">, {{ $t('roll {n}', { n: g.roll_number }) }}</template></span>
          </template>
          <template v-else>{{ $t('You are not in a {group} yet.', { group: terms.group.toLowerCase() }) }}</template>
        </p>
        <USkeleton v-else class="h-4 w-64 mt-2 bg-white/20" />
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <!-- Today -->
      <div class="bg-white rounded-xl border border-gray-200 p-5">
        <p class="text-sm text-gray-500">{{ $t('Today') }}</p>
        <template v-if="data">
          <p :class="['mt-3 text-2xl font-bold', todayInfo.class]">{{ $t(todayInfo.label) }}</p>
          <p class="text-xs text-gray-400 mt-1">{{ $t(todayInfo.hint) }}</p>
        </template>
        <USkeleton v-else class="h-7 w-24 mt-3" />
      </div>
      <!-- Attendance this month -->
      <NuxtLink to="/my/attendance" class="bg-white rounded-xl border border-gray-200 p-5 hover:border-emerald-300 transition-colors">
        <p class="text-sm text-gray-500">{{ $t('Attendance this month') }}</p>
        <template v-if="data">
          <p :class="['mt-3 text-2xl font-bold', attendanceTone(month.percent).text]">{{ month.percent ?? '—' }}<span v-if="month.percent !== null">%</span></p>
          <p class="text-xs text-gray-400 mt-1">{{ $t('{a} of {b} days', { a: month.present + month.late, b: month.present + month.late + month.absent }) }}<span v-if="month.leave"> · {{ $t('{n} on leave', { n: month.leave }) }}</span></p>
          <div v-if="month.percent !== null" class="mt-3 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <div :class="['h-full rounded-full', attendanceTone(month.percent).bar]" :style="{ width: `${month.percent}%` }" />
          </div>
        </template>
        <USkeleton v-else class="h-7 w-20 mt-3" />
      </NuxtLink>
      <!-- Latest result -->
      <NuxtLink to="/my/exam-results" class="bg-white rounded-xl border border-gray-200 p-5 hover:border-emerald-300 transition-colors">
        <p class="text-sm text-gray-500">{{ $t('Latest result') }}</p>
        <template v-if="data">
          <template v-if="latest">
            <p class="mt-3 text-2xl font-bold text-gray-900">
              <template v-if="latest.mode === 'gpa5'">GPA {{ latest.result.gpa?.toFixed(2) ?? '—' }}</template>
              <template v-else-if="latest.mode === 'marks'">{{ latest.result.percent }}%</template>
              <template v-else>{{ latest.result.total }}/{{ latest.result.full_total }}</template>
            </p>
            <p class="text-xs text-gray-400 mt-1">
              {{ $t(latest.exam.name) }}<template v-if="latest.result.section_position"> · {{ $t('position {n} of {total}', { n: latest.result.section_position, total: latest.group_size }) }}</template>
            </p>
          </template>
          <p v-else class="mt-3 text-sm text-gray-400">{{ $t('No results published yet.') }}</p>
        </template>
        <USkeleton v-else class="h-7 w-24 mt-3" />
      </NuxtLink>
      <!-- Fees -->
      <NuxtLink to="/my/fees" class="bg-white rounded-xl border border-gray-200 p-5 hover:border-emerald-300 transition-colors">
        <p class="text-sm text-gray-500">{{ $t('Fees due') }}</p>
        <template v-if="data">
          <p :class="['mt-3 text-2xl font-bold', data.fees.due > 0 ? 'text-rose-600' : 'text-emerald-700']">{{ money(data.fees.due) }}</p>
          <p class="text-xs text-gray-400 mt-1">
            <template v-if="data.fees.due > 0">{{ $t(data.fees.invoices === 1 ? '{n} invoice' : '{n} invoices', { n: data.fees.invoices }) }}<template v-if="data.fees.next_due_date"> · {{ $t('due {date}', { date: fmt(data.fees.next_due_date) }) }}</template></template>
            <template v-else>{{ $t('All paid') }}</template>
          </p>
        </template>
        <USkeleton v-else class="h-7 w-24 mt-3" />
      </NuxtLink>
    </div>

    <!-- Next exam paper -->
    <NuxtLink v-if="data?.next_paper" to="/my/exam-routine"
      class="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 hover:border-amber-300 transition-colors">
      <UIcon name="i-heroicons-calendar" class="w-6 h-6 text-amber-600 shrink-0" />
      <div class="flex-1 min-w-48">
        <p class="text-sm text-amber-800">{{ $t('Next exam') }} · {{ $t(data.next_paper.exam) }}</p>
        <p class="font-semibold text-gray-900">
          {{ data.next_paper.subject }} — {{ data.next_paper.date === todayIso ? $t('Today') : longDate(data.next_paper.date) }}<span v-if="data.next_paper.start">, {{ clock(data.next_paper.start) }}</span>
        </p>
      </div>
      <span class="text-sm font-medium text-amber-800">{{ $t('Full routine') }} →</span>
    </NuxtLink>

    <!-- Class info -->
    <div v-if="data?.groups.length" class="grid md:grid-cols-2 gap-4">
      <NuxtLink v-for="g in data.groups" :key="g.id" to="/my/class" class="bg-white rounded-xl border border-gray-200 p-5 hover:border-emerald-300 transition-colors">
        <div class="flex items-center justify-between">
          <h3 class="font-semibold text-gray-900">{{ $t(g.display_name) }}</h3>
          <span class="text-xs text-gray-400">{{ g.academic_year }}</span>
        </div>
        <dl class="mt-3 grid grid-cols-2 gap-y-2 text-sm">
          <dt class="text-gray-500">{{ $t('Roll') }}</dt><dd class="text-gray-900">{{ g.roll_number ?? '—' }}</dd>
          <dt class="text-gray-500">{{ g.kind === 'batch' ? $t('Teacher') : $t('Class teacher') }}</dt><dd class="text-gray-900">{{ g.class_teacher || '—' }}</dd>
          <template v-if="g.fourth_subject"><dt class="text-gray-500">{{ $t('4th subject') }}</dt><dd class="text-gray-900">{{ g.fourth_subject }}</dd></template>
          <template v-if="g.schedule_note"><dt class="text-gray-500">{{ $t('Class time') }}</dt><dd class="text-gray-900">{{ g.schedule_note }}</dd></template>
        </dl>
      </NuxtLink>
    </div>
  </div>
</template>

<script setup>
import { useAuthStore } from '~/stores/auth'

const auth = useAuthStore()
const api = useApi()
const { terms } = useInstitution()
const { money, attendanceTone } = useAcademicFormat()

const data = ref(null)
const firstName = computed(() => auth.user?.name?.split(' ')[0] || 'there')
const month = computed(() => data.value?.attendance.month || { percent: null, present: 0, late: 0, absent: 0, leave: 0 })
const latest = computed(() => data.value?.latest_result)
const { isBn } = useLang()
const fmt = d => new Date(`${d}T00:00:00`).toLocaleDateString(isBn.value ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short' })
const longDate = d => new Date(`${d}T00:00:00`).toLocaleDateString(isBn.value ? 'bn-BD' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const { formatTime: clock } = useLang()
const now = new Date()
const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

const TODAY = {
  present: { label: 'Present', class: 'text-emerald-700', hint: 'Marked by your class teacher' },
  late: { label: 'Late', class: 'text-amber-600', hint: 'Counted as attended' },
  absent: { label: 'Absent', class: 'text-rose-600', hint: 'Marked by your class teacher' },
  leave: { label: 'On leave', class: 'text-sky-700', hint: 'Excused' },
}
const todayInfo = computed(() => TODAY[data.value?.attendance.today] || { label: 'Not taken', class: 'text-gray-400', hint: 'Attendance has not been taken yet' })

onMounted(async () => {
  try {
    data.value = (await api.get('/me/student/overview-school')).data
  } catch {
    data.value = { groups: [], attendance: { today: null, month: { percent: null, present: 0, late: 0, absent: 0, leave: 0 } }, latest_result: null, fees: { due: 0, invoices: 0 } }
  }
})
</script>
