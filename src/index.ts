/**
 * GTA Halperiano - MVP Fase 1 (Vite + Three.js + Rapier v0.21)
 * Habitación interactiva 3D con físicas de Rapier
 */

import * as THREE from 'three';
import { World, Vector, Rotation, Quaternion, RigidBodyType } from '@dimforge/rapier3d-compat';
import { Cuboid } from '@dimforge/rapier3d-compat/dist/geometry/shape';
import { ColliderSet, RigidBodyDesc } from '@dimforge/rapier3d-compat/dist/dynamics/rigid_body';
import * as RAPIER from '@dimforge/rapier3d-compat';
// Estado global
let physics: World;
let renderer: THREE.WebGLRenderer;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();
let isDragging = false;

// Controles FPS básicos - Variables globales para teclas
const keys: { [key: string]: boolean } = {};

// Mapa de handle -> mesh para sincronización
const bodyToMeshMap = new Map<number, THREE.Mesh>();

// Arrays globales para acceder a meshes desde funciones de física
const allMeshes: THREE.Mesh[] = [];

// Inicializar física Rapier - v0.21 API (gravedad negativa en Y)
function initPhysics() {
    // Gravedad de 9.8 m/s² hacia abajo
    physics = new World(new Vector(0, -9.8, 0));
    
    console.log('Rapier initialized with gravity Vector(0, -9.8, 0)');
}

// Crear cuerpo físico y añadirlo al mundo (usando createRigidBody con RigidBodyDesc)
function createBody(bodyType: 'static' | 'dynamic' | 'kinematic') {
    // v0.21 API: crear ColliderSet con Shape
    const colliderSet = new ColliderSet();
    const shape = new Cuboid(1, 1, 1); // Forma básica para cuerpos
    colliderSet.addShape(shape);
    
    // Crear RigidBodyDesc usando constructores estáticos que toman solo el tipo de rigid-body
    let body: RigidBodyDesc;
    if (bodyType === 'static') {
        body = RigidBodyDesc.fixed();
    } else if (bodyType === 'dynamic') {
        body = RigidBodyDesc.dynamic(1); // mass = 1
        body.gravityScale = 1;
        body.translationsEnabledX = true;
        body.translationsEnabledY = true;
        body.translationsEnabledZ = true;
    } else {
        body = RigidBodyDesc.kinematicPositionBased(1); // mass = 1
        body.translationsEnabledX = true;
        body.translationsEnabledY = true;
        body.translationsEnabledZ = true;
    }
    
    return physics.createRigidBody(colliderSet, body);
}

// Suelo visual (solo renderizado) y su correspondiente cuerpo físico fijo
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
    
    // Suelo físico: crear rigid body fijo directamente con RigidBodyDesc.fixed()
    const floorHandle = createBody('static');
    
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

// Función auxiliar para crear pared (se usa desde dentro de createWalls)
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
    
    // v0.21 API: crear rigid body con RigidBodyDesc.Fixed para paredes fijas
    const wallHandle = createBody('static');
}

// Crear objeto dinámico (cubo que cae) - v0.21 API
function createDynamicObject(): { mesh: THREE.Mesh, bodyHandle: number | null } {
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
    
    // v0.21 API: crear rigid body dinámico con RigidBodyDesc.Dynamic
    const handle = createBody('dynamic');
    
    bodyToMeshMap.set(handle, mesh);
}

// Función para crear paredes del escenario - duplicado eliminado
function createWalls() {
    // Pared norte (y positivo)
    createWall(10, 3, 50, -10, 2.5, -30, 0x8888FF);
    
    // Pared sur (y negativo)
    createWall(10, 3, 50, -10, 2.5, 30, 0xFF8888);
    
    // Pared este (x positivo)
    createWall(50, 3, 10, 2.5, 2.5, -30, 0x88FF88);
    
    // Pared oeste (x negativo)
    createWall(50, 3, 10, 2.5, 2.5, 30, 0xFF88FF);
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
        const physicalBody = physics.getBody(handle as any);
        if (!physicalBody) return;
        
        // Solo actualizar cuerpos dinámicos (type !== 0 = Fixed/Static)
        if (physicalBody.type() === RigidBodyType.Static) return;
        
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
                const storedBodyId = (intersection.object.userData.bodyId as number);
                const mesh = bodyToMeshMap.get(storedBodyId);
                if (mesh) {
                    // Obtenemos la posición deseada de la proyección 3D del rayo
                    const point = raycaster.ray.at(10);
                    const physicalBody = physics.getBody(storedBodyId as any);
                    if (physicalBody) {
                        // Actualizar posición física sin rotación (arrastre simple)
                        physicalBody.setPositionAndQuaternion(new THREE.Vector3(point.x, 2, point.z), new Quaternion());
                    }
                }
            }
        }
    }
}

// Manejar teclas para controles FPS
function onKeyDown(event: KeyboardEvent) {
    keys[event.code] = true;
    
    switch (event.code) {
        case 'KeyW':
            camera.position.z -= 0.1;
            break;
        case 'KeyS':
            camera.position.z += 0.1;
            break;
        case 'KeyA':
            camera.position.x -= 0.1;
            break;
        case 'KeyD':
            camera.position.x += 0.1;
            break;
        case 'Space':
            camera.position.y += 0.1;
            break;
    }
}

function onKeyUp(event: KeyboardEvent) {
    keys[event.code] = false;
}

// Manejar redimensionamiento de ventana
function onResize() {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
}

// Eventos
window.addEventListener('mousemove', onMouseMove);
window.addEventListener('resize', onResize);
window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);

// Ejecutar configuración inicial cuando el módulo se carga
function setup() {
    // Iniciar física
    initPhysics();
    
    // Crear escena básica
    createBasicScene();
    
    // Crear jugador y obstáculos
    createPlayer();
    createObstacles();
    
    // Render loop
    animate(0);
}

// Exportar para main.ts
export default setup;
