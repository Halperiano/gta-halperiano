# Rapier Engineering Standards - GTA Halperiano

**Version:** 0.21.0 (rapier3d-compat)  
**Project:** GTA Halperiano Physics Sandbox  
**Last Updated:** December 2026

---

## 🔧 Inicialización Asíncrona

### Setup Básico del Mundo de Física

```typescript
import * as RAPIER from '@dimforge/rapier3d-compat';

async function initRapier() {
    const physicsWorld = new RAPIER.Physics.World({
        gravity: new RAPIER.Vector3(0, -9.81, 0), // Gravedad estándar (~-9.81m/s²)
        debug: true // Activar consolas de depuración (opcional)
    });
    
    physicsWorld.setGravity(-9.81); // Método directo si disponible
    
    return { physicsWorld };
}

// Inicialización asíncrona en index.ts
(async () => {
    const rapier = await initRapier();
    window.physicsWorld = rapier.physicsWorld; // Explicar para acceso global
})();
```

### Configuración Avanzada de Gravedad y Colisiones

```typescript
// Gravedad (vector 3D con eje Y hacia abajo)
const GRAVITY = new RAPIER.Vector3(0, -9.81, 0); // m/s²

// Parámetros de colisión por defecto para objetos físicos
const COLLISION_DEFAULTS = {
    restitution: 0.5, // Restitución/elasticidad (rebote ~50%)
    friction: 0.3,     // Fricción estática/dinámica típica
    maxContactForce: Infinity, // Sin límite de fuerza (evita clipping)
    useContinuous: true // Colisiones continues para mejor precisión
};

// Aplicar colisión a un rigid body
function addCollisionBody(body, contactType: RAPIER.CollisionShape) {
    const collisionDesc = new RAPIER.ColliderDesc(
        new RAPIER.Vector3(), // Posición inicial (default)
        'collision-default'   // ID de material/colisión para propiedades
    );
    
    if (!body.hasCollider(contactType)) {
        body.addCollider(collisionDesc);
    }
}
```

### Tipos de Cuerpos: Fixed, Dynamic, Kinematic

**Fixed Bodies (Objetos Estáticos):**

```typescript
// Objeto fijo (no se mueve nunca, ideal para suelo/muro)
const fixedBodyDesc = new RAPIER.RigidBodyDesc(
    RAPIER.BodyType.Fixed // Tipo de cuerpo: FIXED
);
fixedBodyDesc.setStatic(true); // Estático en física

const fixedBody = physicsWorld.createRigidBody(fixedBodyDesc);

// Añadir colisión estática
fixedBody.addCollider(new RAPIER.ColliderDesc(
    new RAPIER.Vector3(0, -2.5, 0), // Posición de base suelo
    'ground'
));
```

**Dynamic Bodies (Objetos Dinámicos):**

```typescript
// Cuerpo dinámico (responde a fuerzas externas)
const dynamicBodyDesc = new RAPIER.RigidBodyDesc(
    RAPIER.BodyType.Dynamic // Tipo: DYNAMIC
);
dynamicBodyDesc.setMass(1.0); // Masa por defecto para movimiento

const dynamicBody = physicsWorld.createRigidBody(dynamicBodyDesc);

// Opcional: Añadir colisión dinámica
dynamicBody.addCollider(new RAPIER.ColliderDesc(
    new RAPIER.Vector3(0, 0.5, 0), // Posición inicial (0, altura, profundidad)
    'moving-object'
));
```

**Kinematic Bodies (Objetos Cinemáticos):**

```typescript
// Cuerpo cinemático (se mueve sin fuerza externa, controlado manualmente)
const kinematicBodyDesc = new RAPIER.RigidBodyDesc(
    RAPIER.BodyType.Kinematic // Tipo: KINEMATIC
);
kinematicBodyDesc.setMass(0); // Masa cero (no tiene inercia)

const kinematicBody = physicsWorld.createRigidBody(kinematicBodyDesc);

// Mover cinemáticamente (ejemplo: mover objeto por coordenadas)
function moveKinematic(targetX: number, targetY: number) {
    kinematicBody.setTranslation(
        new RAPIER.Vector3D(targetX, targetY, 0), // Posición manual
        kinematicBody.getWorldTransform().rotation // Mantener rotación actual
    );
}
```

