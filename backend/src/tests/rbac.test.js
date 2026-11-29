import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import prisma from '../config/prisma.js';

const PREFIX = 'test_rbac_';

const cleanup = async () => {
    await prisma.user.deleteMany({ where: { email: { contains: PREFIX } } });
};

const ensureRbacCatalog = async () => {
    await prisma.role.upsert({
        where: { name: 'USER' },
        update: {},
        create: { name: 'USER', description: 'Usuario estándar' },
    });
    await prisma.role.upsert({
        where: { name: 'SUPER_ADMIN' },
        update: {},
        create: { name: 'SUPER_ADMIN', description: 'Acceso total' },
    });
    await prisma.permission.upsert({
        where: { action: 'users:read' },
        update: {},
        create: { action: 'users:read', module: 'users', description: 'Listar usuarios' },
    });
    await prisma.permission.upsert({
        where: { action: 'system:logs:read' },
        update: {},
        create: { action: 'system:logs:read', module: 'system', description: 'Logs sistema' },
    });
};

const createUserWithRole = async ({ email, password, roleName }) => {
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) throw new Error(`Rol ${roleName} no encontrado`);

    const passwordHash = await bcrypt.hash(password, 10);
    return prisma.user.create({
        data: {
            name: `RBAC ${roleName}`,
            email,
            password: passwordHash,
            isVerified: true,
            locale: 'es',
            roles: { create: { roleId: role.id } },
        },
    });
};

const login = async (email, password) => {
    const res = await request(app)
        .post('/api/v1/auth/login')
        .set('Accept-Language', 'es')
        .send({ email, password });
    return res;
};

describe('RBAC — permisos en endpoints críticos', () => {
    const password = 'password123';
    const userEmail = `${PREFIX}user@example.com`;
    const adminEmail = `${PREFIX}admin@example.com`;

    let userToken = '';
    let adminToken = '';

    beforeAll(async () => {
        await cleanup();
        await ensureRbacCatalog();
        await createUserWithRole({ email: userEmail, password, roleName: 'USER' });
        await createUserWithRole({ email: adminEmail, password, roleName: 'SUPER_ADMIN' });

        const userLogin = await login(userEmail, password);
        const adminLogin = await login(adminEmail, password);
        userToken = userLogin.body?.data?.token || '';
        adminToken = adminLogin.body?.data?.token || '';
    });

    afterAll(async () => {
        await cleanup();
    });

    it('GET /users sin token → 401', async () => {
        const res = await request(app).get('/api/v1/users');
        expect(res.status).toBe(401);
    });

    it('GET /users con USER sin permiso → 403', async () => {
        expect(userToken).toBeTruthy();
        const res = await request(app)
            .get('/api/v1/users')
            .set('Authorization', `Bearer ${userToken}`);
        expect(res.status).toBe(403);
    });

    it('GET /users con SUPER_ADMIN → 200', async () => {
        expect(adminToken).toBeTruthy();
        const res = await request(app)
            .get('/api/v1/users')
            .set('Authorization', `Bearer ${adminToken}`);
        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('status', 'success');
    });

    it('GET /ai/diagnostic con USER → 403', async () => {
        const res = await request(app)
            .get('/api/v1/ai/diagnostic')
            .set('Authorization', `Bearer ${userToken}`);
        expect(res.status).toBe(403);
    });

    it('GET /ai/diagnostic con SUPER_ADMIN pasa RBAC (no 401/403)', async () => {
        const res = await request(app)
            .get('/api/v1/ai/diagnostic')
            .set('Authorization', `Bearer ${adminToken}`);
        // Puede ser 200 o 500 si no hay AI_API_KEY; lo importante es superar authz
        expect([200, 500]).toContain(res.status);
        expect(res.status).not.toBe(401);
        expect(res.status).not.toBe(403);
    });

    it('POST /system-logs/ingest sin token → 401', async () => {
        const res = await request(app)
            .post('/api/v1/system-logs/ingest')
            .send({ message: 'test log' });
        expect(res.status).toBe(401);
    });

    it('POST /users/:id/avatar con USER → 403 (authorizeRoles SUPER_ADMIN)', async () => {
        const target = await prisma.user.findUnique({ where: { email: userEmail } });
        const res = await request(app)
            .post(`/api/v1/users/${target.id}/avatar`)
            .set('Authorization', `Bearer ${userToken}`);
        expect(res.status).toBe(403);
    });

    it('POST /users/:id/avatar con SUPER_ADMIN no es 403 por rol', async () => {
        const target = await prisma.user.findUnique({ where: { email: userEmail } });
        const res = await request(app)
            .post(`/api/v1/users/${target.id}/avatar`)
            .set('Authorization', `Bearer ${adminToken}`);
        // Sin archivo → 400; no debe ser 403 de permiso mal configurado
        expect(res.status).not.toBe(403);
        expect([400, 500]).toContain(res.status);
    });
});
