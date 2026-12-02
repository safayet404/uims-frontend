<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-xl font-bold text-gray-900">{{ $t('Class Routine') }}</h2>
      <p class="text-sm text-gray-500 mt-1">{{ $t("Set the school's bell schedule once, then fill each section's routine from its page. A teacher or room can't be booked in two classes at the same time.") }}</p>
    </div>

    <div class="flex gap-1 border-b border-gray-200">
      <button v-for="t in tabs" :key="t.key" type="button" @click="tab = t.key"
        :class="['px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors', tab === t.key ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-gray-500 hover:text-gray-800']">
        {{ $t(t.label) }}
      </button>
    </div>

    <!-- Bell schedule -->
    <div v-if="tab === 'bells'" class="bg-white rounded-xl border border-gray-200">
      <TableSkeleton v-if="!bells" :rows="5" :cols="5" />
      <template v-else>
        <div class="p-5 border-b border-gray-100">
          <p class="text-sm font-medium text-gray-900 mb-2">{{ $t('School days') }}</p>
          <div class="flex flex-wrap gap-2">
            <label v-for="d in ALL_DAYS" :key="d" :class="['flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm cursor-pointer', bells.days.includes(d) ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-gray-200 text-gray-600']">
              <input v-model="bells.days" type="checkbox" :value="d" class="rounded text-emerald-600"> {{ $t(cap(d)) }}
            </label>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
                <th class="px-4 py-3 font-medium">{{ $t('Name') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('Shift') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('Starts') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('Ends') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('Break') }}</th>
                <th class="px-4 py-3" />
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="(p, i) in bells.periods" :key="p.key" :class="p.is_break ? 'bg-amber-50/50' : ''">
                <td class="px-4 py-2"><input v-model="p.name" maxlength="40" :aria-label="`Name of period ${i + 1}`" class="w-36 rounded-lg border border-gray-200 px-2 py-1 text-sm"></td>
                <td class="px-4 py-2">
                  <select v-model="p.shift" :aria-label="`Shift of ${p.name}`" class="rounded-lg border border-gray-200 px-2 py-1 text-sm">
                    <option :value="null">{{ $t('Every shift') }}</option>
                    <option value="morning">{{ $t('Morning') }}</option>
                    <option value="day">{{ $t('Day shift') }}</option>
                    <option value="evening">{{ $t('Evening') }}</option>
                  </select>
                </td>
                <td class="px-4 py-2"><input v-model="p.start_time" type="time" :aria-label="`Start of ${p.name}`" class="rounded-lg border border-gray-200 px-2 py-1 text-sm"></td>
                <td class="px-4 py-2"><input v-model="p.end_time" type="time" :aria-label="`End of ${p.name}`" class="rounded-lg border border-gray-200 px-2 py-1 text-sm"></td>
                <td class="px-4 py-2"><input v-model="p.is_break" type="checkbox" :aria-label="`${p.name} is a break`" class="rounded text-amber-600"></td>
                <td class="px-4 py-2 text-right"><button type="button" class="text-xs text-red-600 hover:underline" @click="bells.periods.splice(i, 1)">{{ $t('Remove') }}</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 border-t border-gray-100">
          <div class="flex flex-wrap gap-3">
            <button type="button" class="text-sm font-medium text-emerald-700 hover:underline" @click="addPeriod(false)">+ {{ $t('Add period') }}</button>
            <button type="button" class="text-sm font-medium text-amber-700 hover:underline" @click="addPeriod(true)">+ {{ $t('Add break') }}</button>
            <button v-if="!bells.periods.length" type="button" class="text-sm font-medium text-gray-600 hover:underline" @click="useSample">{{ $t('Start from a sample day') }}</button>
          </div>
          <button type="button" :disabled="savingBells" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="saveBells">
            {{ savingBells ? $t('Saving…') : $t('Save bell schedule') }}
          </button>
        </div>
      </template>
    </div>

    <!-- Sections -->
    <div v-if="tab === 'sections'" class="bg-white rounded-xl border border-gray-200">
      <div class="flex items-center justify-between gap-3 p-4 border-b border-gray-100">
        <p class="text-sm text-gray-500">{{ $t('Open a section to fill or print its routine.') }}</p>
        <select v-model="year" class="rounded-lg border border-gray-200 px-2 py-1.5 text-sm" @change="loadSections">
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </div>
      <TableSkeleton v-if="!sections" :rows="5" :cols="2" />
      <p v-else-if="!sections.length" class="p-12 text-center text-gray-500">{{ $t('No sections in {year}.', { year }) }}</p>
      <ul v-else class="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
        <li v-for="g in sections" :key="g.id">
          <NuxtLink :to="`/groups/${g.id}?tab=routine`" class="flex items-center justify-between rounded-lg bg-gray-50 px-4 py-3 hover:bg-emerald-50">
            <span class="text-sm font-medium text-gray-800">{{ $t(g.display_name) }}</span>
            <UIcon name="i-heroicons-chevron-right" class="w-4 h-4 text-gray-400" />
          </NuxtLink>
        </li>
      </ul>
    </div>

    <!-- A teacher's week -->
    <div v-if="tab === 'teachers'" class="space-y-4">
      <div class="flex flex-wrap items-end gap-3">
        <select v-model="teacherId" class="rounded-lg border border-gray-200 px-3 py-2 text-sm min-w-56" :aria-label="$t('Teacher')" @change="loadTeacher">
          <option value="" disabled>{{ $t('Choose a teacher…') }}</option>
          <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.name }}</option>
        </select>
        <button v-if="teacherRoutine?.slots.length" type="button" class="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="printTeacher(teacherRoutine.teacher, teacherRoutine)">
          <UIcon name="i-heroicons-printer" class="w-4 h-4" /> {{ $t('Print') }}
        </button>
        <p v-if="teacherRoutine" class="text-sm text-gray-500">{{ $t('{n} classes a week', { n: teacherRoutine.slots.length }) }}{{ teacherRoutine.academic_year ? ` · ${teacherRoutine.academic_year}` : '' }}</p>
      </div>
      <TeacherRoutine v-if="teacherRoutine" :routine="teacherRoutine" empty-text="This teacher has no classes in any routine yet." />
    </div>
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', permission: 'classes.manage' })
useUiStore().setPageTitle('Class Routine')

