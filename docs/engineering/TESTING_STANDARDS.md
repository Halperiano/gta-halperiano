# Testing Standards - GTA Halperiano Physics Sandbox

**Version:** 0.1  
**Project:** GTA Halperiano Physics Sandbox  
**Last Updated:** December 2026

---

## 🎯 Criterios de Prueba: Compilación vs. Funcionamiento Real

### Diferencia Fundamental

| **Compilación Correcta** | **Funcionamiento Real** |
|--------------------------|------------------------|
| TypeScript compila sin errores | `npm run typecheck` pasa |
| Build de Vite no falla | `npm run build` termina exitosamente |
| No hay mensajes de advertencia en consola | Three.js + Rapier ejecutan correctamente en el navegador |
| Importaciones y tipos válidos | Cuerpos dinámicos reaccionan a fuerzas/gravedad |

**Regla:** `typecheck` ≠ validación real. Un build exitoso no garantiza que la física funcione correctamente.

---

## 🧪 Pruebas Obligatorias

### 1. Inicialización de Three.js

```typescript
// PRUEBA: Verificar renderizado inicial sin errores

async function testThreejsInit() {
    // Pasos críticos a verificar:
    
    [1] Crear Scene: scene = new THREE.Scene();
        - ✅ No hay NaN en color/background
        - ✅ Luz ambiental se agrega correctamente
        
    [2] Crear Camera: camera = new THREE.PerspectiveCamera(...)
        - ✅ FOV válido (PI/3 a PI/4, no >90°)
        - ✅ Aspect ratio correcto (window.innerWidth/window.innerHeight)
        - ✅ Near/Far dentro de límites (near < 1, far > 500)
        
    [3] Crear Renderer: renderer = new THREE.WebGLRenderer(...)
        - ✅ WebGLRenderingContext disponible
        - ✅ antialias configurado correctamente
        - ✅ preserveDrawingBuffer = true para captura de pantalla
        
    [4] Escena renderiza sin errores
        - ✅ window.onload dispara animate() correctamente
        - ✅ requestAnimationFrame activa loop (60+ FPS)
        
    [5] ShadowMap funcional
        - ✅ renderer.shadowMap.enabled = true
        - ✅ renderer.shadowMap.type = PCFSoftShadowMap
        - ✅ shadow.bias calculado correctamente
        
    ACEPTACIÓN: renderLoop ejecuta sin errores, animaciones visibles
```

**Prueba Manual:** Abrir `localhost:3000/src/` → Verificar que el renderizado inicial ocurre sin mensajes de error.

---

### 2. Inicialización de Rapier

```typescript
// PRUEBA: Verificar mundo de física inicializado correctamente

async function testRapierInit() {
    // Configuración básica requerida:
    
    [1] Mundo creado con gravedad definida
        - ✅ physicsWorld = new RAPIER.Physics.World({gravity: Vector3(0, -9.81, 0)})
        - ✅ Gravedad global aplicada correctamente
        
    [2] Tipos de cuerpos funcionales
        - ✅ Fijos se crean sin errores (BodyType.Fixed)
        - ✅ Dinámicos reaccionan a fuerzas (BodyType.Dynamic)
        - ✅ Cinemáticos no tienen masa (BodyType.Kinematic)
        
    [3] Colisiones activas
        - ✅ ColliderDesc creado con posición/shape válidos
        - ✅ Collision material asignado correctamente
        
    [4] Event listeners configurados
        - ✅ collision, intersected, terminated detectan intersecciones
        
    ACEPTACIÓN: Mundo de física sin errores, eventos disparan al ejecutar pasos
```

**Prueba Manual:** `node .opencode/pr-summary-autonomous.js` → Verificar que Rapier se inicializa (no hay mensajes de error)

---

### 3. Renderizado WebGL

