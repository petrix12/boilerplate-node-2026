/* src/services/instagramAuth.service.js */
const { findOrCreateSocialUser, buildSocialSession } = require('../utils/socialAuth.util');

const instagramAuthService = {
    async authenticateWithInstagram(accessToken, locale = 'es') {
        const response = await fetch(
            `https://graph.facebook.com/me?fields=id,name,email&access_token=${accessToken}`
        );

        if (!response.ok) {
            throw new Error('auth:instagramInvalidToken');
        }

        const instagramData = await response.json();
        const { id, name: accountName, email: socialEmail } = instagramData;

        if (!id) {
            throw new Error('auth:instagramInvalidToken');
        }

        const email = socialEmail || `${id}@instagram.oauth.local`;
        const name = accountName ? `Usuario (${accountName})` : 'Usuario de Instagram';

        const { user, isNewUser } = await findOrCreateSocialUser({
            email,
            name,
            avatarUrl: null,
            locale,
        });

        return buildSocialSession(user, { isNewUser, locale });
    },
};

module.exports = instagramAuthService;
