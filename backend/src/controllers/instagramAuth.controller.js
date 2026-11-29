/* src/controllers/instagramAuth.controller.js */
const instagramAuthService = require('../services/instagramAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const prisma = require('../config/prisma');

const instagramLogin = async (req, res) => {
    try {
        const { accessToken } = req.body;

        if (!accessToken) {
            return res.status(400).json({
                status: 'fail',
                message: 'El token de acceso de Instagram es obligatorio',
            });
        }

        const result = await instagramAuthService.authenticateWithInstagram(accessToken);

        await prisma.auditLog.create({
            data: {
                action: 'LOGIN_SUCCESS_INSTAGRAM',
                entity: 'Auth',
                entityId: String(result.user.id),
                ipAddress: getClientIp(req),
                user: { connect: { id: result.user.id } },
                details: JSON.stringify({ ip: req.ip, userAgent: req.headers['user-agent'] }),
            },
        });

        return sendAuthSuccess(res, {
            message: 'Inicio de sesión con Instagram exitoso',
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en instagramLogin:', error.message);
        return res.status(401).json({
            status: 'fail',
            message: error.message || 'Error al autenticar con Instagram',
        });
    }
};

module.exports = { instagramLogin };
