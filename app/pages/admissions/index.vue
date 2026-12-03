<template>
    <div class="space-y-5">

        <!-- Header -->
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-xl font-bold text-gray-900">{{ $t('Admissions') }}</h2>
                <p class="text-sm text-gray-500 mt-0.5">{{ $t('Manage student applications and enrollment') }}</p>
            </div>
            <button @click="openCreate"
                class="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
                <UIcon name="i-heroicons-plus" class="w-4 h-4" /> {{ $t('New Application') }}
            </button>
        </div>

        <OnlineAdmissionForm />

        <!-- Pipeline stats -->
        <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div v-for="s in pipeline" :key="s.key" @click="filterByStatus(s.key)"
                :class="['bg-white rounded-xl border p-3 cursor-pointer transition-all hover:shadow-md', filters.status === s.key ? 'ring-2 ring-indigo-500' : 'border-gray-200']">
                <p :class="['text-xl font-bold', s.color]">{{ stats[s.key] || 0 }}</p>
                <p class="text-xs text-gray-500 mt-0.5">{{ $t(s.label) }}</p>
            </div>
        </div>

        <!-- Filters -->
        <div class="bg-white rounded-xl border border-gray-200 p-4">
            <div class="flex flex-wrap gap-3">
                <div class="flex-1 min-w-48 relative">
                    <UIcon name="i-heroicons-magnifying-glass"
                        class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input v-model="filters.search" @input="debouncedFetch" type="search" autocomplete="new-password"
                        :placeholder="$t('Search name, email, app number...')"
                        class="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white" />
                </div>
                <select v-model="filters.status" @change="fetchAdmissions"
                    class="w-40 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                    <option value="">{{ $t('All Status') }}</option>
                    <option value="applied">{{ $t('Applied') }}</option>
                    <option value="under_review">{{ $t('Under Review') }}</option>
                    <option value="shortlisted">{{ $t('Shortlisted') }}</option>
                    <option value="accepted">{{ $t('Accepted') }}</option>
                    <option value="rejected">{{ $t('Rejected') }}</option>
                    <option value="enrolled">{{ $t('Enrolled') }}</option>
                </select>
                <select v-if="!isUniversity" v-model="filters.class_level_id" @change="fetchAdmissions"
                    class="w-44 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                    <option value="">{{ $t('All classes') }}</option>
                    <option v-for="c in classLevels" :key="c.id" :value="c.id">{{ $t(c.name) }}</option>
                </select>
                <select v-else v-model="filters.department_id" @change="fetchAdmissions"
                    class="w-44 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                    <option value="">{{ $t('All Departments') }}</option>
                    <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.code }} — {{ d.name }}</option>
                </select>
                <button v-if="filters.search || filters.status || filters.department_id || filters.class_level_id" @click="clearFilters"
                    class="px-3 py-2 text-sm text-gray-500 hover:text-gray-700">{{ $t('Clear') }}</button>
            </div>
        </div>

        <!-- Table -->
        <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <TableSkeleton v-if="loading" />
            <div v-else-if="!admissions.length" class="p-12 text-center">
                <UIcon name="i-heroicons-document-plus" class="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p class="text-gray-500 mb-3">{{ $t('No applications found') }}</p>
                <button @click="openCreate"
                    class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">{{ $t('New Application') }}</button>
            </div>
            <table v-else class="w-full">
                <thead class="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{{ $t('Applicant') }}</th>
                        <th
                            class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">
                            {{ $t('App No.') }}</th>
                        <template v-if="isUniversity">
                        <th
                            class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                            {{ $t('Department') }}</th>
                        <th
                            class="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                            {{ $t('HSC GPA') }}</th>
                        <th
                            class="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">
                            {{ $t('Merit') }}</th>
                        <th
                            class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">
                            {{ $t('Semester') }}</th>
                        </template>
                        <template v-else>
                        <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">{{ $t('Class') }}</th>
                        <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">{{ $t('Guardian phone') }}</th>
                        <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">{{ $t('Applied on') }}</th>
                        </template>
                        <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{{ $t('Status') }}</th>
                        <th class="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">{{ $t('Actions') }}</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                    <tr v-for="a in admissions" :key="a.id" class="hover:bg-gray-50">
                        <td class="px-4 py-3">
                            <div>
                                <p class="text-sm font-semibold text-gray-900">
                                    {{ a.full_name }}
                                    <span v-if="a.source === 'online'" class="ml-1 rounded-full bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">{{ $t('Online') }}</span>
                                </p>
                                <p v-if="a.class_level && isUniversity" class="text-xs text-gray-500">{{ $t(a.class_level.name) }}</p>
                                <p class="text-xs text-gray-400">{{ a.email || a.father_name }}</p>
                            </div>
                        </td>
                        <td class="px-4 py-3 hidden sm:table-cell">
                            <span class="text-xs font-mono text-indigo-700">{{ a.application_number }}</span>
                        </td>
                        <template v-if="!isUniversity">
                        <td class="px-4 py-3 hidden md:table-cell">
                            <p class="text-xs font-medium text-gray-900">{{ a.class_level ? $t(a.class_level.name) : '—' }}</p>
                            <p v-if="a.hsc_group" class="text-xs text-gray-400">{{ $t(a.hsc_group) }}</p>
                        </td>
                        <td class="px-4 py-3 hidden md:table-cell"><span class="text-xs font-mono text-gray-700">{{ a.guardian_phone || '—' }}</span></td>
                        <td class="px-4 py-3 hidden lg:table-cell"><span class="text-xs text-gray-500">{{ a.created_at?.slice(0, 10) }}</span></td>
                        </template>
                        <template v-else>
                        <td class="px-4 py-3 hidden md:table-cell">
                            <p class="text-xs font-medium text-gray-900">{{ a.department?.code }}</p>
                            <p class="text-xs text-gray-400">{{ a.hsc_group }}</p>
                        </td>
                        <td class="px-4 py-3 text-center hidden md:table-cell">
                            <span :class="['text-sm font-bold', gpaColor(a.hsc_gpa)]">{{ a.hsc_gpa }}</span>
                        </td>
                        <td class="px-4 py-3 text-center hidden lg:table-cell">
                            <span class="text-sm font-bold text-gray-700">{{ a.merit_score }}</span>
                        </td>
                        <td class="px-4 py-3 hidden lg:table-cell">
                            <span class="text-xs text-gray-500">{{ a.semester }}</span>
                        </td>
                        </template>
                        <td class="px-4 py-3">
                            <span
                                :class="['inline-flex px-2 py-0.5 text-xs font-medium rounded-full', statusColor(a.status)]">
                                {{ $t(statusLabel(a.status)) }}
                            </span>
                        </td>
                        <td class="px-4 py-3">
                            <div class="flex items-center justify-end gap-1">
                                <button @click="viewApplication(a)"
                                    class="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                                    :title="$t('View')">
                                    <UIcon name="i-heroicons-eye" class="w-4 h-4" />
                                </button>
                                <button v-if="a.status === 'applied'" @click="quickAction(a, 'review')"
                                    class="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                                    :title="$t('Mark Under Review')">
                                    <UIcon name="i-heroicons-magnifying-glass" class="w-4 h-4" />
                                </button>
                                <button v-if="a.status === 'under_review'" @click="quickAction(a, 'shortlist')"
                                    class="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                                    :title="$t('Shortlist')">
                                    <UIcon name="i-heroicons-star" class="w-4 h-4" />
                                </button>
                                <button v-if="['under_review', 'shortlisted'].includes(a.status)" @click="openAccept(a)"
                                    class="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg"
                                    :title="$t('Accept')">
                                    <UIcon name="i-heroicons-check-circle" class="w-4 h-4" />
                                </button>
                                <button v-if="['applied', 'under_review', 'shortlisted'].includes(a.status)"
                                    @click="openReject(a)"
                                    class="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                    :title="$t('Reject')">
                                    <UIcon name="i-heroicons-x-circle" class="w-4 h-4" />
                                </button>
                                <button v-if="a.status === 'accepted'" @click="enrollApplicant(a)"
                                    class="px-2 py-1 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                                    :title="$t('Convert to Student')">
                                    {{ $t('Enroll') }}
                                </button>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>
            <div v-if="pagination.last_page > 1"
                class="border-t border-gray-100 px-4 py-3 flex items-center justify-between">
                <p class="text-sm text-gray-500">{{ $t('{a} total', { a: pagination.total }) }}</p>
                <div class="flex gap-1">
                    <button @click="changePage(pagination.current_page - 1)" :disabled="pagination.current_page === 1"
                        class="px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 rounded disabled:opacity-40">‹</button>
                    <button v-for="p in pageNumbers" :key="p" @click="changePage(p)"
                        :class="['px-3 py-1 text-sm rounded', p === pagination.current_page ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100']">{{
                            p }}</button>
                    <button @click="changePage(pagination.current_page + 1)"
                        :disabled="pagination.current_page === pagination.last_page"
                        class="px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 rounded disabled:opacity-40">›</button>
                </div>
            </div>
        </div>

        <!-- ── VIEW MODAL ── -->
        <Teleport to="body">
            <div v-if="showViewModal && viewingApp"
                class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                    @click.stop>
                    <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                        <div>
                            <h3 class="text-lg font-semibold text-gray-900">{{ viewingApp.full_name }}</h3>
                            <p class="text-xs font-mono text-indigo-600">{{ viewingApp.application_number }}</p>
                        </div>
                        <div class="flex items-center gap-2">
                            <span
                                :class="['inline-flex px-2 py-0.5 text-xs font-medium rounded-full', statusColor(viewingApp.status)]">{{ $t(statusLabel(viewingApp.status)) }}</span>
                            <button @click="showViewModal = false"
                                class="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                                <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                    <div class="p-6 space-y-5">
                        <!-- Academic scores -->
                        <div v-if="isUniversity" class="grid grid-cols-3 gap-3">
                            <div class="bg-blue-50 rounded-xl p-3 text-center">
                                <p :class="['text-2xl font-bold', gpaColor(viewingApp.ssc_gpa)]">{{ viewingApp.ssc_gpa
                                }}</p>
                                <p class="text-xs text-gray-500 mt-0.5">{{ $t('SSC GPA') }}</p>
                            </div>
                            <div class="bg-indigo-50 rounded-xl p-3 text-center">
                                <p :class="['text-2xl font-bold', gpaColor(viewingApp.hsc_gpa)]">{{ viewingApp.hsc_gpa
                                }}</p>
                                <p class="text-xs text-gray-500 mt-0.5">{{ $t('HSC GPA') }}</p>
                            </div>
                            <div class="bg-purple-50 rounded-xl p-3 text-center">
                                <p class="text-2xl font-bold text-purple-700">{{ viewingApp.merit_score }}</p>
                                <p class="text-xs text-gray-500 mt-0.5">{{ $t('Merit Score') }}</p>
                            </div>
                        </div>

                        <!-- Details grid -->
                        <div class="grid grid-cols-2 gap-3">
                            <div v-for="f in viewFields" :key="f.label" class="bg-gray-50 rounded-lg p-3">
                                <p class="text-xs text-gray-400 mb-0.5">{{ $t(f.label) }}</p>
                                <p class="text-sm font-medium text-gray-900">{{ f.value || '—' }}</p>
                            </div>
                        </div>

                        <!-- Academic background -->
                        <div class="bg-gray-50 rounded-xl p-4">
                            <p class="text-xs font-semibold text-gray-600 mb-3">{{ $t('Academic Background') }}</p>
                            <div class="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('SSC Board') }}</p>
                                    <p class="font-medium">{{ viewingApp.ssc_board }} ({{ viewingApp.ssc_year }})</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('HSC Board') }}</p>
                                    <p class="font-medium">{{ viewingApp.hsc_board }} ({{ viewingApp.hsc_year }})</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('HSC Group') }}</p>
                                    <p class="font-medium">{{ viewingApp.hsc_group }}</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('Quota') }}</p>
                                    <p class="font-medium capitalize">{{ $t(viewingApp.quota || 'General') }}</p>
                                </div>
                            </div>
                        </div>

                        <!-- Guardian info -->
                        <div class="bg-gray-50 rounded-xl p-4">
                            <p class="text-xs font-semibold text-gray-600 mb-3">{{ $t('Guardian Information') }}</p>
                            <div class="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('Father') }}</p>
                                    <p class="font-medium">{{ viewingApp.father_name || '—' }}</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('Mother') }}</p>
                                    <p class="font-medium">{{ viewingApp.mother_name || '—' }}</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('Guardian Phone') }}</p>
                                    <p class="font-medium">{{ viewingApp.guardian_phone || '—' }}</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('Guardian Email') }}</p>
                                    <p class="font-medium break-all">{{ viewingApp.guardian_email || '—' }}</p>
                                </div>
                                <div>
                                    <p class="text-xs text-gray-400">{{ $t('Family Income') }}</p>
                                    <p class="font-medium">৳{{ viewingApp.family_income ?
                                        Number(viewingApp.family_income).toLocaleString() : '—' }}</p>
                                </div>
                            </div>
                        </div>

                        <!-- Rejection reason -->
                        <div v-if="viewingApp.rejection_reason" class="bg-red-50 rounded-xl p-4">
                            <p class="text-xs font-semibold text-red-700 mb-1">{{ $t('Rejection Reason') }}</p>
                            <p class="text-sm text-red-600">{{ viewingApp.rejection_reason }}</p>
                        </div>

                        <!-- Action buttons -->
                        <div class="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                            <button v-if="viewingApp.status === 'applied'"
                                @click="quickAction(viewingApp, 'review'); showViewModal = false"
                                class="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100">{{ $t('Mark Under Review') }}</button>
                            <button v-if="viewingApp.status === 'under_review'"
                                @click="quickAction(viewingApp, 'shortlist'); showViewModal = false"
                                class="px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 rounded-lg hover:bg-amber-100">{{ $t('Shortlist') }}</button>
                            <button v-if="['under_review', 'shortlisted'].includes(viewingApp.status)"
                                @click="showViewModal = false; openAccept(viewingApp)"
                                class="px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 rounded-lg hover:bg-green-100">{{ $t('Accept') }}</button>
                            <button v-if="['applied', 'under_review', 'shortlisted'].includes(viewingApp.status)"
                                @click="showViewModal = false; openReject(viewingApp)"
                                class="px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 rounded-lg hover:bg-red-100">{{ $t('Reject') }}</button>
                            <button v-if="viewingApp.status === 'accepted'"
                                @click="showViewModal = false; enrollApplicant(viewingApp)"
                                class="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 ml-auto">{{ $t('Enroll as Student') }}</button>
                        </div>
                    </div>
                </div>
            </div>
        </Teleport>

        <!-- ── CREATE/EDIT MODAL ── -->
        <Teleport to="body">
            <div v-if="showModal" class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                    @click.stop>
                    <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                        <h3 class="text-lg font-semibold text-gray-900">{{ $t('New Application') }}</h3>
                        <button @click="showModal = false"
                            class="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
                        </button>
                    </div>
                    <div class="p-6 space-y-5">
                        <input type="text" style="display:none" autocomplete="username" />

                        <!-- Personal -->
                        <div>
                            <h4 class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">{{ $t('Personal Information') }}</h4>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('First Name *') }}</label>
                                    <input v-model="form.first_name" autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                    <p v-if="errors.first_name" class="text-red-500 text-xs mt-1">{{ errors.first_name
                                    }}</p>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Last Name *') }}</label>
                                    <input v-model="form.last_name" autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ isUniversity ? $t('Email *') : $t('Email') }}</label>
                                    <input v-model="form.email" type="text" inputmode="email"
                                        autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                    <p v-if="errors.email" class="text-red-500 text-xs mt-1">{{ errors.email }}</p>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Phone') }}</label>
                                    <input v-model="form.phone" autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Gender') }}</label>
                                    <select v-model="form.gender"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                        <option value="">{{ $t('Select') }}</option>
                                        <option value="male">{{ $t('Male') }}</option>
                                        <option value="female">{{ $t('Female') }}</option>
                                        <option value="other">{{ $t('Other') }}</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Date of Birth') }}</label>
                                    <input v-model="form.date_of_birth" type="text" placeholder="YYYY-MM-DD"
                                        autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                            </div>
                        </div>

                        <!-- Academic -->
                        <div v-if="isUniversity">
                            <h4 class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">{{ $t('Academic Background') }}</h4>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('SSC GPA') }}</label>
                                    <input v-model="form.ssc_gpa" type="number" step="0.01" min="0" max="5"
                                        autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('HSC GPA') }}</label>
                                    <input v-model="form.hsc_gpa" type="number" step="0.01" min="0" max="5"
                                        autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('HSC Group') }}</label>
                                    <select v-model="form.hsc_group"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                        <option value="">{{ $t('Select') }}</option>
                                        <option value="Science">{{ $t('Science') }}</option>
                                        <option value="Commerce">{{ $t('Commerce') }}</option>
                                        <option value="Arts">{{ $t('Arts') }}</option>
                                        <option value="Vocational">{{ $t('Vocational') }}</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('HSC Year') }}</label>
                                    <input v-model="form.hsc_year" autocomplete="new-password" placeholder="2024"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                            </div>
                        </div>

                        <!-- Guardian -->
                        <div>
                            <h4 class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">{{ $t('Guardian') }}</h4>
                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Father\'s name') }}</label>
                                    <input v-model="form.father_name" autocomplete="new-password" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Guardian phone') }}</label>
                                    <input v-model="form.guardian_phone" type="tel" autocomplete="new-password" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Guardian email') }}</label>
                                    <input v-model="form.guardian_email" type="email" autocomplete="new-password" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                            </div>
                        </div>

                        <!-- Application: schools and coaching centres take a class, not a department -->
                        <div v-if="!isUniversity">
                            <h4 class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">{{ $t('Application Details') }}</h4>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Class *') }}</label>
                                    <select v-model="form.class_level_id"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                        <option value="">{{ $t('Select') }}</option>
                                        <option v-for="c in classLevels" :key="c.id" :value="c.id">{{ $t(c.name) }}</option>
                                    </select>
                                    <p v-if="errors.class_level_id" class="text-red-500 text-xs mt-1">{{ $t(errors.class_level_id) }}</p>
                                </div>
                                <div v-if="classLevels.find(c => c.id === form.class_level_id)?.has_streams">
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Group') }}</label>
                                    <select v-model="form.hsc_group"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                        <option value="">{{ $t('Select') }}</option>
                                        <option value="Science">{{ $t('Science') }}</option>
                                        <option value="Commerce">{{ $t('Commerce') }}</option>
                                        <option value="Arts">{{ $t('Arts') }}</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Year') }}</label>
                                    <input v-model="form.academic_year" autocomplete="new-password"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                            </div>
                        </div>
                        <div v-else>
                            <h4 class="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">{{ $t('Application Details') }}</h4>
                            <div class="grid grid-cols-2 gap-4">
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Department *') }}</label>
                                    <select v-model="form.department_id"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                        <option value="">{{ $t('Select') }}</option>
                                        <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.code }} — {{
                                            d.name }}</option>
                                    </select>
                                    <p v-if="errors.department_id" class="text-red-500 text-xs mt-1">{{
                                        errors.department_id }}</p>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Program') }}</label>
                                    <select v-model="form.program_id"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                        <option value="">{{ $t('Select') }}</option>
                                        <option v-for="p in programs" :key="p.id" :value="p.id">{{ p.code }}</option>
                                    </select>
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Semester *') }}</label>
                                    <input v-model="form.semester" autocomplete="new-password" :placeholder="$t('Spring 2025')"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                                <div>
                                    <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Academic Year *') }}</label>
                                    <input v-model="form.academic_year" autocomplete="new-password"
                                        placeholder="2024-2025"
                                        class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
                        <button @click="showModal = false"
                            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">{{ $t('Cancel') }}</button>
                        <button @click="handleSubmit" :disabled="saving"
                            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                            {{ saving ? $t('Submitting...') : $t('Submit Application') }}
                        </button>
                    </div>
                </div>
            </div>
        </Teleport>

        <!-- ACCEPT MODAL -->
        <Teleport to="body">
            <div v-if="showAcceptModal" class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-md" @click.stop>
                    <div class="px-6 py-4 border-b border-gray-100">
                        <h3 class="text-lg font-semibold text-green-700">{{ $t('Accept Application') }}</h3>
                    </div>
                    <div class="p-6 space-y-3">
                        <p class="text-sm text-gray-600">{{ $t("Accept {name}'s application for {dept}?", { name: acceptingApp?.full_name, dept: acceptingApp?.department?.code }) }}</p>
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Remarks (optional)') }}</label>
                            <textarea v-model="acceptRemarks" rows="2"
                                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 resize-none"></textarea>
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
                        <button @click="showAcceptModal = false"
                            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">{{ $t('Cancel') }}</button>
                        <button @click="handleAccept" :disabled="actioning"
                            class="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50">
                            {{ actioning ? $t('Accepting...') : $t('Accept') }}
                        </button>
                    </div>
                </div>
            </div>
        </Teleport>

        <CredentialsModal :credentials="credentials" @close="credentials = null" />

        <!-- REJECT MODAL -->
        <Teleport to="body">
            <div v-if="showRejectModal" class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-md" @click.stop>
                    <div class="px-6 py-4 border-b border-gray-100">
                        <h3 class="text-lg font-semibold text-red-600">{{ $t('Reject Application') }}</h3>
                    </div>
                    <div class="p-6 space-y-3">
                        <p class="text-sm text-gray-600">{{ $t("Reject {name}'s application?", { name: rejectingApp?.full_name }) }}</p>
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Reason *') }}</label>
                            <textarea v-model="rejectReason" rows="3" :placeholder="$t('Provide a reason for rejection...')"
                                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 resize-none"></textarea>
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
                        <button @click="showRejectModal = false"
                            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">{{ $t('Cancel') }}</button>
                        <button @click="handleReject" :disabled="actioning"
                            class="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50">
                            {{ actioning ? $t('Rejecting...') : $t('Reject') }}
                        </button>
                    </div>
                </div>
            </div>
        </Teleport>

    </div>
