<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">{{ $t('Notices') }}</h2>
        <p class="text-sm text-gray-500 mt-1">{{ $t('Notices from the institution. New ones also show at the top of every page.') }}</p>
      </div>
      <button v-if="canManage" type="button" class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500" @click="openForm()">
        <UIcon name="i-heroicons-plus" class="w-4 h-4" /> {{ $t('New notice') }}
      </button>
    </div>

    <div v-if="canManage" class="flex gap-1 border-b border-gray-200">
      <button
v-for="m in modes" :key="m.key" type="button"
        :class="['px-4 py-2.5 text-sm font-medium border-b-2 -mb-px', mode === m.key ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-gray-500 hover:text-gray-800']"
        @click="mode = m.key; load()">
        {{ m.label }}
      </button>
    </div>

    <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <TableSkeleton v-if="!notices" :rows="5" :cols="3" />
      <p v-else-if="!notices.length" class="p-12 text-center text-gray-500">{{ $t('No notices yet.') }}</p>
      <ul v-else class="divide-y divide-gray-100">
        <li v-for="n in notices" :key="n.id" class="flex flex-wrap items-center gap-3 px-5 py-3">
          <button type="button" class="flex-1 min-w-0 text-left" @click="open(n)">
            <p class="font-medium text-gray-900 truncate">
              <span v-if="mode === 'mine' && !n.read" class="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1.5 align-middle" :title="$t('New')" />
              {{ n.title }}
            </p>
            <p class="text-xs text-gray-500 mt-0.5">
              {{ when(n.valid_from) }}<template v-if="n.author"> · {{ n.author }}</template>
              <template v-if="n.files_count"> · <UIcon name="i-heroicons-paper-clip" class="w-3 h-3 align-middle" /> {{ n.files_count }}</template>
              · {{ audienceText(n) }}
            </p>
          </button>
          <span v-if="mode === 'manage'" :class="['rounded-full px-2 py-0.5 text-xs font-medium', statusTone[n.status]]">{{ $t(statusLabel[n.status]) }}</span>
          <span v-if="mode === 'manage'" class="text-xs text-gray-500 w-20 text-right">{{ $t('{n} read', { n: n.seen_count }) }}</span>
          <div v-if="mode === 'manage'" class="flex gap-3 text-xs">
            <button type="button" class="text-gray-600 hover:underline" @click="openForm(n)">{{ $t('Edit') }}</button>
            <button type="button" class="text-gray-600 hover:underline" @click="toggle(n)">{{ n.is_active ? $t('Switch off') : $t('Switch on') }}</button>
            <button type="button" class="text-red-600 hover:underline" @click="remove(n)">{{ $t('Delete') }}</button>
          </div>
        </li>
      </ul>
    </div>

    <NoticeDetail :notice="opened" @close="opened = null; if (mode === 'mine') load()" />

    <!-- New / edit -->
    <Teleport to="body">
      <div v-if="formOpen" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="formOpen = false">
        <form class="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto" role="dialog" aria-modal="true" @submit.prevent="save">
          <div class="px-6 py-4 border-b border-gray-100">
            <h3 class="text-lg font-semibold text-gray-900">{{ editing ? $t('Edit notice') : $t('New notice') }}</h3>
          </div>
          <div class="p-6 space-y-4">
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Title') }} *</span>
              <input v-model="form.title" required maxlength="160" :class="field">
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Details') }}</span>
              <textarea v-model="form.body" rows="6" maxlength="20000" :class="field" />
            </label>

            <fieldset class="space-y-2">
              <legend class="text-xs font-medium text-gray-600 mb-1">{{ $t('Who sees it') }}</legend>
              <label class="flex items-center gap-2 text-sm"><input v-model="form.audience" type="radio" value="all"> {{ $t('Everyone') }}</label>
              <label class="flex items-center gap-2 text-sm"><input v-model="form.audience" type="radio" value="some"> {{ $t('Some roles or classes') }}</label>
              <div v-if="form.audience === 'some' && audience" class="grid sm:grid-cols-2 gap-4 rounded-lg bg-gray-50 p-3">
                <div>
                  <p class="text-xs font-medium text-gray-500 mb-1.5">{{ $t('Roles') }}</p>
                  <label v-for="r in audience.roles" :key="r.id" class="flex items-center gap-2 text-sm py-0.5">
                    <input v-model="form.roles" type="checkbox" :value="r.id" class="rounded text-emerald-600"> <span class="capitalize">{{ $t(r.name.replace('-', ' ')) }}</span>
                  </label>
                </div>
                <div v-if="audience.groups.length">
                  <p class="text-xs font-medium text-gray-500 mb-1.5">{{ isCoaching ? $t('Batches (students and guardians)') : $t('Sections (students and guardians)') }}</p>
                  <div class="max-h-48 overflow-y-auto">
                    <label v-for="g in audience.groups" :key="g.id" class="flex items-center gap-2 text-sm py-0.5">
                      <input v-model="form.groups" type="checkbox" :value="g.id" class="rounded text-emerald-600"> {{ $t(g.name) }}
                    </label>
                  </div>
                </div>
              </div>
            </fieldset>

            <div class="grid sm:grid-cols-2 gap-4">
              <label class="block text-sm">
                <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Show from') }}</span>
                <input v-model="form.valid_from" type="datetime-local" :class="field">
              </label>
              <label class="block text-sm">
                <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Show until (optional)') }}</span>
                <input v-model="form.valid_until" type="datetime-local" :class="field">
              </label>
            </div>
            <label class="flex items-start gap-2 text-sm">
              <input v-model="form.popup" type="checkbox" class="mt-0.5 rounded text-emerald-600">
              <span>{{ $t('Pop up') }} <span class="block text-xs text-gray-400">{{ $t('Opens by itself when people open the app, until they read it.') }}</span></span>
            </label>

            <!-- Attachments (once saved) -->
            <div v-if="editing" class="space-y-2">
              <p class="text-xs font-medium text-gray-600">{{ $t('Files (PDF or picture, 4 MB each, up to 5)') }}</p>
              <ul class="space-y-1">
                <li v-for="f in editing.files || []" :key="f.id" class="flex items-center justify-between text-sm">
                  <span class="truncate">{{ f.file_name }}</span>
                  <button type="button" class="text-xs text-red-600 hover:underline" @click="removeFile(f)">{{ $t('Remove') }}</button>
                </li>
              </ul>
              <label v-if="(editing.files || []).length < 5" :class="['inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50', uploading && 'opacity-50 pointer-events-none']">
                <UIcon name="i-heroicons-paper-clip" class="w-4 h-4" /> {{ uploading ? $t('Uploading…') : $t('Attach a file') }}
                <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" class="sr-only" @change="uploadFile">
              </label>
            </div>
            <p v-else class="text-xs text-gray-400">{{ $t('You can attach files after saving.') }}</p>
          </div>
          <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
            <button type="button" class="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="formOpen = false">{{ $t('Close') }}</button>
            <button type="submit" :disabled="saving" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50">{{ saving ? $t('Saving…') : (editing ? $t('Save') : $t('Post notice')) }}</button>
          </div>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', permission: 'notifications.read' })
