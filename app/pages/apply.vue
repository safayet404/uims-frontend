<template>
  <div class="min-h-screen bg-emerald-50/40 py-10 px-4">
    <div class="mx-auto max-w-2xl space-y-6">
      <button type="button" class="float-right px-3 py-1 text-xs font-semibold text-emerald-800 bg-white ring-1 ring-emerald-200 rounded-full" @click="toggleLang">
        {{ isBn ? 'English' : 'বাংলা' }}
      </button>

      <p v-if="failed" class="rounded-2xl bg-white p-8 text-center text-gray-600 shadow-sm">{{ $t('No institution has this code.') }}</p>
      <div v-else-if="!form" class="rounded-2xl bg-white p-8 text-center text-gray-400 shadow-sm">{{ $t('Loading…') }}</div>

      <template v-else>
        <header class="flex items-center gap-4">
          <img v-if="form.institution.logo_url" :src="form.institution.logo_url" alt="" class="w-16 h-16 object-contain">
          <div>
            <h1 class="text-2xl font-bold text-gray-900">{{ form.institution.name }}</h1>
            <p class="text-sm text-emerald-700 font-medium">{{ $t('Admission form') }} · {{ form.academic_year }}</p>
          </div>
        </header>

        <!-- Submitted -->
        <section v-if="submitted" class="rounded-2xl bg-white p-8 shadow-sm text-center space-y-3">
          <UIcon name="i-heroicons-check-circle" class="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 class="text-xl font-semibold text-gray-900">{{ $t('Application submitted') }}</h2>
          <p class="text-gray-600">{{ $t('Your application number') }}</p>
          <p class="font-mono text-2xl font-bold tracking-wider text-gray-900">{{ submitted }}</p>
          <p class="text-sm text-gray-500">{{ $t('Write it down. With it and the guardian\'s mobile number you can check the application below.') }}</p>
        </section>

        <section v-else-if="!form.open" class="rounded-2xl bg-white p-8 shadow-sm text-center text-gray-600">
          {{ $t('Online admission is closed right now.') }}
        </section>

        <form v-else class="rounded-2xl bg-white p-6 sm:p-8 shadow-sm space-y-6" @submit.prevent="submit">
          <p v-if="form.note" class="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 whitespace-pre-line">{{ form.note }}</p>

          <fieldset class="grid sm:grid-cols-2 gap-4">
            <legend class="col-span-2 text-sm font-semibold text-gray-900 mb-1">{{ $t('Student') }}</legend>
            <label class="block text-sm"><span :class="lbl">{{ $t('First name') }} *</span><input v-model="data.first_name" required maxlength="100" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Last name') }} *</span><input v-model="data.last_name" required maxlength="100" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Gender') }} *</span>
              <select v-model="data.gender" required :class="field">
                <option value="" disabled>—</option>
                <option value="male">{{ $t('Male') }}</option><option value="female">{{ $t('Female') }}</option><option value="other">{{ $t('Other') }}</option>
              </select>
            </label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Date of birth') }} *</span><input v-model="data.date_of_birth" type="date" required :class="field"></label>
            <label v-if="!isUniversity" class="block text-sm"><span :class="lbl">{{ $t('Class') }} *</span>
              <select v-model="data.class_level_id" required :class="field">
                <option value="" disabled>—</option>
                <option v-for="c in form.options.class_levels" :key="c.id" :value="c.id">{{ $t(c.name) }}</option>
              </select>
            </label>
            <label v-if="!isUniversity && selectedClass?.has_streams" class="block text-sm"><span :class="lbl">{{ $t('Group') }}</span>
              <select v-model="data.hsc_group" :class="field">
                <option value="">—</option><option value="Science">{{ $t('Science') }}</option><option value="Arts">{{ $t('Arts') }}</option><option value="Commerce">{{ $t('Commerce') }}</option>
              </select>
            </label>
            <template v-if="isUniversity">
              <label class="block text-sm"><span :class="lbl">{{ $t('Department') }} *</span>
                <select v-model="data.department_id" required :class="field">
                  <option value="" disabled>—</option>
                  <option v-for="d in form.options.departments" :key="d.id" :value="d.id">{{ d.name }}</option>
                </select>
              </label>
              <label class="block text-sm"><span :class="lbl">{{ $t('Program') }}</span>
                <select v-model="data.program_id" :class="field">
                  <option value="">—</option>
                  <option v-for="p in form.options.programs.filter(p => !data.department_id || p.department_id === data.department_id)" :key="p.id" :value="p.id">{{ p.name }}</option>
                </select>
              </label>
              <label class="block text-sm"><span :class="lbl">{{ $t('SSC GPA') }}</span><input v-model="data.ssc_gpa" type="number" min="0" max="5" step="0.01" :class="field"></label>
              <label class="block text-sm"><span :class="lbl">{{ $t('HSC GPA') }}</span><input v-model="data.hsc_gpa" type="number" min="0" max="5" step="0.01" :class="field"></label>
            </template>
            <label class="block text-sm"><span :class="lbl">{{ $t('Religion') }}</span><input v-model="data.religion" maxlength="50" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Blood group') }}</span>
              <select v-model="data.blood_group" :class="field"><option value="">—</option><option v-for="b in bloodGroups" :key="b">{{ b }}</option></select>
            </label>
            <label class="block text-sm sm:col-span-2"><span :class="lbl">{{ $t('Previous school') }}</span><input v-model="data.previous_school" maxlength="200" :class="field"></label>
            <label v-if="isUniversity" class="block text-sm sm:col-span-2"><span :class="lbl">{{ $t('Email') }} *</span><input v-model="data.email" type="email" required :class="field"></label>
          </fieldset>

          <fieldset class="grid sm:grid-cols-2 gap-4">
            <legend class="col-span-2 text-sm font-semibold text-gray-900 mb-1">{{ $t('Parents and guardian') }}</legend>
            <label class="block text-sm"><span :class="lbl">{{ $t('Father\'s name') }} *</span><input v-model="data.father_name" required maxlength="100" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Father\'s occupation') }}</span><input v-model="data.father_occupation" maxlength="100" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Mother\'s name') }} *</span><input v-model="data.mother_name" required maxlength="100" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Mother\'s occupation') }}</span><input v-model="data.mother_occupation" maxlength="100" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Guardian\'s mobile') }} *</span><input v-model="data.guardian_phone" required inputmode="tel" placeholder="01712345678" :class="field"></label>
            <label class="block text-sm"><span :class="lbl">{{ $t('Guardian\'s email') }}</span><input v-model="data.guardian_email" type="email" :class="field"></label>
            <label class="block text-sm sm:col-span-2"><span :class="lbl">{{ $t('Present address') }} *</span><textarea v-model="data.present_address" required rows="2" maxlength="500" :class="field" /></label>
            <label class="block text-sm sm:col-span-2"><span :class="lbl">{{ $t('Permanent address') }}</span><textarea v-model="data.permanent_address" rows="2" maxlength="500" :class="field" /></label>
          </fieldset>

          <!-- Left empty by people; bots fill it -->
          <input v-model="data.website" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="absolute -left-[9999px] w-px h-px opacity-0">

          <p v-if="error" class="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{{ error }}</p>
          <button type="submit" :disabled="sending" class="w-full rounded-xl py-3 font-semibold text-white bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50">
            {{ sending ? $t('Sending…') : $t('Submit application') }}
          </button>
        </form>

        <!-- Check an application -->
        <form class="rounded-2xl bg-white p-6 shadow-sm space-y-3" @submit.prevent="check">
          <h2 class="text-sm font-semibold text-gray-900">{{ $t('Check an application') }}</h2>
          <div class="grid sm:grid-cols-3 gap-3">
            <input v-model="lookup.application_number" required :placeholder="$t('Application number')" :class="field">
            <input v-model="lookup.phone" required inputmode="tel" :placeholder="$t('Guardian\'s mobile')" :class="field">
            <button type="submit" class="rounded-lg px-4 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 ring-1 ring-emerald-200 hover:bg-emerald-100">{{ $t('Check') }}</button>
          </div>
          <p v-if="status" class="text-sm text-gray-700">
            {{ status.name }}<template v-if="status.class_level"> · {{ $t(status.class_level) }}</template> —
            <b>{{ $t(statusText[status.status] || status.status) }}</b>
          </p>
          <p v-if="lookupError" class="text-sm text-red-600">{{ lookupError }}</p>
        </form>
      </template>
    </div>
  </div>
