<template>
  <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
    <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-gray-100">
      <p class="text-sm text-gray-600">
        {{ $t('Guardians sign in with their mobile number and see their children\'s results, attendance and fees. Brothers and sisters with the same number share one login.') }}
      </p>
      <button
        v-if="rows" type="button" :disabled="!missing || creating"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50"
        @click="createMissing">
        <UIcon name="i-heroicons-key" class="w-4 h-4" />
        {{ creating ? $t('Creating…') : $t('Create missing logins ({n})', { n: missing }) }}
      </button>
    </div>

    <!-- Temporary passwords: shown once -->
    <div v-if="credentials.length" class="m-5 rounded-xl bg-amber-50 ring-1 ring-amber-200 p-4 space-y-3">
      <p class="text-sm text-amber-900">
        {{ $t('Print the login slips or save the sheet now — the temporary passwords are shown only once. Guardians choose their own password the first time they sign in.') }}
      </p>
      <ul class="text-sm divide-y divide-amber-100">
        <li v-for="c in credentials" :key="c.login" class="flex flex-wrap gap-x-4 py-1.5">
          <span class="font-medium text-gray-900">{{ c.name }}</span>
          <span class="text-gray-600">{{ c.children.join(', ') }}</span>
          <span class="font-mono">{{ c.login }}</span>
          <span class="font-mono font-semibold">{{ c.temporary_password }}</span>
        </li>
      </ul>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50" @click="printSlips">
          <UIcon name="i-heroicons-printer" class="w-4 h-4" /> {{ $t('Print login slips') }}
        </button>
        <button type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50" @click="downloadSheet">
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" /> {{ $t('Download sheet (CSV)') }}
        </button>
        <button type="button" class="px-3 py-1.5 text-sm text-gray-600 hover:underline" @click="credentials = []">{{ $t('Done') }}</button>
      </div>
    </div>

    <TableSkeleton v-if="!rows" :rows="5" :cols="5" />
    <p v-else-if="!rows.length" class="p-12 text-center text-gray-500">{{ $t('No students yet.') }}</p>
    <div v-else class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
            <th class="px-5 py-3 font-medium w-16">{{ $t('Roll') }}</th>
            <th class="px-5 py-3 font-medium">{{ $t('Student') }}</th>
            <th class="px-5 py-3 font-medium">{{ $t('Guardian') }}</th>
            <th class="px-5 py-3 font-medium">{{ $t('Mobile') }}</th>
            <th class="px-5 py-3 font-medium">{{ $t('Login') }}</th>
            <th class="px-5 py-3" />
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          <tr v-for="r in rows" :key="r.student_profile_id">
            <td class="px-5 py-3 text-gray-500 tabular-nums">{{ r.roll_number }}</td>
            <td class="px-5 py-3 font-medium text-gray-900">{{ r.student_name }}</td>
            <td class="px-5 py-3 text-gray-600">{{ r.account?.name || r.guardian_name || '—' }}</td>
            <td class="px-5 py-3 font-mono text-xs">
              <span v-if="!r.guardian_phone" class="font-sans text-gray-400">{{ $t('Not given') }}</span>
              <span v-else-if="!r.phone_ok" class="text-red-600" :title="$t('Not a mobile number — correct it on the student\'s page')">{{ r.guardian_phone }} ⚠</span>
              <span v-else>{{ r.account?.phone || r.guardian_phone }}</span>
            </td>
            <td class="px-5 py-3">
              <span v-if="!r.account" class="text-xs text-gray-400">{{ $t('No login yet') }}</span>
              <span v-else-if="r.account.last_login_at" class="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">{{ $t('Signed in') }}</span>
              <span v-else class="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">{{ $t('Not signed in yet') }}</span>
            </td>
            <td class="px-5 py-3 text-right">
              <button v-if="r.account" type="button" class="text-xs text-gray-600 hover:underline" @click="newPassword(r)">{{ $t('New password') }}</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
// Guardian logins of one section or batch (GuardianAccountController)
const props = defineProps({
  group: { type: Object, required: true },
})
const api = useApi()
const toast = useToast()
const { t } = useLang()
const { ask } = useConfirm()
const { code } = useInstitution()

const rows = ref(null)
const creating = ref(false)
const credentials = ref([])

const missing = computed(() => (rows.value || []).filter(r => !r.account && r.phone_ok).length)

const load = async () => {
  rows.value = (await api.get(`/student-groups/${props.group.id}/guardians`)).data
}

const createMissing = async () => {
  creating.value = true
  try {
    const res = await api.post(`/student-groups/${props.group.id}/guardians`)
    rows.value = res.data
    credentials.value = res.credentials
    toast.add({ title: res.message, color: 'success' })
  } finally {
    creating.value = false
  }
}

const newPassword = async (r) => {
  if (!await ask(t('Give {name} a new temporary password? Their current password stops working.', { name: r.account.name }), { title: 'Reset password?', confirmLabel: 'Reset password', danger: true })) return
  const res = await api.post(`/student-groups/${props.group.id}/guardians/${r.account.id}/password`)
  credentials.value = [res.credentials]
  load()
}

// ── Login slips and sheet ───────────────────────────────────
const signInLink = () => `${window.location.origin}/login${code.value ? `?institution=${code.value}` : ''}`
const escapeHtml = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const printSlips = () => {
  const link = escapeHtml(signInLink())
  const slips = credentials.value.map(c => `
    <div class="slip">
      <p class="group">${escapeHtml(t('Guardian of {names}', { names: c.children.join(', ') }))}</p>
      <p class="name">${escapeHtml(c.name)}</p>
      <p>${escapeHtml(t('Sign in at'))} <b>${link}</b></p>
      <p>${escapeHtml(t('Login (mobile number)'))}: <b class="mono">${escapeHtml(c.login)}</b></p>
      <p>${escapeHtml(t('Temporary password'))}: <b class="mono">${escapeHtml(c.temporary_password)}</b></p>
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

const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`
const downloadSheet = () => {
  const lines = [[t('Guardian'), t('Children'), t('Login (mobile number)'), t('Temporary password')],
    ...credentials.value.map(c => [c.name, c.children.join(', '), c.login, c.temporary_password])]
  // BOM so Excel reads Bangla names correctly
  const blob = new Blob(['﻿' + lines.map(l => l.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `guardian-logins-${String(props.group.display_name || 'group').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

onMounted(load)
</script>
