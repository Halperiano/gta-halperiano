/**
 * GTA Halperiano - MVP Fase 1 (Vite + Three.js + Rapier v0.21)
 * Habitación interactiva 3D con físicas de Rapier
 */

import * as THREE from 'three';
import * as Rapier from '@dimforge/rapier3d-compat';

// Estado global
let physics: Rapier.World;
let renderer: THREE.WebGLRenderer;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();
let isDragging = false;

// Controles FPS básicos - Variables globales para teclas
const keys: { [key: string]: boolean } = {};

// Mapa de handle -> mesh para sincronización
const bodyToMeshMap = new Map<Rapier.RigidBodyHandle, THREE.Mesh>();

// Arrays globales para acceder a meshes desde funciones de física
const allMeshes: THREE.Mesh[] = [];

// Inicializar física Rapier - v0.21 API (gravedad negativa en Y)
function initPhysics() {
    // Gravedad de 9.8 m/s² hacia abajo - RawVector sin constructor
    physics = new Rapier.World(new Rapier.RawVector(0, -9.8, 0));
    
    console.log('Rapier initialized with gravity RawVector(0, -9.8, 0)');
}

// Crear cuerpo físico y añadirlo al mundo (usando createRigidBody)
function createBody(bodyType: 'static' | 'dynamic' | 'kinematic') {
    const handle = physics.createRigidBody({
        rigidBodyDesc: {
            type: bodyType as any,
            translation: new Rapier.Vector(0, 0, 0),
            rotation: new Rapier.Rotation(),
            massPropsMode: Rapier.MassPropsMode.InertiaTensorFromShape,
            mass: 1.0,
            centerOfMass: new Rapier.Vector3(0, 0, 0),
            principalAngularInertia: new Rapier.Vector3(1, 1, 1),
            angularInertiaFrame: { axis: new Rapier.Vector3(1, 0, 0) },
            density: 1.0,
            friction: 0.2,
            restitution: 0.5,
            frictionCombineRule: Rapier.FrictionCombineRule.SumAsAverage,
            restitutionCombineRule: Rapier.RestitutionCombineRule.Min,
            isSensor: false,
            collisionGroups: { bitMask: 1 },
            solverGroups: { bitMask: 1 }
        },
        shape: new RawShape.Box(0.5, 0.5, 0.5) // Shape directa v0.21
    });
    
    console.log(`Created ${bodyType} body with handle ${handle}`);
    return handle;
}

// Crear colisionista para un cuerpo (usando createCollider) - v0.21 API
function createCollider(handle: Rapier.RigidBodyHandle, shapeDesc: any) {
    const colliderHandle = physics.createCollider({
        rigidBodyHandle: handle,
        collisionShape: new Rapier.RawShape.fromBox(new Rapier.RawVector(0, 0, 0), new RawShape.Box(shapeDesc.hx, shapeDesc.hy, shapeDesc.hz)),
        frictionCombineRule: Rapier.FrictionCombineRule.SumAsAverage,
    });
    
    console.log(`Created collider for body ${handle}`);
    return colliderHandle;
}

// Suelo visual (solo renderizado)
// Crear suelo físico y visual - usando v0.21 API con shapes directas
function createFloor() {
    // Suelo visual primero (50x50)
    const geometry = new THREE.PlaneGeometry(50, 50);
    const material = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.8 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0; // Nivel del suelo (y=0 en Rapier)
    scene.add(mesh);
    
    // Guardar mesh en array global
    allMeshes.push(mesh);
    
    // Suelo físico: crear rigid body fijo directamente con shape
    const floorHandle = physics.createRigidBody({
        rigidBodyDesc: {
            type: Rapier.RigidBodyType.Fixed,
            translation: new Rapier.Vector(0, 0, 0),
            rotation: new Rapier.Rotation(),
            massPropsMode: Rapier.MassPropsMode.InertiaTensorFromShape,
            mass: 999999, // Masa muy alta para simular cuerpo fijo
            centerOfMass: new Rapier.Vector3(0, 0, 0),
            principalAngularInertia: new Rapier.Vector3(1000000, 1000000, 1000000),
            angularInertiaFrame: { axis: new Rapier.Vector3(1, 0, 0) },
            density: 999,
            friction: 0.5,
            restitution: 0.0,
            frictionCombineRule: Rapier.FrictionCombineRule.SumAsAverage,
            restitutionCombineRule: Rapier.RestitutionCombineRule.Min,
            isSensor: false,
            collisionGroups: { bitMask: 1 },
            solverGroups: { bitMask: 1 }
        },
        shape: new RawShape.cuboid(50, 0.1, 50) // Shape directa v0.21
    });
    
    bodyToMeshMap.set(floorHandle, mesh);
}

