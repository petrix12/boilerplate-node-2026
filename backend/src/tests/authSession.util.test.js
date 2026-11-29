import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import jwt from 'jsonwebtoken';
import {
    generateAccessToken,
    getFeatureFlags,
    buildAuthSessionData,
    sendAuthSuccess,
} from '../utils/authSession.util.js';

describe('authSession.util — contrato de sesión unificado', () => {
    const originalEnv = { ...process.env };

    beforeEach(() => {
        process.env.JWT_SECRET = 'test_jwt_secret_ci';
        process.env.JWT_EXPIRES_IN = '1h';
        process.env.AI_API_KEY = '';
    });

    afterEach(() => {
        process.env = { ...originalEnv };
    });

    it('generateAccessToken firma un JWT con id, email, roles y permissions', () => {
        const user = { id: 'user-1', email: 'dev@example.com' };
        const token = generateAccessToken(user, ['USER'], ['users:read']);

        const payload = jwt.verify(token, process.env.JWT_SECRET);
        expect(payload.id).toBe('user-1');
        expect(payload.email).toBe('dev@example.com');
        expect(payload.roles).toEqual(['USER']);
        expect(payload.permissions).toEqual(['users:read']);
    });

    it('buildAuthSessionData siempre incluye user, token y features', () => {
        const data = buildAuthSessionData({
            user: { id: '1', email: 'a@b.com' },
            token: 'jwt-token',
        });

        expect(data).toHaveProperty('user');
        expect(data).toHaveProperty('token', 'jwt-token');
        expect(data).toHaveProperty('features');
        expect(data.features).toHaveProperty('aiDiagnostic');
        expect(data).not.toHaveProperty('isNewUser');
    });

    it('buildAuthSessionData incluye isNewUser solo cuando es boolean', () => {
        const withFlag = buildAuthSessionData({
            user: { id: '1' },
            token: 't',
            isNewUser: true,
        });
        expect(withFlag.isNewUser).toBe(true);

        const withoutFlag = buildAuthSessionData({
            user: { id: '1' },
            token: 't',
            isNewUser: undefined,
        });
        expect(withoutFlag).not.toHaveProperty('isNewUser');
    });

    it('getFeatureFlags refleja AI_API_KEY', () => {
        process.env.AI_API_KEY = 'groq-key';
        expect(getFeatureFlags().aiDiagnostic).toBe(true);

        process.env.AI_API_KEY = '   ';
        expect(getFeatureFlags().aiDiagnostic).toBe(false);
    });

    it('sendAuthSuccess responde con el envelope HTTP homogéneo', () => {
        const res = {
            statusCode: null,
            body: null,
            status(code) {
                this.statusCode = code;
                return this;
            },
            json(payload) {
                this.body = payload;
                return this;
            },
        };

        sendAuthSuccess(res, {
            message: 'Inicio de sesión exitoso',
            user: { id: '1', email: 'a@b.com' },
            token: 'jwt',
            isNewUser: false,
        });

        expect(res.statusCode).toBe(200);
        expect(res.body.status).toBe('success');
        expect(res.body.message).toBe('Inicio de sesión exitoso');
        expect(res.body.data.token).toBe('jwt');
        expect(res.body.data.user.id).toBe('1');
        expect(res.body.data.features).toHaveProperty('aiDiagnostic');
        expect(res.body.data.isNewUser).toBe(false);
    });
});
