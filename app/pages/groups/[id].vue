<template>
  <div class="space-y-6">
    <NuxtLink :to="backLink" class="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900">
      <UIcon name="i-heroicons-arrow-left" class="w-4 h-4" /> {{ group?.kind === 'batch' ? $t('Batches') : $t('Classes & Sections') }}
    </NuxtLink>

    <USkeleton v-if="!group" class="h-16 w-96" />
    <div v-else class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">{{ $t(group.display_name) }}</h2>
        <p class="text-sm text-gray-500 mt-1">
          {{ group.academic_year }} · {{ $t('{n} students', { n: `${activeMembers.length}${group.capacity ? `/${group.capacity}` : ''}` }) }}
          <span v-if="group.class_teacher"> · {{ group.kind === 'batch' ? $t('Teacher') : $t('Class teacher') }}: {{ group.class_teacher.name }}</span>
          <span v-if="group.monthly_fee !== null"> · {{ $t('৳{amount}/month', { amount: group.monthly_fee.toLocaleString() }) }}</span>
        </p>
        <p v-if="group.schedule_note" class="text-sm text-gray-500">{{ group.schedule_note }}</p>
      </div>
      <div v-if="canManage" class="flex gap-2">
        <button type="button" class="px-3 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="editOpen = true">{{ $t('Edit') }}</button>
        <button type="button" class="px-3 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-lg hover:bg-red-50" @click="remove">{{ $t('Delete') }}</button>
      </div>
    </div>

    <template v-if="group">
      <div class="flex gap-1 border-b border-gray-200">
        <button v-for="t in tabs" :key="t.key" type="button" @click="tab = t.key"
          :class="['px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors', tab === t.key ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-gray-500 hover:text-gray-800']">
          {{ $t(t.label) }}
        </button>
      </div>

      <!-- Students -->
      <div v-if="tab === 'students'" class="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-100">
          <p class="text-sm text-gray-500">{{ $t('Sorted by roll number') }}</p>
          <div class="flex flex-wrap items-center gap-4">
            <div v-if="(canManage || canTake) && activeMembers.length" class="flex items-center gap-1">
              <span class="text-sm text-gray-500 mr-1">{{ $t('ID cards:') }}</span>
              <button type="button" :disabled="pdfBusy" class="p-1.5 text-gray-500 hover:text-emerald-700 disabled:opacity-50" :aria-label="$t('Download ID cards of all students')" :title="$t('Download all (PDF, 10 per A4 sheet)')" @click="idCardsDownload()">
                <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" />
              </button>
              <button type="button" :disabled="pdfBusy" class="p-1.5 text-gray-500 hover:text-emerald-700 disabled:opacity-50" :aria-label="$t('Print ID cards of all students')" :title="$t('Print all')" @click="idCardsPrint()">
                <UIcon name="i-heroicons-printer" class="w-4 h-4" />
              </button>
            </div>
            <template v-if="canManage">
            <button v-if="can('students.create')" type="button" class="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline" @click="importOpen = true">
              <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" /> {{ $t('Import from Excel') }}
            </button>
            <button type="button" class="text-sm font-medium text-emerald-700 hover:underline" @click="openAdd">+ {{ $t('Add students') }}</button>
            </template>
          </div>
        </div>
        <p v-if="!activeMembers.length" class="p-12 text-center text-gray-500">{{ $t('No students yet.') }}</p>
        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
                <th class="px-5 py-3 font-medium w-24">{{ $t('Roll') }}</th>
                <th class="px-5 py-3 font-medium">{{ $t('Student') }}</th>
                <th v-if="optionalSubjects.length" class="px-5 py-3 font-medium">{{ $t('4th subject') }}</th>
                <th v-if="canManage || canTake" class="px-5 py-3" />
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-for="m in activeMembers" :key="m.id">
                <td class="px-5 py-2">
                  <input v-if="canManage" :value="m.roll_number" type="number" min="1" :aria-label="$t('Roll of {name}', { name: m.name })"
                    class="w-16 rounded-lg border border-gray-200 px-2 py-1 text-sm" @change="updateMember(m, { roll_number: Number($event.target.value) || null })">
                  <span v-else>{{ m.roll_number }}</span>
                </td>
                <td class="px-5 py-2">
                  <p class="font-medium text-gray-900">{{ m.name }}</p>
                  <p class="text-xs text-gray-400">{{ m.student_id }}</p>
                </td>
                <td v-if="optionalSubjects.length" class="px-5 py-2">
                  <select v-if="canManage" :value="m.optional_subject?.id || ''" class="rounded-lg border border-gray-200 px-2 py-1 text-sm"
                    @change="updateMember(m, { optional_subject_id: Number($event.target.value) || null })">
                    <option value="">{{ $t('None') }}</option>
                    <option v-for="s in optionalSubjects" :key="s.subject_id" :value="s.subject_id">{{ s.name }}</option>
                  </select>
                  <span v-else>{{ m.optional_subject?.name || '—' }}</span>
                </td>
                <td v-if="canManage || canTake" class="px-5 py-2 text-right whitespace-nowrap">
                  <button type="button" :disabled="pdfBusy" class="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-emerald-700 disabled:opacity-50 mr-4" :aria-label="$t('ID card of {name}', { name: m.name })" :title="$t('Download this student\'s ID card')" @click="idCardsDownload(m)">
                    <UIcon name="i-heroicons-identification" class="w-4 h-4" /> {{ $t('ID card') }}
                  </button>
                  <button v-if="canManage" type="button" class="text-xs text-red-600 hover:underline" @click="removeMember(m)">{{ $t('Remove') }}</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Subjects -->
      <div v-if="tab === 'subjects'" class="bg-white rounded-xl border border-gray-200">
        <p v-if="!subjectRows.length" class="p-12 text-center text-gray-500">{{ $t('No subjects yet.') }}</p>
        <ul v-else class="divide-y divide-gray-100">
          <li v-for="row in subjectRows" :key="row.subject_id" class="flex flex-wrap items-center gap-3 px-5 py-3">
            <div class="flex-1 min-w-40">
              <p class="text-sm font-medium text-gray-900">{{ row.name }}</p>
              <p v-if="row.is_optional" class="text-xs text-amber-700">{{ $t('Can be taken as 4th subject') }}</p>
            </div>
            <select v-if="canManage" v-model="row.faculty_profile_id" class="rounded-lg border border-gray-200 px-2 py-1 text-sm" :aria-label="$t('Teacher for {name}', { name: row.name })">
              <option :value="null">{{ $t('No teacher') }}</option>
              <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
            <span v-else class="text-sm text-gray-600">{{ teacherName(row.faculty_profile_id) }}</span>
            <button v-if="canManage" type="button" class="text-xs text-red-600 hover:underline" @click="subjectRows = subjectRows.filter(r => r !== row)">{{ $t('Remove') }}</button>
          </li>
        </ul>
        <div v-if="canManage" class="flex flex-wrap items-center justify-between gap-3 p-4 border-t border-gray-100">
          <select v-model="subjectToAdd" class="rounded-lg border border-gray-200 px-2 py-1.5 text-sm">
            <option value="">{{ $t('Add a subject…') }}</option>
            <option v-for="s in addableSubjects" :key="s.id" :value="s.id">{{ s.name }}{{ s.class_level ? '' : ` (${$t('general')})` }}</option>
          </select>
          <button type="button" :disabled="savingSubjects" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="saveSubjects">
            {{ savingSubjects ? $t('Saving…') : $t('Save subjects') }}
          </button>
        </div>
      </div>
    </template>

    <!-- Routine -->
    <div v-if="group && tab === 'routine'" class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-100">
        <p class="text-sm text-gray-500">{{ editingRoutine ? $t('Click a period to set its subject, teacher and room.') : $t('Weekly class routine') }}</p>
        <div class="flex gap-2">
          <template v-if="editingRoutine">
            <button type="button" class="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="editingRoutine = false">{{ $t('Cancel') }}</button>
            <button type="button" :disabled="savingRoutine" class="px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="saveRoutine">
              {{ savingRoutine ? $t('Saving…') : $t('Save routine') }}
            </button>
          </template>
          <template v-else-if="routine">
            <button v-if="routine.slots.length" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="printGroup(routine)">
              <UIcon name="i-heroicons-printer" class="w-4 h-4" /> {{ $t('Print') }}
            </button>
            <button v-if="canManage && routine.periods.some(p => !p.is_break)" type="button" class="px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500" @click="startEditRoutine">{{ $t('Edit routine') }}</button>
          </template>
        </div>
      </div>
      <TableSkeleton v-if="!routine" :rows="6" :cols="6" />
      <RoutineGrid v-else :days="routine.days" :periods="routine.periods" :slots="editingRoutine ? routineDraft : routine.slots"
        :editable="editingRoutine" :shift="group.shift" @edit="openCell" />
    </div>

    <!-- One routine cell -->
    <Teleport to="body">
      <div v-if="cellEdit" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="cellEdit = null">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-sm" role="dialog" aria-modal="true">
          <div class="px-5 py-4 border-b border-gray-100">
            <h3 class="font-semibold text-gray-900">{{ $t(cap(cellEdit.day)) }} · {{ $t(cellEdit.period.name) }}</h3>
            <p class="text-xs text-gray-500">{{ cellEdit.period.start_time }}–{{ cellEdit.period.end_time }}</p>
          </div>
          <div class="p-5 space-y-3">
            <label class="block text-sm">
              <span class="block text-gray-600 mb-1">{{ $t('Subject') }}</span>
              <select v-model="cellEdit.subject_id" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" @change="cellSubjectChanged">
                <option :value="null">— {{ $t('None') }} —</option>
                <option v-for="s in routine.subjects" :key="s.id" :value="s.id">{{ s.name }}</option>
              </select>
            </label>
            <label class="block text-sm">
              <span class="block text-gray-600 mb-1">{{ $t('Teacher') }}</span>
              <select v-model="cellEdit.faculty_profile_id" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm">
                <option :value="null">— {{ $t('None') }} —</option>
                <option v-for="t in teachers" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </label>
            <label class="block text-sm">
              <span class="block text-gray-600 mb-1">{{ $t('Room (optional)') }}</span>
              <input v-model="cellEdit.room" maxlength="30" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm" :placeholder="$t('e.g. 204')">
            </label>
          </div>
          <div class="flex justify-between gap-2 px-5 py-4 border-t border-gray-100">
            <button type="button" class="text-sm font-medium text-red-600 hover:underline" @click="applyCell(true)">{{ $t('Clear') }}</button>
            <div class="flex gap-2">
              <button type="button" class="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="cellEdit = null">{{ $t('Cancel') }}</button>
              <button type="button" class="px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500" @click="applyCell(false)">{{ $t('Apply') }}</button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Take attendance -->
    <div v-if="group && tab === 'attendance' && canTake" class="bg-white rounded-xl border border-gray-200">
      <div class="flex flex-wrap items-end gap-4 p-5 border-b border-gray-100">
        <label class="text-sm">
          <span class="block text-gray-600 mb-1">{{ $t('Date') }}</span>
          <input v-model="attendanceDate" type="date" :max="todayIso" class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
        </label>
        <label class="text-sm flex-1 min-w-48">
          <span class="block text-gray-600 mb-1">{{ $t('Note (optional)') }}</span>
          <input v-model="attendanceNote" maxlength="255" :placeholder="$t('e.g. Sports day')" class="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
        </label>
        <button type="button" class="text-sm font-medium text-emerald-700 hover:underline pb-2" @click="markAll('present')">{{ $t('Mark all present') }}</button>
      </div>
      <p v-if="sheet?.taken" class="mx-5 mt-4 rounded-lg bg-sky-50 px-4 py-2 text-sm text-sky-800">
        {{ sheet.taken_by ? $t('Already taken by {name}. Saving will update it.', { name: sheet.taken_by }) : $t('Already taken. Saving will update it.') }}
      </p>
      <TableSkeleton v-if="!sheet" :rows="5" :cols="3" />
      <p v-else-if="!sheet.students.length" class="p-12 text-center text-gray-500">{{ $t('No students yet.') }}</p>
      <ul v-else class="divide-y divide-gray-100">
        <li v-for="s in sheet.students" :key="s.student_profile_id" class="flex flex-wrap items-center gap-3 px-5 py-3">
          <span class="w-10 text-sm font-semibold text-gray-500">{{ s.roll_number }}</span>
          <div class="flex-1 min-w-40">
            <p class="text-sm font-medium text-gray-900">{{ s.name }}</p>
            <p class="text-xs text-gray-400">{{ s.student_id }}</p>
          </div>
          <div class="flex gap-1" role="radiogroup" :aria-label="$t('Attendance for {name}', { name: s.name })">
            <button v-for="opt in statusOptions" :key="opt.value" type="button" role="radio" :aria-checked="s.status === opt.value" :aria-label="$t(opt.label)" :title="$t(opt.label)"
              :class="['w-10 h-9 rounded-lg text-sm font-semibold transition-colors', s.status === opt.value ? opt.active : 'bg-gray-50 text-gray-400 hover:bg-gray-100']"
              @click="s.status = opt.value">
              {{ $t(opt.short) }}
            </button>
          </div>
        </li>
      </ul>
      <div v-if="sheet?.students.length" class="flex flex-wrap items-center justify-between gap-3 p-5 border-t border-gray-100">
        <p class="text-sm text-gray-500">
          <span v-for="opt in statusOptions" :key="opt.value" class="mr-3">{{ $t(opt.label) }}: <b class="text-gray-900">{{ counts[opt.value] || 0 }}</b></span>
        </p>
        <button type="button" :disabled="savingAttendance" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="saveAttendance">
          {{ savingAttendance ? $t('Saving…') : $t('Save attendance') }}
        </button>
      </div>
    </div>

    <!-- Monthly fees -->
    <GroupFees v-if="group && tab === 'fees'" :group-id="group.id" />
    <GuardianLogins v-if="group && tab === 'guardians'" :group="group" />

    <!-- Monthly report -->
    <div v-if="group && tab === 'report'" class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div class="flex flex-wrap items-end justify-between gap-4 p-5 border-b border-gray-100">
        <label class="text-sm">
          <span class="block text-gray-600 mb-1">{{ $t('Month') }}</span>
          <input v-model="reportMonth" type="month" class="rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500">
        </label>
        <p v-if="report" class="text-sm text-gray-500">{{ $t(report.days_held === 1 ? '{n} day taken this month' : '{n} days taken this month', { n: report.days_held }) }}</p>
      </div>
      <p v-if="reportDenied" class="p-12 text-center text-gray-500">{{ group.kind === 'batch' ? $t("Only this batch's teachers can see its attendance.") : $t("Only this section's teachers can see its attendance.") }}</p>
      <TableSkeleton v-else-if="!report" :rows="5" :cols="5" />
      <p v-else-if="!report.students.length" class="p-12 text-center text-gray-500">{{ $t('No students yet.') }}</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
              <th class="px-5 py-3 font-medium w-16">{{ $t('Roll') }}</th>
              <th class="px-5 py-3 font-medium">{{ $t('Student') }}</th>
              <th class="px-3 py-3 font-medium text-center">{{ $t('Present') }}</th>
              <th class="px-3 py-3 font-medium text-center">{{ $t('Late') }}</th>
              <th class="px-3 py-3 font-medium text-center">{{ $t('Absent') }}</th>
              <th class="px-3 py-3 font-medium text-center">{{ $t('Leave') }}</th>
              <th class="px-5 py-3 font-medium w-44">{{ $t('Attendance') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="r in report.students" :key="r.student_profile_id">
              <td class="px-5 py-2 text-gray-500">{{ r.roll_number }}</td>
              <td class="px-5 py-2">
                <p class="font-medium text-gray-900">{{ r.name }}</p>
                <p class="text-xs text-gray-400">{{ r.student_id }}</p>
              </td>
              <td class="px-3 py-2 text-center">{{ r.present }}</td>
              <td class="px-3 py-2 text-center">{{ r.late }}</td>
              <td class="px-3 py-2 text-center">{{ r.absent }}</td>
              <td class="px-3 py-2 text-center">{{ r.leave }}</td>
              <td class="px-5 py-2">
                <div v-if="r.percent !== null" class="flex items-center gap-2">
                  <div class="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <div :class="['h-full rounded-full', attendanceTone(r.percent).bar]" :style="{ width: `${r.percent}%` }" />
                  </div>
                  <span :class="['text-xs font-semibold w-10 text-right', attendanceTone(r.percent).text]">{{ r.percent }}%</span>
                </div>
                <span v-else class="text-xs text-gray-400">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Add students -->
    <Teleport to="body">
      <div v-if="addOpen" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="addOpen = false">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg" role="dialog" aria-modal="true">
          <div class="px-6 py-4 border-b border-gray-100">
            <h3 class="text-lg font-semibold text-gray-900">{{ $t('Add students') }}</h3>
            <p class="text-xs text-gray-500 mt-1">{{ $t('They get the next roll numbers; you can change them afterwards.') }}</p>
          </div>
          <div class="p-6 space-y-3">
            <input v-model="studentSearch" type="search" :placeholder="$t('Search by name or ID')" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" @input="searchStudents">
            <ul class="max-h-72 overflow-y-auto divide-y divide-gray-100 rounded-lg border border-gray-100">
              <li v-for="s in candidates" :key="s.id">
                <label class="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer">
                  <input v-model="selected" type="checkbox" :value="s.id" class="rounded text-emerald-600">
                  <span class="flex-1 min-w-0">
                    <span class="block text-sm text-gray-900 truncate">{{ s.name }}</span>
                    <span class="block text-xs text-gray-400">{{ s.student_id }}</span>
                  </span>
                </label>
              </li>
              <li v-if="!candidates.length" class="px-3 py-6 text-center text-sm text-gray-400">{{ studentSearch.length < 2 ? $t('Type at least 2 letters') : $t('No matching students') }}</li>
            </ul>
          </div>
          <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
            <button type="button" class="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="addOpen = false">{{ $t('Cancel') }}</button>
            <button type="button" :disabled="!selected.length || adding" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="addStudents">
              {{ adding ? $t('Adding…') : `${$t('Add')} ${selected.length || ''}` }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <StudentImportModal v-if="group && canManage" v-model:open="importOpen" :group="group" @imported="load" />
    <GroupFormModal v-if="group" v-model:open="editOpen" :kind="group.kind" :group="group" :levels="levels" :teachers="teachers" @saved="load" />
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', permission: 'classes.read' })

const route = useRoute()
const router = useRouter()
const ui = useUiStore()
const api = useApi()
const toast = useToast()
const { can } = usePermission()
const canManage = computed(() => can('classes.manage'))
const { isSchool } = useInstitution()
const { t } = useLang()
const { ask } = useConfirm()
const pdf = usePdf()

// ID cards (PDF): the whole group, or one student when a member is given
const pdfBusy = ref(false)
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const idCardsPath = (m, inline) => {
  const params = new URLSearchParams()
  if (m) params.set('student_profile_id', m.student_profile_id)
  if (inline) params.set('inline', '1')
  return `/student-groups/${group.value.id}/id-cards?${params}`
}
const withPdf = async (fn) => { pdfBusy.value = true; try { await fn() } finally { pdfBusy.value = false } }
const idCardsDownload = m => withPdf(() => pdf.download(idCardsPath(m), `${slug(`id cards ${m ? m.name : group.value.display_name}`)}.pdf`))
const idCardsPrint = () => withPdf(() => pdf.print(idCardsPath(null, true)))

const group = ref(null)
const tab = ref(['students', 'subjects', 'routine', 'attendance', 'report', 'fees', 'guardians'].includes(route.query.tab) ? route.query.tab : 'students')
const tabs = computed(() => [
  { key: 'students', label: 'Students' },
  { key: 'subjects', label: 'Subjects & teachers' },
  ...(isSchool.value ? [{ key: 'routine', label: 'Routine' }] : []),
  ...(canTake.value ? [{ key: 'attendance', label: 'Take attendance' }] : []),
  { key: 'report', label: 'Monthly report' },
  ...(can('fees.read') ? [{ key: 'fees', label: 'Fees' }] : []),
  ...(canManage.value && can('students.edit') ? [{ key: 'guardians', label: 'Guardian logins' }] : []),
])
const teachers = ref([])
const levels = ref([])
const editOpen = ref(false)
const importOpen = ref(false)

const backLink = computed(() => group.value?.kind === 'batch' ? '/batches' : '/classes')
const activeMembers = computed(() => (group.value?.members || []).filter(m => m.status === 'active'))
const optionalSubjects = computed(() => (group.value?.subjects || []).filter(s => s.is_optional))
const teacherName = id => teachers.value.find(x => x.id === id)?.name || '—'

// ── Subjects ────────────────────────────────────────────────
const subjectRows = ref([])
const allSubjects = ref([])
const subjectToAdd = ref('')
const savingSubjects = ref(false)
const addableSubjects = computed(() => allSubjects.value.filter(s => !subjectRows.value.some(r => r.subject_id === s.id)))

watch(subjectToAdd, (id) => {
  if (!id) return
  const s = allSubjects.value.find(x => x.id === id)
  subjectRows.value.push({ subject_id: s.id, name: s.name, is_optional: s.is_optional, faculty_profile_id: null })
  subjectToAdd.value = ''
})

const saveSubjects = async () => {
  savingSubjects.value = true
  try {
    await api.put(`/student-groups/${group.value.id}/subjects`, {
      subjects: subjectRows.value.map(r => ({ subject_id: r.subject_id, faculty_profile_id: r.faculty_profile_id })),
    })
    toast.add({ title: t('Subjects saved'), color: 'success' })
    await load()
  } catch { /* useApi already shows the error */ } finally {
    savingSubjects.value = false
  }
}

// ── Members ─────────────────────────────────────────────────
const updateMember = async (m, changes) => {
  try {
    await api.patch(`/student-groups/${group.value.id}/members/${m.id}`, changes)
    toast.add({ title: t('Saved'), color: 'success' })
  } catch { /* useApi already shows the error */ }
  await load()
}

const removeMember = async (m) => {
  if (!await ask(t('Remove {name} from {group}?', { name: m.name, group: group.value.display_name }), { title: 'Remove student?', confirmLabel: 'Remove', danger: true })) return
  try {
    await api.delete(`/student-groups/${group.value.id}/members/${m.id}`)
    await load()
  } catch { /* useApi already shows the error */ }
}

const addOpen = ref(false)
const studentSearch = ref('')
const candidates = ref([])
const selected = ref([])
const adding = ref(false)
const openAdd = () => { studentSearch.value = ''; candidates.value = []; selected.value = []; addOpen.value = true }

let timer
const searchStudents = () => {
  clearTimeout(timer)
  timer = setTimeout(async () => {
    if (studentSearch.value.trim().length < 2) { candidates.value = []; return }
    try {
      const inGroup = new Set(activeMembers.value.map(m => m.student_profile_id))
      candidates.value = ((await api.get('/students', { search: studentSearch.value.trim(), per_page: 20 })).data || []).filter(s => !inGroup.has(s.id))
    } catch { candidates.value = [] }
  }, 300)
}

const addStudents = async () => {
  adding.value = true
  try {
    const res = await api.post(`/student-groups/${group.value.id}/members`, { student_profile_ids: selected.value })
    toast.add({ title: res.message, color: 'success' })
    addOpen.value = false
    await load()
  } catch { /* useApi already shows the error */ } finally {
    adding.value = false
  }
}

const remove = async () => {
  if (!await ask(t('Delete {name}?', { name: group.value.display_name }), { confirmLabel: 'Delete', danger: true })) return
  try {
    await api.delete(`/student-groups/${group.value.id}`)
    router.push(backLink.value)
  } catch { /* useApi already shows the error */ }
}

// ── Routine ─────────────────────────────────────────────────
const { printGroup } = useRoutinePrint()
const routine = ref(null)
const routineDraft = ref([])
const editingRoutine = ref(false)
const savingRoutine = ref(false)
const cellEdit = ref(null)
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)

const loadRoutine = async () => {
  try { routine.value = (await api.get(`/student-groups/${route.params.id}/routine`)).data } catch { /* useApi already shows the error */ }
}
const startEditRoutine = () => {
  routineDraft.value = routine.value.slots.map(s => ({ ...s }))
  editingRoutine.value = true
}
const openCell = ({ day, period }) => {
  const s = routineDraft.value.find(x => x.day === day && x.class_period_id === period.id)
  cellEdit.value = { day, period, subject_id: s?.subject?.id ?? null, faculty_profile_id: s?.teacher?.id ?? null, room: s?.room || '' }
}
// The subject's usual teacher is filled in when a subject is picked
const cellSubjectChanged = () => {
  const subject = routine.value.subjects.find(x => x.id === cellEdit.value.subject_id)
  if (subject?.teacher) cellEdit.value.faculty_profile_id = subject.teacher.id
}
const applyCell = (clear) => {
  const c = cellEdit.value
  routineDraft.value = routineDraft.value.filter(x => !(x.day === c.day && x.class_period_id === c.period.id))
  if (!clear && (c.subject_id || c.faculty_profile_id || c.room.trim())) {
    const subject = routine.value.subjects.find(x => x.id === c.subject_id)
    const teacher = teachers.value.find(x => x.id === c.faculty_profile_id)
    routineDraft.value.push({
      day: c.day, class_period_id: c.period.id, room: c.room.trim() || null,
      subject: subject ? { id: subject.id, name: subject.name } : null,
      teacher: teacher ? { id: teacher.id, name: teacher.name } : null,
    })
  }
  cellEdit.value = null
}
const saveRoutine = async () => {
  savingRoutine.value = true
  try {
    const res = await api.put(`/student-groups/${group.value.id}/routine`, {
      slots: routineDraft.value.map(s => ({ day: s.day, class_period_id: s.class_period_id, subject_id: s.subject?.id ?? null, faculty_profile_id: s.teacher?.id ?? null, room: s.room })),
    })
    toast.add({ title: res.message, color: 'success' })
    editingRoutine.value = false
    await loadRoutine()
  } catch { /* useApi already shows the clash or error */ } finally {
    savingRoutine.value = false
  }
}
watch(tab, (key) => { if (key === 'routine' && !routine.value) loadRoutine() })

// ── Attendance ──────────────────────────────────────────────
const { attendanceTone } = useAcademicFormat()
const todayIso = new Date().toISOString().slice(0, 10)
const canTake = ref(false)
const sheet = ref(null)
const attendanceDate = ref(todayIso)
const attendanceNote = ref('')
const savingAttendance = ref(false)
const statusOptions = [
  { value: 'present', short: 'P', label: 'Present', active: 'bg-emerald-600 text-white' },
  { value: 'absent', short: 'A', label: 'Absent', active: 'bg-red-500 text-white' },
  { value: 'late', short: 'L', label: 'Late', active: 'bg-amber-500 text-white' },
  { value: 'leave', short: 'Lv', label: 'Leave', active: 'bg-sky-500 text-white' },
]
const counts = computed(() => (sheet.value?.students || []).reduce((acc, s) => ({ ...acc, [s.status]: (acc[s.status] || 0) + 1 }), {}))
const markAll = status => (sheet.value?.students || []).forEach((s) => { s.status = status })

// Also tells us whether this user may take attendance here (403 otherwise)
const loadSheet = async () => {
  sheet.value = null
  try {
    sheet.value = (await api.get(`/student-groups/${route.params.id}/attendance`, { date: attendanceDate.value })).data
    attendanceNote.value = sheet.value.note || ''
    canTake.value = true
  } catch {
    canTake.value = false
    if (tab.value === 'attendance') tab.value = 'report'
  }
}

const saveAttendance = async () => {
  savingAttendance.value = true
  try {
    const res = await api.put(`/student-groups/${group.value.id}/attendance`, {
      date: attendanceDate.value,
      note: attendanceNote.value || null,
      records: sheet.value.students.map(s => ({ student_profile_id: s.student_profile_id, status: s.status })),
    })
    toast.add({ title: res.message, description: `${t('Present')} ${res.summary.present} · ${t('Absent')} ${res.summary.absent} · ${t('Late')} ${res.summary.late} · ${t('Leave')} ${res.summary.leave}`, color: 'success' })
    sheet.value.taken = true
    report.value = null
  } catch { /* useApi already shows the error */ } finally {
    savingAttendance.value = false
  }
}

const reportMonth = ref(todayIso.slice(0, 7))
const report = ref(null)
const reportDenied = ref(false)
const loadReport = async () => {
  report.value = null
  reportDenied.value = false
  try {
    report.value = (await api.get(`/student-groups/${route.params.id}/attendance/report`, { month: reportMonth.value })).data
  } catch (err) {
    reportDenied.value = err?.response?.status === 403
  }
}

watch(attendanceDate, () => { if (canTake.value) loadSheet() })
watch(reportMonth, loadReport)
watch(tab, (key) => { if (key === 'report' && !report.value) loadReport() })

// ── Loading ─────────────────────────────────────────────────
const load = async () => {
  try {
    group.value = (await api.get(`/student-groups/${route.params.id}`)).data
    ui.setPageTitle(group.value.display_name)
    subjectRows.value = group.value.subjects.map(s => ({ subject_id: s.subject_id, name: s.name, is_optional: s.is_optional, faculty_profile_id: s.teacher?.id || null }))
  } catch { /* useApi already shows the error */ }
}

onMounted(async () => {
  await load()
  if (!group.value) return
  await loadSheet()
  if (tab.value === 'report') loadReport()
  if (tab.value === 'routine') loadRoutine()
  const subjectFilter = group.value.kind === 'section' ? { class_level_id: group.value.class_level?.id, stream: group.value.stream || undefined } : {}
  const requests = [api.get('/subjects', subjectFilter).then((r) => { allSubjects.value = r.data })]
  if (canManage.value) {
    requests.push(api.get('/faculty', { per_page: 200 }).then((r) => { teachers.value = r.data }))
    requests.push(api.get('/class-levels').then((r) => { levels.value = r.data }))
  }
  await Promise.allSettled(requests)
})
</script>
