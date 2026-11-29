/* src/services/linkedinAuth.service.js */
const { findOrCreateSocialUser, buildSocialSession } = require('../utils/socialAuth.util');

const linkedinAuthService = {
    async authenticateWithLinkedin(code, locale = 'es') {
        const frontendUrl = process.env.FRONTEND_URL;

        const tokenParams = new URLSearchParams({
            grant_type: 'authorization_code',
            code,
            client_id: process.env.SOCIAL_LINKEDIN_CLIENT_ID,
            client_secret: process.env.SOCIAL_LINKEDIN_CLIENT_SECRET,
            redirect_uri: `${frontendUrl}/auth/linkedin/callback`,
        });

        const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: tokenParams.toString(),
        });

        if (!tokenResponse.ok) {
            throw new Error('auth:linkedinTokenExchangeFailed');
        }

        const tokenData = await tokenResponse.json();
        const accessToken = tokenData.access_token;

        if (!accessToken) {
            throw new Error('auth:linkedinTokenExchangeFailed');
        }

        const response = await fetch('https://api.linkedin.com/v2/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` },
        });

        if (!response.ok) {
            throw new Error('auth:linkedinInvalidToken');
        }

        const linkedinData = await response.json();
        const { email, name, picture } = linkedinData;

        if (!email) {
            throw new Error('auth:linkedinNoEmail');
        }

        const { user, isNewUser } = await findOrCreateSocialUser({
            email,
            name: name || 'Usuario de LinkedIn',
            avatarUrl: picture || null,
            locale,
        });

        return buildSocialSession(user, { isNewUser, locale });
    },
};

module.exports = linkedinAuthService;
