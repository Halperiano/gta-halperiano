# Three.js Engineering Standards - GTA Halperiano

**Version:** 0.187.0  
**Project:** GTA Halperiano Physics Sandbox  
**Last Updated:** December 2026

---

## 🏛️ Arquitectura Principal

### Scene, Camera y WebGLRenderer

```typescript
// Inicialización básica de escena
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); // Cielo azul clásico

// Cámara isométrica por defecto (tipo 45°)
const aspect = window.innerWidth / window.innerHeight;
const d = 1.2;
const camera = new THREE.PerspectiveCamera(
    Math.PI / 3, // Campo de visión ~60°
    aspect,
    0.1,
    1000
);

// Renderizador WebGL optimizado
const renderer = new THREE.WebGLRenderer({ 
    antialias: true,
    preserveDrawingBuffer: true, // Para captura de pantalla/VRAM
    alpha: true // Background transparente por defecto
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; // Sombras activadas
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Suavizado de sombras

// Escena -> Cámara -> Renderizador
scene.add(renderer.scene); // O agregar objetos directamente a scene
camera.lookAt(0, 0, 0); // Mira origen
renderer.render(scene, camera); // Frame renderizado
```

### Render Loop Esencial

```typescript
function animate() {
    requestAnimationFrame(animate);
    
    // Actualizar física (primeros frames - OUTSIDE o dentro de render)
    physicsWorld.step();
    
    // Sincronizar Three.js con Rapier
    for (const mesh of meshesToUpdate) {
        const rb = getPhysicsBody(mesh.userData.physicsBody);
        if (rb) {
            mesh.position.copy(rb.transform.position);
            mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().setFromRotationMatrix(
                new RAPIER.Transformation3D().copyFrom(rb.getTransform())
            ));
            mesh.visible = true; // Mostrar si no está oculto
        }
    }
    
    renderer.render(scene, camera);
}

// Loop inicial
animate();
```

### Iluminación y Sombras

```typescript
// Ambientes básicos para renderizado
const ambientLight = new THREE.AmbientLight(0x404040, 0.6); // Luz ambiental suave
scene.add(ambientLight);

// Direccional principal (sol)
const sunLight = new THREE.DirectionalLight(0xffffff, 1.0);
sunLight.position.set(50, 100, 50); // Posición elevada
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048; // Calidad shadow map alta
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 500;
sunLight.shadow.bias = -0.01; // Corregir bias de sombras
scene.add(sunLight);

// Luces puntuales adicionales (para detalles)
const pointLight = new THREE.PointLight(0xffaa00, 0.8, 100);
pointLight.position.set(-20, 30, -20);
scene.add(pointLight);
```

### Materiales y Geometrías

**Principios de Optimización:**

```typescript
// Material base optimizado para objetos dinámicos
const basicMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.6, // Valor realista por defecto
    metalness: 0.1, // No metálico para la mayoría de objetos
});

// Geometría compartida (para evitar duplicación en memoria)
const boxGeometry = new THREE.BoxGeometry(1, 1, 1); // Reusable
const sphereGeometry = new THREE.SphereGeometry(1, 32, 32); // Suavizado decente

// Crear malla eficientemente (instanciado donde posible)
const mesh = new THREE.Mesh(boxGeometry, basicMaterial);
mesh.castShadow = true;
mesh.receiveShadow = true;
mesh.geometry.computeVertexNormals(); // Necesario para sombras correctas
```

### Gestión de Color y Estética

```typescript
// Paleta de colores consistente para GTA Halperiano
const COLORS = {
    // Colores primarios del entorno
    SKY: new THREE.Color(0x87CEEB),        // Azul cielo
    WATER: new THREE.Color(0x2E86C1),      // Azul agua
    GRASS: new THREE.Color(0x4CAF50),      // Verde pasto
    SAND: new THREE.Color(0xFFF8E1),       // Arena beige
    ROCK: new THREE.Color(0x8D6E63),        // Roca marrón
    
    // Colores para objetos dinámicos (físicamente activos)
    BLOCK_YELLOW: new THREE.Color(0xFFFF00), // Amarillo caja
    BLOCK_RED: new THREE.Color(0xFF0000),     // Rojo bloque
    BLOCK_BLUE: new THREE.Color(0x0000FF),      // Azul cúbico
};

// Aplicar color dinámico según estado físico
function updateObjectColor(mesh, rb) {
    if (rb.isFixed) {
        mesh.material.color.set(COLORS.ROCK); // Objeto estático = roca
    } else if (rb.mass === 0) {
        mesh.material.color.set(0x888888); // Cinemático = gris neutro
    } else {
        mesh.material.color.set(COLORS.BLOCK_YELLOW); // Dinámico = amarillo
    }
}
```

