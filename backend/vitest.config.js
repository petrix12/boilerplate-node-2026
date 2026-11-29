/* vitest.config.js */
const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
    test: {
        environment: 'node',
        include: ['src/tests/**/*.test.js'],
        // Las pruebas de auth tocan PostgreSQL; evitamos carreras entre archivos.
        fileParallelism: false,
        hookTimeout: 30000,
        testTimeout: 30000,
    },
});
