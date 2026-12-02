<template>
  <div v-if="current" class="bg-emerald-50 border-b border-emerald-200 px-6 py-2 text-sm text-emerald-900 flex items-center gap-3">
    <UIcon name="i-heroicons-megaphone" class="w-4 h-4 shrink-0 text-emerald-700" />
    <button type="button" class="flex-1 min-w-0 text-left truncate hover:underline" @click="open(current)">
      <span class="font-semibold">{{ current.title }}</span>
      <span v-if="!current.read" class="ml-2 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">{{ $t('New') }}</span>
    </button>
    <span v-if="notices.length > 1" class="text-xs text-emerald-700 shrink-0">{{ index + 1 }}/{{ notices.length }}</span>
    <button v-if="notices.length > 1" type="button" class="text-emerald-700 hover:text-emerald-900" :aria-label="$t('Next notice')" @click="index = (index + 1) % notices.length">
      <UIcon name="i-heroicons-chevron-right" class="w-4 h-4" />
    </button>
    <NuxtLink to="/notices" class="text-xs font-medium text-emerald-700 hover:underline shrink-0">{{ $t('All notices') }}</NuxtLink>
    <button type="button" class="text-emerald-700 hover:text-emerald-900" :aria-label="$t('Hide this notice')" :title="$t('Hide this notice')" @click="dismiss(current)">
      <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
    </button>
  </div>
  <NoticeDetail :notice="opened" @close="opened = null" />
</template>

<script setup>
// Notices showing now, at the top of every page; a pop-up notice opens by itself until read
const api = useApi()
const notices = ref([])
const index = ref(0)
const opened = ref(null)
const current = computed(() => notices.value[index.value] || null)

const load = async () => {
  try {
    notices.value = (await api.get('/notices/active')).data
    index.value = 0
    const popup = notices.value.find(n => n.popup && !n.read)
    if (popup) open(popup)
  } catch { /* no notices for this account */ }
}

const open = async (n) => {
  opened.value = { ...n }
  opened.value = (await api.get(`/notices/${n.id}`)).data
  n.read = true
}

const dismiss = async (n) => {
  await api.post(`/notices/${n.id}/dismiss`)
  notices.value = notices.value.filter(x => x.id !== n.id)
  index.value = 0
}

onMounted(load)
defineExpose({ load })
</script>