### Cámaras Avanzadas

**Isométrica (predeterminada):**

```typescript
const camera = new THREE.PerspectiveCamera(
    Math.PI / 3.5, // ~57° FOV típico isométrico
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

camera.position.set(-25, 20, 10);
camera.lookAt(0, 0, 0);
```

**Free Camera (punto de vista):**

```typescript
// Cámaras dinámicas que siguen objetos
function followObject(targetMesh) {
    const camera = new THREE.PerspectiveCamera(
        Math.PI / 4, // ~72° FOV más amplio para seguimiento
        window.innerWidth / window.innerHeight,
        0.1,
        500
    );
    
    const offset = new THREE.Vector3(0, 10, 15);
    camera.target.copy(targetMesh.position);
    camera.position.lerp(targetMesh.position.clone().add(offset), 0.02); // Smooth follow
    camera.lookAt(camera.target);
    
    return camera;
}

// Actualización de cámara personalizada en render loop
let freeCam: THREE.Camera | null = null;
if (isFreeCameraMode) {
    const target = document.querySelector('.ui-overlay')?.parentElement as HTMLElement;
    if (target && target.dataset.object) {
        freeCam = followObject(target.dataset.object);
        animate(); // Reasignar en cada frame si cambia el objetivo
    }
}
```

### Animaciones y Estados

**Gestión de Estados con Three.js:**

```typescript
// Enum de estados de objeto (para transiciones visuales)
export enum ObjectState {
    IDLE = 'idle',        // Inactivo (fijo o estático visualmente)
    MOVING = 'moving',    // En movimiento (aplicando fuerzas externas)
    STOPPED = 'stopped',  // Detenido por fricción o colisión
    HILARIOUS = 'tumbling' // Rotación caótica (torques fuertes)
}

// Transiciones visuales para estados (mixins/funciones auxiliares)
function transitionToIdle(mesh, rb) {
    if (rb.velocity.lengthSq() > 0.001) {
        // Decelerar suavemente hacia el reposo
        const decel = 0.98; // Ficción artificial para "freno" visual
        applyDecelerationForce(rb, mesh);
        
        // Lerp posición y rotación (interpolación smooth)
        targetPosition.lerp(currentPosition.clone(), 0.05);
        currentQuaternion.slerp(targetQuaternion, 0.05);
    } else {
        state = ObjectState.IDLE;
    }
}

// Sincronizar física con renderizado de animación
function updatePhysicsToAnimation(mesh, rb) {
    // Si rb tiene velocidad alta (> umbral), marcar como MOVING
    if (rb.velocity.lengthSq() > 0.1) {
        mesh.material.emissive.setHex(0x333333); // Brillante para indicar movimiento
    
    } else {
        mesh.material.emissive.setHex(0x000000); // Desactivar brillo al detenerse
    }
}
```

### GLTF/GLB y Carga de Modelos

**Inyección de Modelos desde Assets:**

```typescript
// Inicialización del modelo con Volumes/Raycast para física
function createGLTFObject(geometry, material, gltfData?: any) {
    const mesh = new THREE.Mesh(geometry, material);
    
    // Opcional: Añadir datos externos (como Raycast para raycasting)
    mesh.userData.glbModel = glbMesh; // Referencia al modelo GLB
    
    // Registrar en el mundo de física
    const rbDesc = new RAPIER.RigidBodyDesc();
    rbDesc.setStatic(true); // Glb es estático por defecto
    
    const boxCollider = new RAPIER.ColliderDesc(
        new RAPIER.Vector3(0.5, 0.5, 0.5), // Radio de caja (es half-size)
        'glbf-static'
    );
    
    const rb = physicsWorld.createRigidBody(rbDesc);
    rb.addCollider(boxCollider);
    
    mesh.userData.physicsBody = rb; // Vincular física a Three.js
}

// Cargar modelo GLTF/GLB asíncronamente
async function loadGLTFModel(url: string): Promise<THREE.Object3D> {
    const gltfLoader = new THREE.GLTFLoader();
    const result = await gltfLoader.loadAsync(url); // Retorna escena (contiene nodos)
    
    // Acceder a nodos individuales del GLTF
    const rootNode = result.scene; // La raíz contiene los grupos y objetos
    
    // Extraer geometría, material y datos de física necesarios
    for (const node of rootNode.children) {
        if (!node.isMesh) continue;
        
        createGLTFObject(node.geometry, node.material);
    }
    
    return result; // Devolver objeto completo para acceso adicional
}
```

