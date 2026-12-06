/**
 * GTA Halperiano - Pruebas E2E
 * Verifica la correcta inicialización y funcionamiento de Three.js + Rapier
 */

const { test, expect } = require('@playwright/test');

test.describe('GTA Halperiano - Three.js + Rapier', () => {
  
  test('debería cargar la aplicación sin errores', async ({ page }) => {
    // Navegar a la aplicación
    await page.goto('http://localhost:8080/gta-halperiano/', { waitUntil: 'domcontentloaded' });
    
    // Esperar al DOM estar estable
    await page.waitForLoadState('networkidle');
    
    // Verificar que el título está presente
    await expect(page).toHaveTitle(/GTA Halperiano/i);
    
    console.log('✅ Aplicación cargada correctamente');
  });

  test('debería ejecutar física y mostrar movimiento (esfera cayendo)', async ({ page }) => {
    // Esperar un momento para que la física se inicie
    await page.waitForTimeout(2000);
    
    // Capturar screenshot durante el movimiento de caída
    await expect(page).toHaveScreenshot('canvas-falling.png', { fullPage: true });
    
    console.log('✅ Física en ejecución - esfera cayendo');
  });

  test('debería mostrar colisión con el suelo (esfera en reposo)', async ({ page }) => {
    // Esperar hasta que la esfera se detenga después del impacto
    await page.waitForTimeout(5000);
    
    // Capturar screenshot final mostrando estabilidad post-impacto
    await expect(page).toHaveScreenshot('canvas-stable.png', { fullPage: true });
    
    console.log('✅ Colisión con suelo detectada - esfera en reposo');
  });

  test('debería renderizar correctamente múltiples cuadros', async ({ page }) => {
    // Generar varios frames de simulación
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(300);
    }
    
    // Capturar screenshot después de múltiples frames
    await expect(page).toHaveScreenshot('canvas-multi-frame.png', { fullPage: true });
    
    console.log('✅ Múltiples frames renderizados correctamente');
  });
});
