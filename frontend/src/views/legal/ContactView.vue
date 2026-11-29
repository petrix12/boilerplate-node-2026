<!-- src/views/legal/ContactView.vue -->
<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { getSwalTheme } from '@/utils/swal';
import { contactService } from '@/services';

const { t } = useI18n();
const router = useRouter();
const loading = ref(false);
const form = ref({
    name: '',
    email: '',
    message: ''
});

const handleSubmit = async () => {
    loading.value = true;
    try {
        const data = await contactService.sendMessage(form.value);
        getSwalTheme().fire({
            icon: 'success',
            title: t('common.app.success'),
            text: data.message || t('app.contact.success'),
        });
        form.value = { name: '', email: '', message: '' };
    } catch (err) {
        getSwalTheme().fire({
            icon: 'error',
            title: t('common.app.error'),
            text: err.response?.data?.message || t('common.app.error'),
        });
    } finally {
        loading.value = false;
    }
};
</script>

<template>
    <div class="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
        <div class="max-w-xl mx-auto bg-white dark:bg-slate-800 shadow-xl rounded-2xl p-8 border border-slate-200 dark:border-slate-700">
            <button @click="router.back()" class="mb-6 text-sm text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 font-medium">
                ← {{ t('common.app.back') }}
            </button>
            <h1 class="text-3xl font-bold mb-2">{{ t('app.contact.title') }}</h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mb-6">{{ t('app.contact.subtitle') }}</p>

            <form @submit.prevent="handleSubmit" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{{ t('app.contact.name') }}</label>
                    <input
                        v-model="form.name"
                        type="text"
                        required
                        class="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-900 dark:text-slate-200"
                    />
                </div>
                <div>
                    <label class="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{{ t('app.contact.email') }}</label>
                    <input
                        v-model="form.email"
                        type="email"
                        required
                        class="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-900 dark:text-slate-200"
                    />
                </div>
                <div>
                    <label class="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{{ t('app.contact.message') }}</label>
                    <textarea
                        v-model="form.message"
                        rows="4"
                        required
                        class="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-900 dark:text-slate-200"
                    ></textarea>
                </div>
                <button
                    type="submit"
                    :disabled="loading"
                    class="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg shadow-md transition-colors disabled:opacity-50 cursor-pointer"
                >
                    {{ loading ? t('common.app.loading') : t('app.contact.submit') }}
                </button>
            </form>
        </div>
    </div>
</template>
