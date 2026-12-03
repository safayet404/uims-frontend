<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="close">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col" role="dialog" aria-modal="true" aria-labelledby="import-title">
        <div class="px-6 py-4 border-b border-gray-100">
          <h3 id="import-title" class="text-lg font-semibold text-gray-900">{{ $t('Import students from Excel') }}</h3>
          <p class="text-xs text-gray-500 mt-1">{{ $t('Into {group}', { group: group.display_name }) }} · {{ group.academic_year }}</p>
        </div>

        <!-- 1. Choose a file -->
        <div v-if="step === 'choose'" class="p-6 space-y-5 overflow-y-auto">
          <ol class="space-y-4 text-sm text-gray-700">
            <li class="flex gap-3">
              <span class="flex items-center justify-center w-6 h-6 shrink-0 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">1</span>
              <div>
                <p class="font-medium text-gray-900">{{ $t('Download the template') }}</p>
                <p class="text-gray-500">{{ $t('One student per row. Only Name is required; the second sheet explains every column.') }}</p>
                <button type="button" :disabled="downloading" class="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-50 disabled:opacity-50" @click="downloadTemplate">
                  <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" /> {{ downloading ? $t('Preparing…') : $t('Template (.xlsx)') }}
                </button>
              </div>
            </li>
            <li class="flex gap-3">
              <span class="flex items-center justify-center w-6 h-6 shrink-0 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold">2</span>
              <div>
                <p class="font-medium text-gray-900">{{ $t('Fill it in and choose the file') }}</p>
                <p class="text-gray-500">{{ $t('Excel (.xlsx, .xls) or CSV, up to 1000 students. Nothing is saved until you confirm.') }}</p>
                <label class="mt-2 flex items-center gap-3 rounded-lg border-2 border-dashed border-gray-200 px-4 py-4 cursor-pointer hover:border-emerald-300">
                  <UIcon name="i-heroicons-document-arrow-up" class="w-6 h-6 text-gray-400" />
                  <span class="text-sm">{{ file ? file.name : $t('Choose a file…') }}</span>
                  <input type="file" accept=".xlsx,.xls,.csv" class="sr-only" @change="file = $event.target.files[0] || null">
                </label>
              </div>
            </li>
          </ol>
        </div>

        <!-- 2. Preview -->
        <template v-else-if="step === 'preview'">
          <div class="px-6 pt-4 space-y-3">
            <div class="flex flex-wrap gap-2 text-sm">
              <span class="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">{{ $t('{n} rows', { n: preview.summary.total }) }}</span>
              <span class="px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">{{ $t('{n} new accounts', { n: preview.summary.new }) }}</span>
              <span v-if="preview.summary.existing" class="px-2.5 py-1 rounded-full text-xs font-medium bg-sky-50 text-sky-700">{{ $t('{n} existing students', { n: preview.summary.existing }) }}</span>
              <span v-if="preview.summary.invalid" class="px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700">{{ $t('{n} with problems', { n: preview.summary.invalid }) }}</span>
              <label v-if="preview.summary.invalid" class="ml-auto flex items-center gap-2 text-gray-600">
                <input v-model="onlyProblems" type="checkbox" class="rounded text-emerald-600"> {{ $t('Show only rows with problems') }}
              </label>
            </div>
            <p v-if="preview.capacity_error" class="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{{ preview.capacity_error }}</p>
            <p v-else-if="preview.summary.invalid" class="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">
              {{ $t('Fix the rows marked in red in your file and choose it again. Nothing is imported while any row has a problem.') }}
            </p>
            <p v-else class="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
              {{ $t('Everything looks good. Rolls shown are the ones they will get; new students get a student ID (their login) when imported.') }}
            </p>
          </div>
          <div class="flex-1 overflow-auto px-6 py-3">
            <table class="w-full text-sm">
              <thead class="sticky top-0 bg-white">
                <tr class="text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                  <th class="py-2 pr-3 font-medium">{{ $t('Row') }}</th>
                  <th class="py-2 pr-3 font-medium">{{ $t('Roll') }}</th>
                  <th class="py-2 pr-3 font-medium">{{ $t('Student') }}</th>
                  <th class="py-2 pr-3 font-medium">{{ $t('Guardian') }}</th>
                  <th v-if="hasOptional" class="py-2 pr-3 font-medium">{{ $t('4th subject') }}</th>
                  <th class="py-2 font-medium">{{ $t('Status') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-50">
                <tr v-for="r in visibleRows" :key="r.row" :class="r.errors.length ? 'bg-red-50/50' : ''">
                  <td class="py-2 pr-3 text-gray-400">{{ r.row }}</td>
                  <td class="py-2 pr-3 font-semibold text-gray-700">{{ r.data.roll }}</td>
                  <td class="py-2 pr-3">
                    <p class="font-medium text-gray-900">{{ r.existing ? r.existing.name : (r.data.name || '—') }}</p>
                    <p class="text-xs text-gray-400">{{ r.existing ? r.existing.student_id : (r.data.student_id || $t('ID made on import')) }}</p>
                  </td>
                  <td class="py-2 pr-3 text-gray-600">
                    <template v-if="!r.existing">
                      <p>{{ r.data.guardian_name || r.data.father_name || r.data.mother_name || '—' }}</p>
                      <p class="text-xs text-gray-400">{{ r.data.guardian_phone || r.data.father_phone || r.data.mother_phone }}</p>
                    </template>
                  </td>
                  <td v-if="hasOptional" class="py-2 pr-3 text-gray-600">{{ r.data.optional_subject || '—' }}</td>
                  <td class="py-2">
                    <ul v-if="r.errors.length" class="space-y-0.5 text-xs text-red-700">
                      <li v-for="e in r.errors" :key="e">{{ e }}</li>
                    </ul>
                    <span v-else-if="r.existing" class="text-xs text-sky-700">{{ $t('Existing — will be added here') }}</span>
                    <span v-else class="text-xs text-emerald-700">{{ $t('New account') }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <!-- 3. Importing -->
        <div v-else-if="step === 'importing'" class="p-10 text-center space-y-4">
          <p class="text-sm text-gray-700">{{ $t('Importing {n} of {total} students…', { n: done.length, total: preview.rows.length }) }}</p>
          <div class="h-2 rounded-full bg-gray-100 overflow-hidden max-w-md mx-auto">
            <div class="h-full bg-emerald-500 transition-all" :style="{ width: `${Math.round(done.length / preview.rows.length * 100)}%` }" />
          </div>
          <p class="text-xs text-gray-400">{{ $t('Keep this window open.') }}</p>
        </div>

        <!-- 4. Result -->
        <template v-else-if="step === 'done'">
          <div class="px-6 pt-4 space-y-3">
            <p v-if="failure" class="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {{ $t('Stopped after {n} of {total} students:', { n: done.length, total: preview.rows.length }) }} {{ failure.message }}
              <span v-for="r in failure.rows" :key="r.row" class="block">{{ $t('Row {n}', { n: r.row }) }}: {{ r.errors.join(' ') }}</span>
            </p>
            <p v-if="done.length" class="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <b>{{ $t('{n} students added', { n: done.length }) }}{{ newCount ? `, ${$t('{n} new accounts', { n: newCount })}` : '' }}.</b>
              <template v-if="newCount">
                {{ $t('Download or print the login sheet now — the temporary passwords are shown only once. Students sign in with their student ID and must choose their own password the first time.') }}
              </template>
            </p>
            <div v-if="newCount" class="flex flex-wrap gap-2">
              <button type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500" @click="downloadLogins">
                <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" /> {{ $t('Login sheet (CSV)') }}
              </button>
              <button type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="printSlips">
                <UIcon name="i-heroicons-printer" class="w-4 h-4" /> {{ $t('Print login slips') }}
              </button>
            </div>
          </div>
          <div v-if="done.length" class="flex-1 overflow-auto px-6 py-3">
            <table class="w-full text-sm">
              <thead class="sticky top-0 bg-white">
                <tr class="text-left text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                  <th class="py-2 pr-3 font-medium">{{ $t('Roll') }}</th>
                  <th class="py-2 pr-3 font-medium">{{ $t('Name') }}</th>
                  <th class="py-2 pr-3 font-medium">{{ $t('Login (student ID)') }}</th>
                  <th class="py-2 font-medium">{{ $t('Temporary password') }}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-50">
                <tr v-for="s in done" :key="s.login">
                  <td class="py-2 pr-3 font-semibold text-gray-700">{{ s.roll }}</td>
                  <td class="py-2 pr-3 text-gray-900">{{ s.name }}</td>
                  <td class="py-2 pr-3 font-mono">{{ s.login }}</td>
                  <td class="py-2 font-mono">{{ s.temporary_password || $t('Existing account') }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>

        <div class="flex justify-between gap-2 px-6 py-4 border-t border-gray-100">
          <button v-if="step === 'preview'" type="button" class="px-4 py-2 text-sm font-medium text-gray-700 hover:underline" @click="reset">{{ $t('Choose another file') }}</button>
          <span v-else />
          <div class="flex gap-2">
            <button v-if="step !== 'importing'" type="button" class="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="close">
              {{ step === 'done' ? $t('Done') : $t('Cancel') }}
            </button>
            <button v-if="step === 'choose'" type="button" :disabled="!file || checking" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="check">
              {{ checking ? $t('Checking…') : $t('Check file') }}
            </button>
            <button v-if="step === 'preview'" type="button" :disabled="!canImport" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50" @click="runImport">
              {{ $t('Import {n} students', { n: preview.summary.total }) }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
// Excel / CSV import into one section or batch: template → check → import in parts → login sheet
const props = defineProps({
  group: { type: Object, required: true },
})
const open = defineModel('open', { type: Boolean, default: false })
const emit = defineEmits(['imported'])

const api = useApi()
const toast = useToast()
const config = useRuntimeConfig()
const { t, locale } = useLang()
const { ask } = useConfirm()
const { code } = useInstitution()

const step = ref('choose')
const file = ref(null)
const checking = ref(false)
const downloading = ref(false)
const preview = ref(null)
const onlyProblems = ref(false)
const done = ref([])
const failure = ref(null)

const hasOptional = computed(() => (preview.value?.rows || []).some(r => r.data.optional_subject))
const visibleRows = computed(() => (preview.value?.rows || []).filter(r => !onlyProblems.value || r.errors.length))
const canImport = computed(() => preview.value && !preview.value.summary.invalid && !preview.value.capacity_error)
const newCount = computed(() => done.value.filter(s => s.temporary_password).length)

const reset = () => {
  step.value = 'choose'
  file.value = null
  preview.value = null
  onlyProblems.value = false
  done.value = []
  failure.value = null
}
watch(open, (v) => { if (v) reset() })

const close = async () => {
  if (step.value === 'importing') return
  if (step.value === 'done' && newCount.value && !await ask(t('Close? The temporary passwords will not be shown again.'), { title: 'Close the import?', confirmLabel: 'Close', danger: true })) return
  open.value = false
}

const downloadTemplate = async () => {
  downloading.value = true
  try {
    const res = await fetch(`${config.public.apiBase}/student-groups/${props.group.id}/import/template`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('unicore_token')}`, 'Accept-Language': locale.value },
    })
    if (!res.ok) throw new Error()
    saveBlob(await res.blob(), `students-${slug(props.group.display_name)}.xlsx`)
  } catch {
    toast.add({ title: t('Could not download the template'), color: 'error' })
  } finally {
    downloading.value = false
  }
}

const check = async () => {
  checking.value = true
  try {
    const body = new FormData()
    body.append('file', file.value)
    preview.value = (await api.upload(`/student-groups/${props.group.id}/import/preview`, body)).data
    onlyProblems.value = preview.value.summary.invalid > 0
    step.value = 'preview'
  } catch { /* useApi already shows the error */ } finally {
    checking.value = false
  }
}

const runImport = async () => {
  step.value = 'importing'
  const rows = preview.value.rows.map(r => ({ row: r.row, data: r.data }))
  const size = preview.value.chunk_size || 50
  // Small parts keep each request short; each part is all-or-nothing
  for (let i = 0; i < rows.length; i += Math.min(size, 50)) {
    try {
      const res = await api.post(`/student-groups/${props.group.id}/import`, { rows: rows.slice(i, i + Math.min(size, 50)) })
      done.value.push(...res.students)
    } catch (err) {
      failure.value = { message: err?.data?.message || t('The import stopped.'), rows: err?.data?.rows || [] }
      break
    }
  }
  step.value = 'done'
  if (done.value.length) emit('imported')
}

const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`
const downloadLogins = () => {
  const lines = [[t('Roll'), t('Name'), t('Login (student ID)'), t('Temporary password')], ...done.value.map(s => [s.roll, s.name, s.login, s.temporary_password || t('Existing account')])]
  // BOM so Excel reads Bangla names correctly
  saveBlob(new Blob(['﻿' + lines.map(l => l.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `logins-${slug(props.group.display_name)}.csv`)
}

const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const printSlips = () => {
  // The link names the institution, so the code is filled in
  const signIn = escapeHtml(`${window.location.origin}/login${code.value ? `?institution=${code.value}` : ''}`)
  const slips = done.value.filter(s => s.temporary_password).map(s => `
    <div class="slip">
      <p class="group">${escapeHtml(props.group.display_name)} · ${escapeHtml(t('roll {n}', { n: s.roll }))}</p>
      <p class="name">${escapeHtml(s.name)}</p>
      <p>${escapeHtml(t('Sign in at'))} <b>${signIn}</b></p>
      <p>${escapeHtml(t('Login'))}: <b class="mono">${escapeHtml(s.login)}</b></p>
      <p>${escapeHtml(t('Temporary password'))}: <b class="mono">${escapeHtml(s.temporary_password)}</b></p>
      <p class="note">${escapeHtml(t('You will choose your own password the first time you sign in.'))}</p>
    </div>`).join('')
  const win = window.open('', '_blank')
  if (!win) { toast.add({ title: t('Allow pop-ups to print'), color: 'warning' }); return }
  win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(t('Login slips'))}</title><style>
    body{font-family:system-ui,'Hind Siliguri','Noto Sans Bengali',sans-serif;margin:12mm;color:#111}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
    .slip{border:1px dashed #999;border-radius:6px;padding:4mm 5mm;break-inside:avoid;font-size:12px}
    .slip p{margin:1.5mm 0}.group{color:#555;font-size:11px}.name{font-size:15px;font-weight:600}
    .mono{font-family:ui-monospace,monospace;font-size:13px}.note{color:#666;font-size:10px}
  </style></head><body><div class="grid">${slips}</div></body></html>`)
  win.document.close()
  win.focus()
  win.print()
}

const slug = s => String(s || 'group').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
</script>

