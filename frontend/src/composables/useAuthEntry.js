/* src/composables/useAuthEntry.js */
import { useRouter } from 'vue-router';
import { getSwalTheme } from '@/utils/swal';

/**
 * Punto único de entrada a la aplicación tras autenticarse.
 * Los proveedores (email, Google, Facebook, LinkedIn, Instagram) solo
 * deben devolver si hay acceso; desde aquí el flujo es idéntico.
 */
export function useAuthEntry() {
    const router = useRouter();

    /**
     * @param {{ granted: boolean, isNewUser?: boolean|null, user?: object|null }} sessionResult
     * @param {{ isRegisterContext?: boolean }} [options]
     */
    const enterAuthenticatedApp = async (sessionResult, options = {}) => {
        if (!sessionResult?.granted) {
            throw new Error('Acceso denegado');
        }

        await router.push({ name: 'dashboard' });

        // Aviso opcional solo en contexto de registro cuando la cuenta ya existía.
        // No forma parte del pipeline de sesión; es UX secundaria unificada.
        if (options.isRegisterContext && sessionResult.isNewUser === false) {
            getSwalTheme().fire({
                icon: 'info',
                title: '¡Hola de nuevo!',
                text: 'Detectamos que ya tenías una cuenta registrada, por lo que hemos iniciado sesión directamente.',
                toast: true,
                position: 'center',
                showConfirmButton: true,
                confirmButtonText: 'Entendido',
                timer: 7500,
            });
        }
    };

    const showAuthError = (message) => {
        getSwalTheme().fire({
            icon: 'error',
            title: 'Error de autenticación',
            text: message || 'No se pudo completar la autenticación.',
        });
    };

    return {
        enterAuthenticatedApp,
        showAuthError,
    };
}
