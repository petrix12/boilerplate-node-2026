/* src/controllers/facebookAuth.controller.js */
const facebookAuthService = require('../services/facebookAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const { t } = require('../i18n');
const { normalizeLocale } = require('../utils/locale.util');
const prisma = require('../config/prisma');

const facebookLogin = async (req, res) => {
    try {
        const { accessToken } = req.body;
        if (!accessToken) {
            return res.status(400).json({ status: 'fail', message: t(req, 'auth:facebookRequired') });
        }

        const locale = normalizeLocale(req.language || req.headers['accept-language']);
        const result = await facebookAuthService.authenticateWithFacebook(accessToken, locale);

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
            message: t(req, 'auth:facebookSuccess'),
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en facebookLogin:', error.message);
        const key = error.message?.startsWith('auth:') ? error.message : 'auth:facebookError';
        return res.status(401).json({ status: 'fail', message: t(req, key) });
    }
};

module.exports = { facebookLogin };
