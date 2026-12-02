<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-xl font-bold text-gray-900">{{ $t('Exam Routine') }}</h2>
      <p class="text-sm text-gray-500 mt-1">{{ $t('Dates and times of your coming exams, for your own subjects') }}</p>
    </div>

    <div v-if="!routines" class="space-y-4">
      <USkeleton v-for="i in 2" :key="i" class="h-48 w-full rounded-xl" />
    </div>
    <p v-else-if="!routines.length" class="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">
      {{ $t('No exam routine has been published yet.') }}
    </p>

    <div v-for="r in routines || []" :key="r.exam.id" class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div class="flex flex-wrap items-start justify-between gap-2 p-5 border-b border-gray-100">
        <div>
          <h3 class="text-lg font-semibold text-gray-900">{{ $t(r.exam.name) }}</h3>
          <p class="text-sm text-gray-500">{{ $t(r.group) }}<span v-if="r.exam.starts_on"> · {{ day(r.exam.starts_on) }} – {{ day(r.exam.ends_on || r.exam.starts_on) }}</span></p>
        </div>
        <p v-if="r.unset" class="text-xs text-amber-700 bg-amber-50 rounded-full px-3 py-1">{{ $t('{n} subjects have no date yet', { n: r.unset }) }}</p>
      </div>
      <ul class="divide-y divide-gray-100">
        <li v-for="p in r.papers" :key="p.code + p.date"
          :class="['flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-3', p.date === todayIso ? 'bg-emerald-50' : p.date < todayIso ? 'opacity-50' : '']">
          <div class="w-44">
            <p class="font-semibold text-gray-900">{{ day(p.date) }}</p>
            <p class="text-xs text-gray-500">{{ weekday(p.date) }}<span v-if="p.date === todayIso" class="ml-1 font-semibold text-emerald-700">· {{ $t('Today') }}</span></p>
          </div>
          <p class="w-44 text-sm text-gray-700">{{ p.start ? `${clock(p.start)}${p.end ? ` – ${clock(p.end)}` : ''}` : '—' }}</p>
          <p class="flex-1 min-w-40 text-sm font-medium text-gray-900">{{ p.subject }} <span v-if="p.is_fourth" class="text-xs text-amber-700">({{ $t('4th') }})</span></p>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', roles: ['student', 'guardian'] })
useUiStore().setPageTitle('Exam Routine')

const api = useApi()
const { isBn, formatTime: clock } = useLang()
const routines = ref(null)

const pad = n => String(n).padStart(2, '0')
const now = new Date()
const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
const locale = () => (isBn.value ? 'bn-BD' : 'en-GB')
const day = d => new Date(`${d}T00:00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })
const weekday = d => new Date(`${d}T00:00:00`).toLocaleDateString(locale(), { weekday: 'long' })

onMounted(async () => {
  try { routines.value = (await api.get('/me/student/exam-routines')).data } catch { routines.value = [] }
})
</script>
