import { onLoad } from './game.js';

// Inicializar el juego
window.addEventListener('load', () => {
    console.log('DOM ready, loading game...');
    (onLoad as any)();
});
