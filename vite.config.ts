import {cpSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import type {Plugin} from 'vite';
import {defineConfig} from 'vitest/config';
import jahiaFederationPlugin from '@jahia/vite-federation-plugin';
import sbom from 'rollup-plugin-sbom';

const mock = (file: string): string => fileURLToPath(new URL(`./src/javascript/__mocks__/${file}`, import.meta.url));

// Jahia serves the translations from javascript/locales
const copyLocales = (): Plugin => ({
    name: 'copy-locales',
    apply: 'build',
    closeBundle() {
        cpSync('src/javascript/locales', 'src/main/resources/javascript/locales', {recursive: true});
    }
});

export default defineConfig(({mode}) => ({
    build: {
        outDir: 'src/main/resources/javascript/apps'
    },
    css: {
        modules: {generateScopedName: mode === 'test' ? '[local]' : undefined}
    },
    // The federation plugin forces a production build of React, which the unit tests cannot use
    plugins: mode === 'test' ? [] : [
        jahiaFederationPlugin({
            exposes: {
                './init': './src/javascript/init.js'
            }
        }),
        sbom({specVersion: '1.4', rootComponentType: 'library', outDir: 'bom'}),
        copyLocales()
    ],
    test: {
        globals: true,
        environment: 'jsdom',
        include: ['src/javascript/**/*.test.{js,jsx}'],
        setupFiles: ['./vitest.setup.js'],
        clearMocks: true,
        alias: [
            {find: /^@apollo\/client$/, replacement: mock('apolloClient.js')},
            {find: /^@jahia\/moonstone$/, replacement: mock('moonstone.jsx')},
            {find: /^react-i18next$/, replacement: mock('reactI18next.js')},
            {find: /^react-redux$/, replacement: mock('reactRedux.js')}
        ],
        coverage: {
            provider: 'v8',
            include: ['src/javascript/**/*.{js,jsx}'],
            exclude: ['src/javascript/__mocks__/**'],
            reporter: ['text', 'lcov']
        }
    }
}));