</template>

<script setup>
import { useUiStore } from '~/stores/ui'
const { t } = useLang()
const { ask } = useConfirm()

definePageMeta({ layout: 'dashboard', middleware: 'auth' })

const ui = useUiStore()
const { isUniversity } = useInstitution()
const api = useApi()
const toast = useToast()

ui.setPageTitle('Admissions')

const admissions = ref([])
const departments = ref([])
const programs = ref([])
const stats = ref({})
const loading = ref(false)
const saving = ref(false)
const actioning = ref(false)
const pagination = ref({ total: 0, current_page: 1, last_page: 1 })

const showModal = ref(false)
const showViewModal = ref(false)
const showAcceptModal = ref(false)
// Login details of a just-enrolled student; the temporary password is never shown again
const credentials = ref(null)
const showRejectModal = ref(false)

const viewingApp = ref(null)
const acceptingApp = ref(null)
const rejectingApp = ref(null)
const acceptRemarks = ref('')
const rejectReason = ref('')
const errors = ref({})

const filters = reactive({ search: '', status: '', department_id: '', class_level_id: '', page: 1 })
const classLevels = ref([])
const form = reactive({ first_name: '', last_name: '', email: '', phone: '', gender: '', date_of_birth: '', ssc_gpa: '', hsc_gpa: '', hsc_group: '', hsc_year: '', father_name: '', guardian_phone: '', guardian_email: '', department_id: '', program_id: '', class_level_id: '', semester: 'Spring 2025', academic_year: '2024-2025' })

