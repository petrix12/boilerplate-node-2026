require('dotenv').config();
const { initI18n } = require('./i18n');

const start = async () => {
    await initI18n();

    const app = require('./app');

    const PORT = process.env.APP_PORT || 3000;
    const APP_URL = process.env.APP_URL || `http://localhost:${PORT}`;

    const server = app.listen(PORT, () => {
        console.log(`🚀 Servidor ejecutándose en ${APP_URL}`);
        console.log(`📌 Entorno: ${process.env.APP_ENV || 'development'}`);
        console.log(`🌐 Locale por defecto: ${process.env.APP_DEFAULT_LOCALE || 'es'}`);
    });

    const { initSystemCleanup } = require('./services/cron.service');
    initSystemCleanup();

    const gracefulShutdown = (signal) => {
        console.log(`\nRecibida señal ${signal}. Cerrando servidor limpiamente...`);
        server.close(() => {
            console.log('Servidor Express cerrado. Puerto liberado.');
            process.exit(0);
        });
    };

    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
};

start().catch((err) => {
    console.error('No se pudo iniciar el servidor:', err);
    process.exit(1);
});
