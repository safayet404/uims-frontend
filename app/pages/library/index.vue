<template>
    <div class="space-y-5">
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-xl font-bold text-gray-900">{{ $t('Library') }}</h2>
                <p class="text-sm text-gray-500 mt-0.5">{{ $t('Manage books, members and borrowing') }}</p>
            </div>
            <div class="flex gap-2">
                <button v-if="activeTab === 'books' && can('library.create')" @click="openAddBook"
                    class="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
                    <UIcon name="i-heroicons-plus" class="w-4 h-4" /> {{ $t('Add Book') }}
                </button>
                <button v-if="activeTab === 'issues' && can('library.issue')" @click="showIssueModal = true"
                    class="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
                    <UIcon name="i-heroicons-arrow-up-tray" class="w-4 h-4" /> {{ $t('Issue Book') }}
                </button>
                <button v-if="activeTab === 'members' && can('library.create')" @click="showMemberModal = true"
                    class="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
                    <UIcon name="i-heroicons-user-plus" class="w-4 h-4" /> {{ $t('Add Member') }}
                </button>
            </div>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-white rounded-xl border border-gray-200 p-4">
                <p class="text-2xl font-bold text-gray-900">{{ stats.total_titles || 0 }}</p>
                <p class="text-xs text-gray-500 mt-0.5">{{ $t('Total Titles') }}</p>
                <p class="text-xs text-indigo-500 mt-0.5">{{ $t('{a} copies', { a: stats.total_books || 0 }) }}</p>
            </div>
            <div class="bg-green-50 rounded-xl border border-green-200 p-4">
                <p class="text-2xl font-bold text-green-600">{{ stats.available_books || 0 }}</p>
                <p class="text-xs text-gray-500 mt-0.5">{{ $t('Available') }}</p>
            </div>
            <div class="bg-amber-50 rounded-xl border border-amber-200 p-4">
                <p class="text-2xl font-bold text-amber-600">{{ stats.currently_issued || 0 }}</p>
                <p class="text-xs text-gray-500 mt-0.5">{{ $t('Issued') }}</p>
                <p v-if="stats.overdue" class="text-xs text-red-500 mt-0.5">{{ $t('{a} overdue', { a: stats.overdue }) }}</p>
            </div>
            <div class="bg-indigo-50 rounded-xl border border-indigo-200 p-4">
                <p class="text-2xl font-bold text-indigo-600">{{ stats.total_members || 0 }}</p>
                <p class="text-xs text-gray-500 mt-0.5">{{ $t('Active Members') }}</p>
            </div>
        </div>

        <!-- Tabs -->
        <div class="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
            <button v-for="tab in visibleTabs" :key="tab.key" @click="activeTab = tab.key"
                :class="['px-4 py-2 text-sm font-medium rounded-lg transition-colors', activeTab === tab.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700']">
                {{ $t(tab.label) }}
            </button>
        </div>

        <!-- BOOKS TAB -->
        <div v-if="activeTab === 'books'" class="space-y-4">
            <div class="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3">
                <div class="flex-1 min-w-48 relative">
                    <UIcon name="i-heroicons-magnifying-glass"
                        class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input v-model="bookFilters.search" @input="debouncedFetchBooks" type="search"
                        autocomplete="new-password" :placeholder="$t('Title, author, ISBN...')"
                        class="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white" />
                </div>
                <select v-model="bookFilters.category" @change="fetchBooks"
                    class="w-36 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                    <option value="">{{ $t('All Categories') }}</option>
                    <option value="textbook">{{ $t('Textbook') }}</option>
                    <option value="reference">{{ $t('Reference') }}</option>
                    <option value="fiction">{{ $t('Fiction') }}</option>
                    <option value="journal">{{ $t('Journal') }}</option>
                    <option value="thesis">{{ $t('Thesis') }}</option>
                    <option value="magazine">{{ $t('Magazine') }}</option>
                    <option value="other">{{ $t('Other') }}</option>
                </select>
                <select v-if="isUniversity" v-model="bookFilters.department_id" @change="fetchBooks"
                    class="w-40 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                    <option value="">{{ $t('All Departments') }}</option>
                    <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.code }}</option>
                </select>
                <label class="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                    <input type="checkbox" v-model="bookFilters.available" @change="fetchBooks" class="rounded" />
                    {{ $t('Available only') }}
                </label>
            </div>

            <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div v-if="loadingBooks" class="p-8 text-center">
                    <div
                        class="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto">
                    </div>
                </div>
                <table v-else class="w-full">
                    <thead class="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{{ $t('Book') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">
                                {{ $t('Author') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                                {{ $t('Category') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                                {{ $t('Shelf') }}</th>
                            <th
                                class="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">
                                {{ $t('Copies') }}</th>
                            <th class="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">{{ $t('Avail.') }}</th>
                            <th class="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">{{ $t('Actions') }}</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        <tr v-for="b in books" :key="b.id" class="hover:bg-gray-50">
                            <td class="px-4 py-3">
                                <p class="text-sm font-semibold text-gray-900">{{ b.title }}</p>
                                <p v-if="b.isbn" class="text-xs font-mono text-gray-400">{{ b.isbn }}</p>
                            </td>
                            <td class="px-4 py-3 hidden sm:table-cell">
                                <p class="text-xs text-gray-600">{{ b.author }}</p>
                                <p class="text-xs text-gray-400">{{ b.publish_year }}</p>
                            </td>
                            <td class="px-4 py-3 hidden md:table-cell"><span
                                    :class="['inline-flex px-2 py-0.5 text-xs font-medium rounded-full capitalize', categoryColor(b.category)]">{{ $t(b.category || '') }}</span></td>
                            <td class="px-4 py-3 hidden md:table-cell"><span class="text-xs font-mono text-gray-600">{{
                                b.shelf_location || '—' }}</span></td>
                            <td class="px-4 py-3 text-center hidden lg:table-cell"><span
                                    class="text-sm font-medium text-gray-700">{{ b.total_copies }}</span></td>
                            <td class="px-4 py-3 text-center"><span
                                    :class="['text-sm font-bold', b.available_copies > 0 ? 'text-green-600' : 'text-red-500']">{{
                                        b.available_copies }}</span></td>
                            <td class="px-4 py-3">
                                <div class="flex items-center justify-end gap-1">
                                    <button v-if="can('library.edit')" @click="openEditBook(b)"
                                        class="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg">
                                        <UIcon name="i-heroicons-pencil-square" class="w-4 h-4" />
                                    </button>
                                    <button v-if="can('library.delete')" @click="deleteBook(b)"
                                        class="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                                        <UIcon name="i-heroicons-trash" class="w-4 h-4" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                        <tr v-if="!books.length">
                            <td colspan="7" class="px-4 py-12 text-center text-gray-400 text-sm">{{ $t('No books found') }}</td>
                        </tr>
                    </tbody>
                </table>
                <div v-if="bookPagination.last_page > 1"
                    class="border-t border-gray-100 px-4 py-3 flex items-center justify-between">
                    <p class="text-sm text-gray-500">{{ $t('{a} titles', { a: bookPagination.total }) }}</p>
                    <div class="flex gap-1">
                        <button @click="changeBookPage(bookPagination.current_page - 1)"
                            :disabled="bookPagination.current_page === 1"
                            class="px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 rounded disabled:opacity-40">‹</button>
                        <button v-for="p in bookPageNumbers" :key="p" @click="changeBookPage(p)"
                            :class="['px-3 py-1 text-sm rounded', p === bookPagination.current_page ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100']">{{
                                p }}</button>
                        <button @click="changeBookPage(bookPagination.current_page + 1)"
                            :disabled="bookPagination.current_page === bookPagination.last_page"
                            class="px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 rounded disabled:opacity-40">›</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- ISSUES TAB -->
        <div v-if="activeTab === 'issues'" class="space-y-4">
            <div class="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap gap-3">
                <select v-model="issueFilters.status" @change="fetchIssues"
                    class="w-36 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white">
                    <option value="">{{ $t('All Status') }}</option>
                    <option value="issued">{{ $t('Issued') }}</option>
                    <option value="returned">{{ $t('Returned') }}</option>
                    <option value="overdue">{{ $t('Overdue') }}</option>
                </select>
                <label class="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                    <input type="checkbox" v-model="issueFilters.overdue" @change="fetchIssues" class="rounded" />
                    {{ $t('Overdue only') }}
                </label>
            </div>
            <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div v-if="loadingIssues" class="p-8 text-center">
                    <div
                        class="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto">
                    </div>
                </div>
                <table v-else class="w-full">
                    <thead class="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{{ $t('Book') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">
                                {{ $t('Member') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                                {{ $t('Issued') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                                {{ $t('Due') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">
                                {{ $t('Fine') }}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{{ $t('Status') }}</th>
                            <th class="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">{{ $t('Action') }}</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        <tr v-for="issue in issues" :key="issue.id"
                            :class="['hover:bg-gray-50', issue.status === 'overdue' ? 'bg-red-50/30' : '']">
                            <td class="px-4 py-3">
                                <p class="text-sm font-semibold text-gray-900 truncate max-w-36">{{ issue.book?.title }}
                                </p>
                                <p class="text-xs text-gray-400">{{ issue.book?.isbn }}</p>
                            </td>
                            <td class="px-4 py-3 hidden sm:table-cell">
                                <div class="flex items-center gap-2">
                                    <img :src="issue.member?.avatar_url" class="w-6 h-6 rounded-full object-cover" />
                                    <div>
                                        <p class="text-xs font-medium text-gray-900">{{ issue.member?.name }}</p>
                                        <p class="text-xs font-mono text-gray-400">{{ issue.member?.member_id }}</p>
                                    </div>
                                </div>
                            </td>
                            <td class="px-4 py-3 hidden md:table-cell"><span class="text-xs text-gray-600">{{
                                issue.issue_date }}</span></td>
                            <td class="px-4 py-3 hidden md:table-cell">
                                <span
                                    :class="['text-xs font-medium', issue.status === 'overdue' ? 'text-red-600' : 'text-gray-600']">{{
                                        issue.due_date }}</span>
                                <p v-if="issue.days_overdue > 0" class="text-xs text-red-500">{{ $t('{a}d overdue', { a: issue.days_overdue }) }}</p>
                            </td>
                            <td class="px-4 py-3 hidden lg:table-cell">
                                <div v-if="issue.fine_amount > 0 || issue.estimated_fine > 0">
                                    <p class="text-xs font-bold text-red-600">৳{{ issue.fine_amount > 0 ?
                                        issue.fine_amount : issue.estimated_fine }}</p>
                                    <p v-if="issue.fine_paid" class="text-xs text-green-600">{{ $t('Paid') }}</p>
                                </div>
                                <span v-else class="text-xs text-gray-300">—</span>
                            </td>
                            <td class="px-4 py-3"><span
                                    :class="['inline-flex px-2 py-0.5 text-xs font-medium rounded-full capitalize', issueStatusColor(issue.status)]">{{ $t(issue.status || '') }}</span></td>
                            <td class="px-4 py-3 text-right">
                                <button v-if="issue.status !== 'returned' && can('library.return')" @click="openReturn(issue)"
                                    class="px-2 py-1 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700">{{ $t('Return') }}</button>
                            </td>
                        </tr>
                        <tr v-if="!issues.length">
                            <td colspan="7" class="px-4 py-12 text-center text-gray-400 text-sm">{{ $t('No issues found') }}</td>
                        </tr>
                    </tbody>
                </table>
                <div v-if="issuePagination.last_page > 1"
                    class="border-t border-gray-100 px-4 py-3 flex items-center justify-between">
                    <p class="text-sm text-gray-500">{{ $t('{a} records', { a: issuePagination.total }) }}</p>
                    <div class="flex gap-1">
                        <button @click="changeIssuePage(issuePagination.current_page - 1)"
                            :disabled="issuePagination.current_page === 1"
                            class="px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 rounded disabled:opacity-40">‹</button>
                        <button v-for="p in issuePageNumbers" :key="p" @click="changeIssuePage(p)"
                            :class="['px-3 py-1 text-sm rounded', p === issuePagination.current_page ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100']">{{
                                p }}</button>
                        <button @click="changeIssuePage(issuePagination.current_page + 1)"
                            :disabled="issuePagination.current_page === issuePagination.last_page"
                            class="px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 rounded disabled:opacity-40">›</button>
                    </div>
                </div>
            </div>
        </div>

        <!-- MEMBERS TAB -->
        <div v-if="activeTab === 'members'" class="space-y-4">
            <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div v-if="loadingMembers" class="p-8 text-center">
                    <div
                        class="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto">
                    </div>
                </div>
                <table v-else class="w-full">
                    <thead class="bg-gray-50 border-b border-gray-200">
                        <tr>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{{ $t('Member') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden sm:table-cell">
                                ID</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                                {{ $t('Type') }}</th>
                            <th
                                class="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">
                                {{ $t('Max Books') }}</th>
                            <th
                                class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">
                                {{ $t('Expires') }}</th>
                            <th class="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{{ $t('Status') }}</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        <tr v-for="m in members" :key="m.id" class="hover:bg-gray-50">
                            <td class="px-4 py-3">
                                <div class="flex items-center gap-2">
                                    <img :src="m.user?.avatar_url" class="w-8 h-8 rounded-full object-cover" />
                                    <div>
                                        <p class="text-sm font-semibold text-gray-900">{{ m.user?.name }}</p>
                                        <p class="text-xs text-gray-400">{{ m.user?.email }}</p>
                                    </div>
                                </div>
                            </td>
                            <td class="px-4 py-3 hidden sm:table-cell"><span
                                    class="text-xs font-mono text-indigo-700">{{ m.member_id }}</span></td>
                            <td class="px-4 py-3 hidden md:table-cell"><span
                                    class="text-xs font-medium capitalize text-gray-700">{{ $t(m.member_type || "") }}</span></td>
                            <td class="px-4 py-3 text-center hidden md:table-cell"><span
                                    class="text-sm font-bold text-gray-700">{{ m.max_books }}</span></td>
                            <td class="px-4 py-3 hidden lg:table-cell"><span class="text-xs text-gray-500">{{
                                m.membership_end }}</span></td>
                            <td class="px-4 py-3"><span
                                    :class="['inline-flex px-2 py-0.5 text-xs font-medium rounded-full capitalize', m.status === 'active' ? 'text-green-700 bg-green-50' : 'text-red-700 bg-red-50']">{{ $t(m.status || '') }}</span></td>
                        </tr>
                        <tr v-if="!members.length">
                            <td colspan="6" class="px-4 py-12 text-center text-gray-400 text-sm">{{ $t('No members found') }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- ISSUE BOOK MODAL -->
        <Teleport to="body">
            <div v-if="showIssueModal" class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-lg" @click.stop>
                    <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                        <h3 class="text-lg font-semibold text-gray-900">{{ $t('Issue Book') }}</h3>
                        <button @click="showIssueModal = false"
                            class="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
                        </button>
                    </div>
                    <div class="p-6 space-y-4">
                        <input type="text" style="display:none" autocomplete="username" />
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Member *') }}</label>
                            <input v-model="issueForm.memberSearch" @input="searchMembersForIssue" type="search"
                                autocomplete="new-password" :placeholder="$t('Search by name or member ID...')"
                                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            <div v-if="memberResults.length"
                                class="mt-1 border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                                <button v-for="m in memberResults" :key="m.id" @click="selectMember(m)"
                                    class="w-full flex items-center gap-3 px-3 py-2 hover:bg-indigo-50 text-left border-b border-gray-50 last:border-0">
                                    <img :src="m.user?.avatar_url" class="w-7 h-7 rounded-full" />
                                    <div>
                                        <p class="text-sm font-medium text-gray-900">{{ m.user?.name }}</p>
                                        <p class="text-xs font-mono text-gray-400">{{ m.member_id }}</p>
                                    </div>
                                </button>
                            </div>
                            <div v-if="issueForm.library_member_id"
                                class="mt-2 flex items-center gap-2 bg-indigo-50 rounded-lg px-3 py-2">
                                <UIcon name="i-heroicons-check-circle" class="w-4 h-4 text-indigo-600" />
                                <span class="text-sm text-indigo-700">{{ issueForm.selectedMemberName }}</span>
                                <button @click="issueForm.library_member_id = ''; issueForm.selectedMemberName = ''"
                                    class="ml-auto text-gray-400">
                                    <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Book *') }}</label>
                            <input v-model="issueForm.bookSearch" @input="searchBooksForIssue" type="search"
                                autocomplete="new-password" :placeholder="$t('Search by title, author or ISBN...')"
                                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            <div v-if="bookResults.length"
                                class="mt-1 border border-gray-200 rounded-lg overflow-hidden shadow-sm max-h-48 overflow-y-auto">
                                <button v-for="b in bookResults" :key="b.id" @click="selectBook(b)"
                                    :disabled="b.available_copies < 1"
                                    class="w-full flex items-center justify-between px-3 py-2 hover:bg-indigo-50 text-left border-b border-gray-50 last:border-0 disabled:opacity-50">
                                    <div>
                                        <p class="text-sm font-medium text-gray-900">{{ b.title }}</p>
                                        <p class="text-xs text-gray-400">{{ b.author }}</p>
                                    </div>
                                    <span
                                        :class="['text-xs font-bold ml-2', b.available_copies > 0 ? 'text-green-600' : 'text-red-500']">{{ $t('{a} avail', { a: b.available_copies }) }}</span>
                                </button>
                            </div>
                            <div v-if="issueForm.library_book_id"
                                class="mt-2 flex items-center gap-2 bg-green-50 rounded-lg px-3 py-2">
                                <UIcon name="i-heroicons-book-open" class="w-4 h-4 text-green-600" />
                                <span class="text-sm text-green-700">{{ issueForm.selectedBookTitle }}</span>
                                <button @click="issueForm.library_book_id = ''; issueForm.selectedBookTitle = ''"
                                    class="ml-auto text-gray-400">
                                    <UIcon name="i-heroicons-x-mark" class="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Due Date (default: 14 days)') }}</label>
                            <input v-model="issueForm.due_date" type="text" placeholder="YYYY-MM-DD"
                                autocomplete="new-password"
                                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
                        <button @click="showIssueModal = false"
                            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">{{ $t('Cancel') }}</button>
                        <button @click="handleIssue" :disabled="issuing"
                            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">{{
                                issuing ? $t('Issuing...') : $t('Issue Book') }}</button>
                    </div>
                </div>
            </div>
        </Teleport>

        <!-- RETURN MODAL -->
        <Teleport to="body">
            <div v-if="showReturnModal && returningIssue"
                class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-md" @click.stop>
                    <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                        <h3 class="text-lg font-semibold text-gray-900">{{ $t('Return Book') }}</h3>
                        <button @click="showReturnModal = false"
                            class="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
                        </button>
                    </div>
                    <div class="p-6 space-y-4">
                        <div class="bg-gray-50 rounded-xl p-4 space-y-2">
                            <div class="flex justify-between text-sm"><span class="text-gray-500">{{ $t('Book') }}</span><span
                                    class="font-medium text-gray-900 truncate ml-4">{{ returningIssue.book?.title
                                    }}</span></div>
                            <div class="flex justify-between text-sm"><span class="text-gray-500">{{ $t('Member') }}</span><span
                                    class="font-medium">{{ returningIssue.member?.name }}</span></div>
                            <div class="flex justify-between text-sm"><span class="text-gray-500">{{ $t('Due Date') }}</span><span
                                    :class="['font-medium', returningIssue.days_overdue > 0 ? 'text-red-600' : 'text-gray-900']">{{
                                        returningIssue.due_date }}</span></div>
                            <div v-if="returningIssue.days_overdue > 0"
                                class="flex justify-between text-sm pt-2 border-t border-gray-200">
                                <span class="text-red-600 font-medium">{{ $t('Fine ({a} days × ৳5)', { a: returningIssue.days_overdue }) }}</span>
                                <span class="text-red-600 font-bold">৳{{ returningIssue.estimated_fine }}</span>
                            </div>
                        </div>
                        <label v-if="returningIssue.estimated_fine > 0"
                            class="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                            <input type="checkbox" v-model="returnForm.fine_paid" class="rounded" /> {{ $t('Fine paid at time of return') }}
                        </label>
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Remarks') }}</label>
                            <input v-model="returnForm.remarks" autocomplete="new-password" :placeholder="$t('Optional...')"
                                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
                        <button @click="showReturnModal = false"
                            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">{{ $t('Cancel') }}</button>
                        <button @click="handleReturn" :disabled="returning"
                            class="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50">{{
                                returning ? $t('Processing...') : $t('Confirm Return') }}</button>
                    </div>
                </div>
            </div>
        </Teleport>

        <!-- ADD/EDIT BOOK MODAL -->
        <Teleport to="body">
            <div v-if="showBookModal" class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
                    @click.stop>
                    <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                        <h3 class="text-lg font-semibold text-gray-900">{{ editingBook ? $t('Edit Book') : $t('Add Book') }}
                        </h3>
                        <button @click="showBookModal = false"
                            class="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
                        </button>
                    </div>
                    <div class="p-6">
                        <input type="text" style="display:none" autocomplete="username" />
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div class="col-span-2">
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Title *') }}</label>
                                <input v-model="bookForm.title" autocomplete="new-password"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Author *') }}</label>
                                <input v-model="bookForm.author" autocomplete="new-password"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">ISBN</label>
                                <input v-model="bookForm.isbn" autocomplete="new-password"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 font-mono" />
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Publisher') }}</label>
                                <input v-model="bookForm.publisher" autocomplete="new-password"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Category *') }}</label>
                                <select v-model="bookForm.category"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                    <option value="textbook">{{ $t('Textbook') }}</option>
                                    <option value="reference">{{ $t('Reference') }}</option>
                                    <option value="fiction">{{ $t('Fiction') }}</option>
                                    <option value="journal">{{ $t('Journal') }}</option>
                                    <option value="thesis">{{ $t('Thesis') }}</option>
                                    <option value="magazine">{{ $t('Magazine') }}</option>
                                    <option value="other">{{ $t('Other') }}</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Edition') }}</label>
                                <input v-model="bookForm.edition" autocomplete="new-password" :placeholder="$t('e.g. 3rd')"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Publish Year') }}</label>
                                <input v-model="bookForm.publish_year" autocomplete="new-password" placeholder="2023"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                            <div v-if="isUniversity">
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Department') }}</label>
                                <select v-model="bookForm.department_id"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                    <option value="">{{ $t('General') }}</option>
                                    <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.code }}</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Total Copies') }}</label>
                                <input v-model="bookForm.total_copies" type="number" min="1"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Price (৳)') }}</label>
                                <input v-model="bookForm.price" type="number" min="0"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Shelf Location') }}</label>
                                <input v-model="bookForm.shelf_location" autocomplete="new-password"
                                    placeholder="e.g. A-12"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900 font-mono uppercase" />
                            </div>
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
                        <button @click="showBookModal = false"
                            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">{{ $t('Cancel') }}</button>
                        <button @click="handleSaveBook" :disabled="savingBook"
                            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">{{
                                savingBook ? $t('Saving...') : (editingBook ? $t('Save Changes') : $t('Add Book')) }}</button>
                    </div>
                </div>
            </div>
        </Teleport>

        <!-- ADD MEMBER MODAL -->
        <Teleport to="body">
            <div v-if="showMemberModal" class="modal-overlay fixed inset-0 z-100 flex items-center justify-center p-4"
                style="background:rgba(0,0,0,0.5)">
                <div class="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-md" @click.stop>
                    <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                        <h3 class="text-lg font-semibold text-gray-900">{{ $t('Add Library Member') }}</h3>
                        <button @click="showMemberModal = false"
                            class="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                            <UIcon name="i-heroicons-x-mark" class="w-5 h-5" />
                        </button>
                    </div>
                    <div class="p-6 space-y-4">
                        <div>
                            <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Search User *') }}</label>
                            <input v-model="memberForm.userSearch" @input="searchUsers" type="search"
                                autocomplete="new-password" :placeholder="$t('Search by name or email...')"
                                class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            <div v-if="userResults.length"
                                class="mt-1 border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                                <button v-for="u in userResults" :key="u.id" @click="selectUser(u)"
                                    class="w-full flex items-center gap-2 px-3 py-2 hover:bg-indigo-50 text-left border-b border-gray-50 last:border-0">
                                    <img :src="u.avatar_url" class="w-6 h-6 rounded-full" />
                                    <span class="text-sm text-gray-900">{{ u.name }}</span>
                                    <span class="text-xs text-gray-400 ml-auto">{{ u.email }}</span>
                                </button>
                            </div>
                            <div v-if="memberForm.user_id"
                                class="mt-2 flex items-center gap-2 bg-indigo-50 rounded-lg px-3 py-2">
                                <UIcon name="i-heroicons-check-circle" class="w-4 h-4 text-indigo-600" />
                                <span class="text-sm text-indigo-700">{{ memberForm.selectedUserName }}</span>
                            </div>
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Member Type *') }}</label>
                                <select v-model="memberForm.member_type"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900">
                                    <option value="student">{{ $t('Student') }}</option>
                                    <option value="faculty">{{ $t('Faculty') }}</option>
                                    <option value="staff">{{ $t('Staff') }}</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-xs font-medium text-gray-600 mb-1">{{ $t('Max Books') }}</label>
                                <input v-model="memberForm.max_books" type="number" min="1" max="10"
                                    class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-gray-900" />
                            </div>
                        </div>
                    </div>
                    <div class="flex justify-end gap-2 px-6 py-4 border-t border-gray-100">
                        <button @click="showMemberModal = false"
                            class="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">{{ $t('Cancel') }}</button>
                        <button @click="handleAddMember" :disabled="savingMember"
                            class="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">{{
                                savingMember ? $t('Adding...') : $t('Add Member') }}</button>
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
const ui = useUiStore(); const api = useApi(); const toast = useToast()
const { isUniversity } = useInstitution()
ui.setPageTitle('Library')
const tabs = [{ key: 'books', label: 'Books Catalog' }, { key: 'issues', label: 'Issues & Returns' }, { key: 'members', label: 'Members' }]
// Readers (students, teachers) see the catalogue; the librarian's tools need their permissions
const { can } = usePermission()
const visibleTabs = computed(() => tabs.filter(tab => tab.key === 'books' || can('library.issue') || can('library.return')))
const activeTab = ref('books')
const books = ref([]); const issues = ref([]); const members = ref([]); const departments = ref([]); const stats = ref({})
const loadingBooks = ref(false); const loadingIssues = ref(false); const loadingMembers = ref(false)
const issuing = ref(false); const returning = ref(false); const savingBook = ref(false); const savingMember = ref(false)
const showIssueModal = ref(false); const showReturnModal = ref(false); const showBookModal = ref(false); const showMemberModal = ref(false)
const editingBook = ref(null); const returningIssue = ref(null)
const memberResults = ref([]); const bookResults = ref([]); const userResults = ref([])
const bookPagination = ref({ total: 0, current_page: 1, last_page: 1 })
const issuePagination = ref({ total: 0, current_page: 1, last_page: 1 })
const bookFilters = reactive({ search: '', category: '', department_id: '', available: false, page: 1 })
const issueFilters = reactive({ status: '', overdue: false, page: 1 })
const issueForm = reactive({ memberSearch: '', library_member_id: '', selectedMemberName: '', bookSearch: '', library_book_id: '', selectedBookTitle: '', due_date: '' })
const returnForm = reactive({ fine_paid: false, remarks: '' })
const bookForm = reactive({ title: '', author: '', isbn: '', publisher: '', category: 'textbook', edition: '', publish_year: '', department_id: '', total_copies: 1, price: '', shelf_location: '' })
const memberForm = reactive({ userSearch: '', user_id: '', selectedUserName: '', member_type: 'student', max_books: 3 })
const bookPageNumbers = computed(() => { const p = []; for (let i = Math.max(1, bookPagination.value.current_page - 2); i <= Math.min(bookPagination.value.last_page, bookPagination.value.current_page + 2); i++) p.push(i); return p })
const issuePageNumbers = computed(() => { const p = []; for (let i = Math.max(1, issuePagination.value.current_page - 2); i <= Math.min(issuePagination.value.last_page, issuePagination.value.current_page + 2); i++) p.push(i); return p })
const categoryColor = (c) => ({ textbook: 'text-blue-700 bg-blue-50', reference: 'text-purple-700 bg-purple-50', fiction: 'text-green-700 bg-green-50', journal: 'text-amber-700 bg-amber-50', thesis: 'text-indigo-700 bg-indigo-50', magazine: 'text-pink-700 bg-pink-50', other: 'text-gray-700 bg-gray-100' }[c] || 'text-gray-700 bg-gray-100')
const issueStatusColor = (s) => ({ issued: 'text-blue-700 bg-blue-50', returned: 'text-green-700 bg-green-50', overdue: 'text-red-700 bg-red-50', lost: 'text-gray-700 bg-gray-100' }[s] || 'text-gray-700 bg-gray-100')
let bookSearchTimer = null
const debouncedFetchBooks = () => { clearTimeout(bookSearchTimer); bookSearchTimer = setTimeout(fetchBooks, 400) }
const fetchBooks = async () => {
    loadingBooks.value = true
    try {
        const res = await api.get('/library/books', { search: bookFilters.search || undefined, category: bookFilters.category || undefined, department_id: bookFilters.department_id || undefined, available: bookFilters.available || undefined, page: bookFilters.page })
        books.value = res.data || []; bookPagination.value = res.pagination || { total: 0, current_page: 1, last_page: 1 }
    } finally { loadingBooks.value = false }
}
const fetchIssues = async () => {
    loadingIssues.value = true
    try {
        const res = await api.get('/library/issues', { status: issueFilters.status || undefined, overdue: issueFilters.overdue || undefined, page: issueFilters.page })
        issues.value = res.data || []; issuePagination.value = res.pagination || { total: 0, current_page: 1, last_page: 1 }
    } finally { loadingIssues.value = false }
}
const fetchMembers = async () => { loadingMembers.value = true; try { const res = await api.get('/library/members'); members.value = res.data || [] } finally { loadingMembers.value = false } }
const fetchStats = async () => { try { const r = await api.get('/library/stats'); stats.value = r.data || {} } catch { } }
const fetchDepartments = async () => { if (!isUniversity.value) return; try { const r = await api.get('/departments', { all: true }); departments.value = r.data || [] } catch { } }
const changeBookPage = (p) => { bookFilters.page = p; fetchBooks() }
const changeIssuePage = (p) => { issueFilters.page = p; fetchIssues() }
let memberTimer = null
const searchMembersForIssue = () => {
    clearTimeout(memberTimer); memberTimer = setTimeout(async () => {
        if (!issueForm.memberSearch || issueForm.memberSearch.length < 2) { memberResults.value = []; return }
        try { const res = await api.get('/library/members/search', { q: issueForm.memberSearch }); memberResults.value = res.data || [] } catch { }
    }, 300)
}
const selectMember = (m) => { issueForm.library_member_id = m.id; issueForm.selectedMemberName = `${m.user?.name} (${m.member_id})`; issueForm.memberSearch = ''; memberResults.value = [] }
let bookTimer = null
const searchBooksForIssue = () => {
    clearTimeout(bookTimer); bookTimer = setTimeout(async () => {
        if (!issueForm.bookSearch || issueForm.bookSearch.length < 2) { bookResults.value = []; return }
        try { const res = await api.get('/library/books', { search: issueForm.bookSearch, per_page: 8 }); bookResults.value = res.data || [] } catch { }
    }, 300)
}
const selectBook = (b) => { issueForm.library_book_id = b.id; issueForm.selectedBookTitle = b.title; issueForm.bookSearch = ''; bookResults.value = [] }
const handleIssue = async () => {
    if (!issueForm.library_member_id || !issueForm.library_book_id) { toast.add({ title: t('Select member and book'), color: 'error' }); return }
    issuing.value = true
    try {
        const res = await api.post('/library/issues', { library_book_id: issueForm.library_book_id, library_member_id: issueForm.library_member_id, due_date: issueForm.due_date || undefined })
        toast.add({ title: res.message || t('Book issued'), color: 'success' })
        showIssueModal.value = false
        Object.assign(issueForm, { memberSearch: '', library_member_id: '', selectedMemberName: '', bookSearch: '', library_book_id: '', selectedBookTitle: '', due_date: '' })
        fetchBooks(); fetchIssues(); fetchStats()
    } catch (err) { toast.add({ title: err?.data?.message || t('Failed'), color: 'error' }) }
    finally { issuing.value = false }
}
const openReturn = (issue) => { returningIssue.value = issue; returnForm.fine_paid = false; returnForm.remarks = ''; showReturnModal.value = true }
const handleReturn = async () => {
    returning.value = true
    try {
        const res = await api.patch(`/library/issues/${returningIssue.value.id}/return`, returnForm)
        toast.add({ title: res.message || t('Book returned'), color: 'success' })
        showReturnModal.value = false; fetchBooks(); fetchIssues(); fetchStats()
    } finally { returning.value = false }
}
const openAddBook = () => { editingBook.value = null; Object.assign(bookForm, { title: '', author: '', isbn: '', publisher: '', category: 'textbook', edition: '', publish_year: '', department_id: '', total_copies: 1, price: '', shelf_location: '' }); showBookModal.value = true }
const openEditBook = (b) => { editingBook.value = b; Object.assign(bookForm, { title: b.title, author: b.author, isbn: b.isbn || '', publisher: b.publisher || '', category: b.category, edition: b.edition || '', publish_year: b.publish_year || '', department_id: b.department?.id || '', total_copies: b.total_copies, price: b.price || '', shelf_location: b.shelf_location || '' }); showBookModal.value = true }
const handleSaveBook = async () => {
    if (!bookForm.title || !bookForm.author) { toast.add({ title: t('Fill required fields'), color: 'error' }); return }
    savingBook.value = true
    try {
        if (editingBook.value) await api.put(`/library/books/${editingBook.value.id}`, bookForm)
        else await api.post('/library/books', bookForm)
        toast.add({ title: editingBook.value ? 'Book updated' : 'Book added', color: 'success' })
        showBookModal.value = false; fetchBooks(); fetchStats()
    } catch (err) { toast.add({ title: err?.data?.message || t('Failed'), color: 'error' }) }
    finally { savingBook.value = false }
}
const deleteBook = async (b) => {
    if (!await ask(t('Delete "{name}"?', { name: b.title }), { title: 'Delete book?', confirmLabel: 'Delete', danger: true })) return
    try { await api.delete(`/library/books/${b.id}`); toast.add({ title: t('Deleted'), color: 'success' }); fetchBooks(); fetchStats() }
    catch (err) { toast.add({ title: err?.data?.message || t('Cannot delete'), color: 'error' }) }
}
let userTimer = null
const searchUsers = () => {
    clearTimeout(userTimer); userTimer = setTimeout(async () => {
        if (!memberForm.userSearch || memberForm.userSearch.length < 2) { userResults.value = []; return }
        try { const res = await api.get('/library/users/search', { q: memberForm.userSearch }); userResults.value = res.data || [] } catch { }
    }, 300)
}
const selectUser = (u) => { memberForm.user_id = u.id; memberForm.selectedUserName = u.name; memberForm.userSearch = ''; userResults.value = [] }
const handleAddMember = async () => {
    if (!memberForm.user_id) { toast.add({ title: t('Select a user'), color: 'error' }); return }
    savingMember.value = true
    try {
        await api.post('/library/members', { user_id: memberForm.user_id, member_type: memberForm.member_type, max_books: memberForm.max_books })
        toast.add({ title: t('Member added'), color: 'success' })
        showMemberModal.value = false; fetchMembers(); fetchStats()
    } catch (err) { toast.add({ title: err?.data?.message || t('Failed'), color: 'error' }) }
    finally { savingMember.value = false }
}
watch(activeTab, (tab) => { if (tab === 'issues') fetchIssues(); if (tab === 'members') fetchMembers() })
onMounted(async () => { await Promise.all([fetchBooks(), fetchStats(), fetchDepartments()]) })
</script>