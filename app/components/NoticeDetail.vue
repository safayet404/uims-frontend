<template>
  <Teleport to="body">
    <div v-if="notice" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="emit('close')">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col" role="dialog" aria-modal="true" aria-labelledby="notice-title">
        <div class="px-6 py-4 border-b border-gray-100">
          <p class="text-xs font-medium text-emerald-700 uppercase tracking-wide">{{ $t('Notice') }}</p>
          <h3 id="notice-title" class="mt-1 text-lg font-semibold text-gray-900">{{ notice.title }}</h3>
          <p class="text-xs text-gray-500 mt-1">
            {{ when(notice.valid_from) }}<template v-if="notice.author"> · {{ notice.author }}</template>
            <template v-if="notice.valid_until"> · {{ $t('until {date}', { date: when(notice.valid_until) }) }}</template>
          </p>
        </div>
        <div class="px-6 py-5 overflow-y-auto space-y-4">
          <p v-if="notice.body" class="text-sm text-gray-800 whitespace-pre-line leading-relaxed">{{ notice.body }}</p>
          <p v-else-if="!notice.files?.length" class="text-sm text-gray-400">{{ $t('No details.') }}</p>
          <ul v-if="notice.files?.length" class="space-y-2">
            <li v-for="f in notice.files" :key="f.id">
              <button type="button" class="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:underline" @click="openFile(f)">
                <UIcon :name="f.mime === 'application/pdf' ? 'i-heroicons-document-text' : 'i-heroicons-photo'" class="w-4 h-4" />
                {{ f.file_name }} <span class="text-xs text-gray-400 font-normal">({{ Math.max(1, Math.round(f.size / 1024)) }} KB)</span>
              </button>
            </li>
          </ul>
          <p v-if="notice.reach" class="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600">
            {{ $t('Read by {read} of {total} people it reaches', notice.reach) }}
          </p>
        </div>
        <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
          <button type="button" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500" @click="emit('close')">{{ $t('Close') }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
// One notice, opened (the API marks it read); attachments open in a new tab
const props = defineProps({
  notice: { type: Object, default: null },
})
const emit = defineEmits(['close'])
const config = useRuntimeConfig()
const toast = useToast()
const { t, isBn } = useLang()

const when = iso => new Date(iso).toLocaleString(isBn.value ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

// The file needs the sign-in token, so it is fetched and opened from memory
const openFile = async (f) => {
  const win = window.open('', '_blank')
  const res = await fetch(`${config.public.apiBase}/notices/${props.notice.id}/files/${f.id}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('unicore_token')}` },
  })
  if (!res.ok) {
    win?.close()
    toast.add({ title: t('Could not open the file'), color: 'error' })
    return
  }
  const url = URL.createObjectURL(await res.blob())
  if (win) win.location.href = url
  else window.location.href = url
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
</script>
