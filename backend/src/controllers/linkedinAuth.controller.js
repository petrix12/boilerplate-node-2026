/* src/controllers/linkedinAuth.controller.js */
const linkedinAuthService = require('../services/linkedinAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const prisma = require('../config/prisma');

const linkedinLogin = async (req, res) => {
    try {
        // Preferimos `code` (OAuth authorization code). Se acepta `accessToken` por compatibilidad.
        const code = req.body.code || req.body.accessToken;
        if (!code) {
            return res.status(400).json({
                status: 'fail',
                message: 'El código de autorización de LinkedIn es obligatorio',
            });
        }

        const result = await linkedinAuthService.authenticateWithLinkedin(code);

        await prisma.auditLog.create({
            data: {
                action: 'LINKEDIN_LOGIN_SUCCESS',
                entity: 'Auth',
                entityId: String(result.user.id),
                ipAddress: getClientIp(req),
                user: { connect: { id: result.user.id } },
                details: JSON.stringify({ email: result.user.email }),
            },
        });

        return sendAuthSuccess(res, {
            message: 'Inicio de sesión con LinkedIn exitoso',
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en linkedinLogin:', error.message);
        return res.status(401).json({
            status: 'fail',
            message: error.message || 'Error al autenticar con LinkedIn',
        });
    }
};

module.exports = { linkedinLogin };
