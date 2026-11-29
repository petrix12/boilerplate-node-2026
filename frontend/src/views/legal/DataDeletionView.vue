<!-- src/views/legal/DataDeletionView.vue -->
<script setup>
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
const router = useRouter();
const { t } = useI18n();
</script>

<template>
    <div class="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
        <div class="max-w-3xl mx-auto bg-white dark:bg-slate-800 shadow-xl rounded-2xl p-8 border border-slate-200 dark:border-slate-700">
            <button @click="router.back()" class="mb-6 text-sm text-emerald-600 dark:text-emerald-400 hover:underline font-medium">← {{ t('common.app.back') }}</button>
            <h1 class="text-3xl font-bold mb-4">{{ t('legal.dataDeletion.title') }}</h1>
            <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{{ t('legal.dataDeletion.intro') }}</p>
        </div>
    </div>
</template>
