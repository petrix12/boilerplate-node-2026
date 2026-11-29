import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Pruebas de integración del Servidor y Rutas Base', () => {
    it('Debe responder 200 en el health check', async () => {
        const response = await request(app).get('/api/v1/health');
        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty('status', 'success');
        expect(response.body).toHaveProperty('message');
    });

    it('Debe responder con un 404 ante una ruta inexistente', async () => {
        const response = await request(app).get('/api/v1/ruta-que-no-existe');
        expect(response.status).toBe(404);
    });
});