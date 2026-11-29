const systemLogService = require('../services/systemLog.service');
const { t } = require('../i18n');

const ingestFrontendLog = async (req, res) => {
    try {
        const { level = 'ERROR', message, stackTrace, path, context } = req.body;

        if (!message) {
            return res.status(400).json({
                status: 'fail',
                message: t(req, 'misc:logMessageRequired'),
            });
        }

        await systemLogService.log({
            source: 'FRONTEND',
            level,
            message,
            stackTrace,
            path,
            statusCode: null,
            userId: req.user?.id || null, // Opcional si la ruta pasa por auth
            context: {
                ...context,
                userAgent: req.headers['user-agent'],
                ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
            },
        });

        return res.status(201).json({ status: 'success', message: t(req, 'misc:logRegistered') });
    } catch (error) {
        console.error('Error al ingerir log de frontend:', error);
        return res.status(500).json({
            status: 'error',
            message: t(req, 'misc:logIngestError'),
        });
    }
};

module.exports = { ingestFrontendLog };