const pipeline = [
    { key: 'total', label: 'Total', color: 'text-gray-900' },
    { key: 'applied', label: 'Applied', color: 'text-blue-600' },
    { key: 'under_review', label: 'Reviewing', color: 'text-indigo-600' },
    { key: 'shortlisted', label: 'Shortlisted', color: 'text-amber-600' },
    { key: 'accepted', label: 'Accepted', color: 'text-green-600' },
    { key: 'rejected', label: 'Rejected', color: 'text-red-600' },
    { key: 'enrolled', label: 'Enrolled', color: 'text-purple-600' },
]

const pageNumbers = computed(() => { const p = []; for (let i = Math.max(1, pagination.value.current_page - 2); i <= Math.min(pagination.value.last_page, pagination.value.current_page + 2); i++) p.push(i); return p })

const viewFields = computed(() => !viewingApp.value ? [] : [
    { label: 'Email', value: viewingApp.value.email },
    { label: 'Phone', value: viewingApp.value.phone },
    { label: 'Gender', value: viewingApp.value.gender },
    { label: 'DOB', value: viewingApp.value.date_of_birth },
    { label: 'Class', value: viewingApp.value.class_level?.name },
    { label: 'Guardian phone', value: viewingApp.value.guardian_phone },
    ...(isUniversity.value ? [
        { label: 'Department', value: viewingApp.value.department?.name },
        { label: 'Program', value: viewingApp.value.program?.code },
        { label: 'Semester', value: viewingApp.value.semester },
    ] : [{ label: 'Year', value: viewingApp.value.academic_year }]),
    { label: 'Nationality', value: viewingApp.value.nationality },
    { label: 'Blood Group', value: viewingApp.value.blood_group },
    { label: 'Religion', value: viewingApp.value.religion },
])