```typescript
// PRUEBA: Verificar renderizado continuo y FPS estable

async function testWebglRendering() {
    // Configuración obligatoria:
    
    [1] Loop de render activo
        - ✅ requestAnimationFrame ejecuta consistently
        - ✅ renderLoop no colapsa después de 10 frames
        
    [2] Sincronización Three.js + Rapier correcta
        - ✅ mesh.position.copy(rb.transform.position) funciona
        - ✅ mesh.quaternion.setFromRotationMatrix() sin NaN
        
    [3] FPS objetivo alcanzado (>60fps en modo simple)
        - ✅ performance.now() / frameDuration < 16ms/frame
        - ✅ renderLoop no se bloquea (timeout mínimo)
        
    [4] Shadow rendering funcional
        - ✅ Sombras visibles al mover objetos dinámicos
        - ✅ shadow.mapSize = 2048 (calidad alta)
        - ✅ No hay artifacts de "shadow flickering"
        
    ACEPTACIÓN: Renderizado continuo sin interrupciones, sombras funcionales
```

**Prueba Manual:** Mover cajas dinámicas → Verificar que las sombras aparecen correctamente al interactuar con superficies

---

### 4. Creación de Rigid Bodies

```typescript
// PRUEBA: Verificación de creation de rigid bodies y colisiones

async function testRigidBodyCreation() {
    // Casos a probar:
    
    [1] BodyType.Fixed (suelo/estructuras)
        - ✅ createRigidBody(FixedDesc) sin errores
        - ✅ No se mueve al aplicar fuerzas externas
        
    [2] BodyType.Dynamic (cajas móviles)
        - ✅ createRigidBody(DynamicDesc) con masa > 0
        - ✅ Reacciona a fuerzas/impulso aplicados
        
    [3] BodyType.Kinematic (control manual)
        - ✅ setTranslation(0,0,0) funciona sin drift
        - ✅ Velocidad = 0 pero movimiento activo
        
    [4] Collider configurado correctamente
        - ✅ addCollider(ColliderDesc) añade colisión válida
        - ✅ Shape (BoxSphere/Capsule) se define con dimensiones correctas
        
    ACEPTACIÓN: Cada tipo de cuerpo reacciona como esperado según su propósito
```

**Prueba Manual:** Crear caja dinámica → Verificar que cae con gravedad y responde al empujar con fuerzas

---

### 5. Colisiones y Intersecciones

```typescript
// PRUEBA: Detectar interacciones físicas entre cuerpos

async function testCollisionDetection() {
    // Pruebas clave:
    
    [1] Colisión detectada cuando objetos se tocan
        - ✅ EventListener: 'collision' o 'intersected' dispara
        - ✅ bodyA.id y bodyB.id reportados correctamente
        
    [2] Penetration (sobrepenetración) manejada
        - ✅ Cuerpos que colisionan inicial sin penetración profunda (>0.5m)
        - ✅ Rapier resuelve penetración automáticamente o aplica separación
        
    [3] Restitución (rebote) funcional
        - ✅ Objetos con restitution > 0.1 rebotan correctamente
        - ✅ Velocidad después de colisión < velocidad antes × restitución
        
    [4] Colisiones múltiples detectadas correctamente
        - ✅ BodyA colisiona con BodyB y viceversa (event listener)
        - ✅ Reporte correcto de ambos cuerpos en el evento
        
    ACEPTACIÓN: Eventos de colisión disparan, objetos no atraviesan otros (tunneling evitado)
```

**Prueba Manual:** Golpear dos cajas dinámicas → Verificar que se detectan intersecciones y rebotes correctos

---

### 6. Estabilidad de Objetos Dinámicos

```typescript
// PRUEBA: Verificar comportamiento físico estable sin drift/explosiones

async function testPhysicsStability() {
    // Comportamientos críticos a probar:
    
    [1] Gravedad aplica correctamente (eje Y negativo)
        - ✅ Objeto cae verticalmente con aceleración ~9.81 m/s²
        - ✅ Velocidad aumenta linealmente mientras cae
        
    [2] Sin drift/rotación no controlada
        - ✅ Cuerpo dinámico sin torque mantiene rotación inicial (casi)
        - ✅ No hay "drift" de posición tras colisiones sin impulso extra
        
    [3] Colisión con objetos estáticos no causa explosión
        - ✅ Impacto en suelo/pared no dispara velocidad >10 m/s
        - ✅ Friction reduce velocidad horizontal gradualmente
        
    [4] Torques moderados estabilizan
        - ✅ Aplicar torque moderado (0.5-2 N·m) produce rotación controlada
        - ✅ No hay "flip/flop" de objetos rotando rápidamente
        
    ACEPTACIÓN: Objetos dinámicos caen, colisionan y detienen sin comportamientos físicos extraños
```

