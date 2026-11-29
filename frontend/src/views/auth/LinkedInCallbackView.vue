<!-- src/views/auth/LinkedInCallbackView.vue -->
<script setup>
import { onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store';
import { useAuthEntry } from '@/composables/useAuthEntry';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const { enterAuthenticatedApp, showAuthError } = useAuthEntry();

onMounted(async () => {
    const code = route.query.code;
    const error = route.query.error;
    const isRegisterContext = sessionStorage.getItem('auth.registerContext') === '1';
    sessionStorage.removeItem('auth.registerContext');

    if (error) {
        showAuthError('El usuario canceló o hubo un error con LinkedIn.');
        router.push({ name: 'login' });
        return;
    }

    if (!code) {
        router.push({ name: 'login' });
        return;
    }

    try {
        const session = await authStore.loginWithLinkedIn(code);
        await enterAuthenticatedApp(session, { isRegisterContext });
    } catch (err) {
        console.error('Error al autenticar con LinkedIn:', err);
        showAuthError(authStore.error || 'No se pudo completar la autenticación con LinkedIn.');
        router.push({ name: 'login' });
    }
});
</script>

<template>
    <div class="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center text-slate-800 dark:text-slate-100">
        <div class="text-center space-y-4">
            <div class="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <h2 class="text-xl font-semibold">Autenticando con LinkedIn...</h2>
            <p class="text-sm text-slate-500 dark:text-slate-400">Por favor, espera un momento mientras validamos tus credenciales.</p>
        </div>
    </div>
</template>
