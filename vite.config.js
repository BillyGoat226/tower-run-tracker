// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

// Polyfill __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Read the version from package.json
const packageJson = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf-8'));

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    define: {
        // Inject the version from package.json into the application
        // This will be available as a global variable __APP_VERSION__ in your client-side code
        '__APP_VERSION__': JSON.stringify(packageJson.version),
    },
    build: {
        // Ensure this section is present if you have it, but no uuid specific options.
        // E.g., if you only have plugins: [react()], you can omit the build: {} block.
    }
});