</template>

<script setup>
// The institution's public admission form: /apply?institution=green-valley
definePageMeta({ layout: 'blank' })
useHead({ title: 'Admission — Shikkhaloy' })

const { $api } = useNuxtApp()
const { t, isBn, toggle: toggleLang } = useLang()
const { code: savedCode } = useInstitution()
// The link's code first: a signed-in browser may belong to another institution
const route = useRoute()
const code = computed(() => String(route.query.institution || savedCode.value || ''))

const lbl = 'block text-xs font-medium text-gray-600 mb-1'
const field = 'w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-gray-900'
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
const statusText = { applied: 'Received', under_review: 'Under review', shortlisted: 'Shortlisted', accepted: 'Accepted', rejected: 'Not accepted', enrolled: 'Admitted', cancelled: 'Cancelled' }

const form = ref(null)
const failed = ref(false)
const submitted = ref('')
const sending = ref(false)
const error = ref('')
const data = reactive({
  first_name: '', last_name: '', gender: '', date_of_birth: '', class_level_id: '', hsc_group: '', department_id: '', program_id: '',
  ssc_gpa: '', hsc_gpa: '', religion: '', blood_group: '', previous_school: '', email: '',
  father_name: '', father_occupation: '', mother_name: '', mother_occupation: '', guardian_phone: '', guardian_email: '',
  present_address: '', permanent_address: '', website: '',
})

const isUniversity = computed(() => form.value?.institution.type === 'university')
const selectedClass = computed(() => form.value?.options.class_levels?.find(c => c.id === data.class_level_id))
const headers = () => ({ 'X-Institution': code.value })

const submit = async () => {
  error.value = ''
  sending.value = true
  try {
    const body = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== ''))
    const res = await $api('/public/admissions', { method: 'POST', body: { ...body, institution: code.value }, headers: headers() })
    submitted.value = res.data.application_number
    lookup.application_number = res.data.application_number
    lookup.phone = data.guardian_phone
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    error.value = Object.values(err?.data?.errors || {})[0]?.[0] || err?.data?.message || t('Could not send the application. Please try again.')
  } finally {
    sending.value = false
  }
}

const lookup = reactive({ application_number: '', phone: '' })
const status = ref(null)
const lookupError = ref('')
const check = async () => {
  status.value = null
  lookupError.value = ''
  try {
    status.value = (await $api('/public/admissions/status', { params: { ...lookup, institution: code.value }, headers: headers() })).data
  } catch (err) {
    lookupError.value = err?.data?.message || t('No application matches this number and phone.')
  }
}

onMounted(async () => {
  try {
    form.value = (await $api('/public/admission-form', { params: { institution: code.value }, headers: headers() })).data
  } catch {
    failed.value = true
  }
})
</script>
