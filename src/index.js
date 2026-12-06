import { onLoad } from './game';
// Inicializar el juego
window.addEventListener('load', () => {
    console.log('DOM ready, loading game...');
    onLoad();
});
