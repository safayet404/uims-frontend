<template>
  <div class="flex items-center gap-4">
    <div :class="['shrink-0 flex items-center justify-center overflow-hidden bg-gray-50 ring-1 ring-gray-200', round ? 'w-20 h-20 rounded-full' : 'w-32 h-20 rounded-lg']">
      <img v-if="url" :src="url" :alt="label" :class="round ? 'w-full h-full object-cover' : 'max-w-full max-h-full object-contain'">
      <UIcon v-else :name="round ? 'i-heroicons-user' : 'i-heroicons-photo'" class="w-8 h-8 text-gray-300" />
    </div>
    <div class="space-y-1.5">
      <p class="text-sm font-medium text-gray-700">{{ label }}</p>
      <div class="flex flex-wrap gap-2">
        <label :class="['inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50', busy && 'opacity-50 pointer-events-none']">
          <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" />
          {{ busy ? $t('Uploading…') : (url ? $t('Change') : $t('Upload')) }}
          <input type="file" accept="image/png,image/jpeg,image/webp" class="sr-only" @change="upload">
        </label>
        <button v-if="url && removeEndpoint" type="button" :disabled="busy" class="px-3 py-1.5 text-sm text-red-600 hover:underline disabled:opacity-50" @click="remove">
          {{ $t('Remove') }}
        </button>
      </div>
      <p v-if="hint" class="text-xs text-gray-400">{{ hint }}</p>
    </div>
  </div>
</template>

<script setup>
// A logo or photo: uploads to the API (kept in the database there), shows the result
const props = defineProps({
  url: { type: String, default: null },
  label: { type: String, required: true },
  endpoint: { type: String, required: true },
  field: { type: String, default: 'logo' },
  removeEndpoint: { type: String, default: null },
  hint: { type: String, default: '' },
  round: { type: Boolean, default: false },
})
const emit = defineEmits(['changed'])
const api = useApi()
const toast = useToast()
const { t } = useLang()
const busy = ref(false)

const upload = async (event) => {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  if (file.size > 4 * 1024 * 1024) {
    toast.add({ title: t('The picture is too large (4 MB at most).'), color: 'error' })
    return
  }
  busy.value = true
  try {
    const form = new FormData()
    form.append(props.field, file)
    const res = await api.upload(props.endpoint, form)
    emit('changed', res.logo_url || res.avatar_url || null)
    toast.add({ title: t('Saved'), color: 'success' })
  } finally {
    busy.value = false
  }
}

const remove = async () => {
  busy.value = true
  try {
    await api.delete(props.removeEndpoint)
    emit('changed', null)
  } finally {
    busy.value = false
  }
}
</script>