**Prueba Manual:** Dejar caer caja dinámica desde altura → Verificar caída estable sin rotación excesiva/paradojas

---

### 7. Sincronización Three.js/Rapier

```typescript
// PRUEBA: Validar sincronización visual/física perfecta

async function testThreejsRapierSync() {
    // Configuración crítica a verificar:
    
    [1] Posición Three.js igual al cuerpo Rapier
        - ✅ mesh.position.set(x,y,z) refleja rb.getOrigin().xyz()
        - ✅ Diferencia de posición < 0.001m tras sincronización
        
    [2] Rotación Three.js coincide con cuaternión Rapier
        - ✅ mesh.quaternion.copy(rotationMatrix) sin NaN/Infinity
        - ✅ Rotación visual coincide con cuerpo físico (cámara isométrica)
        
    [3] Velocidad de render > velocidad física calculada
        - ✅ renderLoop ejecuta cada ~16ms (60fps mínimo)
        - ✅ Sync no causa retraso de <1ms entre physics step y render
        
    [4] Transformaciones aplicadas correctamente en frame
        - ✅ Sincronización ocurre antes que render (o USE CLOCK)
        - ✅ No hay "glitch" de objetos fantasma flotantes
        
    ACEPTACIÓN: Objetos visuales coinciden con cuerpos físicos, sincronización estable
```

**Prueba Manual:** Observar caja dinámica → Verificar que la visual coincide exactamente con el movimiento físico real

---

### 8. Controles y Fuerzas Externas

```typescript
// PRUEBA: Validar respuesta correcta a fuerzas/controles externos

async function testExternalControls() {
    // Escenarios a probar:
    
    [1] Fuerza constante aplicable
        - ✅ rb.applyLocalForce(force) no causa explosión de velocidad
        - ✅ Objeto responde gradualmente (no instantáneamente sin inercia)
        
    [2] Impulso/Impacto detectable
        - ✅ applyImpulse() genera cambio de velocidad/volcán visible
        - ✅ Fuerza aplicada por cuerpo dinámico causa movimiento real
        
    [3] Gravedad aplicable correctamente
        - ✅ gravityVector = Vector3(0, -9.81, 0) aplica caída natural
        - ✅ Velocidad Y aumenta hacia abajo sin intersecciones extra
        
    [4] Cinemático movible manualmente
        - ✅ Kinematic body responde a setTranslation/move() sin fuerzas
        - ✅ No hay aceleración/gravedad en objetos cinemáticos
        
    ACEPTACIÓN: Objetos reaccionan a controles externos como esperado, sin comportamientos de física extraña
```

**Prueba Manual:** Empujar caja dinámica con fuerza constante → Verificar que responde gradualmente (como objeto físico real, no "teletransportación")

---

### 9. Rendimiento (Performance)

```typescript
// PRUEBA: Medición de rendimiento y FPS objetivo (>60fps simple)

async function testPerformance() {
    // Métricas críticas a verificar:
    
    [1] FPS objetivo alcanzado (>60 simple)
        - ✅ renderLoop no colapsa (<16ms por frame)
        - ✅ requestAnimationFrame sigue activándose constantemente
        
    [2] Sincronización física sin overhead excesivo
        - ✅ physicsWorld.step() ejecuta rápido (~1-5ms)
        - ✅ Múltiples steps (1/25 * 5 = 0.2s simulación total por frame)
        
    [3] Memoria estable en renderizado continuo
        - ✅ No hay "memory leak" al final de sesión (>2GB consumo inusual)
        - ✅ cleanup() funciona correctamente si se ejecuta
        
    [4] FPS estable bajo carga
        - ✅ 100+ objetos dinámicos = 60fps mínimo
        - ✅ No hay microstutters durante movimiento continuo
        
    ACEPTACIÓN: renderLoop mantiene FPS objetivo (>60) con rendimiento estable y sin paradas inesperadas
```

