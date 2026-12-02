<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-xl font-bold text-gray-900">{{ isCoaching ? $t('My Batches') : $t('My Sections') }}</h2>
      <p class="text-sm text-gray-500 mt-1">{{ $t("Where you teach, and whether today's attendance is done") }}</p>
    </div>
    <TeachingGroups />
  </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth', roles: ['faculty'] })
const { isCoaching } = useInstitution()
useUiStore().setPageTitle(isCoaching.value ? 'My Batches' : 'My Sections')
</script>
