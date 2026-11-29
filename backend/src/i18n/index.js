/* src/i18n/index.js */
const i18next = require('i18next');
const middleware = require('i18next-http-middleware');
const { getDefaultLocale, SUPPORTED_LOCALES, normalizeLocale } = require('../utils/locale.util');

const esCommon = require('./locales/es/common.json');
const enCommon = require('./locales/en/common.json');
const esAuth = require('./locales/es/auth.json');
const enAuth = require('./locales/en/auth.json');
const esUsers = require('./locales/es/users.json');
const enUsers = require('./locales/en/users.json');
const esEmail = require('./locales/es/email.json');
const enEmail = require('./locales/en/email.json');
const esMisc = require('./locales/es/misc.json');
const enMisc = require('./locales/en/misc.json');

let initialized = false;

const initI18n = async () => {
    if (initialized) return i18next;

    await i18next.use(middleware.LanguageDetector).init({
        lng: getDefaultLocale(),
        fallbackLng: 'es',
        supportedLngs: SUPPORTED_LOCALES,
        preload: SUPPORTED_LOCALES,
        ns: ['common', 'auth', 'users', 'email', 'misc'],
        defaultNS: 'common',
        resources: {
            es: {
                common: esCommon,
                auth: esAuth,
                users: esUsers,
                email: esEmail,
                misc: esMisc,
            },
            en: {
                common: enCommon,
                auth: enAuth,
                users: enUsers,
                email: enEmail,
                misc: enMisc,
            },
        },
        detection: {
            order: ['header'],
            lookupHeader: 'accept-language',
            caches: false,
        },
        interpolation: { escapeValue: false },
    });

    initialized = true;
    return i18next;
};

/**
 * Traduce una clave con el locale de la petición o uno explícito.
 * @param {import('express').Request|null} req
 * @param {string} key - p.ej. 'auth:loginSuccess'
 * @param {object} [options]
 */
const t = (req, key, options = {}) => {
    const locale = normalizeLocale(options.lng || req?.language || req?.headers?.['accept-language']);
    return i18next.t(key, { ...options, lng: locale });
};

const i18nMiddleware = () => middleware.handle(i18next);

module.exports = {
    initI18n,
    i18nMiddleware,
    t,
    i18next,
};
