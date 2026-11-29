const { t } = require('../i18n');
const checkGoogleAuthEnabled = (req, res, next) => {
    const clientId = process.env.SOCIAL_GOOGLE_CLIENT_ID;
    const clientSecret = process.env.SOCIAL_GOOGLE_CLIENT_SECRET;

    if (!clientId || clientId.trim() === '' || !clientSecret || clientSecret.trim() === '') {
        return res.status(404).json({
            status: 'fail',
            message: t(req, 'misc:socialDisabled'),
        });
    }
    next();
};

module.exports = { checkGoogleAuthEnabled };