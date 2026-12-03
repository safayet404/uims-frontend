<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-150 ease-out" enter-from-class="opacity-0" enter-to-class="opacity-100"
      leave-active-class="transition duration-100 ease-in" leave-from-class="opacity-100" leave-to-class="opacity-0"
    >
      <div v-if="request" class="fixed inset-0 z-200 flex items-center justify-center p-4 bg-black/50" @click.self="answer(false)">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message">
          <div class="flex gap-4 p-6">
            <div class="shrink-0 w-10 h-10 rounded-full flex items-center justify-center" :class="request.danger ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'">
              <UIcon :name="request.danger ? 'i-lucide-triangle-alert' : 'i-lucide-circle-help'" class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <h3 id="confirm-title" class="text-base font-semibold text-gray-900">{{ $t(request.title || 'Are you sure?') }}</h3>
              <p id="confirm-message" class="mt-1 text-sm text-gray-600 whitespace-pre-line">{{ request.message }}</p>
            </div>
          </div>
          <div class="flex justify-end gap-2 px-6 py-4 bg-gray-50 rounded-b-2xl">
            <button type="button" class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50" @click="answer(false)">
              {{ $t('Cancel') }}
            </button>
            <button
              ref="okButton" type="button"
              class="px-4 py-2 text-sm font-medium text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2"
              :class="request.danger ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500' : 'bg-green-600 hover:bg-green-700 focus:ring-green-500'"
              @click="answer(true)"
            >
              {{ $t(request.confirmLabel || 'Confirm') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
// The one dialog behind useConfirm().ask: Enter confirms, Escape or a click outside cancels
const { request, answer } = useConfirm()
const okButton = ref(null)

watch(request, async (r) => {
  if (!r) return
  await nextTick()
  okButton.value?.focus()
})

const onKey = (e) => {
  if (request.value && e.key === 'Escape') answer(false)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
