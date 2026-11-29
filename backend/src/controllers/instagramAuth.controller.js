/* src/controllers/instagramAuth.controller.js */
const instagramAuthService = require('../services/instagramAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const { t } = require('../i18n');
const { normalizeLocale } = require('../utils/locale.util');
const prisma = require('../config/prisma');

const instagramLogin = async (req, res) => {
    try {
        const { accessToken } = req.body;

        if (!accessToken) {
            return res.status(400).json({
                status: 'fail',
                message: t(req, 'auth:instagramRequired'),
            });
        }

        const locale = normalizeLocale(req.language || req.headers['accept-language']);
        const result = await instagramAuthService.authenticateWithInstagram(accessToken, locale);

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
            message: t(req, 'auth:instagramSuccess'),
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en instagramLogin:', error.message);
        const key = error.message?.startsWith('auth:') ? error.message : 'auth:instagramError';
        return res.status(401).json({ status: 'fail', message: t(req, key) });
    }
};

module.exports = { instagramLogin };