const statusLabel = (s) => ({ applied: 'Applied', under_review: 'Under Review', shortlisted: 'Shortlisted', accepted: 'Accepted', rejected: 'Rejected', enrolled: 'Enrolled', cancelled: 'Cancelled' }[s] || s)
const statusColor = (s) => ({ applied: 'text-blue-700 bg-blue-50', under_review: 'text-indigo-700 bg-indigo-50', shortlisted: 'text-amber-700 bg-amber-50', accepted: 'text-green-700 bg-green-50', rejected: 'text-red-700 bg-red-50', enrolled: 'text-purple-700 bg-purple-50' }[s] || 'text-gray-600 bg-gray-100')
const gpaColor = (gpa) => !gpa ? 'text-gray-400' : gpa >= 4.5 ? 'text-green-600' : gpa >= 3.5 ? 'text-blue-600' : gpa >= 2.5 ? 'text-yellow-600' : 'text-red-600'

let searchTimer = null
const debouncedFetch = () => { clearTimeout(searchTimer); searchTimer = setTimeout(fetchAdmissions, 400) }

const filterByStatus = (key) => {
    filters.status = key === 'total' ? '' : (filters.status === key ? '' : key)
    fetchAdmissions()
}

const fetchAdmissions = async () => {
    loading.value = true
    try {
        const res = await api.get('/admissions', { search: filters.search || undefined, status: filters.status || undefined, department_id: filters.department_id || undefined, class_level_id: filters.class_level_id || undefined, page: filters.page })
        admissions.value = res.data || []
        pagination.value = res.pagination || { total: 0, current_page: 1, last_page: 1 }
    } finally { loading.value = false }
}

