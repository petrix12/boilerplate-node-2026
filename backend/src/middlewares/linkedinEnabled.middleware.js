/* src/middlewares/linkedinEnabled.middleware.js */
const { t } = require('../i18n');
const checkLinkedinAuthEnabled = (req, res, next) => {
    const clientId = process.env.SOCIAL_LINKEDIN_CLIENT_ID;
    const clientSecret = process.env.SOCIAL_LINKEDIN_CLIENT_SECRET;

    if (!clientId || clientId.trim() === '' || !clientSecret || clientSecret.trim() === '') {
        return res.status(404).json({
            status: 'fail',
            message: t(req, 'misc:socialDisabled'),
        });
    }
    next();
};

module.exports = { checkLinkedinAuthEnabled };