// Crear jugador con controles FPS - v0.21 API
function createPlayer() {
    const playerHandle = createBody('dynamic');
    
    // Agregar mesh visual (cuerpo)
    const geometry = new THREE.BoxGeometry(0.5, 1.8, 0.7);
    const material = new THREE.MeshStandardMaterial({ color: 0x00FF00 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(2, 0.9, -2);
    
    bodyToMeshMap.set(playerHandle, mesh);
    allMeshes.push(mesh);
    
    scene.add(mesh);
    
    console.log('Player created');
}

// Crear obstáculos para interacción - v0.21 API
function createObstacles() {
    const obstacles: THREE.Mesh[] = [];
    const positions = [
        [-4, 0.5, -2],
        [-4, 0.5, 2],
        [4, 0.5, -2],
        [4, 0.5, 2]
    ];
    
    for (const pos of positions) {
        const obsHandle = createBody('dynamic');
        
        // Agregar mesh visual (cajas de obstáculo)
        const geometry = new THREE.BoxGeometry(1, 1.5, 1);
        const material = new THREE.MeshStandardMaterial({ color: 0xFF0000 });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(pos[0], pos[1], pos[2]);
        
        bodyToMeshMap.set(obsHandle, mesh);
        allMeshes.push(mesh);
        
        scene.add(mesh);
        obstacles.push(mesh);
    }
    
    console.log(`${obstacles.length} obstacles created`);
}




// Crear paredes usando v0.21 API (shapes directas + world.createCollider())
function createWalls() {
    const wallThickness = 1;
    const wallHeight = 8;
    const wallWidth = 40;
    
    // Colores para cada pared
    const colors = [0x808080, 0x5D4037, 0x2F4F4F, 0xDAA520];
    
    // Pared frontal
    const frontMesh = createWall(wallWidth, wallHeight, wallThickness, 0, wallHeight / 2, -wallWidth / 2, colors[0]);
    
    // Pared lateral derecha
    const rightMesh = createWall(wallThickness, wallHeight, wallWidth, wallWidth / 2, wallHeight / 2, 0, colors[1]);
    
    // Pared trasera
    const backMesh = createWall(wallWidth, wallHeight, wallThickness, 0, wallHeight / 2, wallWidth / 2, colors[2]);
    
    // Pared lateral izquierda
    const leftMesh = createWall(wallThickness, wallHeight, wallWidth, -wallWidth / 2, wallHeight / 2, 0, colors[3]);
    
    scene.add([frontMesh, rightMesh, backMesh, leftMesh]);
    
    // Guardar meshes en array global
    allMeshes.push(frontMesh, rightMesh, backMesh, leftMesh);
}

// Función auxiliar para crear pared
function createWall(w: number, h: number, d: number, x: number, y: number, z: number, color: number): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshStandardMaterial({ 
        color: color,
        roughness: 0.8
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    
    // Guardar mesh en array global
    allMeshes.push(mesh);
    
    // v0.21 API: shape directa cuboid() + world.createCollider() para paredes fijas
    const bodyHandle = physics.createRigidBody({
        rigidBodyDesc: {
            type: Rapier.RigidBodyType.Fixed,
            translation: new RawVector(0, 0, 0),
            rotation: new RawRotation(),
            massPropsMode: Rapier.MassPropsMode.InertiaTensorFromShape,
            mass: 999999, // Masa muy alta para simular cuerpo fijo
            centerOfMass: new RawVector3(0, 0, 0),
            principalAngularInertia: new RawVector3(1000000, 1000000, 1000000),
            angularInertiaFrame: { axis: new RawVector3(1, 0, 0) },
            density: 999,
            friction: 0.5,
            restitution: 0.0,
            frictionCombineRule: Rapier.FrictionCombineRule.SumAsAverage,
            restitutionCombineRule: Rapier.RestitutionCombineRule.Min,
            isSensor: false,
            collisionGroups: { bitMask: 1 },
            solverGroups: { bitMask: 1 }
        },
        shape: new RawShape.cuboid(w, h, d) // Shape directa v0.21
    });
    
    // Guardar el handle para sincronización visual
    if (collider && collider.parentBody) {
        const rigidBody = physics.get(collider.parentBody);
        if (rigidBody) {
            rigidBody.setBodyType(Rapier.RigidBodyType.Fixed);
        }
    }
}

// Crear objeto dinámico (cubo que cae) - v0.21 API: RigidBodyDesc.dynamic() + world.createCollider()
function createDynamicObject(): { mesh: THREE.Mesh, bodyHandle: Rapier.RigidBodyHandle | null } {
    const size = 1.5;
    
    // Cubo visual primero
    const geometry = new THREE.BoxGeometry(size, size, size);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0xFF6347,
        roughness: 0.5
    });
    const mesh = new THREE.Mesh(geometry, material);
    
    // Posición inicial en el aire (y=2 para que caiga al suelo)
    mesh.position.set(-10, 2, -10);
    scene.add(mesh);
    
    // Guardar mesh en array global
    allMeshes.push(mesh);
    
    // v0.21 API: createRigidBody directo con shape + bodyType 'dynamic'
    const handle = physics.createRigidBody({
        rigidBodyDesc: {
            type: Rapier.RigidBodyType.Dynamic,
            translation: new RawVector(-10, 2, -10),
            rotation: new RawRotation(),
            massPropsMode: Rapier.MassPropsMode.Density,
            mass: 1.0,
            centerOfMass: new RawVector3(0, 0, 0),
            principalAngularInertia: new RawVector3(1, 1, 1),
            angularInertiaFrame: { axis: new RawVector3(0, 1, 0) },
            density: 500,
            friction: 0.5,
            restitution: 0.0,
            frictionCombineRule: Rapier.FrictionCombineRule.SumAsAverage,
            restitutionCombineRule: Rapier.RestitutionCombineRule.Min,
            isSensor: false,
            collisionGroups: { bitMask: 1 },
            solverGroups: { bitMask: 1 }
        },
        shape: new RawShape.Cuboid(size, size, size) // Shape directa v0.21
    });
    
    bodyToMeshMap.set(handle, mesh);
}

// Escenario básico
function createBasicScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // Cielo azul
    
    // Cámara TPS por defecto
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 4, 8);
    
    // Iluminación
    const ambientLight = new THREE.AmbientLight(0x404040, 1);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xFFFFFF, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    // Crear elementos del escenario
    createFloor();
    createWalls();
    
    // Añadir objeto dinámico
    const dynamicObj = createDynamicObject();
    if (dynamicObj.bodyHandle !== null) {
        bodyToMeshMap.set(dynamicObj.bodyHandle, dynamicObj.mesh);
    }
}

