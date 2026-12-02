<template>
  <div>
    <p v-if="!routine.slots.length" class="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">{{ $t(emptyText) }}</p>
    <div v-else class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="day in routine.days" :key="day"
        :class="['bg-white rounded-xl border p-4', day === today ? 'border-emerald-400 ring-2 ring-emerald-100' : 'border-gray-200']">
        <div class="flex items-center justify-between mb-3">
          <h3 class="font-semibold text-gray-900">{{ $t(cap(day)) }}</h3>
          <span class="text-xs text-gray-400">{{ $t(byDay(day).length === 1 ? '{n} class' : '{n} classes', { n: byDay(day).length }) }}</span>
        </div>
        <ul v-if="byDay(day).length" class="space-y-2">
          <li v-for="s in byDay(day)" :key="s.period.id + '-' + s.group.id" class="rounded-lg bg-gray-50 px-3 py-2">
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm font-semibold text-gray-900 truncate">{{ s.subject || '—' }}</p>
              <p class="text-xs font-medium text-gray-500 whitespace-nowrap">{{ s.period.start_time }}–{{ s.period.end_time }}</p>
            </div>
            <p class="text-xs text-gray-600 truncate">{{ $t(s.group.display_name) }}<span v-if="s.room"> · {{ $t('Room {room}', { room: s.room }) }}</span></p>
          </li>
        </ul>
        <p v-else class="text-sm text-gray-400">{{ $t('Free day') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
// A teacher's week, day by day, across all their sections
const props = defineProps({
  routine: { type: Object, required: true },
  emptyText: { type: String, default: 'No classes in the routine yet.' },
})
const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const byDay = day => props.routine.slots.filter(s => s.day === day)
</script>
