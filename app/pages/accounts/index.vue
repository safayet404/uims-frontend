<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">{{ $t('Income & Expenses') }}</h2>
        <p class="text-sm text-gray-500 mt-1">{{ $t('Salaries, rent, bills and other money besides student fees. Fees collected are counted as income by themselves.') }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <input v-model="month" type="month" :class="inline" @change="load">
        <button type="button" :disabled="pdfBusy" class="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50" @click="downloadPdf">
          <UIcon name="i-heroicons-arrow-down-tray" class="w-4 h-4" /> {{ $t('Statement (PDF)') }}
        </button>
        <button v-if="canManage" type="button" class="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-500" @click="openForm('expense')">
          <UIcon name="i-heroicons-minus" class="w-4 h-4" /> {{ $t('Expense') }}
        </button>
        <button v-if="canManage" type="button" class="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500" @click="openForm('income')">
          <UIcon name="i-heroicons-plus" class="w-4 h-4" /> {{ $t('Income') }}
        </button>
      </div>
    </div>

    <!-- The month -->
    <div v-if="report" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white rounded-xl border border-gray-200 p-4">
        <p class="text-xs font-medium text-gray-500">{{ $t('Fees collected') }}</p>
        <p class="mt-1 text-2xl font-bold text-gray-900 tabular-nums">{{ money(report.fees.total) }}</p>
      </div>
      <div class="bg-white rounded-xl border border-gray-200 p-4">
        <p class="text-xs font-medium text-gray-500">{{ $t('Total income') }}</p>
        <p class="mt-1 text-2xl font-bold text-emerald-700 tabular-nums">{{ money(report.income_total) }}</p>
      </div>
      <div class="bg-white rounded-xl border border-gray-200 p-4">
        <p class="text-xs font-medium text-gray-500">{{ $t('Total expenses') }}</p>
        <p class="mt-1 text-2xl font-bold text-red-600 tabular-nums">{{ money(report.expense_total) }}</p>
      </div>
      <div class="bg-white rounded-xl border border-gray-200 p-4">
        <p class="text-xs font-medium text-gray-500">{{ report.net >= 0 ? $t('Surplus') : $t('Deficit') }}</p>
        <p :class="['mt-1 text-2xl font-bold tabular-nums', report.net >= 0 ? 'text-emerald-700' : 'text-red-600']">{{ money(Math.abs(report.net)) }}</p>
      </div>
    </div>

    <div v-if="report" class="grid lg:grid-cols-2 gap-4">
      <div v-for="side in sides" :key="side.key" class="bg-white rounded-xl border border-gray-200 p-4">
        <p class="text-sm font-semibold text-gray-900 mb-3">{{ side.title }}</p>
        <p v-if="!side.rows.length" class="text-sm text-gray-400">{{ $t('Nothing this month.') }}</p>
        <ul v-else class="space-y-2">
          <li v-for="row in side.rows" :key="row.category">
            <div class="flex justify-between text-sm"><span>{{ $t(row.category) }}</span><span class="tabular-nums">{{ money(row.total) }}</span></div>
            <div class="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <div :class="['h-full rounded-full', side.bar]" :style="{ width: `${Math.max(2, (row.total / side.max) * 100)}%` }" />
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Entries -->
    <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div class="flex flex-wrap items-center gap-3 px-5 py-3 border-b border-gray-100">
        <p class="text-sm font-semibold text-gray-900 flex-1">{{ $t('Entries') }}</p>
        <select v-model="typeFilter" :class="inline" @change="loadEntries">
          <option value="">{{ $t('Income and expenses') }}</option>
          <option value="income">{{ $t('Income') }}</option>
          <option value="expense">{{ $t('Expenses') }}</option>
        </select>
      </div>
      <TableSkeleton v-if="!entries" :rows="5" :cols="5" />
      <p v-else-if="!entries.length" class="p-12 text-center text-gray-500">{{ $t('No entries this month.') }}</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
              <th class="px-5 py-3 font-medium">{{ $t('Date') }}</th>
              <th class="px-5 py-3 font-medium">{{ $t('Category') }}</th>
              <th class="px-5 py-3 font-medium">{{ $t('Details') }}</th>
              <th class="px-5 py-3 font-medium text-right">{{ $t('Amount') }}</th>
              <th v-if="canManage" class="px-5 py-3" />
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="e in entries" :key="e.id">
              <td class="px-5 py-3 whitespace-nowrap text-gray-600">{{ day(e.entry_date) }}</td>
              <td class="px-5 py-3">{{ $t(e.category) }}</td>
              <td class="px-5 py-3 text-gray-600">
                {{ e.party }}<template v-if="e.party && e.description"> · </template>{{ e.description }}
                <span v-if="e.method || e.reference" class="block text-xs text-gray-400">{{ [e.method, e.reference].filter(Boolean).join(' · ') }}</span>
              </td>
              <td :class="['px-5 py-3 text-right tabular-nums font-medium', e.type === 'income' ? 'text-emerald-700' : 'text-red-600']">{{ e.type === 'income' ? '+' : '−' }}{{ money(e.amount) }}</td>
              <td v-if="canManage" class="px-5 py-3 text-right whitespace-nowrap">
                <button type="button" class="text-xs text-gray-600 hover:underline mr-3" @click="openForm(e.type, e)">{{ $t('Edit') }}</button>
                <button type="button" class="text-xs text-red-600 hover:underline" @click="remove(e)">{{ $t('Delete') }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- The year -->
    <div v-if="year" class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <p class="px-5 py-3 text-sm font-semibold text-gray-900 border-b border-gray-100">{{ $t('Year {year}', { year: year.year }) }}</p>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
              <th class="px-5 py-2 font-medium">{{ $t('Month') }}</th>
              <th class="px-5 py-2 font-medium text-right">{{ $t('Income') }}</th>
              <th class="px-5 py-2 font-medium text-right">{{ $t('Expenses') }}</th>
              <th class="px-5 py-2 font-medium text-right">{{ $t('Balance') }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="m in year.months" :key="m.month" :class="m.month === month ? 'bg-emerald-50/50' : ''">
              <td class="px-5 py-2"><button type="button" class="hover:underline" @click="month = m.month; load()">{{ monthName(m.month) }}</button></td>
              <td class="px-5 py-2 text-right tabular-nums">{{ money(m.income) }}</td>
              <td class="px-5 py-2 text-right tabular-nums">{{ money(m.expense) }}</td>
              <td :class="['px-5 py-2 text-right tabular-nums font-medium', m.net < 0 ? 'text-red-600' : 'text-gray-900']">{{ m.net < 0 ? '−' : '' }}{{ money(Math.abs(m.net)) }}</td>
            </tr>
            <tr class="font-semibold bg-gray-50/60">
              <td class="px-5 py-2">{{ $t('Total') }}</td>
              <td class="px-5 py-2 text-right tabular-nums">{{ money(year.income) }}</td>
              <td class="px-5 py-2 text-right tabular-nums">{{ money(year.expense) }}</td>
              <td :class="['px-5 py-2 text-right tabular-nums', year.net < 0 ? 'text-red-600' : '']">{{ year.net < 0 ? '−' : '' }}{{ money(Math.abs(year.net)) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- New / edit entry -->
    <Teleport to="body">
      <div v-if="formOpen" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="formOpen = false">
        <form class="bg-white rounded-2xl shadow-2xl w-full max-w-md" role="dialog" aria-modal="true" @submit.prevent="save">
          <div class="px-6 py-4 border-b border-gray-100">
            <h3 :class="['text-lg font-semibold', form.type === 'income' ? 'text-emerald-700' : 'text-red-600']">
              {{ editing ? $t('Edit entry') : (form.type === 'income' ? $t('New income') : $t('New expense')) }}
            </h3>
          </div>
          <div class="p-6 grid grid-cols-2 gap-4">
            <label class="block text-sm col-span-2">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Category') }} *</span>
              <input v-model="form.category" required maxlength="60" list="ledger-categories" :class="field">
              <datalist id="ledger-categories"><option v-for="c in categories[form.type] || []" :key="c" :value="c">{{ $t(c) }}</option></datalist>
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Amount (৳)') }} *</span>
              <input v-model="form.amount" type="number" min="0.01" step="0.01" required :class="field">
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Date') }} *</span>
              <input v-model="form.entry_date" type="date" required :class="field">
            </label>
            <label class="block text-sm col-span-2">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ form.type === 'income' ? $t('Received from') : $t('Paid to') }}</span>
              <input v-model="form.party" maxlength="120" :class="field">
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Method') }}</span>
              <input v-model="form.method" maxlength="30" list="ledger-methods" :class="field">
              <datalist id="ledger-methods"><option value="Cash" /><option value="Bank" /><option value="bKash" /><option value="Nagad" /><option value="Cheque" /></datalist>
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Voucher / cheque no.') }}</span>
              <input v-model="form.reference" maxlength="60" :class="field">
            </label>
            <label class="block text-sm col-span-2">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Note') }}</span>
              <input v-model="form.description" maxlength="255" :class="field">
            </label>
          </div>
          <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
            <button type="button" class="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="formOpen = false">{{ $t('Cancel') }}</button>
            <button type="submit" :disabled="saving" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50">{{ saving ? $t('Saving…') : $t('Save') }}</button>
          </div>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', permission: 'accounts.read' })
useUiStore().setPageTitle('Income & Expenses')

const api = useApi()
const toast = useToast()
const auth = useAuthStore()
const pdf = usePdf()
const { t, isBn } = useLang()
const { ask } = useConfirm()
const inline = 'px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-gray-900'
const field = 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-gray-900'

const canManage = computed(() => auth.hasPermission('accounts.manage'))
const thisMonth = () => new Date().toISOString().slice(0, 7)
const month = ref(thisMonth())
const typeFilter = ref('')
const report = ref(null)
const entries = ref(null)
const year = ref(null)
const categories = ref({ income: [], expense: [] })
const pdfBusy = ref(false)

const locale = () => (isBn.value ? 'bn-BD' : 'en-GB')
const money = v => `৳${Number(v || 0).toLocaleString(isBn.value ? 'bn-BD' : 'en-US', { maximumFractionDigits: 2 })}`
const day = d => new Date(d).toLocaleDateString(locale(), { day: 'numeric', month: 'short' })
const monthName = m => new Date(`${m}-01`).toLocaleDateString(locale(), { month: 'long' })

const sides = computed(() => {
  const r = report.value
  const income = [{ category: 'Student fees', total: r.fees.total }, ...r.other_income].filter(x => x.total > 0)
  return [
    { key: 'income', title: t('Income'), rows: income, bar: 'bg-emerald-500', max: Math.max(1, ...income.map(x => x.total)) },
    { key: 'expense', title: t('Expenses'), rows: r.expenses, bar: 'bg-red-400', max: Math.max(1, ...r.expenses.map(x => x.total)) },
  ]
})

const loadEntries = async () => {
  entries.value = null
  entries.value = (await api.get('/accounts/entries', { month: month.value, type: typeFilter.value })).data
}

const load = async () => {
  if (!month.value) month.value = thisMonth()
  const [r, y] = await Promise.all([
    api.get('/accounts/report', { month: month.value }),
    api.get('/accounts/year', { year: month.value.slice(0, 4) }),
  ])
  report.value = r.data
  year.value = y.data
  loadEntries()
}

const downloadPdf = async () => {
  pdfBusy.value = true
  try {
    await pdf.download(`/accounts/report/pdf?month=${month.value}`, `income-expense-${month.value}.pdf`)
  } finally {
    pdfBusy.value = false
  }
}

// ── New / edit ──────────────────────────────────────────────
const formOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const form = reactive({})

const openForm = (type, e = null) => {
  editing.value = e
  const today = new Date().toISOString().slice(0, 10)
  Object.assign(form, e
    ? { ...e }
    : { type, category: '', amount: '', entry_date: today.startsWith(month.value) ? today : `${month.value}-01`, party: '', method: '', reference: '', description: '' })
  formOpen.value = true
}

const save = async () => {
  saving.value = true
  try {
    const body = { type: form.type, category: form.category, amount: form.amount, entry_date: form.entry_date, party: form.party, method: form.method, reference: form.reference, description: form.description }
    const res = editing.value ? await api.put(`/accounts/entries/${editing.value.id}`, body) : await api.post('/accounts/entries', body)
    toast.add({ title: res.message, color: 'success' })
    formOpen.value = false
    loadCategories()
    load()
  } finally {
    saving.value = false
  }
}

const remove = async (e) => {
  if (!await ask(t('Delete this entry of {amount}?', { amount: money(e.amount) }), { title: 'Delete entry?', confirmLabel: 'Delete', danger: true })) return
  await api.delete(`/accounts/entries/${e.id}`)
  load()
}

const loadCategories = async () => {
  categories.value = (await api.get('/accounts/categories')).data
}

onMounted(() => {
  load()
  loadCategories()
})
</script>
