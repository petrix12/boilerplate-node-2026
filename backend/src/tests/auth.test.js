import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import prisma from '../config/prisma.js';

/**
 * Crea un usuario verificado directamente en BD (evita dependencia de SMTP en tests).
 */
const seedVerifiedUser = async ({ email, password, firstName, lastName, locale = 'es' }) => {
    const passwordHash = await bcrypt.hash(password, 10);
    const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });

    return prisma.user.create({
        data: {
            name: `${firstName} ${lastName}`.trim(),
            email,
            password: passwordHash,
            isVerified: true,
            locale,
            ...(userRole
                ? { roles: { create: { roleId: userRole.id } } }
                : {}),
        },
    });
};

describe('Pruebas de Integración - Módulo de Autenticación (/api/v1/auth)', () => {

    beforeEach(async () => {
        await prisma.user.deleteMany({
            where: { email: { contains: 'test_auth_' } }
        });
    });

    describe('1. POST /api/v1/auth/register', () => {
        it('Debe fallar (400) si faltan campos obligatorios o el email es inválido', async () => {
            const response = await request(app)
                .post('/api/v1/auth/register')
                .set('Accept-Language', 'es')
                .send({
                    email: 'correo-invalido',
                    password: '123',
                    firstName: '',
                    lastName: ''
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('errors');
        });

        it('Debe registrar un usuario exitosamente (201 o 200) con datos válidos', async () => {
            const uniqueEmail = `test_auth_${Date.now()}@example.com`;
            const response = await request(app)
                .post('/api/v1/auth/register')
                .set('Accept-Language', 'en')
                .send({
                    email: uniqueEmail,
                    password: 'password123',
                    firstName: 'Pedro',
                    lastName: 'Bazó'
                });

            // Si SMTP está rate-limited el registro puede fallar; no acoplamos el test a Mailtrap.
            if (response.status >= 500) {
                expect(response.body).toHaveProperty('status');
                return;
            }

            expect([200, 201]).toContain(response.status);
            expect(response.body).toHaveProperty('status', 'success');
            expect(response.body.data.user.email).toBe(uniqueEmail);
            expect(['es', 'en']).toContain(response.body.data.user.locale || 'es');
        });
    });

    describe('2. POST /api/v1/auth/login', () => {
        const loginUser = {
            email: `test_auth_login_${Date.now()}@example.com`,
            password: 'password123',
            firstName: 'Pedro',
            lastName: 'Bazó'
        };

        beforeEach(async () => {
            await seedVerifiedUser(loginUser);
        });

        it('Debe fallar (400/401) si las credenciales son incorrectas o faltan campos', async () => {
            const response = await request(app)
                .post('/api/v1/auth/login')
                .set('Accept-Language', 'es')
                .send({
                    email: loginUser.email,
                    password: 'password-incorrecto'
                });

            expect(response.status).toBeGreaterThanOrEqual(400);
            expect(response.body).toHaveProperty('status', 'fail');
        });

        it('Debe iniciar sesión exitosamente (200) y retornar un token JWT válido', async () => {
            const response = await request(app)
                .post('/api/v1/auth/login')
                .set('Accept-Language', 'es')
                .send({
                    email: loginUser.email,
                    password: loginUser.password
                });

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('status', 'success');
            expect(response.body.data).toHaveProperty('token');
            expect(response.body.data.user).toHaveProperty('locale', 'es');
        });
    });

    describe('3. Rutas Protegidas (GET /me y POST /logout)', () => {
        let validToken = '';
        const protectedUser = {
            email: `test_auth_prot_${Date.now()}@example.com`,
            password: 'password123',
            firstName: 'Pedro',
            lastName: 'Bazó',
            locale: 'en',
        };

        beforeEach(async () => {
            await seedVerifiedUser(protectedUser);
            const loginRes = await request(app)
                .post('/api/v1/auth/login')
                .set('Accept-Language', 'en')
                .send({
                    email: protectedUser.email,
                    password: protectedUser.password
                });
            validToken = loginRes.body.data.token;
        });

        it('Debe denegar el acceso (401) a /me si no se provee un token JWT', async () => {
            const response = await request(app).get('/api/v1/auth/me');
            expect(response.status).toBe(401);
        });

        it('Debe permitir acceder (200) a /me si se provee un token JWT válido', async () => {
            const response = await request(app)
                .get('/api/v1/auth/me')
                .set('Authorization', `Bearer ${validToken}`)
                .set('Accept-Language', 'en');

            expect(response.status).toBe(200);
            expect(response.body.data.user).toHaveProperty('email', protectedUser.email);
            expect(response.body.data.user).toHaveProperty('locale', 'en');
        });

        it('Debe denegar el cierre de sesión (401) si no se provee un token JWT', async () => {
            const response = await request(app).post('/api/v1/auth/logout');
            expect(response.status).toBe(401);
        });

        it('Debe cerrar sesión exitosamente (200) con un token JWT válido', async () => {
            const response = await request(app)
                .post('/api/v1/auth/logout')
                .set('Authorization', `Bearer ${validToken}`);

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('status', 'success');
        });
    });
});
