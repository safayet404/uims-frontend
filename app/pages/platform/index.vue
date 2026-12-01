<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-gray-900">{{ $t('Institutions') }}</h2>
        <p class="text-sm text-gray-500 mt-1">{{ $t('Every school, college, university and coaching centre on this platform.') }}</p>
      </div>
      <button type="button" class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500" @click="openCreate">
        <UIcon name="i-heroicons-plus" class="w-4 h-4" /> {{ $t('New institution') }}
      </button>
    </div>

    <!-- Totals -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div v-for="tile in tiles" :key="tile.label" class="bg-white rounded-xl border border-gray-200 p-4">
        <p class="text-xs font-medium text-gray-500">{{ tile.label }}</p>
        <p class="mt-1 text-2xl font-bold text-gray-900 tabular-nums">{{ tile.value }}</p>
        <p v-if="tile.note" class="mt-0.5 text-xs text-gray-400">{{ tile.note }}</p>
      </div>
    </div>

    <!-- Filters -->
    <div class="flex flex-wrap gap-3">
      <input v-model="filters.search" type="search" :placeholder="$t('Search name or code…')" :class="filterField + ' w-64'" @input="loadSoon">
      <select v-model="filters.type" :class="filterField" @change="load">
        <option value="">{{ $t('All types') }}</option>
        <option v-for="tp in types" :key="tp.value" :value="tp.value">{{ tp.label }}</option>
      </select>
      <select v-model="filters.status" :class="filterField" @change="load">
        <option value="">{{ $t('Any status') }}</option>
        <option value="active">{{ $t('Active') }}</option>
        <option value="suspended">{{ $t('Suspended') }}</option>
      </select>
    </div>

    <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <TableSkeleton v-if="!institutions" :rows="5" :cols="6" />
      <p v-else-if="!institutions.length" class="p-12 text-center text-gray-500">{{ $t('No institutions found.') }}</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-xs text-gray-500 uppercase tracking-wide bg-gray-50/60">
              <th class="px-5 py-3 font-medium">{{ $t('Institution') }}</th>
              <th class="px-5 py-3 font-medium">{{ $t('Type') }}</th>
              <th class="px-5 py-3 font-medium">{{ $t('Status') }}</th>
              <th class="px-5 py-3 font-medium text-right">{{ $t('Students') }}</th>
              <th class="px-5 py-3 font-medium text-right">{{ $t('Accounts') }}</th>
              <th class="px-5 py-3 font-medium">{{ $t('Last sign-in') }}</th>
              <th class="px-5 py-3" />
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-for="i in institutions" :key="i.id">
              <td class="px-5 py-3">
                <p class="font-medium text-gray-900">
                  {{ i.name }}
                  <span v-if="i.is_demo" class="ml-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">{{ $t('Demo') }}</span>
                </p>
                <p class="text-xs text-gray-400 font-mono">{{ i.slug }}</p>
              </td>
              <td class="px-5 py-3 text-gray-600">{{ typeLabel(i.type) }}</td>
              <td class="px-5 py-3">
                <span :class="['rounded-full px-2 py-0.5 text-xs font-medium', i.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700']">
                  {{ i.status === 'active' ? $t('Active') : $t('Suspended') }}
                </span>
              </td>
              <td class="px-5 py-3 text-right tabular-nums">{{ i.students_count }}</td>
              <td class="px-5 py-3 text-right tabular-nums">{{ i.users_count }}</td>
              <td class="px-5 py-3 text-gray-500 whitespace-nowrap">{{ i.last_login_at ? formatDate(i.last_login_at) : '—' }}</td>
              <td class="px-5 py-3 text-right whitespace-nowrap">
                <button type="button" class="text-xs text-gray-600 hover:underline mr-3" @click="openDetails(i)">{{ $t('Admins') }}</button>
                <button type="button" class="text-xs text-gray-600 hover:underline mr-3" @click="openEdit(i)">{{ $t('Edit') }}</button>
                <button type="button" :class="['text-xs hover:underline', i.status === 'active' ? 'text-red-600' : 'text-emerald-700']" @click="toggleStatus(i)">
                  {{ i.status === 'active' ? $t('Suspend') : $t('Activate') }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- New / edit institution -->
    <Teleport to="body">
      <div v-if="formOpen" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="formOpen = false">
        <form class="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" role="dialog" aria-modal="true" @submit.prevent="save">
          <div class="px-6 py-4 border-b border-gray-100">
            <h3 class="text-lg font-semibold text-gray-900">{{ editing ? $t('Edit institution') : $t('New institution') }}</h3>
          </div>
          <div class="p-6 grid grid-cols-2 gap-4">
            <label class="block text-sm col-span-2">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Name') }} *</span>
              <input v-model="form.name" required maxlength="255" placeholder="Green Valley School" :class="field" @input="suggestCode">
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Institution code') }} *</span>
              <input v-model="form.slug" required maxlength="60" pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="green-valley" :class="field + ' font-mono'" @input="codeTouched = true">
              <span class="block mt-1 text-xs text-gray-400">{{ $t('Used to sign in. Small letters, numbers and dashes.') }}</span>
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Type') }} *</span>
              <select v-model="form.type" required :disabled="!!editing" :class="field">
                <option v-for="tp in types" :key="tp.value" :value="tp.value">{{ tp.label }}</option>
              </select>
              <span class="block mt-1 text-xs text-gray-400">{{ $t('Cannot be changed later.') }}</span>
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Phone') }}</span>
              <input v-model="form.phone" maxlength="30" :class="field">
            </label>
            <label class="block text-sm">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Email') }}</span>
              <input v-model="form.email" type="email" :class="field">
            </label>
            <label class="block text-sm col-span-2">
              <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Address') }}</span>
              <input v-model="form.address" maxlength="1000" :class="field">
            </label>
            <label class="flex items-start gap-2 text-sm col-span-2">
              <input v-model="form.is_demo" type="checkbox" class="mt-0.5 rounded text-emerald-600">
              <span>
                {{ $t('Demo institution') }}
                <span class="block text-xs text-gray-400">{{ $t('Visitors may look around without a password (read-only). Never tick this for a real institution.') }}</span>
              </span>
            </label>

            <template v-if="!editing">
              <p class="col-span-2 pt-2 text-sm font-semibold text-gray-900 border-t border-gray-100">{{ $t('First admin account') }}</p>
              <label class="block text-sm">
                <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Name') }} *</span>
                <input v-model="form.admin_name" required maxlength="255" :class="field">
              </label>
              <label class="block text-sm">
                <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Email') }} *</span>
                <input v-model="form.admin_email" type="email" required :class="field">
              </label>
              <label class="block text-sm col-span-2">
                <span class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Password') }}</span>
                <input v-model="form.admin_password" type="text" autocomplete="new-password" :placeholder="$t('Leave empty for a temporary password')" :class="field">
              </label>
            </template>
          </div>
          <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
            <button type="button" class="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="formOpen = false">{{ $t('Cancel') }}</button>
            <button type="submit" :disabled="saving" class="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 disabled:opacity-50">{{ saving ? $t('Saving…') : $t('Save') }}</button>
          </div>
        </form>
      </div>
    </Teleport>

    <!-- Admins of one institution -->
    <Teleport to="body">
      <div v-if="details" class="fixed inset-0 z-100 flex items-center justify-center p-4 bg-black/50" @click.self="details = null">
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-lg" role="dialog" aria-modal="true">
          <div class="px-6 py-4 border-b border-gray-100">
            <h3 class="text-lg font-semibold text-gray-900">{{ details.name }}</h3>
            <p class="text-xs text-gray-500 mt-0.5">{{ $t('Sign-in link') }}: <span class="font-mono">{{ signInLink(details.slug) }}</span></p>
          </div>
          <div class="p-6">
            <p v-if="!details.admins" class="text-sm text-gray-500">{{ $t('Loading…') }}</p>
            <p v-else-if="!details.admins.length" class="text-sm text-gray-500">{{ $t('No admin accounts.') }}</p>
            <ul v-else class="divide-y divide-gray-100">
              <li v-for="a in details.admins" :key="a.id" class="flex items-center justify-between gap-3 py-2">
                <div class="min-w-0">
                  <p class="text-sm font-medium text-gray-900 truncate">{{ a.name }}</p>
                  <p class="text-xs text-gray-500 truncate">{{ a.email }} · {{ a.last_login_at ? formatDate(a.last_login_at) : $t('Never signed in') }}</p>
                </div>
                <button type="button" class="text-xs text-red-600 hover:underline shrink-0" @click="resetPassword(a)">{{ $t('New password') }}</button>
              </li>
            </ul>
          </div>
          <div class="flex justify-end px-6 py-4 border-t border-gray-100">
            <button type="button" class="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50" @click="details = null">{{ $t('Close') }}</button>
          </div>
        </div>
      </div>
    </Teleport>

    <CredentialsModal :credentials="credentials" :title="credentialsTitle" @close="credentials = null" />
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', platform: true })
useUiStore().setPageTitle('Institutions')

const api = useApi()
const toast = useToast()
const { t, isBn } = useLang()
const formatDate = value => new Date(value.replace(' ', 'T')).toLocaleDateString(isBn.value ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const filterField = 'px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-gray-900'
const field = 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-gray-900 disabled:bg-gray-50 disabled:text-gray-500'

const types = computed(() => [
  { value: 'school', label: t('School / College') },
  { value: 'coaching', label: t('Coaching centre') },
  { value: 'university', label: t('University') },
])
const typeLabel = (type) => types.value.find(tp => tp.value === type)?.label || type

const institutions = ref(null)
const overview = ref(null)
const filters = reactive({ search: '', type: '', status: '' })

const tiles = computed(() => {
  const o = overview.value
  if (!o) return []
  return [
    { label: t('Institutions'), value: o.institutions, note: `${t('School / College')} ${o.by_type.school} · ${t('Coaching centre')} ${o.by_type.coaching} · ${t('University')} ${o.by_type.university}` },
    { label: t('Active'), value: o.active },
    { label: t('Suspended'), value: o.suspended },
    { label: t('Students'), value: o.students, note: t('{n} accounts in all', { n: o.users }) },
  ]
})

const load = async () => {
  const [list, totals] = await Promise.all([
    api.get('/platform/institutions', { ...filters }),
    api.get('/platform/overview'),
  ])
  institutions.value = list.data
  overview.value = totals.data
}
let searchTimer
const loadSoon = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(load, 300)
}

const signInLink = slug => `${window.location.origin}/login?institution=${slug}`

// ── New / edit ──────────────────────────────────────────────
const formOpen = ref(false)
const editing = ref(null)
const saving = ref(false)
const codeTouched = ref(false)
const blank = () => ({ name: '', slug: '', type: 'school', phone: '', email: '', address: '', is_demo: false, admin_name: '', admin_email: '', admin_password: '' })
const form = reactive(blank())

const openCreate = () => {
  editing.value = null
  codeTouched.value = false
  Object.assign(form, blank())
  formOpen.value = true
}
const openEdit = (i) => {
  editing.value = i
  codeTouched.value = true
  Object.assign(form, blank(), { name: i.name, slug: i.slug, type: i.type, phone: i.phone || '', email: i.email || '', address: i.address || '', is_demo: i.is_demo })
  formOpen.value = true
}
// "Green Valley School" → "green-valley-school", until the code is typed by hand
const suggestCode = () => {
  if (codeTouched.value) return
  form.slug = form.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
}

const credentials = ref(null)
const credentialsTitle = ref('Account created')

const save = async () => {
  saving.value = true
  try {
    if (editing.value) {
      const body = { name: form.name, slug: form.slug, phone: form.phone, email: form.email, address: form.address, is_demo: form.is_demo }
      const res = await api.put(`/platform/institutions/${editing.value.id}`, body)
      toast.add({ title: t(res.message), color: 'success' })
    } else {
      const res = await api.post('/platform/institutions', { ...form, admin_password: form.admin_password || null })
      credentialsTitle.value = 'Institution created'
      credentials.value = { name: res.data.name, ...res.credentials, link: signInLink(res.credentials.institution) }
    }
    formOpen.value = false
    load()
  } catch {
    // useApi already showed the reason
  } finally {
    saving.value = false
  }
}

const toggleStatus = async (i) => {
  const suspend = i.status === 'active'
  if (suspend && !confirm(t('Suspend {name}? Nobody there can sign in until it is activated again.', { name: i.name }))) return
  const res = await api.put(`/platform/institutions/${i.id}`, { status: suspend ? 'suspended' : 'active' })
  toast.add({ title: t(res.message), color: 'success' })
  load()
}

// ── Admins ──────────────────────────────────────────────────
const details = ref(null)
const openDetails = async (i) => {
  details.value = { ...i, admins: null }
  details.value = (await api.get(`/platform/institutions/${i.id}`)).data
}
const resetPassword = async (admin) => {
  if (!confirm(t('Give {name} a new temporary password? Their current password stops working.', { name: admin.name }))) return
  const res = await api.post(`/platform/institutions/${details.value.id}/admin-password`, { user_id: admin.id })
  credentialsTitle.value = 'New temporary password'
  credentials.value = { name: admin.name, ...res.credentials }
}

onMounted(load)
</script>