const api = useApi()
const toast = useToast()
const { printTeacher } = useRoutinePrint()
const { t } = useLang()

const ALL_DAYS = ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday']
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const tabs = [
  { key: 'bells', label: 'Bell schedule' },
  { key: 'sections', label: 'Section routines' },
  { key: 'teachers', label: 'Teacher routines' },
]
const tab = ref('bells')

// ── Bell schedule ───────────────────────────────────────────
const bells = ref(null)
const savingBells = ref(false)
let nextKey = 0
const withKey = p => ({ ...p, key: nextKey++ })

const loadBells = async () => {
  try {
    const data = (await api.get('/class-periods')).data
    bells.value = { days: data.days, periods: data.periods.map(withKey) }
  } catch { /* useApi already shows the error */ }
}

const addPeriod = (isBreak) => {
  const last = bells.value.periods.at(-1)
  const start = last?.end_time || '08:00'
  const [h, m] = start.split(':').map(Number)
  const end = new Date(0, 0, 0, h, m + (isBreak ? 20 : 40))
  const count = bells.value.periods.filter(p => !p.is_break).length
  bells.value.periods.push(withKey({
    id: null, shift: last?.shift ?? null, is_break: isBreak, start_time: start,
    end_time: `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`,
    name: isBreak ? 'Tiffin break' : `${ordinal(count + 1)} period`,
  }))
}
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th')

// A typical single-shift day: six 40-minute periods with a tiffin break after the third
const useSample = () => {
  for (let i = 0; i < 6; i++) {
    addPeriod(false)
    if (i === 2) addPeriod(true)
  }
}

const saveBells = async () => {
  savingBells.value = true
  try {
    const data = (await api.put('/class-periods', {
      days: bells.value.days,
      periods: bells.value.periods.map(({ key, ...p }) => p),
    })).data
    bells.value = { days: data.days, periods: data.periods.map(withKey) }
    toast.add({ title: t('Bell schedule saved'), color: 'success' })
  } catch { /* useApi already shows the error */ } finally {
    savingBells.value = false
  }
}

// ── Sections ────────────────────────────────────────────────
const thisYear = new Date().getFullYear()
const years = [thisYear, thisYear + 1, thisYear - 1].map(String)
const year = ref(String(thisYear))
const sections = ref(null)
const loadSections = async () => {
  sections.value = null
  try { sections.value = (await api.get('/student-groups', { kind: 'section', academic_year: year.value })).data } catch { sections.value = [] }
}

// ── Teachers ────────────────────────────────────────────────
const teachers = ref([])
const teacherId = ref('')
const teacherRoutine = ref(null)
const loadTeacher = async () => {
  teacherRoutine.value = null
  try { teacherRoutine.value = (await api.get(`/routines/teachers/${teacherId.value}`)).data } catch { /* useApi already shows the error */ }
}

watch(tab, (key) => {
  if (key === 'sections' && !sections.value) loadSections()
  if (key === 'teachers' && !teachers.value.length) api.get('/faculty', { per_page: 200 }).then((r) => { teachers.value = r.data }).catch(() => {})
})

onMounted(loadBells)
</script>
