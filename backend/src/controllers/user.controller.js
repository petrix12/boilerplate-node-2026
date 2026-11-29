const bcrypt = require('bcryptjs');
const path = require('path');
const { PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { s3Client, ensureBucketExists } = require('../config/s3');
const prisma = require('../config/prisma');
const { t } = require('../i18n');
const { normalizeLocale, SUPPORTED_LOCALES } = require('../utils/locale.util');

// Helper interno para S3
const deleteExistingS3File = async (publicUrl) => {
    if (!publicUrl) return;
    try {
        const bucketName = process.env.S3_BUCKET_NAME || 'app-uploads';
        const s3PublicBaseUrl = `${process.env.S3_PUBLIC_URL}/`;
        if (publicUrl.startsWith(s3PublicBaseUrl)) {
            const key = publicUrl.replace(s3PublicBaseUrl, '');
            await s3Client.send(new DeleteObjectCommand({ Bucket: bucketName, Key: key }));
        }
    } catch (err) {
        console.warn('⚠️ No se pudo eliminar la imagen anterior en S3:', err.message);
    }
};

// Helper genérico para procesar la subida de un avatar por userId
const processAvatarUpload = async (userId, file) => {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return { errorKey: 'common:userNotFound', statusCode: 404 };

    const bucketName = process.env.S3_BUCKET_NAME || 'app-uploads';
    await ensureBucketExists(bucketName);

    if (user.avatarUrl) await deleteExistingS3File(user.avatarUrl);

    const fileExt = path.extname(file.originalname);
    const fileName = `avatars/user_${userId}_${Date.now()}${fileExt}`;

    await s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: fileName,
        Body: file.buffer,
        ContentType: file.mimetype,
    }));

    const publicUrl = `${process.env.S3_PUBLIC_URL}/${fileName}`;

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: publicUrl },
        select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true },
    });

    return { user: updatedUser };
};

// Helper genérico para eliminar un avatar por userId
const processAvatarDelete = async (userId) => {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return { errorKey: 'common:userNotFound', statusCode: 404 };

    if (user.avatarUrl) await deleteExistingS3File(user.avatarUrl);

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { avatarUrl: null },
        select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true },
    });

    return { user: updatedUser };
};

