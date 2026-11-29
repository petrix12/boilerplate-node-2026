/* src/utils/socialAuth.util.js */
const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const { generateAccessToken } = require('./authSession.util');

/** Include Prisma estándar: roles → permisos. */
const userRolesInclude = {
    roles: {
        include: {
            role: {
                include: {
                    permissions: { include: { permission: true } },
                },
            },
        },
    },
};

const findUserByEmailWithRoles = (email) =>
    prisma.user.findUnique({
        where: { email },
        include: userRolesInclude,
    });

/**
 * Crea usuario social con rol USER si no existe.
 * @returns {{ user: object, isNewUser: boolean }}
 */
const findOrCreateSocialUser = async ({
    email,
    name,
    avatarUrl = null,
    locale = 'es',
}) => {
    let user = await findUserByEmailWithRoles(email);
    let isNewUser = false;

    if (!user) {
        isNewUser = true;
        const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
        const randomPassword = await bcrypt.hash(Math.random().toString(36), 10);

        user = await prisma.user.create({
            data: {
                email,
                name: name || email,
                password: randomPassword,
                avatarUrl,
                locale,
                roles: userRole ? { create: { roleId: userRole.id } } : undefined,
            },
            include: userRolesInclude,
        });
    }

    return { user, isNewUser };
};

const extractRolesAndPermissions = (user) => {
    const roles = (user.roles || []).map((ur) => ur.role.name);
    const permissionsSet = new Set();
    (user.roles || []).forEach((ur) => {
        (ur.role.permissions || []).forEach((rp) => {
            if (rp.permission?.action) permissionsSet.add(rp.permission.action);
        });
    });
    return { roles, permissions: Array.from(permissionsSet) };
};

/**
 * Emite JWT y payload de usuario público para login social.
 */
const buildSocialSession = (user, { isNewUser, locale }) => {
    if (!user.isActive) {
        const err = new Error('auth:accountDisabled');
        throw err;
    }

    const { roles, permissions } = extractRolesAndPermissions(user);
    const token = generateAccessToken(user, roles, permissions);

    return {
        isNewUser,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            avatarUrl: user.avatarUrl,
            locale: user.locale || locale || 'es',
            roles,
            permissions,
        },
        token,
    };
};

module.exports = {
    userRolesInclude,
    findUserByEmailWithRoles,
    findOrCreateSocialUser,
    extractRolesAndPermissions,
    buildSocialSession,
};
