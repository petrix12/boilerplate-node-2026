/* src/controllers/auth.controller.js */
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../config/prisma');
const { getClientIp } = require('../utils/request.utils');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../services/email.service');
const {
    generateAccessToken,
    getFeatureFlags,
    sendAuthSuccess,
} = require('../utils/authSession.util');
const { t } = require('../i18n');
const { normalizeLocale } = require('../utils/locale.util');

const toPublicUser = (user, roles = [], permissions = []) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    locale: user.locale || 'es',
    roles,
    permissions,
    ...(user.createdAt ? { createdAt: user.createdAt } : {}),
    ...(typeof user.isVerified === 'boolean' ? { isVerified: user.isVerified } : {}),
});

const register = async (req, res) => {
    try {
        const { email, password, firstName, lastName } = req.body;
        const fullName = `${firstName} ${lastName}`;
        const locale = normalizeLocale(req.language || req.headers['accept-language']);

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ status: 'fail', message: t(req, 'auth:emailAlreadyRegistered') });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const isVerificationEnabled = process.env.MAIL_ENABLE_VERIFICATION === 'true';

        let verificationToken = null;
        let tokenExpiresAt = null;
        let isVerified = true;

        if (isVerificationEnabled) {
            isVerified = false;
            verificationToken = crypto.randomBytes(32).toString('hex');
            tokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        }

        const newUser = await prisma.user.create({
            data: {
                email,
                password: passwordHash,
                name: fullName,
                locale,
                isVerified,
                verificationToken,
                tokenExpiresAt,
            },
            select: {
                id: true,
                email: true,
                name: true,
                avatarUrl: true,
                locale: true,
                createdAt: true,
                isVerified: true,
            },
        });

        if (isVerificationEnabled) {
            await sendVerificationEmail(email, verificationToken, fullName, locale);
            return res.status(201).json({
                status: 'success',
                message: t(req, 'auth:registerSuccessVerify'),
                requiresVerification: true,
                data: { user: toPublicUser(newUser, [], []) },
            });
        }

        const token = generateAccessToken(newUser, [], []);

        return sendAuthSuccess(res, {
            statusCode: 201,
            message: t(req, 'auth:registerSuccess'),
            user: toPublicUser(newUser, [], []),
            token,
        });
    } catch (error) {
        console.error('Error en registro:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

const verifyEmail = async (req, res) => {
    try {
        const { token } = req.query;

        if (!token) {
            return res.status(400).json({ status: 'fail', message: t(req, 'auth:verifyTokenInvalid') });
        }

        const user = await prisma.user.findFirst({
            where: {
                verificationToken: token,
                tokenExpiresAt: { gte: new Date() },
            },
        });

        if (!user) {
            return res.status(400).json({ status: 'fail', message: t(req, 'auth:verifyTokenInvalid') });
        }

        await prisma.user.update({
            where: { id: user.id },
            data: {
                isVerified: true,
                verificationToken: null,
                tokenExpiresAt: null,
            },
        });

        return res.status(200).json({
            status: 'success',
            message: t(req, 'auth:verifyEmailSuccess'),
        });
    } catch (error) {
        console.error('Error en verifyEmail:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await prisma.user.findUnique({
            where: { email },
            include: {
                roles: {
                    include: {
                        role: {
                            include: {
                                permissions: {
                                    include: { permission: true },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!user || !user.isActive) {
            if (!user) {
                await prisma.auditLog.create({
                    data: {
                        action: 'LOGIN_FAILED',
                        entity: 'Auth',
                        ipAddress: getClientIp(req),
                        details: JSON.stringify({ email, reason: 'Usuario no encontrado' }),
                    },
                });
            }
            return res.status(401).json({
                status: 'fail',
                message: t(req, 'auth:invalidCredentialsOrInactive'),
            });
        }

        const isVerificationEnabled = process.env.MAIL_ENABLE_VERIFICATION === 'true';
        if (isVerificationEnabled && !user.isVerified) {
            return res.status(403).json({
                status: 'fail',
                message: t(req, 'auth:accountNotVerified'),
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            await prisma.auditLog.create({
                data: {
                    action: 'LOGIN_FAILED',
                    entity: 'Auth',
                    ipAddress: getClientIp(req),
                    details: JSON.stringify({ email, reason: 'Contraseña incorrecta' }),
                },
            });
            return res.status(401).json({ status: 'fail', message: t(req, 'auth:invalidCredentials') });
        }

        const userRoles = user.roles.map((ur) => ur.role.name);
        const permissionsSet = new Set();
        user.roles.forEach((ur) => {
            if (ur.role && ur.role.permissions) {
                ur.role.permissions.forEach((rp) => {
                    if (rp.permission && rp.permission.action) {
                        permissionsSet.add(rp.permission.action);
                    }
                });
            }
        });
        const userPermissions = Array.from(permissionsSet);

        const token = generateAccessToken(user, userRoles, userPermissions);

        await prisma.auditLog.create({
            data: {
                action: 'LOGIN_SUCCESS',
                entity: 'Auth',
                entityId: String(user.id),
                ipAddress: getClientIp(req),
                user: { connect: { id: user.id } },
                details: JSON.stringify({ ip: req.ip, userAgent: req.headers['user-agent'] }),
            },
        });

        return sendAuthSuccess(res, {
            message: t(req, 'auth:loginSuccess'),
            user: toPublicUser(user, userRoles, userPermissions),
            token,
        });
    } catch (error) {
        console.error('Error en login:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

const getMe = async (req, res) => {
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: {
                roles: {
                    include: {
                        role: {
                            include: {
                                permissions: {
                                    include: { permission: true },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!user) {
            return res.status(404).json({ status: 'fail', message: t(req, 'common:userNotFound') });
        }

        const userRoles = user.roles.map((ur) => ur.role.name);
        const permissionsSet = new Set();
        user.roles.forEach((ur) => {
            if (ur.role && ur.role.permissions) {
                ur.role.permissions.forEach((rp) => {
                    if (rp.permission && rp.permission.action) {
                        permissionsSet.add(rp.permission.action);
                    }
                });
            }
        });
        const userPermissions = Array.from(permissionsSet);

        return res.status(200).json({
            status: 'success',
            data: {
                user: toPublicUser(user, userRoles, userPermissions),
                features: getFeatureFlags(),
            },
        });
    } catch (error) {
        console.error('Error en getMe:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

const logout = async (req, res) => {
    try {
        if (req.user?.id) {
            await prisma.auditLog.create({
                data: {
                    action: 'LOGOUT',
                    entity: 'Auth',
                    entityId: String(req.user.id),
                    ipAddress: getClientIp(req),
                    user: { connect: { id: req.user.id } },
                    details: JSON.stringify({ ip: req.ip }),
                },
            });
        }
        return res.status(200).json({ status: 'success', message: t(req, 'auth:logoutSuccess') });
    } catch (error) {
        console.error('Error en logout:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user || !user.isActive) {
            return res.status(200).json({
                status: 'success',
                message: t(req, 'auth:forgotPasswordSent'),
            });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        const tokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                verificationToken: resetToken,
                tokenExpiresAt,
            },
        });

        await sendPasswordResetEmail(user.email, resetToken, user.name, user.locale);

        return res.status(200).json({
            status: 'success',
            message: t(req, 'auth:forgotPasswordSent'),
        });
    } catch (error) {
        console.error('Error en forgotPassword:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;

        if (!token || !newPassword) {
            return res.status(400).json({ status: 'fail', message: t(req, 'auth:resetTokenInvalid') });
        }

        const user = await prisma.user.findFirst({
            where: {
                verificationToken: token,
                tokenExpiresAt: { gte: new Date() },
            },
        });

        if (!user) {
            return res.status(400).json({ status: 'fail', message: t(req, 'auth:resetTokenInvalid') });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(newPassword, salt);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: passwordHash,
                verificationToken: null,
                tokenExpiresAt: null,
                isVerified: true,
            },
        });

        return res.status(200).json({
            status: 'success',
            message: t(req, 'auth:resetPasswordSuccess'),
        });
    } catch (error) {
        console.error('Error en resetPassword:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

module.exports = { register, verifyEmail, login, getMe, logout, forgotPassword, resetPassword };
