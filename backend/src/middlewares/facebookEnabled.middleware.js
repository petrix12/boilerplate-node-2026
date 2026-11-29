/* src/middlewares/facebookEnabled.middleware.js */
const { t } = require('../i18n');
const checkFacebookAuthEnabled = (req, res, next) => {
    const appId = process.env.SOCIAL_META_CLIENT_ID;
    const appSecret = process.env.SOCIAL_META_CLIENT_SECRET;

    if (!appId || appId.trim() === '' || !appSecret || appSecret.trim() === '') {
        return res.status(404).json({
            status: 'fail',
            message: t(req, 'misc:socialDisabled'),
        });
    }
    next();
};

module.exports = { checkFacebookAuthEnabled };