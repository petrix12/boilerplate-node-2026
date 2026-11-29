/* src/services/googleAuth.service.js */
const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const { generateAccessToken } = require('../utils/authSession.util');

const googleAuthService = {
    async authenticateWithGoogle(idToken, locale = 'es') {
        // Validar el token directamente con Google
        const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`);
        if (!response.ok) {
            throw new Error('auth:googleInvalidToken');
        }

        const googleData = await response.json();
        const { email, name, picture, aud } = googleData;

        // Validar que el token corresponda a nuestro Client ID
        if (aud !== process.env.SOCIAL_GOOGLE_CLIENT_ID) {
            throw new Error('auth:googleWrongAudience');
        }

        if (!email) {
            throw new Error('auth:googleNoEmail');
        }

        // Buscar si el usuario ya existe en la base de datos
        let user = await prisma.user.findUnique({
            where: { email },
            include: {
                roles: {
                    include: {
                        role: {
                            include: {
                                permissions: { include: { permission: true } }
                            }
                        }
                    }
                }
            }
        });

        let isNewUser = false;

        // Si no existe, lo registramos automáticamente con el rol por defecto 'USER'
        if (!user) {
            isNewUser = true;
            const userRole = await prisma.role.findUnique({ where: { name: 'USER' } });
            const randomPassword = await bcrypt.hash(Math.random().toString(36), 10);

            user = await prisma.user.create({
                data: {
                    email,
                    name: name || 'Usuario de Google',
                    password: randomPassword,
                    avatarUrl: picture || null,
                    locale,
                    roles: userRole ? { create: { roleId: userRole.id } } : undefined
                },
                include: {
                    roles: {
                        include: {
                            role: {
                                include: {
                                    permissions: { include: { permission: true } }
                                }
                            }
                        }
                    }
                }
            });
        }

        if (!user.isActive) {
            throw new Error('auth:accountDisabled');
        }

        // Extraer roles y permisos para el JWT
        const userRoles = user.roles.map(ur => ur.role.name);
        const permissionsSet = new Set();
        user.roles.forEach(ur => {
            ur.role.permissions.forEach(rp => {
                permissionsSet.add(rp.permission.action);
            });
        });
        const userPermissions = Array.from(permissionsSet);

        const token = generateAccessToken(user, userRoles, userPermissions);

        return {
            isNewUser,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                avatarUrl: user.avatarUrl,
                locale: user.locale || locale,
                roles: userRoles,
                permissions: userPermissions
            },
            token
        };
    }
};

module.exports = googleAuthService;