<template>
  <AuthCard icon="i-heroicons-envelope" :title="$t('Forgot your password?')"
    :subtitle="sent ? '' : $t('Enter the email on your account and we will send you a link to choose a new password.')">
    <div v-if="sent" class="mt-4 space-y-4">
      <p class="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{{ sent }}</p>
      <p class="text-sm text-gray-500">{{ $t('The link expires in 60 minutes. Check your spam folder if it does not arrive within a few minutes.') }}</p>
    </div>

    <p v-else-if="!config.institution" class="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
      {{ $t('First enter your institution code on the sign-in page.') }}
    </p>

    <form v-else class="mt-8 space-y-4" @submit.prevent="submit">
      <p class="flex items-center gap-2 text-sm text-gray-600">
        <UIcon name="i-heroicons-building-office-2" class="w-4 h-4 text-emerald-700" />
        {{ config.institution.name }}
      </p>
      <label class="block text-sm">
        <span class="text-gray-700 font-medium">{{ $t('Email') }}</span>
        <input v-model="email" type="email" autocomplete="email" required placeholder="you@unicore.edu"
          class="mt-1 w-full rounded-xl bg-gray-50/70 px-4 py-3 ring-1 ring-gray-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500">
      </label>
      <p v-if="error" class="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{{ error }}</p>
      <button type="submit" :disabled="!email || sending"
        class="w-full rounded-xl py-3.5 font-semibold text-white bg-linear-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-50 disabled:pointer-events-none">
        {{ sending ? $t('Sending…') : $t('Send reset link') }}
      </button>
    </form>

    <NuxtLink to="/login" class="mt-6 block text-center text-sm text-gray-500 hover:text-gray-800">← {{ $t('Back to sign in') }}</NuxtLink>
  </AuthCard>
</template>

<script setup>
definePageMeta({ layout: 'blank', middleware: 'guest' })
useHead({ title: 'Forgot password — Shikkhaloy' })

const { $api } = useNuxtApp()
const { t } = useLang()
const { config } = useInstitution()
const email = ref('')
const sending = ref(false)
const sent = ref('')
const error = ref('')

const submit = async () => {
  error.value = ''
  sending.value = true
  try {
    sent.value = (await $api('/auth/forgot-password', { method: 'POST', body: { email: email.value } })).message
  } catch (err) {
    error.value = err?.status === 429
      ? t('Too many attempts. Please wait a minute and try again.')
      : (err?.data?.message || t('Could not send the link. Please try again.'))
  } finally {
    sending.value = false
  }
}
</script>
