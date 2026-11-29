const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { setAuditUser } = require('./middlewares/auditContext.middleware');
const { errorHandler } = require('./middlewares/error.middleware');
const { initI18n, i18nMiddleware, t } = require('./i18n');

// Asegura i18n listo también cuando se importa la app desde tests
initI18n().catch((err) => console.error('Error inicializando i18n:', err));

const routes = require('./routes');

const app = express();

// Cabeceras HTTP de seguridad (OWASP / Helmet)
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// Middlewares Globales
const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.FRONTEND_URL_LOCAL_VITE,
    process.env.FRONTEND_URL_LOCAL_VUE_CLI,
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        // 1. En entorno de desarrollo permitimos cualquier petición para facilitar las pruebas
        if (process.env.APP_ENV === 'development') {
            return callback(null, true);
        }

        // 2. En producción o staging se valida estrictamente contra allowedOrigins
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        callback(new Error('No permitido por CORS'));
    },
    credentials: true
}));

app.use(express.json({ limit: '100kb' }));
app.use(i18nMiddleware());

// Contexto de auditoría global para envolver la petición HTTP
app.use(setAuditUser);

// Ruta raíz informativa
app.get('/', (req, res) => {
    res.send('API REST de Boilerplate-Node-2026 ejecutándose. Visita /api/v1/health para estado.');
});

// Ruta de comprobación de estado (Health Check)
app.get('/api/v1/health', (req, res) => {
    res.status(200).json({
        status: 'success',
        message: t(req, 'common:health'),
        locale: req.language,
        timestamp: new Date().toISOString(),
    });
});

// Registrar Rutas de la API
app.use('/api/v1', routes);

// --- MANEJO DE ERRORES GLOBALES (Debe ser el último app.use) ---
app.use(errorHandler);

// --- CAPTURA DE ERRORES FUERA DEL CICLO HTTP ---
process.on('unhandledRejection', (reason) => {
    console.error('🔥 [CRITICAL] Promesa no capturada (unhandledRejection):', reason);
});

process.on('uncaughtException', (error) => {
    console.error('🔥 [CRITICAL] Excepción no controlada (uncaughtException):', error);
});

// Exportamos la app configurada para que el servidor o las pruebas la utilicen
module.exports = app;