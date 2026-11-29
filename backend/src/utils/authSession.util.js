/* src/utils/authSession.util.js */
const jwt = require('jsonwebtoken');

/**
 * Emite el JWT de acceso de la aplicación.
 * Todos los métodos de login (tradicional y social) deben usar esta función.
 */
const generateAccessToken = (user, roles = [], permissions = []) => {
    return jwt.sign(
        { id: user.id, email: user.email, roles, permissions },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );
};

/**
 * Feature flags de producto expuestos al cliente tras autenticarse.
 */
const getFeatureFlags = () => ({
    aiDiagnostic: !!process.env.AI_API_KEY && process.env.AI_API_KEY.trim() !== '',
});

/**
 * Contrato único de sesión autenticada hacia el frontend.
 * Los proveedores sociales solo aportan identidad; este envelope es idéntico
 * al del login tradicional (más isNewUser cuando aplica).
 *
 * @param {{ user: object, token: string, isNewUser?: boolean }} params
 */
const buildAuthSessionData = ({ user, token, isNewUser }) => {
    const data = {
        user,
        token,
        features: getFeatureFlags(),
    };

    if (typeof isNewUser === 'boolean') {
        data.isNewUser = isNewUser;
    }

    return data;
};

/**
 * Respuesta HTTP homogénea de autenticación exitosa.
 */
const sendAuthSuccess = (res, { message, statusCode = 200, user, token, isNewUser }) => {
    return res.status(statusCode).json({
        status: 'success',
        message,
        data: buildAuthSessionData({ user, token, isNewUser }),
    });
};

module.exports = {
    generateAccessToken,
    getFeatureFlags,
    buildAuthSessionData,
    sendAuthSuccess,
};
