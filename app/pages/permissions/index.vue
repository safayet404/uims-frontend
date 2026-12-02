<template>
    <div class="space-y-5">

        <!-- Header -->
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-xl font-bold text-gray-900">{{ $t('Permissions') }}</h2>
                <p class="text-sm text-gray-500 mt-0.5">{{ $t('All system permissions grouped by module') }}</p>
                <p class="text-sm text-gray-500 mt-1">{{ $t('Every institution uses the same list. Choose what each role may do on the Roles page.') }}</p>
            </div>
        </div>

        <!-- Search -->
        <div class="bg-white rounded-xl border border-gray-200 p-4">
            <div class="relative max-w-sm">
                <UIcon name="i-heroicons-magnifying-glass"
                    class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input v-model="search" @input="filterPerms" :placeholder="$t('Search permissions...')"
                    autocomplete="new-password" type="search"
                    class="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white" />
            </div>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="text-center py-12">
            <div class="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto">
            </div>
        </div>

        <!-- Grouped permissions -->
        <div v-else class="space-y-4">
            <div v-for="(perms, module) in filteredGrouped" :key="module"
                class="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div class="flex items-center justify-between px-5 py-3 bg-gray-50 border-b border-gray-200">
                    <div class="flex items-center gap-2">
                        <span class="text-sm font-bold text-gray-900 uppercase tracking-wide">{{ module }}</span>
                        <span class="text-xs text-gray-400">({{ perms.length }})</span>
                    </div>
                </div>
                <div class="divide-y divide-gray-50">
                    <div v-for="perm in perms" :key="perm.id"
                        class="flex items-center justify-between px-5 py-3 hover:bg-gray-50">
                        <div class="flex items-center gap-3">
                            <span
                                :class="['inline-flex px-2 py-0.5 text-xs font-medium rounded-full', actionColor(perm.action)]">
                                {{ $t(perm.action || '') }}
                            </span>
                            <span class="text-sm font-mono text-gray-700">{{ perm.name }}</span>
                        </div>
                    </div>
                </div>
            </div>
            <p v-if="!Object.keys(filteredGrouped).length" class="text-center text-gray-400 py-12">{{ $t('No permissions found') }}
            </p>
        </div>
    </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'

definePageMeta({ layout: 'dashboard', middleware: 'auth' })

const ui = useUiStore()
const api = useApi()

ui.setPageTitle('Permissions')

const permissions = ref([])
const loading = ref(false)
const search = ref('')




const grouped = computed(() => {
    const g = {}
    for (const p of permissions.value) {
        const parts = p.name.split('.')
        const module = parts[0] || 'general'
        const action = parts[1] || p.name
        if (!g[module]) g[module] = []
        g[module].push({ ...p, action })
    }
    return g
})

const filteredGrouped = computed(() => {
    if (!search.value) return grouped.value
    const s = search.value.toLowerCase()
    const g = {}
    for (const [mod, perms] of Object.entries(grouped.value)) {
        const filtered = perms.filter(p => p.name.includes(s) || mod.includes(s))
        if (filtered.length) g[mod] = filtered
    }
    return g
})

const filterPerms = () => { } // reactive computed handles it

const actionColor = (action) => ({
    read: 'text-blue-700 bg-blue-50',
    create: 'text-green-700 bg-green-50',
    edit: 'text-amber-700 bg-amber-50',
    delete: 'text-red-700 bg-red-50',
    export: 'text-purple-700 bg-purple-50',
    import: 'text-indigo-700 bg-indigo-50',
    approve: 'text-teal-700 bg-teal-50',
    reject: 'text-rose-700 bg-rose-50',
}[action] || 'text-gray-700 bg-gray-100')

const fetchPermissions = async () => {
    loading.value = true
    try {
        const res = await api.get('/permissions', { per_page: 200 })
        permissions.value = res.data || []
    } finally { loading.value = false }
}

onMounted(fetchPermissions)
</script>