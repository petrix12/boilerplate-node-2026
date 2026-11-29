/* src/controllers/googleAuth.controller.js */
const googleAuthService = require('../services/googleAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const prisma = require('../config/prisma');

const googleLogin = async (req, res) => {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            return res.status(400).json({ status: 'fail', message: 'El idToken de Google es obligatorio' });
        }

        const result = await googleAuthService.authenticateWithGoogle(idToken);

        await prisma.auditLog.create({
            data: {
                action: 'GOOGLE_LOGIN_SUCCESS',
                entity: 'Auth',
                entityId: String(result.user.id),
                ipAddress: getClientIp(req),
                user: { connect: { id: result.user.id } },
                details: JSON.stringify({ email: result.user.email }),
            },
        });

        return sendAuthSuccess(res, {
            message: 'Inicio de sesión con Google exitoso',
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en googleLogin:', error.message);
        return res.status(401).json({
            status: 'fail',
            message: error.message || 'Error al autenticar con Google',
        });
    }
};

module.exports = { googleLogin };
