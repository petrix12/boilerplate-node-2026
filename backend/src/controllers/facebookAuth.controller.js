/* src/controllers/facebookAuth.controller.js */
const facebookAuthService = require('../services/facebookAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const prisma = require('../config/prisma');

const facebookLogin = async (req, res) => {
    try {
        const { accessToken } = req.body;
        if (!accessToken) {
            return res.status(400).json({ status: 'fail', message: 'El accessToken de Facebook es obligatorio' });
        }

        const result = await facebookAuthService.authenticateWithFacebook(accessToken);

        await prisma.auditLog.create({
            data: {
                action: 'FACEBOOK_LOGIN_SUCCESS',
                entity: 'Auth',
                entityId: String(result.user.id),
                ipAddress: getClientIp(req),
                user: { connect: { id: result.user.id } },
                details: JSON.stringify({ email: result.user.email }),
            },
        });

        return sendAuthSuccess(res, {
            message: 'Inicio de sesión con Facebook exitoso',
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en facebookLogin:', error.message);
        return res.status(401).json({
            status: 'fail',
            message: error.message || 'Error al autenticar con Facebook',
        });
    }
};

module.exports = { facebookLogin };
