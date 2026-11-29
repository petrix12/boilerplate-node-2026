/* src/controllers/linkedinAuth.controller.js */
const linkedinAuthService = require('../services/linkedinAuth.service');
const { getClientIp } = require('../utils/request.utils');
const { sendAuthSuccess } = require('../utils/authSession.util');
const { t } = require('../i18n');
const { normalizeLocale } = require('../utils/locale.util');
const prisma = require('../config/prisma');

const linkedinLogin = async (req, res) => {
    try {
        const code = req.body.code || req.body.accessToken;
        if (!code) {
            return res.status(400).json({
                status: 'fail',
                message: t(req, 'auth:linkedinRequired'),
            });
        }

        const locale = normalizeLocale(req.language || req.headers['accept-language']);
        const result = await linkedinAuthService.authenticateWithLinkedin(code, locale);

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
            message: t(req, 'auth:linkedinSuccess'),
            user: result.user,
            token: result.token,
            isNewUser: result.isNewUser,
        });
    } catch (error) {
        console.error('Error en linkedinLogin:', error.message);
        const key = error.message?.startsWith('auth:') ? error.message : 'auth:linkedinError';
        return res.status(401).json({ status: 'fail', message: t(req, key) });
    }
};

module.exports = { linkedinLogin };
