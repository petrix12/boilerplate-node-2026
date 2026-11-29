<!-- src/views/auth/LoginView.vue -->
<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth.store';
import { useAuthEntry } from '@/composables/useAuthEntry';
import { EyeIcon, EyeSlashIcon } from '@heroicons/vue/24/outline';
import GoogleAuthButton from '@/components/auth/GoogleAuthButton.vue';
import FacebookAuthButton from '@/components/auth/FacebookAuthButton.vue';
import LinkedInAuthButton from '@/components/auth/LinkedInAuthButton.vue';
import InstagramAuthButton from '@/components/auth/InstagramAuthButton.vue';
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue';

const { t } = useI18n();
const authStore = useAuthStore();
const { enterAuthenticatedApp } = useAuthEntry();
const hasLogoError = ref(false);
const showPassword = ref(false);

const handleLogoError = () => {
    hasLogoError.value = true;
};

const form = ref({
    email: '',
    password: '',
});

const handleSubmit = async () => {
    try {
        const session = await authStore.login(form.value);
        await enterAuthenticatedApp(session);
    } catch (err) {
        console.error('Error al iniciar sesión:', err);
    }
};
</script>

<template>
    <div class="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4">
        <div class="w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-8 border border-slate-200 dark:border-slate-700">
            <div class="flex justify-end mb-2">
                <LocaleSwitcher :persist-to-profile="false" compact />
            </div>

            <div class="flex flex-col items-center justify-center mb-6">
                <router-link to="/" class="flex flex-col items-center group">
                    <img
                        v-if="!hasLogoError"
                        src="/logo.png"
                        alt="App Logo"
                        @error="handleLogoError"
                        class="w-14 h-14 object-contain mb-3 transition-transform group-hover:scale-105"
                    />
                    <span v-else class="text-4xl mb-2">🌳</span>
                    <span class="font-bold text-center text-xl text-emerald-600 dark:text-emerald-400">{{ $appName }}</span>
                </router-link>
            </div>

            <h2 class="text-xl font-bold text-center text-slate-900 dark:text-slate-100 mb-6">{{ t('auth.login.title') }}</h2>

            <div v-if="authStore.error" class="mb-4 p-3 bg-red-100 dark:bg-red-500/20 border border-red-300 dark:border-red-500/50 rounded-lg text-red-700 dark:text-red-300 text-sm">
                {{ authStore.error }}
            </div>

            <form @submit.prevent="handleSubmit" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{{ t('auth.login.email') }}</label>
                    <input
                        v-model="form.email"
                        type="email"
                        required
                        class="w-full px-4 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-900 dark:text-slate-200"
                        placeholder="correo@ejemplo.com"
                    />
                </div>

                <div>
                    <label class="block text-sm font-medium mb-1 text-slate-700 dark:text-slate-300">{{ t('auth.login.password') }}</label>
                    <div class="relative">
                        <input
                            v-model="form.password"
                            :type="showPassword ? 'text' : 'password'"
                            required
                            class="w-full px-4 py-2 pr-10 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-emerald-500 text-slate-900 dark:text-slate-200"
                            placeholder="••••••••"
                        />
                        <button
                            type="button"
                            @click="showPassword = !showPassword"
                            class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none"
                        >
                            <EyeIcon v-if="!showPassword" class="w-5 h-5" />
                            <EyeSlashIcon v-else class="w-5 h-5" />
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    :disabled="authStore.loading"
                    class="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg shadow-md transition-colors disabled:opacity-50 cursor-pointer"
                >
                    {{ authStore.loading ? t('common.app.loading') : t('auth.login.submit') }}
                </button>

                <div class="flex justify-end mt-1.5">
                    <router-link to="/forgot-password" class="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline">
                        {{ t('auth.login.forgot') }}
                    </router-link>
                </div>
            </form>

            <div class="relative my-6">
                <div class="absolute inset-0 flex items-center"><div class="w-full border-t border-slate-200 dark:border-slate-700"></div></div>
                <div class="relative flex justify-center text-xs uppercase"><span class="bg-white dark:bg-slate-800 px-2 text-slate-500 dark:text-slate-400">{{ t('common.app.or') }}</span></div>
            </div>

            <div class="space-y-3">
                <GoogleAuthButton :text="t('auth.login.withGoogle')" />
                <FacebookAuthButton :text="t('auth.login.withFacebook')" />
                <LinkedInAuthButton :text="t('auth.login.withLinkedIn')" />
                <InstagramAuthButton :text="t('auth.login.withInstagram')" />
            </div>

            <p class="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
                {{ t('auth.login.noAccount') }}
                <router-link to="/register" class="text-emerald-600 dark:text-emerald-400 hover:underline">{{ t('auth.login.registerLink') }}</router-link>
            </p>
        </div>
    </div>
</template>