### Masa y Densidad

**Configuración de Masa:**

```typescript
// Masa base (kg) para objetos dinámicos pequeños
const MASS_BASE = 1.0; 

// Ajustar según densidad y volumen estimado
function setMassForObject(mass: number, volumeMeters?: number) {
    // Volumen ~ 1m³ = 1kg (densidad típica agua/piedra)
    const density = 1000; // kg/m³
    
    if (volumeMeters) {
        return mass * (volumeMeters ** 3); // Ajustar según volumen
    }
    
    return MASS_BASE; // Valor predeterminado
}

// Ejemplo: caja 1x1x1m con densidad piedra (~2600kg/m³)
const boxMass = setMassForObject(1.0, 1.0); // ~2600 kg si volumen = 1
```

### Fricción y Restitución (Elasticidad)

**Configuración de Colisión:**

```typescript
// Fricción estática/dinámica para superficies
const STATIC_FRICTION = new RAPIER.Vector3D(0, -9.81, 0); // Usar con getStaticFriction() si disponible

// Restitución (elasticidad) por objeto
function setRestitution(body, value: number) {
    body.setRestitution(value); // Valor 0-1 (0=incluido, 1=elástico total)
}

// Configuración predeterminada para GTA Halperiano
setRestitution(dynamicBody, 0.3); // Objeto ~30% elástico (cinta de goma suave)
```

### Gravedad y Fuerzas Externas

**Aplicar Gravedad/Forces:**

```typescript
// Aplicar fuerza continua (ejemplo: empujar objeto hacia arriba)
function applyConstantForce(rb, forceX: number, forceY: number, forceZ: number) {
    const force = new RAPIER.Vector3D(forceX, forceY, forceZ);
    rb.applyLocalForce(force); // Fuerza local en el cuerpo (relative a transform)
}

// Ejemplo: levitar objeto dinámico con fuerza constante
const liftForce = 5.0; // Nuevos de fuerza hacia arriba
applyConstantForce(dynamicBody, 0, liftForce, 0);

// Gravedad predeterminada: -9.81m/s²
function applyGravity(rb) {
    const gravityVector = new RAPIER.Vector3D(0, -9.81, 0);
    rb.setGravity(gravityVector); // O usar physicsWorld.setGravity() para aplicar globalmente
}

// Gravedad en el mundo:
physicsWorld.setGravity(new RAPIER.Vector3D(0, -9.81, 0));
```

### Impulsos y Torques (Fuerzas Transitorias)

**Aplicar Impulso/Forces:**

```typescript
// Impulso instantáneo (ejemplo: golpe rápido a objeto dinámico)
function applyImpulse(rb, impulseX: number, impulseY: number, impulseZ: number) {
    const impulse = new RAPIER.Vector3D(impulseX, impulseY, impulseZ);
    rb.applyImpulse(impulse); // Impulso instantáneo (ejemplo: impacto físico)
}

// Torque/rotación instantánea
function applyTorque(rb, torqueX: number, torqueY: number, torqueZ: number) {
    const torque = new RAPIER.Vector3D(torqueX, torqueY, torqueZ);
    rb.setAngularForce(new RAPIER.Vector3D(torqueX, torqueY, torqueZ)); // O applyTorque() según API
}

// Ejemplo: golpear objeto dinámico con fuerza X/Y/Z
applyImpulse(dynamicBody, 10.0, 5.0, -2.0); // Fuerza hacia adelante + lateral izquierda
```

### CCD (Continuous Collision Detection)

**Activar/Desactivar CCD:**

```typescript
// RAPIER usa colisiones continuas por defecto para cuerpos dinámicos
function enableCCD(body, enabled: boolean) {
    // Rapier suele activar CCD automáticamente para cuerpos dinámicos
    // Si necesitas control explícito:
    if (enabled) {
        body.useContinuous = true; // Modo continuo de colisiones (mejor precisión)
    } else {
        body.useContinuous = false; // Modo discreto (mayor rendimiento, menos precisión)
    }
}

// Por defecto para GTA Halperiano:
// - CCD ON para cuerpos rápidos (evita tunneling)
// - CCD OFF para objetos estáticos (reducir carga de CPU)
```

