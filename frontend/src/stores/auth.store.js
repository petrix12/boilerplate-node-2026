/* src/stores/auth.store.js */
import { defineStore } from 'pinia';
import { authService } from '@/services/auth.service';
import { i18n, setLocale, resolveLocale } from '@/i18n';

const t = (key) => i18n.global.t(key);

/**
 * Extrae el payload de sesión del envelope estándar del API:
 * { status, message, data: { user, token, features, isNewUser? } }
 */
const extractSessionPayload = (apiResponse) => {
    const payload = apiResponse?.data || apiResponse || {};
    return {
        token: payload.token || null,
        user: payload.user || null,
        features: payload.features || {},
        isNewUser: typeof payload.isNewUser === 'boolean' ? payload.isNewUser : null,
        requiresVerification: !!apiResponse?.requiresVerification,
        message: apiResponse?.message || null,
    };
};

export const useAuthStore = defineStore('auth', {
    state: () => ({
        user: null,
        token: localStorage.getItem('token') || null,
        loading: false,
        error: null,
    }),

    getters: {
        isAuthenticated: (state) => !!state.token && !!state.user,
        userRoles: (state) => state.user?.roles || [],

        userPermissions: (state) => {
            if (!state.user) return [];
            if (Array.isArray(state.user.permissions)) {
                return state.user.permissions;
            }
            if (Array.isArray(state.user.roles)) {
                const permissionsFromRoles = state.user.roles.flatMap((role) => {
                    if (typeof role === 'object' && Array.isArray(role.permissions)) {
                        return role.permissions.map((p) => (typeof p === 'object' ? p.action || p.name : p));
                    }
                    return [];
                });
                return [...new Set(permissionsFromRoles)];
            }
            return [];
        },

        hasPermission() {
            return (permission) => {
                if (!this.user) return false;
                const roles = Array.isArray(this.user.roles)
                    ? this.user.roles.map((r) => (typeof r === 'object' ? r.name : r))
                    : [];

                if (roles.includes('SUPER_ADMIN')) return true;
                return this.userPermissions.includes(permission);
            };
        },

        aiDiagnosticActive: (state) => !!state.user?.aiDiagnostic,
    },

    actions: {
        /**
         * Hidrata la sesión local a partir de una respuesta de auth exitosa.
         * Único lugar donde se escribe token + user + features.
         * @returns {{ granted: boolean, isNewUser: boolean|null, user: object|null, requiresVerification?: boolean, message?: string|null }}
         */
        establishSession(apiResponse) {
            const { token, user, features, isNewUser, requiresVerification, message } =
                extractSessionPayload(apiResponse);

            if (requiresVerification || !token || !user) {
                return {
                    granted: false,
                    isNewUser,
                    user: user || null,
                    requiresVerification,
                    message,
                };
            }

            this.token = token;
            this.user = {
                ...user,
                ...features,
            };
            localStorage.setItem('token', token);
            this.error = null;

            // Preferencia de idioma de la cuenta (BD) como fuente de verdad
            if (user.locale) {
                setLocale(resolveLocale(user.locale));
            }

            return {
                granted: true,
                isNewUser,
                user: this.user,
                message,
            };
        },

        async _authenticate(requestFn, fallbackError) {
            this.loading = true;
            this.error = null;
            try {
                const res = await requestFn();
                return this.establishSession(res);
            } catch (err) {
                this.error = err.response?.data?.message || fallbackError;
                throw err;
            } finally {
                this.loading = false;
            }
        },

        async login(credentials) {
            return this._authenticate(
                () => authService.login(credentials),
                t('auth.errors.login')
            );
        },

        async loginWithGoogle(idToken) {
            return this._authenticate(
                () => authService.loginWithGoogle(idToken),
                t('auth.errors.google')
            );
        },

        async loginWithFacebook(accessToken) {
            return this._authenticate(
                () => authService.loginWithFacebook(accessToken),
                t('auth.errors.facebook')
            );
        },

        async loginWithLinkedIn(code) {
            return this._authenticate(
                () => authService.loginWithLinkedIn(code),
                t('auth.errors.linkedin')
            );
        },

        async loginWithInstagram(accessToken) {
            return this._authenticate(
                () => authService.loginWithInstagram(accessToken),
                t('auth.errors.instagram')
            );
        },

        async register(userData) {
            this.loading = true;
            this.error = null;
            try {
                const res = await authService.register(userData);
                return this.establishSession(res);
            } catch (err) {
                this.error = err.response?.data?.message || t('auth.errors.register');
                throw err;
            } finally {
                this.loading = false;
            }
        },

        async fetchUser() {
            if (!this.token) return;

            this.loading = true;
            try {
                const res = await authService.getMe();
                const payload = res.data || res;
                const user = payload.user || payload;
                const features = payload.features || {};

                this.user = {
                    ...user,
                    ...features,
                };

                if (user.locale) {
                    setLocale(resolveLocale(user.locale));
                }
            } catch (err) {
                console.error('Sesión expirada o token inválido:', err);
                this.logout();
            } finally {
                this.loading = false;
            }
        },

        async logout() {
            try {
                if (this.token) {
                    await authService.logout();
                }
            } catch (err) {
                console.warn('Error respondiendo al servidor en logout:', err);
            } finally {
                this.user = null;
                this.token = null;
                localStorage.removeItem('token');
            }
        },
    },
});
