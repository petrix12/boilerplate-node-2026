/* src/controllers/googleAuth.controller.js */
const googleAuthService = require('../services/googleAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const { t } = require('../i18n');
const { normalizeLocale } = require('../utils/locale.util');
const prisma = require('../config/prisma');

const googleLogin = async (req, res) => {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            return res.status(400).json({ status: 'fail', message: t(req, 'auth:googleRequired') });
        }

        const locale = normalizeLocale(req.language || req.headers['accept-language']);
        const result = await googleAuthService.authenticateWithGoogle(idToken, locale);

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
            message: t(req, 'auth:googleSuccess'),
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en googleLogin:', error.message);
        const key = error.message?.startsWith('auth:') ? error.message : 'auth:googleError';
        return res.status(401).json({
            status: 'fail',
            message: t(req, key),
        });
    }
};

module.exports = { googleLogin };
