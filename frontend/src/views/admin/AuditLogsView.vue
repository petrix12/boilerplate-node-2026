<!-- src/views/admin/AuditLogsView.vue -->
<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { auditService } from '@/services';
import flatpickr from 'flatpickr';
import 'flatpickr/dist/flatpickr.css';
import 'flatpickr/dist/themes/dark.css';
import { Spanish } from 'flatpickr/dist/l10n/es.js';
import PageLayout from '@/components/common/PageLayout.vue';
import AdminTableLayout from '@/components/common/AdminTableLayout.vue';
import AuditDetailModal from '@/components/admin/AuditDetailModal.vue';

const { t, locale } = useI18n();

const logs = ref([]);
const loading = ref(false);
const selectedLogModal = ref(null);
const isDetailModalOpen = ref(false);

const startDateInput = ref(null);
const endDateInput = ref(null);
let fpStart = null;
let fpEnd = null;

const filters = ref({
    search: '',
    entity: '',
    startDate: '',
    endDate: '',
});

const pagination = ref({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
});

const sortBy = ref('createdAt');
const sortOrder = ref('desc');

const handleSort = (field) => {
    if (sortBy.value === field) {
        sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
    } else {
        sortBy.value = field;
        sortOrder.value = 'asc';
    }
    fetchLogs(1);
};

const fetchLogs = async (page = 1) => {
    const targetPage = (typeof page === 'number' && !isNaN(page)) ? page : 1;
    
    pagination.value.page = targetPage;
    loading.value = true;

    try {
        const response = await auditService.getAuditLogs({
            page: pagination.value.page,
            limit: pagination.value.limit,
            search: filters.value.search,
            entity: filters.value.entity,
            startDate: filters.value.startDate,
            endDate: filters.value.endDate,
            sortBy: sortBy.value,
            sortOrder: sortOrder.value
        });

        const resData = response.data || response;
        logs.value = resData.logs || [];
        pagination.value = resData.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 };
    } catch (err) {
        console.error('Error al cargar logs:', err);
        logs.value = [];
    } finally {
        loading.value = false;
    }
}; 

let searchTimeout = null;
const debounceSearch = () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        fetchLogs(1);
    }, 400);
};

const changePage = (newPage) => {
    if (newPage < 1 || newPage > pagination.value.totalPages) return;
    fetchLogs(newPage);
};    

const openDetailsModal = (log) => {
    selectedLogModal.value = log;
    isDetailModalOpen.value = true;
};