### Collision Events (Escuchadores de Colisión)

**Configurar Escuchadores:**

```typescript
function setupCollisionListener() {
    // Colisión con eventos
    physicsWorld.addEventListener('collision', (event) => {
        console.log(`Colisión entre: ${event.bodyA.id} y ${event.bodyB.id}`);
    });

    // Eventos de intersección (objetos cruzándose)
    physicsWorld.addEventListener('intersected', (event) => {
        console.log(`Intersección detectada en frame ${physicsWorld.getFrameIndex()}`);
    });

    // Eventos terminados (cruce completo)
    physicsWorld.addEventListener('terminated', (event) => {
        console.log(`Colisión finalizada entre: ${event.bodyA.id} y ${event.bodyB.id}`);
    });
}

// Escuchar eventos de colisión específicos entre cuerpos A y B
physicsWorld.addEventListener((cbid1, cbid2, event) => {
    if (event.collisionType === 'contact') { // Colisión real (no tunneling)
        console.log(`Objeto ${cbid1} impactó con ${cbid2}`);
    }
});
```

### Joints y Articulaciones (Conexiones Rígidas/Elásticas)

**Crear Articulations/Rigidos:**

```typescript
// Joint rígido (sin flexión): conecta dos cuerpos fijos o dinámicos
const fixedJointDesc = new RAPIER.JointDesc();
fixedJointDesc.setType(RAPIER.JointType.Fixed); // Tipo de articulación: FIXED

const joint1 = physicsWorld.createJoint(fixedJointDesc);
joint1.setA(bodyA, null); // Cuerpo A (fijo/dinámico)
joint1.setB(bodyB, null); // Cuerpo B

// Joint con restricciones (flexión controlada): ej. rodillo/arma de goma
const hingeJointDesc = new RAPIER.JointDesc();
hingeJointDesc.setType(RAPIER.JointType.Hinge); // Tipo: HINGE (giro en eje)

const joint2 = physicsWorld.createJoint(hingeJointDesc);
joint2.setA(bodyA, null); // Cuerpo A
joint2.setB(bodyB, null); // Cuerpo B
```

### Paso de Simulación Fijo (Fixed Time Step)

**Configuración del Loop de Simulación:**

```typescript
// Rapier simula con paso fijo típico 500Hz (1/25s)
function setupPhysicsStep() {
    const TIME_STEP = 1 / 25; // 0.04 segundos por frame (500 Hz)
    
    physicsWorld.setDelta(TIME_STEP); // Configuración global de step size
    
    // Opcional: ajustar según FPS objetivo
    if (targetFPS >= 500) {
        physicsWorld.setDelta(1 / 25); // 500Hz
    } else if (targetFPS >= 300) {
        physicsWorld.setDelta(1 / 33.333); // 300Hz (~0.033s)
    } else {
        physicsWorld.setDelta(1 / 60); // 60Hz (~0.017s, menos preciso)
    }
}

// Ejemplo: paso fijo para física en render loop
const lastStep = Date.now();

function physicsStep() {
    const dt = (Date.now() - lastStep) / 1000; // delta tiempo real
    lastStep = Date.now();
    
    // Simular con paso fijo independiente de FPS visual
    for (let i = 0; i < 5; i++) { // Múltiples pasos para mayor precisión (5x a 60fps)
        physicsWorld.step(1 / 25, dt); // 5 * (1/500), dt ~ real time step
    }
    
    return physicsWorld;
}
```

### Sincronización Three.js/Rapier

**Pasos Críticos para Sincronizar Rendering + Física:**

