const express = require('express');
const router = express.Router();
const { ingestFrontendLog } = require('../controllers/systemLog.controller');
const { authenticateJWT } = require('../middlewares/auth.middleware');
const { ingestRateLimiter } = require('../middlewares/rateLimit.middleware');

// Ingesta de errores del cliente: autenticada + rate limit anti-spam
router.post('/ingest', authenticateJWT, ingestRateLimiter, ingestFrontendLog);

module.exports = router;