useUiStore().setPageTitle('Notices')

const api = useApi()
const toast = useToast()
const auth = useAuthStore()
const { t, isBn } = useLang()
const { ask } = useConfirm()
const { isCoaching } = useInstitution()
const field = 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-gray-900'

const canManage = computed(() => auth.hasPermission('notices.manage'))
const modes = computed(() => [{ key: 'mine', label: t('For me') }, { key: 'manage', label: t('All notices') }])
const mode = ref('mine')
const notices = ref(null)
const opened = ref(null)
const audience = ref(null)

const statusLabel = { active: 'Showing', scheduled: 'Scheduled', expired: 'Ended', off: 'Off' }
const statusTone = { active: 'bg-emerald-50 text-emerald-700', scheduled: 'bg-sky-50 text-sky-700', expired: 'bg-gray-100 text-gray-600', off: 'bg-red-50 text-red-700' }

const when = iso => new Date(iso).toLocaleDateString(isBn.value ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const audienceText = (n) => {
  if (n.audience === 'all') return t('Everyone')
  const roles = n.targets.filter(x => x.type === 'role').length
  const groups = n.targets.filter(x => x.type === 'group').length
  return [roles && t('{n} roles', { n: roles }), groups && (isCoaching.value ? t('{n} batches', { n: groups }) : t('{n} sections', { n: groups }))].filter(Boolean).join(', ')
}

const load = async () => {
  notices.value = null
  notices.value = (await api.get('/notices', mode.value === 'manage' ? { manage: 1, per_page: 50 } : { per_page: 50 })).data
}

const open = async (n) => {
  opened.value = { ...n }
  opened.value = (await api.get(`/notices/${n.id}`)).data
}

// ── Post / edit ─────────────────────────────────────────────
const formOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const uploading = ref(false)
const localInput = iso => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
const blank = () => ({ title: '', body: '', audience: 'all', roles: [], groups: [], valid_from: localInput(new Date().toISOString()), valid_until: '', popup: false })
const form = reactive(blank())

const openForm = async (n = null) => {
  if (!audience.value) audience.value = (await api.get('/notices/audience')).data
  editing.value = null
  Object.assign(form, blank())
  if (n) {
    const full = (await api.get(`/notices/${n.id}`)).data
    editing.value = full
    Object.assign(form, {
      title: full.title, body: full.body || '', audience: full.audience, popup: full.popup,
      roles: full.targets.filter(x => x.type === 'role').map(x => x.id),
      groups: full.targets.filter(x => x.type === 'group').map(x => x.id),
      valid_from: localInput(full.valid_from), valid_until: localInput(full.valid_until),
    })
  }
  formOpen.value = true
}

const save = async () => {
  saving.value = true
  try {
    const body = {
      title: form.title, body: form.body, audience: form.audience, popup: form.popup,
      valid_from: form.valid_from ? new Date(form.valid_from).toISOString() : null,
      valid_until: form.valid_until ? new Date(form.valid_until).toISOString() : null,
      targets: { role: form.roles, group: form.groups },
    }
    const res = editing.value ? await api.put(`/notices/${editing.value.id}`, body) : await api.post('/notices', body)
    toast.add({ title: res.message, color: 'success' })
    // Stay open after posting, so files can be attached
    editing.value = res.data
    mode.value = 'manage'
    load()
  } finally {
    saving.value = false
  }
}

const uploadFile = async (event) => {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (file.size > 4 * 1024 * 1024) {
    toast.add({ title: t('The file is too large (4 MB at most).'), color: 'error' })
    return
  }
  uploading.value = true
  try {
    const data = new FormData()
    data.append('file', file)
    editing.value = (await api.upload(`/notices/${editing.value.id}/files`, data)).data
    load()
  } finally {
    uploading.value = false
  }
}

const removeFile = async (f) => {
  await api.delete(`/notices/${editing.value.id}/files/${f.id}`)
  editing.value = { ...editing.value, files: editing.value.files.filter(x => x.id !== f.id) }
  load()
}

const toggle = async (n) => {
  const res = await api.post(`/notices/${n.id}/active`)
  toast.add({ title: res.message, color: 'success' })
  load()
}

const remove = async (n) => {
  if (!await ask(t('Delete the notice "{title}"?', { title: n.title }), { title: 'Delete notice?', confirmLabel: 'Delete', danger: true })) return
  await api.delete(`/notices/${n.id}`)
  load()
}

onMounted(load)
</script>
