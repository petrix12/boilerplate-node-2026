/* src/services/googleAuth.service.js */
const { findOrCreateSocialUser, buildSocialSession } = require('../utils/socialAuth.util');

const googleAuthService = {
    async authenticateWithGoogle(idToken, locale = 'es') {
        const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
        if (!response.ok) {
            throw new Error('auth:googleInvalidToken');
        }

        const googleData = await response.json();
        const { email, name, picture, aud } = googleData;

        if (aud !== process.env.SOCIAL_GOOGLE_CLIENT_ID) {
            throw new Error('auth:googleWrongAudience');
        }
        if (!email) {
            throw new Error('auth:googleNoEmail');
        }

        const { user, isNewUser } = await findOrCreateSocialUser({
            email,
            name: name || 'Usuario de Google',
            avatarUrl: picture || null,
            locale,
        });

        return buildSocialSession(user, { isNewUser, locale });
    },
};

module.exports = googleAuthService;
