<template>
  <div v-if="settings" class="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-start gap-4">
    <div class="flex-1 min-w-64 space-y-1">
      <p class="text-sm font-semibold text-gray-900 flex items-center gap-2">
        <UIcon name="i-heroicons-globe-alt" class="w-4 h-4 text-emerald-600" />
        {{ $t('Online admission form') }}
        <span :class="['rounded-full px-2 py-0.5 text-xs font-medium', settings.open ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600']">
          {{ settings.open ? $t('Open') : $t('Closed') }}
        </span>
      </p>
      <p class="text-xs text-gray-500">{{ $t('Parents apply from this link; applications arrive here marked "Online".') }}</p>
      <div class="flex items-center gap-2">
        <code class="text-xs bg-gray-50 rounded px-2 py-1 truncate">{{ link }}</code>
        <button type="button" class="text-xs font-medium text-emerald-700 hover:underline" @click="copy">{{ $t('Copy') }}</button>
        <a :href="link" target="_blank" rel="noopener" class="text-xs font-medium text-emerald-700 hover:underline">{{ $t('Open') }}</a>
      </div>
    </div>
    <div v-if="canEdit" class="w-full sm:w-96 space-y-2">
      <textarea
v-model="note" rows="2" maxlength="2000" :placeholder="$t('Note on the form (dates, fees, documents to bring)…')"
        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500" />
      <div class="flex justify-end gap-2">
        <button type="button" :disabled="saving" class="px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50" @click="save(settings.open)">{{ $t('Save note') }}</button>
        <button
type="button" :disabled="saving"
          :class="['px-3 py-1.5 text-sm font-medium text-white rounded-lg disabled:opacity-50', settings.open ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500']"
          @click="save(!settings.open)">
          {{ settings.open ? $t('Close the form') : $t('Open the form') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
// The institution's public admission form: open/closed, its note and its link
const api = useApi()
const toast = useToast()
const auth = useAuthStore()
const { t } = useLang()

const settings = ref(null)
const note = ref('')
const saving = ref(false)
const canEdit = computed(() => auth.hasPermission('admissions.edit'))
const link = computed(() => `${window.location.origin}/apply?institution=${settings.value?.code || ''}`)

const load = async () => {
  settings.value = (await api.get('/admissions/online-form')).data
  note.value = settings.value.note || ''
}

const save = async (open) => {
  saving.value = true
  try {
    const res = await api.put('/admissions/online-form', { open, note: note.value })
    toast.add({ title: res.message, color: 'success' })
    await load()
  } finally {
    saving.value = false
  }
}

const copy = async () => {
  try {
    await navigator.clipboard.writeText(link.value)
    toast.add({ title: t('Copied'), color: 'success' })
  } catch {
    toast.add({ title: t('Could not copy — select the text instead'), color: 'warning' })
  }
}

onMounted(load)
</script>
