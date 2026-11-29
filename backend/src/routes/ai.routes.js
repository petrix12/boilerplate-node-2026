const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const { authenticateJWT, checkPermission } = require('../middlewares/auth.middleware');

// Diagnóstico y chat de sistema: solo roles con permiso de logs/sistema
router.use(authenticateJWT);
router.use(checkPermission('system:logs:read'));

// GET /api/v1/ai/diagnostic
router.get('/diagnostic', aiController.getSystemDiagnostic);

// POST /api/v1/ai/chat
router.post('/chat', aiController.handleChatQuery);

module.exports = router;