**Prueba Manual:** Mover múltiples objetos dinámicamente → Verificar FPS estable (no cae abruptamente a <30fps)

---

### 10. Pruebas de Regresión (Regression Tests)

```typescript
// PRUEBA: Validar que cambios previos no introducen bugs existentes

async function testRegressionChecks() {
    // Escenarios críticos a verificar tras cualquier cambio:
    
    [1] Objetos dinámicos no "teleportan" tras cambios de render
        - ✅ Posición actual refleja cuerpo físico sin saltos
        - ✅ Sync loop no causa objetos flotantes/ghosts
        
    [2] Gravedad y colisiones funcionan correctamente
        - ✅ Caída vertical sigue trayectoria predecible
        - ✅ Colisiones detectadas sin errores de intersección
        
    [3] Eventos de física disparan consistently
        - ✅ collision/intersected fire al momento correcto
        - ✅ No hay eventos "duplicados" o perdidos
        
    [4] Renderizado Three.js no introduce bugs físicos
        - ✅ Cambios visuales (color, escala) no afectan comportamiento físico
        - ✅ mesh.userData.physicsBody mantiene referencias correctas
        
    ACEPTACIÓN: Ningún cambio causa comportamientos físicos extraños o regresiones graves
```

**Prueba Manual:** Verificar caja dinámica tras cualquier cambio → Verificar que responde correctamente (sin "teleportación" o drift)

---

## 🧪 Ejemplo de Estructura de Pruebas Playwright

### Test: Three.js Init

```typescript
// docs/engineering/TESTING_STANDARDS.md - Referencia para pruebas Playwright
import { test, expect } from '@playwright/test';

test('Three.js initializes correctly', async ({ page }) => {
    await page.goto('http://localhost:3000/src/');
    
    // Esperar renderizado activo (>50ms)
    await expect(page).toHaveURL(/.*\/src\/$/);
    
    // Verificar sin errores en console (sin alertas de Three.js)
    const logs = await page.evaluate(() => {
        return new Promise(resolve => setTimeout(() => resolve(), 100));
    });
    
    expect(logs).not.toContain('Transform failed');
    expect(logs).not.toContain('Parse error');
});
```

### Test: Rapier Physics Step

```typescript
test('Rapier physics step executes correctly', async ({ page }) => {
    // Simular objeto dinámico en escena
    const testResult = await page.evaluate(() => {
        return new Promise(resolve => setTimeout(() => resolve(), 100));
    });
    
    expect(testResult).not.toContain('RigidBody creation failed');
    expect(testResult).not.toContain('Physics world error');
});
```

---

## ✅ Criterios de Aceptación (Summary)

| **Prueba** | **Verificable con** | **Éxito Requerido** |
|-------------|---------------------|----------------------|
| Init Three.js | `npm run typecheck` + visual check | Sin errores de renderizado en consola |
| Init Rapier | Browser console (logs) | Mundo de física sin errores |
| WebGL Rendering | Manual test (>60fps) | Loop activo consistentemente |
| Rigid Bodies | API docs verification | Cada tipo funciona según especificación |
| Collision Detection | Event listener fire | Collision/intersected eventos disparados |
| Physics Stability | Visual check (caída) | Objetos caen sin explosión/drift |
| Sync Three.js/Rapier | Manual verification | Posición/rotación coinciden (<1ms drift) |
| Controls/Forces | Impulso manual | Respuesta gradual (no teletransportación) |
| Performance | FPS monitoring (>60fps) | renderLoop activo 10+ frames consecutivas |
| Regression | Visual check post-change | Sin comportamientos extraños graves |

---

**Referencia Oficial:**  
https://playwright.dev/  
https://threejs.org/docs/  
