<!-- src/components/auth/GoogleAuthButton.vue -->
<script setup>
import { ref, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth.store';
import { useAuthEntry } from '@/composables/useAuthEntry';

const props = defineProps({
    text: {
        type: String,
        default: 'Continuar con Google'
    },
    isRegisterContext: {
        type: Boolean,
        default: false
    }
});

const authStore = useAuthStore();
const { enterAuthenticatedApp, showAuthError } = useAuthEntry();
const loading = ref(false);
const googleButtonContainer = ref(null);

onMounted(() => {
    const scriptId = 'google-gsi-script';
    if (!document.getElementById(scriptId)) {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.id = scriptId;
        script.async = true;
        script.defer = true;
        script.onload = initGoogleClient;
        document.head.appendChild(script);
    } else {
        initGoogleClient();
    }
});

const initGoogleClient = () => {
    if (window.google) {
        window.google.accounts.id.initialize({
            client_id: import.meta.env.VITE_SOCIAL_GOOGLE_CLIENT_ID,
            callback: handleCredentialResponse,
            use_fedcm_for_prompt: true
        });

        if (googleButtonContainer.value) {
            googleButtonContainer.value.innerHTML = '';

            window.google.accounts.id.renderButton(googleButtonContainer.value, {
                type: 'standard',
                theme: 'outline',
                size: 'large',
                text: 'continue_with',
                width: '400'
            });
        }
    }
};

const handleCredentialResponse = async (response) => {
    loading.value = true;
    try {
        // El proveedor solo responde: ¿tiene acceso?
        const session = await authStore.loginWithGoogle(response.credential);
        // Entrada común a la app (mismo camino que email u otros sociales)
        await enterAuthenticatedApp(session, { isRegisterContext: props.isRegisterContext });
    } catch (err) {
        console.error('Error al autenticar con Google:', err);
        showAuthError(authStore.error || 'No se pudo iniciar sesión con Google');
    } finally {
        loading.value = false;
    }
};
</script>

<template>
    <div class="w-full relative h-[40px]">
        <div class="absolute inset-0 w-full h-[40px] flex items-center justify-center gap-3 px-4 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-medium transition-colors shadow-sm pointer-events-none">
            <svg class="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.19v3.15C3.2 21.32 7.32 24 12 24z"/>
                <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.4s.13-1.68.38-2.4V6.29H1.19C.43 7.82 0 9.55 0 11.84s.43 4.02 1.19 5.55l4.08-3.15z"/>
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.32 0 3.2 2.68 1.19 6.29l4.08 3.15c.95-2.85 3.6-4.69 6.73-4.69z"/>
            </svg>
            <span>{{ loading ? 'Conectando...' : text }}</span>
        </div>

        <div ref="googleButtonContainer" class="absolute inset-0 w-full h-full opacity-0 overflow-hidden cursor-pointer flex items-center justify-center [&>div]:w-full [&>div]:h-full [&_iframe]:w-full [&_iframe]:h-full"></div>
    </div>
</template>
