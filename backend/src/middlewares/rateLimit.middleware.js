/* src/middlewares/rateLimit.middleware.js */
const rateLimit = require('express-rate-limit');

/**
 * Límite estricto para rutas de autenticación (fuerza bruta / abuso).
 * En tests (vitest) se relaja para no romper la suite.
 */
const isTestEnv = process.env.VITEST === 'true' || process.env.NODE_ENV === 'test';

const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: isTestEnv ? 1000 : 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: 'fail',
        message: 'Too many attempts. Please try again later.',
        code: 'RATE_LIMITED',
    },
});

/** Límite para ingesta de logs del frontend (anti-spam). */
const ingestRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: isTestEnv ? 1000 : 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        status: 'fail',
        message: 'Too many log ingest requests. Please try again later.',
        code: 'RATE_LIMITED',
    },
});

module.exports = {
    authRateLimiter,
    ingestRateLimiter,
};
