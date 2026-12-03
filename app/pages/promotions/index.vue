<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-xl font-bold text-gray-900">{{ $t('Year-end promotion') }}</h2>
      <p class="text-sm text-gray-500 mt-1">{{ $t("Move a class to the next year: passed students go up a class, the others stay. New rolls follow last year's merit position. Last year's sections, results and report cards are kept as they are.") }}</p>
    </div>

    <!-- Choose the class -->
    <div class="bg-white rounded-xl border border-gray-200 p-5 flex flex-wrap items-end gap-4">
      <label class="text-sm">
        <span class="block text-gray-600 mb-1">{{ $t('From year') }}</span>
        <select v-model="year" class="rounded-lg border border-gray-200 px-3 py-2 text-sm" @change="loadLevels">
          <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
        </select>
      </label>
      <label class="text-sm">
        <span class="block text-gray-600 mb-1">{{ $t('Class') }}</span>
        <select v-model="levelId" class="rounded-lg border border-gray-200 px-3 py-2 text-sm min-w-40" @change="load()">
          <option value="" disabled>{{ $t('Choose a class…') }}</option>
          <option v-for="l in levels" :key="l.id" :value="l.id" :disabled="!l.sections_count">{{ $t(l.name) }}{{ l.sections_count ? '' : ` (${$t('no sections')})` }}</option>
        </select>
      </label>
      <label class="text-sm">
        <span class="block text-gray-600 mb-1">{{ $t('To year') }}</span>
        <input v-model.lazy="toYear" class="w-28 rounded-lg border border-gray-200 px-3 py-2 text-sm" :placeholder="data?.to_year" @change="load()">
      </label>
      <label v-if="data?.exams.length" class="text-sm">
        <span class="block text-gray-600 mb-1">{{ $t('Decide by results of') }}</span>
        <select v-model="examId" class="rounded-lg border border-gray-200 px-3 py-2 text-sm" @change="load()">
          <option v-for="e in data.exams" :key="e.id" :value="e.id">{{ e.name }}</option>
          <option value="none">{{ $t('No exam (keep old roll order)') }}</option>
        </select>
      </label>
    </div>

    <TableSkeleton v-if="loading" :rows="6" :cols="5" />

    <template v-else-if="data">
      <p v-if="!data.exams.length" class="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
        {{ $t('{class} has no published exam in {year}, so everyone is suggested for promotion and new rolls follow the old rolls. Publish the annual exam first to promote by result.', { class: $t(data.class_level.name), year: data.academic_year }) }}
      </p>

      <!-- Sections of the new year -->
      <div class="grid md:grid-cols-2 gap-4">
        <div v-for="box in targetBoxes" :key="box.key" class="bg-white rounded-xl border border-gray-200 p-4">
          <p class="text-sm font-semibold text-gray-900">{{ box.title }}</p>
          <ul v-if="box.sections.length" class="mt-2 flex flex-wrap gap-2">
            <li v-for="s in box.sections" :key="s.id" class="rounded-lg bg-gray-50 px-3 py-1.5 text-sm text-gray-700">
              {{ $t(s.display_name) }} <span class="text-xs text-gray-400">· {{ s.students_count }}{{ s.capacity ? `/${s.capacity}` : '' }}</span>
            </li>
          </ul>
          <div v-else class="mt-2 text-sm text-gray-500">
            {{ $t('No sections yet.') }}
            <button type="button" :disabled="preparing" class="ml-1 font-medium text-emerald-700 hover:underline disabled:opacity-50" @click="prepare(box.levelId)">
              {{ $t('Create them like {year}', { year: data.academic_year }) }}
            </button>
          </div>
        </div>
      </div>

      <!-- Students -->
      <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-100">
          <div class="flex flex-wrap gap-2 text-xs">
            <span v-for="c in chips" :key="c.label" :class="['px-2.5 py-1 rounded-full font-medium', c.tone]">{{ c.count }} {{ $t(c.label) }}</span>
          </div>
          <select v-model="sectionFilter" class="rounded-lg border border-gray-200 px-2 py-1.5 text-sm">
            <option value="">{{ $t('All sections') }}</option>
            <option v-for="s in data.sections" :key="s.id" :value="s.id">{{ $t(s.display_name) }}</option>
          </select>
        </div>
        <p v-if="!rows.length" class="p-12 text-center text-gray-500">{{ $t('No students in {class} {year}.', { class: $t(data.class_level.name), year: data.academic_year }) }}</p>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
                <th class="px-4 py-3 font-medium">{{ $t('Now') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('Student') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('Result') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('Decision') }}</th>
                <th class="px-4 py-3 font-medium">{{ $t('New section') }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="r in visibleRows" :key="r.student_profile_id" :class="r.placed_in ? 'bg-gray-50/70 text-gray-400' : ''">
                <td class="px-4 py-2 whitespace-nowrap">{{ $t('Section {name}', { name: r.from_group.name }) }} · {{ $t('roll {n}', { n: r.roll_number ?? '—' }) }}</td>
                <td class="px-4 py-2">
                  <p :class="['font-medium', r.placed_in ? 'text-gray-500' : 'text-gray-900']">{{ r.name }}</p>
                  <p class="text-xs text-gray-400">{{ r.student_id }}</p>
                </td>
                <td class="px-4 py-2 whitespace-nowrap">
                  <template v-if="r.result">
                    <span v-if="r.result.status === 'passed'" class="text-emerald-700 font-medium">{{ r.result.gpa != null ? `GPA ${Number(r.result.gpa).toFixed(2)}` : $t('Passed') }}</span>
                    <span v-else-if="r.result.status === 'failed'" class="text-red-600 font-medium">{{ $t('Failed') }}</span>
                    <span v-else class="text-amber-700 font-medium">{{ $t('Marks incomplete') }}</span>
                    <span v-if="r.result.class_position" class="block text-xs text-gray-400">{{ $t('Class position {n}', { n: r.result.class_position }) }}</span>
                  </template>
                  <span v-else class="text-gray-400">—</span>
                </td>
                <td class="px-4 py-2">
                  <span v-if="r.placed_in" class="text-xs">{{ $t('Done: {group}, roll {n}', { group: r.placed_in.display_name, n: r.placed_in.roll_number }) }}</span>
                  <select v-else v-model="r.action" :aria-label="$t('Decision for {name}', { name: r.name })"
                    :class="['rounded-lg border px-2 py-1 text-sm', r.action ? 'border-gray-200' : 'border-amber-400 bg-amber-50']" @change="pickTarget(r)">
                    <option :value="null" disabled>{{ $t('Decide…') }}</option>
                    <option v-if="data.next_level" value="promote">{{ $t('Promote to {class}', { class: $t(data.next_level.name) }) }}</option>
                    <option value="retain">{{ $t('Stay in {class}', { class: $t(data.class_level.name) }) }}</option>
                    <option value="graduate">{{ $t('Graduate (finished)') }}</option>
                    <option value="leave">{{ $t('Left the school') }}</option>
                  </select>
                </td>
                <td class="px-4 py-2">
                  <select v-if="!r.placed_in && needsTarget(r)" v-model="r.target_group_id" :aria-label="$t('New section for {name}', { name: r.name })"
                    :class="['rounded-lg border px-2 py-1 text-sm', r.target_group_id ? 'border-gray-200' : 'border-amber-400 bg-amber-50']">
                    <option :value="null" disabled>{{ $t('Choose…') }}</option>
                    <option v-for="s in targetsFor(r)" :key="s.id" :value="s.id">{{ $t(s.display_name) }}</option>
                  </select>
                  <span v-else-if="!r.placed_in" class="text-xs text-gray-400">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="pending.length" class="flex flex-wrap items-center justify-between gap-3 p-4 border-t border-gray-100">
          <p class="text-sm" :class="undecided ? 'text-amber-700' : 'text-gray-500'">
            {{ undecided ? $t('{n} students still need a decision or a new section.', { n: undecided }) : $t('{n} students ready. New rolls are given by merit when you confirm.', { n: pending.length }) }}
          </p>
          <button type="button" :disabled="undecided > 0 || saving" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="confirmPromotion">
            {{ saving ? $t('Saving…') : $t('Confirm for {n} students', { n: pending.length }) }}
          </button>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', permission: 'classes.manage' })
useUiStore().setPageTitle('Year-end promotion')

const api = useApi()
const toast = useToast()
const { t } = useLang()
const { ask } = useConfirm()

const thisYear = new Date().getFullYear()
const years = [thisYear, thisYear - 1, thisYear + 1, thisYear - 2].map(String)
const year = ref(String(thisYear))
const levels = ref([])
const levelId = ref('')
const toYear = ref('')
const examId = ref(null)
const data = ref(null)
const rows = ref([])
const loading = ref(false)
const preparing = ref(false)
const saving = ref(false)
const sectionFilter = ref('')

const pending = computed(() => rows.value.filter(r => !r.placed_in))
const visibleRows = computed(() => rows.value.filter(r => !sectionFilter.value || r.from_group.id === sectionFilter.value))
const needsTarget = r => r.action === 'promote' || r.action === 'retain'
const targetsFor = r => (r.action === 'retain' ? data.value.targets.retain : data.value.targets.promote)
const undecided = computed(() => pending.value.filter(r => !r.action || (needsTarget(r) && !r.target_group_id)).length)

const chips = computed(() => {
  const count = a => pending.value.filter(r => r.action === a).length
  return [
    { label: 'promote', count: count('promote'), tone: 'bg-emerald-50 text-emerald-700' },
    { label: 'stay', count: count('retain'), tone: 'bg-red-50 text-red-700' },
    { label: 'graduate', count: count('graduate'), tone: 'bg-sky-50 text-sky-700' },
    { label: 'left', count: count('leave'), tone: 'bg-gray-100 text-gray-700' },
    { label: 'undecided', count: pending.value.filter(r => !r.action).length, tone: 'bg-amber-50 text-amber-800' },
    { label: 'already done', count: rows.value.length - pending.value.length, tone: 'bg-gray-100 text-gray-500' },
  ].filter(c => c.count)
})

const targetBoxes = computed(() => {
  if (!data.value) return []
  const boxes = []
  if (data.value.next_level) {
    boxes.push({ key: 'promote', levelId: data.value.next_level.id, title: t('{class} in {year}', { class: t(data.value.next_level.name), year: data.value.to_year }), sections: data.value.targets.promote })
  }
  boxes.push({ key: 'retain', levelId: data.value.class_level.id, title: t('{class} in {year} (for students who stay)', { class: t(data.value.class_level.name), year: data.value.to_year }), sections: data.value.targets.retain })
  return boxes
})

// Default new section when the decision changes: same name as the old one if there is one
const pickTarget = (r) => {
  if (!needsTarget(r)) { r.target_group_id = null; return }
  const options = targetsFor(r)
  r.target_group_id = (options.find(s => s.name === r.from_group.name && (!s.stream || s.stream === r.from_group.stream)) || (options.length === 1 ? options[0] : null))?.id ?? null
}

const loadLevels = async () => {
  try {
    levels.value = (await api.get('/class-levels', { academic_year: year.value })).data
    if (!levels.value.find(l => l.id === levelId.value && l.sections_count)) {
      levelId.value = levels.value.find(l => l.sections_count)?.id || ''
    }
    toYear.value = ''
    examId.value = null
    if (levelId.value) await load()
    else data.value = null
  } catch { levels.value = [] }
}

const load = async ({ keepDecisions = false } = {}) => {
  if (!levelId.value) return
  const previous = keepDecisions ? new Map(rows.value.map(r => [r.student_profile_id, r])) : new Map()
  loading.value = !keepDecisions
  try {
    const params = { class_level_id: levelId.value, academic_year: year.value }
    if (toYear.value) params.to_year = toYear.value
    // 0 = decide without an exam
    if (examId.value) params.term_exam_id = examId.value === 'none' ? 0 : examId.value
    const res = (await api.get('/promotions', params)).data
    data.value = res
    if (!toYear.value) toYear.value = res.to_year
    if (examId.value !== 'none') examId.value = res.exam?.id ?? null
    rows.value = res.students.map((s) => {
      const old = previous.get(s.student_profile_id)
      const row = { ...s, action: old?.action ?? s.suggestion.action, target_group_id: old?.target_group_id ?? s.suggestion.target_group_id }
      // Sections just created: fill in the matching one
      if (old && !row.target_group_id) pickTarget(row)
      return row
    })
  } catch {
    data.value = null
  } finally {
    loading.value = false
  }
}

const prepare = async (forLevelId) => {
  preparing.value = true
  try {
    const res = await api.post('/promotions/sections', { class_level_id: forLevelId, from_year: data.value.academic_year, to_year: data.value.to_year })
    toast.add({ title: res.message, color: 'success' })
    await load({ keepDecisions: true })
  } catch { /* useApi already shows the error */ } finally {
    preparing.value = false
  }
}

const confirmPromotion = async () => {
  const n = pending.value.length
  if (!await ask(t('Apply these decisions for {n} students of {class} {year}? They will be placed in their {to} sections.', { n, class: t(data.value.class_level.name), year: data.value.academic_year, to: data.value.to_year }), { title: 'Apply promotions?', confirmLabel: 'Apply' })) return
  saving.value = true
  try {
    const res = await api.post('/promotions', {
      class_level_id: data.value.class_level.id,
      academic_year: data.value.academic_year,
      to_year: data.value.to_year,
      term_exam_id: data.value.exam?.id ?? null,
      students: pending.value.map(r => ({ student_profile_id: r.student_profile_id, action: r.action, target_group_id: needsTarget(r) ? r.target_group_id : null })),
    })
    toast.add({ title: t('Promotion saved'), description: res.message, color: 'success' })
    await load()
  } catch { /* useApi already shows the error */ } finally {
    saving.value = false
  }
}

onMounted(loadLevels)
</script>