### Gestión de Memoria y Recursos

**Limpieza automática de memoria:**

```typescript
// Función para liberar recursos cuando se deshabilitan objetos dinámicos
function disposePhysicsMesh(mesh, rb) {
    if (rb.userData.refCount > 0) {
        // Aumentar referencia (para evitar que Three.js recicle geometría)
        mesh.geometry.dispose();
        mesh.material.dispose();
    }
    
    physicsWorld.removeRigidBody(rb);
    rb.destroy();
}

// Auto-desalida de recursos en escena vacía:
function cleanupEmptyScene() {
    for (const mesh of THREE.Scene.children()) {
        if ('physicsBody' in mesh.userData) {
            const rb = getPhysicsBody(mesh.userData.physicsBody);
            if (!rb.isStatic && !rb.isFixed) {
                disposePhysicsMesh(mesh, rb);
            }
        }
    }
}
```

### Optimización de Rendimiento WebGL

**Directrices clave para Three.js en el entorno:**

1. **Instancing donde sea posible**: Para objetos del mismo tipo (cajas idénticas)
2. **Geometrías reutilizadas**: Compartida para reducir overhead en memoria
3. **Materiales simples**: Evitar texturas costosas hasta que sea necesario
4. **Batches mínimos**: Three.js batching por defecto, pero evitar geometrías complejas separadas excesivamente
5. **Shadow Map Management**: Solo activar shadow casting/receiving cuando sea visible
6. **Draw Calls**: Monitorizar `renderer.getParameters().drawCalls` para identificar cuellos de botella
7. **Instancia Cache**: Guardar geometrías/materiales compartidos en variables estáticas (`boxGeometry`, `basicMaterial`)

**Benchmark básico:**

```typescript
const frameStart = performance.now();

// Simular 100 objetos físicos + renderizado
for (let i = 0; i < 100; i++) {
    // Actualizar física y sync
}

const frameDuration = performance.now() - frameStart;
console.log(`FPS: ${1000 / frameDuration.toFixed(1)}`);
console.log(`Target: >60 FPS`);
```

### Integración con Rapier (Externa)

**Pasos esenciales para Three.js + Rapier:**

```typescript
// Sincronizar posiciones de Three.js con cuerpos de Rapier
function syncPhysicsToThree(mesh: THREE.Mesh, rb: RAPIER.RigidBody) {
    const transform = new RAPIER.Transformation3D();
    transform.copyFrom(rb.getTransform());
    
    mesh.position.set(transform.origin.x(), transform.origin.y(), transform.origin.z());
    
    // Cuaternión desde matriz de rotación (para evitar drift)
    const rotationMatrix = new THREE.Matrix4();
    rotationMatrix.makeRotationFromQuaternion(transform.rotation);
    mesh.quaternion.copy(rotationMatrix);
}

// Aplicar fuerzas a mallas dinámicas
function applyExternalForce(mesh: THREE.Mesh, rb: RAPIER.RigidBody) {
    if (rb.isStatic || rb.isFixed) return;
    
    const force = new RAPIER.Vector3D();
    const direction = new THREE.Vector3().copy(mesh.position.clone().sub(camera.position));
    // Normalizar fuerza (evitar valores excesivos que causen instabilidad)
    direction.normalize().multiplyScalar(10.0);
    force.set(direction.x(), direction.y(), direction.z());
    
    rb.setForce(force); // Aplicar fuerza en el cuerpo dinámico
}

// Render loop final: física -> Three.js sync -> render
function physicsAndRender() {
    // 1. Paso de simulación de Rapier (fijo, típico ~500Hz)
    physicsWorld.step();
    
    // 2. Sincronizar visuales con física
    for (const mesh of THREE.Scene.children) {
        if ('physicsBody' in mesh.userData) {
            syncPhysicsToThree(mesh, getPhysicsBody(mesh.userData.physicsBody));
        }
    }
    
    // 3. Renderizar escena Three.js
    renderer.render(scene, camera);
}
```

---

## ✅ Criterios de Verificación

- [ ] Rendering loop actualiza física antes que render (o usa `THREE.Clock`)
- [ ] ShadowMap activado con corrección de bias
- [ ] Geometrías/materiales compartidos y optimizados para rendimiento
- [ ] Modelos GLTF cargados correctamente (sin errores en consola)
- [ ] Colisiones visuales (raycasting/cámbaras) coinciden con física
- [ ] FPS > 60 en configuración básica de pruebas

---

**Referencia Oficial:**  
https://threejs.org/manual/
