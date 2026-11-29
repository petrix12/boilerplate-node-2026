/* src/services/auth.service.js */
import api from '@/api/axios';

export const authService = {
    // Registrar un nuevo usuario público
    async register(credentials) {
        const response = await api.post('/auth/register', credentials);
        return response.data;
    },

    // Verificar email
    async verifyEmail(token) {
        const response = await api.get(`/auth/verify-email?token=${token}`);
        return response.data;
    },    

    // Iniciar sesión
    async login(credentials) {
        const response = await api.post('/auth/login', credentials);
        return response.data;
    },    

    // Iniciar sesión con Google
    async loginWithGoogle(idToken) {
        const response = await api.post('/auth/google', { idToken });
        return response.data;
    },

    // Iniciar sesión con Facebook
    async loginWithFacebook(accessToken) {
        const response = await api.post('/auth/facebook', { accessToken });
        return response.data;
    },
    
    // Iniciar sesión con LinkedIn (authorization code OAuth 2.0)
    async loginWithLinkedIn(code) {
        const response = await api.post('/auth/linkedin', { code });
        return response.data;
    },
    
    // Iniciar sesión con Instagram
    async loginWithInstagram(accessToken) {
        const response = await api.post('/auth/instagram', { accessToken });
        return response.data;
    },    

    // Obtener perfil autenticado actual
    async getMe() {
        const response = await api.get('/auth/me');
        return response.data;
    },

    // Cerrar sesión
    async logout() {
        const response = await api.post('/auth/logout');
        return response.data;
    },

    // Recuperar password
    async forgotPassword(email) {
        const response = await api.post('/auth/forgot-password', { email });
        return response.data;
    },

    // Resetear password
    async resetPassword(data) {
        const response = await api.post('/auth/reset-password', data);
        return response.data;
    }    
};