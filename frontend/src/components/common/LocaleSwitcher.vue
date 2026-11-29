<!-- src/components/common/LocaleSwitcher.vue -->
<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { setLocale, SUPPORTED_LOCALES, getLocaleLabel } from '@/i18n';
import { useAuthStore } from '@/stores/auth.store';
import { userService } from '@/services/user.service';

const props = defineProps({
    /** Si true y hay sesión, persiste también en BD */
    persistToProfile: {
        type: Boolean,
        default: true,
    },
    /** En navbar/auth: muestra código corto (ES). En perfil: nombre nativo. */
    compact: {
        type: Boolean,
        default: false,
    },
    /** Sincronización opcional con un formulario (p. ej. Profile) */
    modelValue: {
        type: String,
        default: undefined,
    },
});

const emit = defineEmits(['update:modelValue']);

const { t, locale } = useI18n();
const authStore = useAuthStore();

const options = computed(() =>
    SUPPORTED_LOCALES.map((code) => ({
        code,
        label: getLocaleLabel(code, { compact: props.compact }),
    }))
);

const selected = computed({
    get: () => props.modelValue ?? locale.value,
    set: (code) => {
        changeLocale(code);
    },
});

const changeLocale = async (code) => {
    if (!code || code === locale.value) {
        if (props.modelValue !== undefined && code !== props.modelValue) {
            emit('update:modelValue', code);
        }
        return;
    }

    setLocale(code);
    emit('update:modelValue', code);

    if (props.persistToProfile && authStore.isAuthenticated) {
        try {
            const res = await userService.updateProfile({ locale: code });
            const user = res.data?.user || res.user;
            if (user && authStore.user) {
                authStore.user = { ...authStore.user, locale: user.locale || code };
            }
        } catch (err) {
            console.warn('No se pudo persistir el idioma en el perfil:', err);
        }
    }
};
</script>

<template>
    <label class="inline-flex items-center gap-2" :title="t('common.app.language')">
        <span class="sr-only">{{ t('common.app.language') }}</span>
        <select
            v-model="selected"
            class="locale-switcher-select cursor-pointer appearance-none bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-md text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors"
            :class="compact ? 'pl-2.5 pr-7 py-1.5 min-w-[3.5rem]' : 'pl-3.5 pr-9 py-2.5 min-w-[10rem] text-sm rounded-xl'"
            :aria-label="t('common.app.language')"
        >
            <option
                v-for="opt in options"
                :key="opt.code"
                :value="opt.code"
            >
                {{ opt.label }}
            </option>
        </select>
    </label>
</template>

<style scoped>
.locale-switcher-select {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 0.4rem center;
    background-size: 0.85rem;
}
:global(.dark) .locale-switcher-select {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%94a3b8'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
}
</style>

