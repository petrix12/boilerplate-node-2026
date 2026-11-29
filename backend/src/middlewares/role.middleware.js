const { t } = require('../i18n');

const requireRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.roles) {
            return res.status(403).json({
                status: 'fail',
                message: t(req, 'misc:rolesContextMissing'),
            });
        }

        const hasRole = req.user.roles.some((role) => allowedRoles.includes(role));

        if (!hasRole) {
            return res.status(403).json({
                status: 'fail',
                message: t(req, 'common:forbidden'),
            });
        }

        next();
    };
};

module.exports = { requireRoles };