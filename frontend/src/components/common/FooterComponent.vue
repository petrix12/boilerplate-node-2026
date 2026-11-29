<!-- src/components/common/FooterComponent.vue -->
<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = defineProps({
    isAdmin: {
        type: Boolean,
        default: false
    }
});

const { t } = useI18n();
const appName = import.meta.env.VITE_APP_NAME || 'NodeVue Boilerplate';
const currentYear = new Date().getFullYear();

const copyrightText = computed(() => {
    if (props.isAdmin) {
        return `© ${currentYear} ${t('nav.adminPanel')}. ${t('common.footer.rights')}`;
    }
    return `© ${currentYear} ${appName}. ${t('common.footer.rights')}`;
});
</script>

<template>
    <footer class="w-full border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 py-6 px-6 mt-auto text-xs text-slate-500 dark:text-slate-400">
        <div class="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
                {{ copyrightText }}
            </div>

            <div class="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                <router-link to="/about" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">{{ t('common.footer.about') }}</router-link>
                <router-link to="/contact" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">{{ t('common.footer.contact') }}</router-link>
                <router-link to="/privacy" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">{{ t('common.footer.privacy') }}</router-link>
                <router-link to="/terms" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">{{ t('common.footer.terms') }}</router-link>
                <router-link to="/cookies" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">{{ t('common.footer.cookies') }}</router-link>
                <router-link to="/data-deletion" class="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">{{ t('common.footer.dataDeletion') }}</router-link>
            </div>
        </div>
    </footer>
</template>