// Render Loop
function animate(time: number) {
    requestAnimationFrame(animate);
    
    // Actualizar física Rapier (60 fps)
    physics.step(1 / 60);
    
    // Sincronizar cuerpos visuales con físicos usando bodyToMeshMap
    bodyToMeshMap.forEach((mesh, handle) => {
        const physicalBody = physics.get(handle);
        if (!physicalBody) return;
        
        // Solo actualizar cuerpos dinámicos (type !== 1 = Fixed)
        if (physicalBody.type === Rapier.RigidBodyType.Fixed) return;
        
        // Obtener posición y rotación del cuerpo físico
        const positionAndQuaternions = physicalBody.getWorldPositionAndQuaternion();
        
        // Actualizar el mesh visual
        mesh.position.copy(positionAndQuaternions.position);
        mesh.quaternion.copy(positionAndQuaternions.quaternion);
    });
    
    // Renderizado
    renderer.render(scene, camera);
}

// Manejar movimiento del mouse para cámara FPS/TPS
function onMouseMove(event: MouseEvent) {
    event.preventDefault();
    const canvas = renderer.domElement;
    mouse.x = (event.clientX / canvas.width) * 2 - 1;
    mouse.y = -(event.clientY / canvas.height) * 2 + 1;
    
    if (!isDragging) {
        // TPS: rotar alrededor del objeto central
        const distance = 6.0;
        
        // Cambiar a cámara FPS con tecla F
        if (keys['KeyF'] || keys['f']) {
            camera.position.set(-8, 1.7, 6);
            camera.lookAt(0, 2, -4);
        } else {
            // TPS: rotar alrededor del centro
            const targetPosition = new THREE.Vector3(0, 4, distance);
            
            // Calcular rotación basada en el mouse
            const angleY = -mouse.x;
            const angleX = Math.max(-Math.PI / 4, Math.min(Math.PI / 4, mouse.y));
            
            targetPosition.applyAxisAngle(new THREE.Vector3(1, 0, 0), angleX);
            targetPosition.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleY);
            
            camera.position.copy(targetPosition);
            camera.lookAt(0, 2, -4);
        }
    } else {
        // Arrastrar objeto usando Raycaster
        raycaster.setFromCamera(mouse, camera);
        
        // Obtener intersecciones
        const intersections = raycaster.intersectObjects(scene.children);
        for (const intersection of intersections) {
            if (intersection.object.userData?.bodyId !== undefined) {
                // Mover el objeto visual hacia el mouse - obtener handle del body almacenado en userData.bodyId
                const storedBodyId = (intersection.object.userData.bodyId as Rapier.RigidBodyHandle);
                const mesh = bodyToMeshMap.get(storedBodyId);
                if (mesh) {
                    // Mover el objeto visual
                    mesh.position.copy(intersection.point.clone().add(new THREE.Vector3(0, 1, 0).multiplyScalar(5)));
                    mesh.rotation.set(0, 0, 0);
                    
                    // Actualizar cuerpo físico en tiempo real
                    const physicalBody = physics.get(storedBodyId);
                    if (physicalBody) {
                        physicalBody.translate(new THREE.Vector3(0, 1, 0).multiplyScalar(5));
                    }
                }
            }
        }
    }
}

// Manejar teclado
window.addEventListener('keydown', (e: KeyboardEvent) => {
    keys[e.code] = true;
    
    // Capturar con mouse izquierdo para arrastrar objeto
    if (e.code === 'KeyE' || e.code === 'Digit5') {
        isDragging = true;
    }
});

window.addEventListener('keyup', (e: KeyboardEvent) => {
    keys[e.code] = false;
    
    // Soltar objeto - dejar que la gravedad lo mueva
    if (e.code === 'KeyE' || e.code === 'Digit5') {
        isDragging = false;
    }
});

// Setup inicial - Inicializa renderer y escena
export default function setup() {
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    
    // Agregar renderer al DOM
    const canvas = document.getElementById('app') as HTMLCanvasElement;
    if (canvas) {
        canvas.parentElement?.appendChild(renderer.domElement);
    } else {
        console.error('Canvas #app no encontrado');
    }
    
    // Ajustar cámara inicial
    camera.position.set(0, 4, 8);
    camera.lookAt(0, 2, -4);
    
    // Inicializar escena
    createBasicScene();
    initPhysics();
    
    // Loop de animación
    animate(0);
}

// Manejar resize de ventana
window.addEventListener('resize', () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
});
