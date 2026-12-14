import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    plugins: [react()],

    test: {
        environment: 'jsdom',

        include: ['unit-tests/**/*.test.{ts,tsx}'],

        setupFiles: ['./unit-tests/setup.ts'],

        clearMocks: true,
        restoreMocks: true,

        coverage: {
            provider: 'v8',
            reporter: ['text', 'lcov', 'html'],
            reportsDirectory: './coverage',

            include: [
                'src/App.tsx',
                'src/components/HeroBillboard.tsx',
                'src/components/PlaceRow.tsx',
                'src/pages/MapPage.tsx',
                'src/services/contentService.ts',
            ],

            exclude: [
                '**/*.d.ts',
            ],
        },
    },
})