/* src/stores/ai.store.js */
import { defineStore } from 'pinia';
import { ref } from 'vue';
import { aiService } from '@/services/ai.service';
import { i18n } from '@/i18n';

const t = (key) => i18n.global.t(key);

export const useAIStore = defineStore('ai', () => {
    // Estados de Diagnóstico
    const report = ref(null);
    const timestamp = ref(null);
    const loadingDiagnostic = ref(false);
    const errorDiagnostic = ref(null);

    // Estados del Chat Flotante
    const messages = ref([
        { role: 'assistant', content: t('app.ai.greeting') }
    ]);
    const loadingChat = ref(false);
    const errorChat = ref(null);

    const fetchDiagnostic = async (forced = false) => {
        if (report.value && !forced) return;

        loadingDiagnostic.value = true;
        errorDiagnostic.value = null;

        try {
            const response = await aiService.getSystemDiagnostic();
            report.value = response.data;
            timestamp.value = new Date().toISOString();
        } catch (err) {
            errorDiagnostic.value = err.response?.data?.message || t('app.ai.diagnosticConnectError');
            throw err;
        } finally {
            loadingDiagnostic.value = false;
        }
    };

    const sendMessage = async (text) => {
        if (!text.trim()) return;

        // Añadir mensaje del usuario localmente
        messages.value.push({ role: 'user', content: text });
        loadingChat.value = true;
        errorChat.value = null;

        try {
            const response = await aiService.askAssistant(text);
            messages.value.push({ role: 'assistant', content: response.data.reply });
        } catch (err) {
            errorChat.value = err.response?.data?.message || t('app.ai.chatProcessError');
            messages.value.push({ role: 'assistant', content: t('app.ai.chatServerError') });
        } finally {
            loadingChat.value = false;
        }
    };

    return {
        report,
        timestamp,
        loadingDiagnostic,
        errorDiagnostic,
        messages,
        loadingChat,
        errorChat,
        fetchDiagnostic,
        sendMessage,
    };
});
