/* src/i18n/locale.js */

/**
 * Catálogo de idiomas soportados.
 * Para añadir uno nuevo: 1) entrada aquí, 2) catálogos FE, 3) whitelist BE + catálogos i18next.
 * Las etiquetas nativas no se traducen (patrón habitual: "Français", "Deutsch").
 */
export const LOCALE_META = {
    es: { nativeLabel: 'Español', shortLabel: 'ES' },
    en: { nativeLabel: 'English', shortLabel: 'EN' },
};

export const SUPPORTED_LOCALES = Object.keys(LOCALE_META);
export const STORAGE_KEY = 'app.locale';

export const getEnvDefaultLocale = () => {
    const fromEnv = (import.meta.env.VITE_APP_DEFAULT_LOCALE || 'es').toLowerCase().trim();
    return SUPPORTED_LOCALES.includes(fromEnv) ? fromEnv : 'es';
};

export const normalizeLocale = (value, fallback = getEnvDefaultLocale()) => {
    if (!value || typeof value !== 'string') return fallback;
    const primary = value.toLowerCase().trim().split('-')[0];
    return SUPPORTED_LOCALES.includes(primary) ? primary : fallback;
};

export const getLocaleLabel = (code, { compact = false } = {}) => {
    const meta = LOCALE_META[code];
    if (!meta) return String(code || '').toUpperCase();
    return compact ? meta.shortLabel : meta.nativeLabel;
};
