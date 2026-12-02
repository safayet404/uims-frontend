<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">{{ $t('My Routine') }}</h2>
        <p class="text-sm text-gray-500 mt-1">{{ $t('Your classes this week') }}{{ routine?.academic_year ? ` · ${routine.academic_year}` : '' }}</p>
      </div>
      <div v-if="routine" class="flex gap-2">
        <select v-if="routine.years.length > 1" v-model="year" class="rounded-lg border border-gray-200 px-2 py-1.5 text-sm" :aria-label="$t('Academic year')" @change="load">
          <option v-for="y in routine.years" :key="y" :value="y">{{ y }}</option>
        </select>
        <button v-if="routine.slots.length" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="printTeacher(auth.user?.name || '', routine)">
          <UIcon name="i-heroicons-printer" class="w-4 h-4" /> {{ $t('Print') }}
        </button>
      </div>
    </div>
    <div v-if="!routine" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <USkeleton v-for="i in 3" :key="i" class="h-40 w-full rounded-xl" />
    </div>
    <TeacherRoutine v-else :routine="routine" empty-text="You have no classes in the routine yet." />
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'
import { useAuthStore } from '~/stores/auth'

definePageMeta({ layout: 'dashboard', middleware: 'auth', roles: ['faculty'] })
useUiStore().setPageTitle('My Routine')

const api = useApi()
const auth = useAuthStore()
const { printTeacher } = useRoutinePrint()
const routine = ref(null)
const year = ref(null)

const load = async () => {
  try {
    routine.value = (await api.get('/me/teaching-routine', year.value ? { academic_year: year.value } : {})).data
    year.value = routine.value.academic_year
  } catch { routine.value = { slots: [], days: [], years: [] } }
}
onMounted(load)
</script>
