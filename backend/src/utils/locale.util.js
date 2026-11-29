/* src/utils/locale.util.js */

/**
 * Whitelist de locales. Al añadir idiomas: actualizar aquí + catálogos i18next + FE LOCALE_META.
 */
const SUPPORTED_LOCALES = ['es', 'en'];

const getDefaultLocale = () => {
    const fromEnv = (process.env.APP_DEFAULT_LOCALE || 'es').toLowerCase().trim();
    return SUPPORTED_LOCALES.includes(fromEnv) ? fromEnv : 'es';
};

/**
 * Normaliza un locale a la whitelist. Acepta "en-US" → "en".
 */
const normalizeLocale = (value, fallback = getDefaultLocale()) => {
    if (!value || typeof value !== 'string') return fallback;
    const primary = value.toLowerCase().trim().split('-')[0];
    return SUPPORTED_LOCALES.includes(primary) ? primary : fallback;
};

const isSupportedLocale = (value) => SUPPORTED_LOCALES.includes(normalizeLocale(value, ''));

module.exports = {
    SUPPORTED_LOCALES,
    getDefaultLocale,
    normalizeLocale,
    isSupportedLocale,
};
