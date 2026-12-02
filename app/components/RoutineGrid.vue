<template>
  <div>
    <p v-if="!teachingPeriods.length" class="p-10 text-center text-sm text-gray-500">
      {{ shift ? $t('No bell schedule yet for the {shift} shift. Set the periods on the Class Routine page first.', { shift: $t(shift) }) : $t('No bell schedule yet. Set the periods on the Class Routine page first.') }}
    </p>
    <div v-else class="overflow-x-auto">
      <table class="w-full text-sm border-collapse">
        <thead>
          <tr>
            <th class="sticky left-0 z-10 bg-gray-50 px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-gray-500 border border-gray-100 w-24">{{ $t('Day') }}</th>
            <th v-for="p in periods" :key="p.id" :class="['px-2 py-2 text-center border border-gray-100', p.is_break ? 'bg-amber-50/60 w-12' : 'bg-gray-50 min-w-32']">
              <p class="text-xs font-semibold text-gray-700">{{ p.is_break ? '' : $t(p.name) }}</p>
              <p class="text-[11px] font-normal text-gray-400 whitespace-nowrap">{{ p.start_time }}–{{ p.end_time }}</p>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(day, d) in days" :key="day">
            <th :class="['sticky left-0 z-10 px-3 py-2 text-left font-medium border border-gray-100', day === today ? 'bg-emerald-50 text-emerald-800' : 'bg-white text-gray-800']">
              {{ $t(cap(day)) }}
            </th>
            <template v-for="p in periods" :key="p.id">
              <td v-if="p.is_break && d === 0" :rowspan="days.length" class="bg-amber-50/60 border border-gray-100 text-center align-middle">
                <span class="inline-block text-xs font-medium text-amber-700 [writing-mode:vertical-rl] rotate-180">{{ $t(p.name) }}</span>
              </td>
              <td v-else-if="!p.is_break" :class="['border border-gray-100 p-1 align-top', day === today ? 'bg-emerald-50/30' : '']">
                <component :is="editable ? 'button' : 'div'" :type="editable ? 'button' : undefined"
                  :class="['w-full min-h-14 rounded-md px-2 py-1.5 text-left', cell(day, p.id) ? 'bg-white' : '', editable ? 'hover:bg-emerald-50 ring-1 ring-transparent hover:ring-emerald-200' : '']"
                  :aria-label="editable ? `${$t(cap(day))} ${$t(p.name)}` : undefined"
                  @click="editable && emit('edit', { day, period: p })">
                  <template v-if="cell(day, p.id)">
                    <p class="font-medium text-gray-900 leading-tight">{{ cell(day, p.id).subject?.name || '—' }}</p>
                    <p v-if="cell(day, p.id).teacher" class="text-xs text-gray-500 truncate">{{ cell(day, p.id).teacher.name }}</p>
                    <p v-if="cell(day, p.id).room" class="text-[11px] text-gray-400">{{ $t('Room {room}', { room: cell(day, p.id).room }) }}</p>
                  </template>
                  <span v-else-if="editable" class="text-xs text-gray-300">+ {{ $t('Add') }}</span>
                </component>
              </td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
// Weekly routine of one section: days down the side, periods across the top
const props = defineProps({
  days: { type: Array, required: true },
  periods: { type: Array, required: true },
  slots: { type: Array, required: true },
  editable: { type: Boolean, default: false },
  shift: { type: String, default: null },
})
const emit = defineEmits(['edit'])

const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const teachingPeriods = computed(() => props.periods.filter(p => !p.is_break))
const index = computed(() => new Map(props.slots.map(s => [`${s.day}-${s.class_period_id}`, s])))
const cell = (day, periodId) => index.value.get(`${day}-${periodId}`)
</script>