const fetchStats = async () => { try { const r = await api.get('/admissions/stats'); stats.value = r.data || {} } catch { } }
const fetchDepartments = async () => {
    // Schools and coaching centres: applicants choose a class
    if (!isUniversity.value) {
        try { const r = await api.get('/class-levels'); classLevels.value = r.data || [] } catch { }
        return
    }
    try { const r = await api.get('/departments', { all: true }); departments.value = r.data || [] } catch { }
}
const fetchPrograms = async () => { try { const r = await api.get('/programs', { all: true }); programs.value = r.data || [] } catch { } }

const changePage = (p) => { filters.page = p; fetchAdmissions() }
const clearFilters = () => { Object.assign(filters, { search: '', status: '', department_id: '', class_level_id: '', page: 1 }); fetchAdmissions() }

const openCreate = () => {
    errors.value = {}
    Object.assign(form, { first_name: '', last_name: '', email: '', phone: '', gender: '', date_of_birth: '', ssc_gpa: '', hsc_gpa: '', hsc_group: '', hsc_year: '', father_name: '', guardian_phone: '', guardian_email: '', department_id: '', program_id: '', class_level_id: '', semester: isUniversity.value ? 'Spring 2025' : '', academic_year: isUniversity.value ? '2024-2025' : String(new Date().getFullYear()) })
    showModal.value = true
}

