<script setup>
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '../stores/auth.store';
import FooterComponent from '@/components/common/FooterComponent.vue';

const { t } = useI18n();
const authStore = useAuthStore();
const hasLogoError = ref(false);

// Capturamos la variable de entorno de Vite de forma segura
const docsUrl = import.meta.env.VITE_DOCS_URL || '';

const handleLogoError = () => {
    hasLogoError.value = true;
};
</script>

<template>
    <div class="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors">
        <!-- Navbar simple -->
        <header class="py-4 px-4 sm:px-8 flex flex-col sm:flex-row justify-center sm:justify-between items-center gap-4 border-b border-slate-200 dark:border-slate-800 text-center sm:text-left bg-white/50 dark:bg-transparent backdrop-blur-md transition-colors">
            <!-- Logotipo / Branding -->
            <router-link to="/" class="flex items-center justify-center gap-2.5 shrink-0 group">
                <img 
                    v-if="!hasLogoError" 
                    src="/logo.png" 
                    :alt="t('app.home.logoAlt')" 
                    @error="handleLogoError"
                    class="w-8 h-8 object-contain transition-transform group-hover:scale-105" 
                />
                <span v-else class="text-2xl">⚡</span>
                <span class="font-bold text-lg sm:text-xl text-emerald-400 whitespace-nowrap">{{ $appName }}</span>
            </router-link>

            <!-- Acciones de Usuario y Enlaces Externos -->
            <div class="flex items-center justify-center gap-4 shrink-0">
                <router-link
                    v-if="authStore.isAuthenticated"
                    to="/dashboard"
                    class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap"
                >
                    {{ t('app.home.ctaDashboard') }}
                </router-link>
                
                <div v-else class="flex items-center justify-center gap-3 sm:gap-4">
                    <router-link 
                        to="/login" 
                        class="px-3 sm:px-4 py-2 text-slate-300 hover:text-white text-sm font-medium whitespace-nowrap transition-colors"
                    >
                        {{ t('app.home.ctaLogin') }}
                    </router-link>
                    <router-link 
                        to="/register" 
                        class="px-3 sm:px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                        {{ t('app.home.ctaRegister') }}
                    </router-link>
                </div>
            </div>
        </header>

        <!-- Hero Section -->
        <main class="flex-1 flex flex-col items-center justify-center text-center px-4 max-w-3xl mx-auto py-12">
            <!-- Logo Prominente en la landing -->
            <div class="mb-6 flex justify-center">
                <img 
                    v-if="!hasLogoError" 
                    src="/logo.png" 
                    :alt="t('app.home.logoAlt')" 
                    @error="handleLogoError"
                    class="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-[0_10px_15px_rgba(16,185,129,0.2)]" 
                />
                <span v-else class="text-6xl">🚀</span>
            </div>

            <span class="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold rounded-full mb-6">
                {{ t('app.home.badge') }}
            </span>
            <h1 class="text-4xl sm:text-6xl font-extrabold tracking-tight mb-6">
                {{ t('app.home.heroTitle') }} <span class="text-emerald-400">{{ t('app.home.heroTitleHighlight') }}</span>.
            </h1>
            <p class="text-slate-400 text-lg mb-8 max-w-xl">
                {{ t('app.home.heroSubtitle') }}
            </p>
            
            <div class="flex flex-wrap items-center justify-center gap-4">
                <router-link
                    v-if="!authStore.isAuthenticated"
                    to="/register"
                    class="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 font-semibold rounded-xl shadow-lg transition-colors"
                >
                    {{ t('app.home.ctaStartNow') }}
                </router-link>
                <router-link
                    v-else
                    to="/dashboard"
                    class="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 font-semibold rounded-xl shadow-lg transition-colors"
                >
                    {{ t('app.home.ctaMyPanel') }}
                </router-link>

                <!-- Botón secundario opcional en el Hero hacia la Docs -->
                <a 
                    v-if="docsUrl"
                    :href="docsUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-700 transition-colors"
                >
                    {{ t('app.home.ctaDocs') }}
                </a>
            </div>          
        </main>

        <!-- Footer -->
        <FooterComponent />
    </div>
</template>