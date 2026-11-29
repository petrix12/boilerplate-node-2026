<!-- src/views/admin/AdminDashboardView.vue -->
<script setup>
    import { computed } from 'vue';
    import { useI18n } from 'vue-i18n';
    import { useAuthStore } from '@/stores/auth.store';
    import { UsersIcon, ShieldCheckIcon, DocumentChartBarIcon, CpuChipIcon } from '@heroicons/vue/24/outline';
    import PageLayout from '@/components/common/PageLayout.vue';

    const { t } = useI18n();
    const authStore = useAuthStore();

    const isAiActive = computed(() => authStore.aiDiagnosticActive);
</script>

<template>
    <PageLayout 
        :title="t('app.admin.dashboard.title')" 
        :description="t('app.admin.dashboard.description')"
        :backTo="'/dashboard'"
        :backText="t('app.admin.backToDashboard')"
    >
        <!-- Grid de Accesos Directos a Módulos Admin (Cada uno con su identidad de color intacta) -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            <!-- Módulo: Usuarios -->
            <router-link 
                to="/admin/users" 
                class="group p-6 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:border-emerald-500/50 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-lg hover:shadow-emerald-500/5"
            >
                <div class="flex items-center justify-between mb-4">
                    <div class="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl group-hover:scale-110 transition-transform">
                        <UsersIcon class="w-6 h-6" />
                    </div>
                    <span class="text-xs font-semibold px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 rounded-full">{{ t('app.admin.common.active') }}</span>
                </div>
                <h2 class="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">{{ t('app.admin.dashboard.usersCardTitle') }}</h2>
                <p class="text-slate-500 dark:text-slate-400 text-xs mt-1">{{ t('app.admin.dashboard.usersCardDescription') }}</p>
            </router-link>

            <!-- Módulo: Roles y Permisos -->
            <router-link 
                to="/admin/roles" 
                class="group p-6 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:border-purple-500/50 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-lg hover:shadow-purple-500/5"
            >
                <div class="flex items-center justify-between mb-4">
                    <div class="p-3 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-xl group-hover:scale-110 transition-transform">
                        <ShieldCheckIcon class="w-6 h-6" />
                    </div>
                    <span class="text-xs font-semibold px-2.5 py-1 bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 rounded-full">{{ t('app.admin.dashboard.rolesBadge') }}</span>
                </div>
                <h2 class="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-purple-500 dark:group-hover:text-purple-400 transition-colors">{{ t('app.admin.dashboard.rolesCardTitle') }}</h2>
                <p class="text-slate-500 dark:text-slate-400 text-xs mt-1">{{ t('app.admin.dashboard.rolesCardDescription') }}</p>
            </router-link>

            <!-- Módulo: Logs de Auditoría / Sistema -->
            <router-link 
                to="/admin/audit-logs" 
                class="group p-6 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:border-yellow-500/50 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-lg hover:shadow-yellow-500/5"
            >
                <div class="flex items-center justify-between mb-4">
                    <div class="p-3 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 rounded-xl group-hover:scale-110 transition-transform">
                        <DocumentChartBarIcon class="w-6 h-6" />
                    </div>
                    <span class="text-xs font-semibold px-2.5 py-1 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border border-yellow-500/20 rounded-full">{{ t('app.admin.common.system') }}</span>
                </div>
                <h2 class="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-yellow-600 dark:group-hover:text-yellow-400 transition-colors">{{ t('app.admin.dashboard.auditCardTitle') }}</h2>
                <p class="text-slate-500 dark:text-slate-400 text-xs mt-1">{{ t('app.admin.dashboard.auditCardDescription') }}</p>
            </router-link>

            <!-- Módulo: Diagnóstico del Sistema por IA -->
            <router-link 
                v-if="isAiActive"
                to="/admin/system-diagnostic"
                class="group p-6 bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:border-indigo-500/50 rounded-2xl transition-all duration-300 shadow-sm hover:shadow-lg hover:shadow-indigo-500/5"
            >
                <div class="flex items-center justify-between mb-4">
                    <div class="p-3 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl group-hover:scale-110 transition-transform">
                        <CpuChipIcon class="w-6 h-6" />
                    </div>
                    <span class="text-xs font-semibold px-2.5 py-1 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 rounded-full">{{ t('app.admin.dashboard.aiBadge') }}</span>
                </div>
                <h2 class="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors">{{ t('app.admin.dashboard.aiCardTitle') }}</h2>
                <p class="text-slate-500 dark:text-slate-400 text-xs mt-1">{{ t('app.admin.dashboard.aiCardDescription') }}</p>
            </router-link>

        </div>
    </PageLayout>
</template>