const handleSubmit = async () => {
    errors.value = {}
    if (!form.first_name) { errors.value.first_name = 'Required'; return }
    // Departments and programs only exist at universities; schools and coaching centres take a class
    if (isUniversity.value) {
        if (!form.email) { errors.value.email = 'Required'; return }
        if (!form.department_id) { errors.value.department_id = 'Required'; return }
    } else if (!form.class_level_id) { errors.value.class_level_id = 'Required'; return }
    saving.value = true
    try {
        await api.post('/admissions', form)
        toast.add({ title: t('Application submitted'), color: 'success' })
        showModal.value = false; fetchAdmissions(); fetchStats()
    } catch (err) {
        const errs = err?.data?.errors || {}
        errors.value = Object.fromEntries(Object.entries(errs).map(([k, v]) => [k, v[0]]))
        if (err?.data?.message) toast.add({ title: err.data.message, color: 'error' })
    } finally { saving.value = false }
}

const viewApplication = async (a) => {
    viewingApp.value = a; showViewModal.value = true
    try { const res = await api.get(`/admissions/${a.id}`); viewingApp.value = res.data } catch { }
}

const quickAction = async (a, action) => {
    try {
        await api.patch(`/admissions/${a.id}/${action}`)
        toast.add({ title: `Status updated`, color: 'success' })
        fetchAdmissions(); fetchStats()
    } catch (err) {
        toast.add({ title: err?.data?.message || t('Failed to update status'), color: 'error' })
    }
}