// Listar usuarios (búsqueda + paginación + ordenamiento)
const getUsers = async (req, res) => {
    try {
        const { search = '', page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = search
            ? {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                ],
            }
            : {};

        const allowedSortFields = ['name', 'email', 'createdAt'];
        const validSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
        const validSortOrder = ['asc', 'desc'].includes(sortOrder.toLowerCase()) ? sortOrder.toLowerCase() : 'desc';

        const [total, users] = await prisma.$transaction([
            prisma.user.count({ where }),
            prisma.user.findMany({
                where,
                skip,
                take: parseInt(limit),
                orderBy: [{ [validSortBy]: validSortOrder }, { id: 'asc' }],
                select: {
                    id: true,
                    name: true,
                    email: true,
                    avatarUrl: true,
                    isActive: true,
                    createdAt: true,
                    roles: { select: { role: { select: { name: true } } } },
                },
            }),
        ]);

        const formattedUsers = users.map((u) => ({
            ...u,
            roles: u.roles.map((r) => r.role.name),
        }));

        return res.status(200).json({
            status: 'success',
            data: {
                users: formattedUsers,
                pagination: {
                    total,
                    page: parseInt(page),
                    totalPages: Math.ceil(total / parseInt(limit)),
                },
            },
        });
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

// Crear usuario
const createUser = async (req, res) => {
    try {
        const { name, email, password, role = 'USER' } = req.body;

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ status: 'fail', message: t(req, 'users:emailExists') });
        }

        const roleObj = await prisma.role.findUnique({ where: { name: role } });
        if (!roleObj) {
            return res.status(400).json({ status: 'fail', message: t(req, 'users:roleNotFound', { role }) });
        }

        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password: passwordHash,
                roles: { create: { roleId: roleObj.id } },
            },
            select: { id: true, email: true, name: true, createdAt: true },
        });

        return res.status(201).json({ status: 'success', data: { user: newUser } });
    } catch (error) {
        console.error('Error al crear usuario:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

// Actualizar usuario por ID
const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, password, avatarUrl } = req.body;

        const existingUser = await prisma.user.findUnique({ where: { id } });
        if (!existingUser) {
            return res.status(404).json({ status: 'fail', message: t(req, 'users:notFound') });
        }

        if (email && email !== existingUser.email) {
            const emailTaken = await prisma.user.findUnique({ where: { email } });
            if (emailTaken) {
                return res.status(400).json({ status: 'fail', message: t(req, 'users:emailInUse') });
            }
        }

        const updateData = {
            name: name || existingUser.name,
            email: email || existingUser.email,
        };

        if (password && password.trim() !== '') {
            const salt = await bcrypt.genSalt(10);
            updateData.password = await bcrypt.hash(password, salt);
        }

        // Si se recibe explícitamente avatarUrl: null, eliminamos el archivo en S3 y en la BD
        if (avatarUrl === null) {
            if (existingUser.avatarUrl) {
                await deleteExistingS3File(existingUser.avatarUrl);
            }
            updateData.avatarUrl = null;
        }

        const updatedUser = await prisma.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                avatarUrl: true,
                isActive: true,
                createdAt: true,
                roles: { select: { role: { select: { name: true } } } },
            },
        });

        return res.status(200).json({
            status: 'success',
            message: t(req, 'users:updated'),
            data: { user: { ...updatedUser, roles: updatedUser.roles.map((r) => r.role.name) } },
        });
    } catch (error) {
        console.error('Error al actualizar usuario:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

// Asignar roles a un usuario
const updateUserRoles = async (req, res) => {
    try {
        const { id } = req.params;
        const { roles } = req.body;

        await prisma.userRole.deleteMany({ where: { userId: id } });

        if (roles && roles.length > 0) {
            const dbRoles = await prisma.role.findMany({ where: { name: { in: roles } } });
            const userRolesData = dbRoles.map((role) => ({ userId: id, roleId: role.id }));
            await prisma.userRole.createMany({ data: userRolesData });
        }

        return res.status(200).json({ status: 'success', message: t(req, 'users:rolesUpdated') });
    } catch (error) {
        console.error('Error al actualizar roles de usuario:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

// Eliminar usuario
const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        if (req.user.id === id) {
            return res.status(400).json({ status: 'fail', message: t(req, 'users:cannotDeleteSelf') });
        }

        await prisma.userRole.deleteMany({ where: { userId: id } });
        await prisma.user.delete({ where: { id } });

        return res.status(200).json({ status: 'success', message: t(req, 'users:deleted') });
    } catch (error) {
        console.error('Error al eliminar usuario:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'users:deleteError') });
    }
};

// Actualizar perfil del usuario autenticado (/me)
const updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { name, currentPassword, newPassword, locale } = req.body;

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) return res.status(404).json({ status: 'fail', message: t(req, 'common:userNotFound') });

        const updateData = {};
        if (name && name.trim() !== '') updateData.name = name.trim();

        if (locale !== undefined) {
            const nextLocale = normalizeLocale(locale, '');
            if (!SUPPORTED_LOCALES.includes(nextLocale)) {
                return res.status(400).json({ status: 'fail', message: t(req, 'users:localeInvalid') });
            }
            updateData.locale = nextLocale;
        }

        if (newPassword) {
            if (!currentPassword) {
                return res.status(400).json({ status: 'fail', message: t(req, 'users:currentPasswordRequired') });
            }
            const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
            if (!isPasswordValid) {
                return res.status(400).json({ status: 'fail', message: t(req, 'users:currentPasswordInvalid') });
            }
            updateData.password = await bcrypt.hash(newPassword, 10);
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData,
            select: { id: true, name: true, email: true, avatarUrl: true, locale: true, createdAt: true },
        });

        return res.status(200).json({
            status: 'success',
            message: t(req, 'users:profileUpdated'),
            data: { user: updatedUser },
        });
    } catch (error) {
        console.error('Error en updateProfile:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'common:internalError') });
    }
};

// Subir Avatar
const uploadAvatar = async (req, res) => {
    try {
        const userId = req.user.id;
        if (!req.file) return res.status(400).json({ status: 'fail', message: t(req, 'users:avatarMissing') });

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) return res.status(404).json({ status: 'fail', message: t(req, 'common:userNotFound') });

        const bucketName = process.env.S3_BUCKET_NAME || 'app-uploads';
        await ensureBucketExists(bucketName);

        if (user.avatarUrl) await deleteExistingS3File(user.avatarUrl);

        const fileExt = path.extname(req.file.originalname);
        const fileName = `avatars/user_${userId}_${Date.now()}${fileExt}`;

        await s3Client.send(new PutObjectCommand({
            Bucket: bucketName,
            Key: fileName,
            Body: req.file.buffer,
            ContentType: req.file.mimetype,
        }));

        const publicUrl = `${process.env.S3_PUBLIC_URL}/${fileName}`;

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { avatarUrl: publicUrl },
            select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true },
        });

        return res.status(200).json({ status: 'success', message: t(req, 'users:avatarUploaded'), data: { user: updatedUser } });
    } catch (error) {
        console.error('Error en uploadAvatar:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'users:avatarProcessError') });
    }
};

// Eliminar Avatar
const deleteAvatar = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) return res.status(404).json({ status: 'fail', message: t(req, 'common:userNotFound') });

        if (user.avatarUrl) await deleteExistingS3File(user.avatarUrl);

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { avatarUrl: null },
            select: { id: true, name: true, email: true, avatarUrl: true, createdAt: true },
        });

        return res.status(200).json({ status: 'success', message: t(req, 'users:avatarDeleted'), data: { user: updatedUser } });
    } catch (error) {
        console.error('Error en deleteAvatar:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'users:avatarDeleteError') });
    }
};

// Subir Avatar de un Usuario por ID (Admin)
const uploadUserAvatarById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!req.file) return res.status(400).json({ status: 'fail', message: t(req, 'users:avatarMissing') });

        const result = await processAvatarUpload(id, req.file);
        if (result.errorKey) {
            return res.status(result.statusCode).json({ status: 'fail', message: t(req, result.errorKey) });
        }

        return res.status(200).json({ status: 'success', message: t(req, 'users:adminAvatarUploaded'), data: { user: result.user } });
    } catch (error) {
        console.error('Error en uploadUserAvatarById:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'users:avatarProcessError') });
    }
};

// Eliminar Avatar de un Usuario por ID (Admin)
const deleteUserAvatarById = async (req, res) => {
    try {
        const { id } = req.params;
        const result = await processAvatarDelete(id);
        if (result.errorKey) {
            return res.status(result.statusCode).json({ status: 'fail', message: t(req, result.errorKey) });
        }

        return res.status(200).json({ status: 'success', message: t(req, 'users:adminAvatarDeleted'), data: { user: result.user } });
    } catch (error) {
        console.error('Error en deleteUserAvatarById:', error);
        return res.status(500).json({ status: 'error', message: t(req, 'users:avatarDeleteError') });
    }
};

module.exports = {
    getUsers,
    createUser,
    updateUser,
    updateUserRoles,
    deleteUser,
    updateProfile,
    uploadAvatar,
    deleteAvatar,
    uploadUserAvatarById,
    deleteUserAvatarById
}; 