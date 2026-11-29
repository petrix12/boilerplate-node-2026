/* src/composables/useAuthEntry.js */
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { getSwalTheme } from '@/utils/swal';

/**
 * Punto único de entrada a la aplicación tras autenticarse.
 */
export function useAuthEntry() {
    const router = useRouter();
    const { t } = useI18n();

    const enterAuthenticatedApp = async (sessionResult, options = {}) => {
        if (!sessionResult?.granted) {
            throw new Error(t('auth.entry.accessDenied'));
        }

        await router.push({ name: 'dashboard' });

        if (options.isRegisterContext && sessionResult.isNewUser === false) {
            getSwalTheme().fire({
                icon: 'info',
                title: t('auth.entry.welcomeBackTitle'),
                text: t('auth.entry.welcomeBackText'),
                toast: true,
                position: 'center',
                showConfirmButton: true,
                confirmButtonText: t('common.app.understood'),
                timer: 7500,
            });
        }
    };

    const showAuthError = (message) => {
        getSwalTheme().fire({
            icon: 'error',
            title: t('auth.entry.authErrorTitle'),
            text: message || t('auth.entry.authErrorFallback'),
        });
    };

    return {
        enterAuthenticatedApp,
        showAuthError,
    };
}