const openAccept = (a) => { acceptingApp.value = a; acceptRemarks.value = ''; showAcceptModal.value = true }
const openReject = (a) => { rejectingApp.value = a; rejectReason.value = ''; showRejectModal.value = true }

const handleAccept = async () => {
    actioning.value = true
    try {
        await api.patch(`/admissions/${acceptingApp.value.id}/accept`, { remarks: acceptRemarks.value })
        toast.add({ title: t('Application accepted'), color: 'success' })
        showAcceptModal.value = false; fetchAdmissions(); fetchStats()
    } finally { actioning.value = false }
}

const handleReject = async () => {
    if (!rejectReason.value) { toast.add({ title: t('Provide a reason'), color: 'error' }); return }
    actioning.value = true
    try {
        await api.patch(`/admissions/${rejectingApp.value.id}/reject`, { reason: rejectReason.value })
        toast.add({ title: t('Application rejected'), color: 'success' })
        showRejectModal.value = false; fetchAdmissions(); fetchStats()
    } finally { actioning.value = false }
}

const enrollApplicant = async (a) => {
    if (!await ask(t('Enroll {name} as a student? This will create a user account and student profile.', { name: a.full_name }), { title: 'Enroll as Student', confirmLabel: 'Enroll' })) return
    try {
        const res = await api.post(`/admissions/${a.id}/enroll`)
        credentials.value = { name: a.full_name, ...res.credentials }
        fetchAdmissions(); fetchStats()
    } catch { /* useApi already shows the error */ }
}

onMounted(async () => {
    await Promise.all([fetchAdmissions(), fetchStats(), fetchDepartments(), fetchPrograms()])
})
</script>