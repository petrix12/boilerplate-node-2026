/* src/router/index.js */
import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.store';
import { i18n } from '@/i18n';

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        { path: '/', name: 'home', component: () => import('@/views/HomeView.vue'), meta: { titleKey: 'nav.home' } },
        { path: '/login', name: 'login', component: () => import('@/views/auth/LoginView.vue'), meta: { requiresGuest: true, titleKey: 'auth.login.title' } },
        { path: '/register', name: 'register', component: () => import('@/views/auth/RegisterView.vue'), meta: { requiresGuest: true, titleKey: 'auth.register.title' } },
        { path: '/verify-email', name: 'VerifyEmail', component: () => import('@/views/auth/VerifyEmailView.vue'), meta: { requiresGuest: true, titleKey: 'auth.verify.loading' } },
        { path: '/forgot-password', name: 'forgot-password', component: () => import('@/views/auth/ForgotPasswordView.vue'), meta: { titleKey: 'auth.forgot.title' } },
        { path: '/reset-password', name: 'reset-password', component: () => import('@/views/auth/ResetPasswordView.vue'), meta: { titleKey: 'auth.reset.title' } },
        { path: '/auth/linkedin/callback', name: 'linkedin-callback', component: () => import('@/views/auth/LinkedInCallbackView.vue'), meta: { requiresGuest: true, titleKey: 'auth.linkedin.waiting' } },
        { path: '/privacy', name: 'privacy', component: () => import('@/views/legal/PrivacyPolicyView.vue'), meta: { requiresAuth: false, titleKey: 'legal.privacy.title' } },
        { path: '/terms', name: 'terms', component: () => import('@/views/legal/TermsView.vue'), meta: { requiresAuth: false, titleKey: 'legal.terms.title' } },
        { path: '/data-deletion', name: 'data-deletion', component: () => import('@/views/legal/DataDeletionView.vue'), meta: { requiresAuth: false, titleKey: 'legal.dataDeletion.title' } },
        { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue'), meta: { requiresAuth: false, titleKey: 'app.about.title' } },
        { path: '/contact', name: 'contact', component: () => import('@/views/legal/ContactView.vue'), meta: { requiresAuth: false, titleKey: 'app.contact.title' } },
        { path: '/cookies', name: 'cookies', component: () => import('@/views/legal/CookiesView.vue'), meta: { requiresAuth: false, titleKey: 'legal.cookies.title' } },
        {
            path: '/',
            component: () => import('@/layouts/AppLayout.vue'),
            meta: { requiresAuth: true },
            children: [
                {
                    path: 'dashboard',
                    name: 'dashboard',
                    component: () => import('@/views/DashboardView.vue'),
                    meta: { titleKey: 'nav.dashboard' }
                },
                {
                    path: 'profile',
                    name: 'profile',
                    component: () => import('@/views/ProfileView.vue'),
                    meta: { titleKey: 'nav.profile' }
                },
                {
                    path: '/admin',
                    name: 'admin-dashboard',
                    component: () => import('@/views/admin/AdminDashboardView.vue'),
                    meta: { titleKey: 'nav.adminPanel', requiresPermission: 'admin:access' }
                },
                {
                    path: 'admin/users',
                    name: 'admin-users',
                    component: () => import('@/views/admin/UsersAdminView.vue'),
                    meta: { titleKey: 'app.admin.usersTitle', requiresPermission: 'users:read' }
                },
                {
                    path: '/admin/roles',
                    name: 'admin-roles',
                    component: () => import('@/views/admin/RolesAdminView.vue'),
                    meta: { titleKey: 'app.admin.rolesTitle', requiresPermission: 'roles:read' }
                },
                {
                    path: '/admin/audit-logs',
                    name: 'admin-audit-logs',
                    component: () => import('@/views/admin/AuditLogsView.vue'),
                    meta: { titleKey: 'app.admin.auditTitle', requiresPermission: 'audit:read' }
                },
                {
                    path: 'admin/system-diagnostic',
                    name: 'SystemDiagnostic',
                    component: () => import('@/views/admin/SystemDiagnosticView.vue'),
                    meta: { titleKey: 'app.admin.aiTitle', requiresAuth: true, requiresPermission: 'system:logs:read' }
                }
            ]
        },
        { path: '/403', name: 'forbidden', component: () => import('@/views/errors/ForbiddenView.vue'), meta: { requiresAuth: true, titleKey: 'common.app.error' } },
        { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/errors/NotFoundView.vue'), meta: { titleKey: 'app.errors.notFoundTitle' } },
    ],
});

// Navigation Guard Global
router.beforeEach(async (to) => {
    const authStore = useAuthStore();

    // 1. Asignar título dinámico a la pestaña del navegador
    const appName = import.meta.env.VITE_APP_NAME || 'Boilerplate Node 2026';
    const titleKey = to.meta.titleKey;
    const pageTitle = titleKey ? i18n.global.t(titleKey) : (to.meta.title || '');
    document.title = pageTitle ? `${pageTitle} | ${appName}` : appName;

    // Cargar perfil si hay token activo
    if (authStore.token && !authStore.user) {
        await authStore.fetchUser();
    }

    const isAuthenticated = authStore.isAuthenticated;

    // 2. Verificar si la ruta requiere autenticación
    if (to.meta.requiresAuth && !isAuthenticated) {
        return { name: 'login' };
    }

    // 3. Verificar rutas solo para invitados (Login/Register)
    if (to.meta.requiresGuest && isAuthenticated) {
        return { name: 'dashboard' };
    }

    // 4. Validación de Permisos (Redirige a 403 Forbidden)
    if (to.meta.requiresPermission) {
        if (!authStore.hasPermission(to.meta.requiresPermission)) {
            return { name: 'forbidden' };
        }
    }

    // 5. Validación de Roles (Redirige a 403 Forbidden)
    if (to.meta.requiresRole) {
        const userRoles = authStore.userRoles;
        if (!userRoles.includes('SUPER_ADMIN') && !userRoles.includes(to.meta.requiresRole)) {
            return { name: 'forbidden' };
        }
    }

    return true;
});

export default router;