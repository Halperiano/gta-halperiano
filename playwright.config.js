// 🎮 Playwright Config - GTA Halperiano (sin compiladores/bundlers)

export default {
    // Configuración básica
    testDir: 'tests-e2e',
    
    // Configuración del navegador
    use: {
        // Base URL para pruebas de servidor local (puerto 80 Laragon)
        baseURL: 'http://localhost:80/',
        
        // Usar Chromium (solo, sin Firefox/WebKit)
        browserName: 'chromium',
        
        // Launch en headless por defecto (más estable)
        headless: false, // Modo normal para debug visual y carga de módulos complejos
        
        // Timeout para cada prueba
        actionTimeout: 30000, // 30 segundos
        pageLoadTimeout: 60000, // 60 segundos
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
