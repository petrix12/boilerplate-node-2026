/* src/i18n/index.js */
import { createI18n } from 'vue-i18n';
import {
    SUPPORTED_LOCALES,
    STORAGE_KEY,
    LOCALE_META,
    getEnvDefaultLocale,
    normalizeLocale,
    getLocaleLabel,
} from './locale';

import esCommon from './locales/es/common.json';
import enCommon from './locales/en/common.json';
import esAuth from './locales/es/auth.json';
import enAuth from './locales/en/auth.json';
import esNav from './locales/es/nav.json';
import enNav from './locales/en/nav.json';
import esProfile from './locales/es/profile.json';
import enProfile from './locales/en/profile.json';
import esApp from './locales/es/app.json';
import enApp from './locales/en/app.json';
import esLegal from './locales/es/legal.json';
import enLegal from './locales/en/legal.json';

/**
 * Resuelve el locale activo sin user de BD (guest / bootstrap).
 * Prioridad: localStorage → env → es
 */
export const resolveGuestLocale = () => {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) return normalizeLocale(cached);
    return getEnvDefaultLocale();
};

/**
 * Resuelve locale con usuario autenticado.
 * Prioridad: user.locale → localStorage → env → es
 */
export const resolveLocale = (userLocale) => {
    if (userLocale) return normalizeLocale(userLocale);
    return resolveGuestLocale();
};

const initialLocale = resolveGuestLocale();

export const i18n = createI18n({
    legacy: false,
    locale: initialLocale,
    fallbackLocale: 'es',
    globalInjection: true,
    messages: {
        es: {
            common: esCommon,
            auth: esAuth,
            nav: esNav,
            profile: esProfile,
            app: esApp,
            legal: esLegal,
        },
        en: {
            common: enCommon,
            auth: enAuth,
            nav: enNav,
            profile: enProfile,
            app: enApp,
            legal: enLegal,
        },
    },
});

export const setLocale = (locale) => {
    const next = normalizeLocale(locale);
    i18n.global.locale.value = next;
    localStorage.setItem(STORAGE_KEY, next);
    if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('lang', next);
    }
    return next;
};

export const getLocale = () => i18n.global.locale.value;

export { SUPPORTED_LOCALES, STORAGE_KEY, LOCALE_META, getLocaleLabel };

export default i18n;
