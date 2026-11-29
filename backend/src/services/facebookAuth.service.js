/* src/services/facebookAuth.service.js */
const { findOrCreateSocialUser, buildSocialSession } = require('../utils/socialAuth.util');

const facebookAuthService = {
    async authenticateWithFacebook(accessToken, locale = 'es') {
        const response = await fetch(
            `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`
        );

        if (!response.ok) {
            throw new Error('auth:facebookInvalidToken');
        }

        const facebookData = await response.json();
        const { email, name, picture } = facebookData;

        if (!email) {
            throw new Error('auth:facebookNoEmail');
        }

        const { user, isNewUser } = await findOrCreateSocialUser({
            email,
            name: name || 'Usuario de Facebook',
            avatarUrl: picture?.data?.url || null,
            locale,
        });

        return buildSocialSession(user, { isNewUser, locale });
    },
};

module.exports = facebookAuthService;