```typescript
// Paso fijo de simulación (ejemplo: 500Hz, independiente del FPS Three.js)
function syncPhysicsToThreejs(renderLoop) {
    // 1. Actualizar física con step size fijo
    const physicsWorld = window.physicsWorld;
    
    physicsWorld.setDelta(1 / 25); // 500 Hz constante
    
    // 2. Sincronizar posiciones/rotaciones a Three.js
    for (const mesh of THREE.Scene.children) {
        if ('physicsBody' in mesh.userData) {
            const rb = getPhysicsBody(mesh.userData.physicsBody);
            
            // Transformación de posición: X, Y, Z del body
            const x = rb.getOrigin().x(); // m
            const y = rb.getOrigin().y(); // m (negativo es hacia abajo en Rapier)
            const z = rb.getOrigin().z();
            
            mesh.position.set(x, -y, z); // Flip Y para Three.js (-Y = abajo)
            
            // Transformación de rotación: cuaternión desde matriz de Rapier
            const rotationMatrix = new THREE.Matrix4();
            rotationMatrix.makeRotationFromQuaternion(rb.getRotation());
            mesh.quaternion.copy(rotationMatrix);
            
            // Opcional: mostrar estado (ej. color según velocidad)
            updateMeshColor(mesh, rb.velocity);
        }
    }
    
    // 3. Renderizar Three.js con camera/fuerza externa
    renderer.render(scene, camera);
}

// Función auxiliar para obtener RigidBody desde mesh.userData
function getPhysicsBody(id: string | number): RAPIER.RigidBody {
    if (id) {
        const body = physicsWorld.getBodyByIndex(Number(id)); // ID como índice
        return body;
    }
    
    throw new Error('No physics body found');
}

// Aplicar fuerza a objetos dinámicos en render loop
function applyExternalForceToMesh(mesh, forceX: number, forceY: number, forceZ: number) {
    const rb = getPhysicsBody(mesh.userData.physicsBody);
    
    // Fuerza aplicada al cuerpo dinámico (rapidez = m/s² × kg)
    if (rb.isStatic || rb.isFixed) return;
    
    const localForce = new RAPIER.Vector3D(forceX, forceY, forceZ);
    rb.applyLocalForce(localForce);
}

// Ejemplo: empujar caja dinámica hacia adelante
function pushBoxForward() {
    const boxMesh = document.querySelector('.dynamic-box'); // Referencia DOM/Three.js
    if (boxMesh && 'physicsBody' in boxMesh.userData) {
        applyExternalForceToMesh(boxMesh, 5.0, -10.0, 0); // 5N de fuerza a +X
    }
}
```

### Liberación de Recursos (Cleanup)

**Limpieza de Cuerpos/Scenes:**

```typescript
// Limpiar recursos dinámicos (evitar memory leaks en Three.js + Rapier)
function cleanupResources() {
    // 1. Desalinizar mallas de Three.js que ya no están en uso
    const dynamicMeshes = THREE.Scene.children.filter((mesh) => 
        'physicsBody' in mesh.userData && !mesh.isStatic
    );
    
    for (const mesh of dynamicMeshes) {
        const rb = getPhysicsBody(mesh.userData.physicsBody);
        
        // 2. Liberar geometría/material (evitar retención en Three.js)
        mesh.geometry.dispose();
        mesh.material.dispose();
        
        // 3. Eliminar del mundo de física
        physicsWorld.removeRigidBody(rb);
        rb.destroy(); // Libera recursos de Rapier
        
        // 4. Quitar referencia
        delete mesh.userData.physicsBody;
    }
    
    console.log(`Liberados ${dynamicMeshes.length} cuerpos dinámicos`);
}

// Ejemplo: limpiar escena al final (para pruebas, o cuando se desactiva)
cleanupResources();

// Limpieza automática en loop de render (si hay frames intermitentes)
function autoCleanup() {
    const unusedBodies = []; // Recopilar objetos sin referencia
    
    for (const mesh of THREE.Scene.children) {
        if ('physicsBody' in mesh.userData && !mesh.userData.referenced) {
            unusedBodies.push(mesh);
        }
    }
    
    cleanupResources();
}
```

---

## ✅ Criterios de Verificación

- [ ] Mundo Rapier inicializado correctamente con gravedad y colisiones definidas
- [ ] Diferencia entre Fijos, Dinámicos y Cinemáticos funciona (sin errores)
- [ ] Colisiones detectan intersecciones correctamente (event listener: collision/intersected)
- [ ] Cuerpos dinámicos reaccionan a fuerzas externas (impulso/torque)
- [ ] Sync loop Three.js/Rapier mantiene 60+ FPS con precisión de sincronización <1ms
- [ ] No hay leaks de memoria (memory usage estable al final de sesión)

---

**Referencia Oficial:**  
https://rapier.rs/docs/user_guides/javascript/
