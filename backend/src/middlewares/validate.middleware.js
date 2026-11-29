const { validationResult } = require('express-validator');
const { t } = require('../i18n');

/** Mensajes estáticos de express-validator en rutas → claves i18n */
const STATIC_VALIDATION_MSG_KEYS = {
    'Correo electrónico inválido': 'auth:emailInvalid',
    'Mínimo 6 caracteres': 'auth:passwordMin',
    'Mínimo 8 caracteres': 'auth:passwordMin',
    'El nombre es obligatorio': 'auth:nameRequired',
    'El apellido es obligatorio': 'auth:lastNameRequired',
    'La contraseña es obligatoria': 'auth:passwordRequired',
    'El token es obligatorio': 'auth:tokenRequired',
    'La contraseña debe tener mínimo 6 caracteres': 'auth:passwordMin',
    'La contraseña debe tener mínimo 8 caracteres': 'auth:passwordMin',
    'La contraseña debe tener al menos 6 caracteres': 'auth:passwordMin',
    'La contraseña debe tener al menos 8 caracteres': 'auth:passwordMin',
};

/**
 * Resuelve la clave i18n según campo y tipo de validación cuando no hay mapeo estático.
 */
const resolveValidationKey = (err) => {
    const field = err.path;
    const msg = err.msg;

    if (STATIC_VALIDATION_MSG_KEYS[msg]) {
        return STATIC_VALIDATION_MSG_KEYS[msg];
    }

    if (field === 'email') return 'auth:emailInvalid';
    if (field === 'password' || field === 'newPassword') {
        if (err.type === 'field' && msg) {
            return STATIC_VALIDATION_MSG_KEYS[msg] || 'auth:passwordRequired';
        }
        return 'auth:passwordRequired';
    }
    if (field === 'token') return 'auth:tokenRequired';
    if (field === 'name' || field === 'firstName') return 'auth:nameRequired';
    if (field === 'lastName') return 'auth:lastNameRequired';

    return null;
};

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            status: 'fail',
            message: t(req, 'common:validationFailed'),
            errors: errors.array().map((err) => {
                const key = resolveValidationKey(err);
                return {
                    field: err.path,
                    message: key ? t(req, key) : err.msg,
                };
            }),
        });
    }
    next();
};

module.exports = validate;