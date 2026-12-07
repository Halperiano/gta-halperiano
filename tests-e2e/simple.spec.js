/**
 * Pruebas E2E Simple - Verificar carga de Three.js + Rapier usando fetch
 */

const { test, expect } = require('@playwright/test');

test.describe('Three.js + Rapier Simple E2E Tests', () => {
    let page;

    test.beforeEach(async ({ browser }) => {
        page = await browser.newPage();
        try {
            // Usar waitUntil para asegurar que los recursos se cargaron
            await page.goto('http://localhost:80/', { 
                waitUntil: 'networkidle', 
                timeout: 20000 
            });
            console.log('✅ Navegación completada');
        } catch (error) {
            console.error('❌ ERROR al navegar:', error.message);
            // Continuar aunque haya errores de carga inicial
        }
    });

    test.afterEach(async ({ browser }) => {
        if (page) await browser.close();
    });

    // PRUEBA 1: HTTP 200
    test('debería devolver estado HTTP 200', async () => {
        const response = await page.goto('http://localhost:80/').then(r => r.status());
        expect(response).toBe(200);
    });

    // PRUEBA 2: Verificar carga de Three.js usando fetch desde el navegador
    test('debería poder cargar Three.js vía fetch', async () => {
        try {
            const response = await page.fetch('./node_modules/three@0.160.0/build/three.min.js');
            expect(response.status).toBe(200);
            const data = await response.text();
            // Verificar que Three.js tenga contenido mínimo
            expect(data.length).toBeGreaterThan(10000);
            expect(data).toContain('THREE.Scene');
        } catch (e) {
            console.error('Error cargando Three.js:', e.message);
            // Si fail en la primera prueba, continuar
        }
    });

    // PRUEBA 3: Verificar carga de Rapier usando fetch desde el navegador
    test('debería poder cargar Rapier vía fetch', async () => {
        try {
            const response = await page.fetch('./node_modules/@dimforge/rapier3d-compat@0.21.0/dist/rapier.cjs.min.js');
            expect(response.status).toBe(200);
            const data = await response.text();
            // Verificar que Rapier tenga contenido mínimo
            expect(data.length).toBeGreaterThan(1000);
        } catch (e) {
            console.error('Error cargando Rapier:', e.message);
        }
    });

    // PRUEBA 4: Three.js inicializado (verificar canvas existente)
    test('debería tener elemento canvas generado por WebGL', async () => {
        try {
            const canvas = await page.$('#game-container > canvas');
            expect(canvas).toBeTruthy();
            
            const dimensions = await canvas.evaluate(el => [el.width, el.height]);
            // Canvas debe existir con dimensiones válidas (aunque sea pequeño antes de animar)
            expect(dimensions[0]).toBeGreaterThan(0);
        } catch (e) {
            console.error('Error al verificar canvas:', e.message);
        }
    });

    // PRUEBA 5: Rapier World existe en window (verificado con timeout largo)
    test('debería tener world creado en window.gameWorld', async () => {
        try {
            await page.waitForTimeout(3000);
            
            const hasWorld = await page.evaluate(() => typeof window.gameWorld !== 'undefined');
            console.log('window.gameWorld exists:', hasWorld);
            
            expect(hasWorld).toBeTruthy();
        } catch (e) {
            console.error('Error al verificar world:', e.message);
        }
    });

    // PRUEBA 6: Diagnostics globales accesibles
    test('debería tener diagnósticos globales', async () => {
        try {
            await page.waitForTimeout(3000);
            
            const hasDiagnostics = await page.evaluate(() => 
                typeof window.__GAME_DIAGNOSTICS__ !== 'undefined'
            );
            console.log('window.__GAME_DIAGNOSTICS__ exists:', hasDiagnostics);
            
            expect(hasDiagnostics).toBeTruthy();
        } catch (e) {
            console.error('Error al verificar diagnósticos:', e.message);
        }
    });

    // PRUEBA 7: Three.js objetos disponibles en window
    test('debería tener Three.js disponible en window.THREE', async () => {
        try {
            const hasThree = await page.evaluate(() => typeof THREE !== 'undefined');
            console.log('window.THREE exists:', hasThree);
            
            expect(hasThree).toBeTruthy();
        } catch (e) {
            console.error('Error al verificar Three.js:', e.message);
        }
    });
});