const getEntityBadgeClass = (entity) => {
    switch (entity) {
        case 'User': return 'bg-blue-500/10 text-emerald-500 border-emerald-500/20';
        case 'Role': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
        case 'Auth': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
        default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
};

const formatDate = (dateString) => {
    if (!dateString) return t('app.admin.common.notAvailable');
    const dateLocale = locale.value === 'es' ? 'es-ES' : 'en-US';
    return new Date(dateString).toLocaleString(dateLocale, {
        dateStyle: 'short',
        timeStyle: 'medium',
    });
};

/** Locale de flatpickr según el idioma activo de vue-i18n */
const getFlatpickrLocale = () => (locale.value === 'es' ? Spanish : flatpickr.l10ns.default);

const initFlatpickr = () => {
    const commonConfig = {
        locale: getFlatpickrLocale(),
        dateFormat: 'Y-m-d',
        altInput: true,
        altFormat: locale.value === 'es' ? 'd/m/Y' : 'm/d/Y',
        allowInput: true,
    };

    fpStart = flatpickr(startDateInput.value, {
        ...commonConfig,
        onChange: (_selectedDates, dateStr) => {
            filters.value.startDate = dateStr;
            fetchLogs(1);
        },
    });

    fpEnd = flatpickr(endDateInput.value, {
        ...commonConfig,
        onChange: (_selectedDates, dateStr) => {
            filters.value.endDate = dateStr;
            fetchLogs(1);
        },
    });
};

watch(locale, () => {
    const nextLocale = getFlatpickrLocale();
    fpStart?.set('locale', nextLocale);
    fpEnd?.set('locale', nextLocale);
    fpStart?.set('altFormat', locale.value === 'es' ? 'd/m/Y' : 'm/d/Y');
    fpEnd?.set('altFormat', locale.value === 'es' ? 'd/m/Y' : 'm/d/Y');
});

onMounted(() => {
    fetchLogs();
    initFlatpickr();
});

onUnmounted(() => {
    if (fpStart) fpStart.destroy();
    if (fpEnd) fpEnd.destroy();
});
</script>

<template>
    <PageLayout 
        :title="t('app.admin.audit.title')" 
        :description="t('app.admin.audit.description')"
        :backTo="'/admin'"
        :backText="t('app.admin.backToAdmin')"
    >
        <template #actions>
            <button 
                @click="fetchLogs" 
                class="inline-flex items-center gap-2 px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-white rounded-xl text-sm font-medium transition-colors w-fit cursor-pointer shadow-sm"
            >
                <span>{{ t('app.admin.common.refresh') }}</span>
            </button>
        </template>

        <template #filters>
            <div class="bg-white dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700/60 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{{ t('app.admin.audit.filterSearch') }}</label>
                    <input 
                        v-model="filters.search" 
                        @input="debounceSearch"
                        type="text" 
                        :placeholder="t('app.admin.audit.filterSearchPlaceholder')" 
                        class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 text-slate-800 dark:text-slate-200"
                    />
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{{ t('app.admin.audit.filterEntity') }}</label>
                    <select 
                        v-model="filters.entity" 
                        @change="fetchLogs(1)"
                        class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 text-slate-800 dark:text-slate-200"
                    >
                        <option value="">{{ t('app.admin.common.all') }}</option>
                        <option value="User">{{ t('app.admin.audit.entityUser') }}</option>
                        <option value="Auth">{{ t('app.admin.audit.entityAuth') }}</option>
                        <option value="Role">{{ t('app.admin.audit.entityRole') }}</option>
                        <option value="SystemLog">{{ t('app.admin.audit.entitySystemLog') }}</option>
                    </select>
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{{ t('app.admin.audit.filterFrom') }}</label>
                    <input 
                        ref="startDateInput"
                        type="text" 
                        :placeholder="t('app.admin.common.selectDate')"
                        class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer text-slate-800 dark:text-slate-200"
                    />
                </div>

                <div>
                    <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">{{ t('app.admin.audit.filterTo') }}</label>
                    <input 
                        ref="endDateInput"
                        type="text" 
                        :placeholder="t('app.admin.common.selectDate')"
                        class="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 cursor-pointer text-slate-800 dark:text-slate-200"
                    />
                </div>
            </div>
        </template>

        <AdminTableLayout 
            :data="logs" 
            :columns="[]"
            :page="pagination.page"
            :total-pages="pagination.totalPages"
            :total="pagination.total"
            @page-change="changePage"
        >
            <template #table>
                <div class="overflow-x-auto">
                    <table class="w-full text-left text-sm">
                        <thead>
                            <tr class="border-b border-slate-200 dark:border-slate-700/60 bg-slate-100 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider select-none">
                                <th @click="handleSort('createdAt')" class="py-3 px-4 text-left cursor-pointer hover:text-slate-900 dark:hover:text-white transition-colors">
                                    <div class="flex items-center space-x-1">
                                        <span>{{ t('app.admin.audit.columnDateTime') }}</span>
                                        <span class="inline-flex flex-col text-[10px] leading-none">
                                            <span :class="sortBy === 'createdAt' && sortOrder === 'asc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▲</span>
                                            <span :class="sortBy === 'createdAt' && sortOrder === 'desc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▼</span>
                                        </span>
                                    </div>
                                </th>

                                <th @click="handleSort('user')" class="py-3 px-4 text-left cursor-pointer hover:text-slate-900 dark:hover:text-white transition-colors">
                                    <div class="flex items-center space-x-1">
                                        <span>{{ t('app.admin.audit.columnUser') }}</span>
                                        <span class="inline-flex flex-col text-[10px] leading-none">
                                            <span :class="sortBy === 'user' && sortOrder === 'asc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▲</span>
                                            <span :class="sortBy === 'user' && sortOrder === 'desc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▼</span>
                                        </span>
                                    </div>
                                </th>

                                <th @click="handleSort('action')" class="py-3 px-4 text-left cursor-pointer hover:text-slate-900 dark:hover:text-white transition-colors">
                                    <div class="flex items-center space-x-1">
                                        <span>{{ t('app.admin.audit.columnAction') }}</span>
                                        <span class="inline-flex flex-col text-[10px] leading-none">
                                            <span :class="sortBy === 'action' && sortOrder === 'asc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▲</span>
                                            <span :class="sortBy === 'action' && sortOrder === 'desc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▼</span>
                                        </span>
                                    </div>
                                </th>

                                <th @click="handleSort('entity')" class="py-3 px-4 text-left cursor-pointer hover:text-slate-900 dark:hover:text-white transition-colors">
                                    <div class="flex items-center space-x-1">
                                        <span>{{ t('app.admin.audit.columnEntity') }}</span>
                                        <span class="inline-flex flex-col text-[10px] leading-none">
                                            <span :class="sortBy === 'entity' && sortOrder === 'asc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▲</span>
                                            <span :class="sortBy === 'entity' && sortOrder === 'desc' ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-400 dark:text-slate-600'">▼</span>
                                        </span>
                                    </div>
                                </th>

                                <th class="py-3 px-4 text-left">{{ t('app.admin.audit.columnIp') }}</th>
                                <th class="py-3 px-4 text-right">{{ t('app.admin.audit.columnDetails') }}</th>
                            </tr>
                        </thead>               
                        <tbody class="divide-y divide-slate-200 dark:divide-slate-700/50 text-slate-700 dark:text-slate-300">
                            <tr v-if="loading">
                                <td colspan="6" class="text-center py-8 text-slate-500 dark:text-slate-400">{{ t('app.admin.common.loadingRecords') }}</td>
                            </tr>
                            <tr v-else-if="logs.length === 0">
                                <td colspan="6" class="text-center py-8 text-slate-500 dark:text-slate-400">{{ t('app.admin.common.noEventsFound') }}</td>
                            </tr>
                            <tr v-for="log in logs" :key="log.id" class="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                <td class="py-3 px-4 font-mono text-xs whitespace-nowrap text-slate-600 dark:text-slate-300">{{ formatDate(log.createdAt) }}</td>
                                <td class="py-3 px-4">
                                    <div v-if="log.user" class="flex flex-col">
                                        <span class="font-medium text-slate-900 dark:text-white">{{ log.user.name }}</span>
                                        <span class="text-xs text-slate-500 dark:text-slate-400">{{ log.user.email }}</span>
                                    </div>
                                    <span v-else class="text-xs text-slate-500 dark:text-slate-400 italic">{{ t('app.admin.common.anonymousUser') }}</span>
                                </td>
                                <td class="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">{{ log.action }}</td>
                                <td class="py-3 px-4">
                                    <span :class="getEntityBadgeClass(log.entity)" class="px-2.5 py-1 text-[11px] font-semibold rounded-lg border">
                                        {{ log.entity }}
                                    </span>
                                </td>
                                <td class="py-3 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">{{ log.ipAddress || t('app.admin.common.notAvailable') }}</td>
                                <td class="py-3 px-4 text-right">
                                    <button 
                                        v-if="log.details" 
                                        @click="openDetailsModal(log)" 
                                        class="text-xs text-yellow-600 dark:text-yellow-400 hover:underline font-medium cursor-pointer"
                                    >
                                        {{ t('app.admin.common.viewJson') }}
                                    </button>
                                    <span v-else class="text-xs text-slate-400">-</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </template>
        </AdminTableLayout>

        <template #modales>
            <AuditDetailModal 
                v-model="isDetailModalOpen"
                :log="selectedLogModal"
                @close="selectedLogModal = null"
            />
        </template>
    </PageLayout>
</template>