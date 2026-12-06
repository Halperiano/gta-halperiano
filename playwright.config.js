// 🎮 Playwright Config - GTA Halperiano (sin compiladores/bundlers)

export default {
    // Configuración básica
    testDir: 'tests-e2e',
    
    // Configuración del navegador
    use: {
        // Base URL para pruebas de servidor local
        baseURL: 'http://localhost/gta-halperiano/',
        
        // Usar Chromium (solo, sin Firefox/WebKit)
        browserName: 'chromium',
        
        // Launch en headless por defecto
        headless: true,
        
        // Timeout para cada prueba
        actionTimeout: 10000, // 10 segundos
        pageLoadTimeout: 30000, // 30 segundos
    },

    // Configuración de reportes y debugging
    outputDir: 'playwright-report',
    reporter: [
        ['list'], // List básico con colores
        ['html'], // Reporte HTML completo para debugging
    ],

    // Debugging adicional
    failOnWithoutScreenshot: true, // Capturar screenshot si falla
};
