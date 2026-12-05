/**
 * GTA Halperiano - MVP Fase 1
 * Habitación interactiva 3D con físicas de Rapier
 */

import * as THREE from 'three';
import Rapier from '@dimforge/rapier3d-compat';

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

// Mapa de body -> mesh para sincronización
const bodyToMeshMap = new Map<number, THREE.Mesh>();

// Inicializar física Rapier
function initPhysics() {
    // Gravedad negativa hacia abajo (y positivo apunta arriba en Rapier)
    const gravity = new Rapier.Vector3(0, -9.81, 0);
    physics = new Rapier.World(gravity);
}

// Crear suelo físico y visual
function createFloor() {
    // Suelo estático (no interactúa con gravedad)
    const floorBody = physics.createRigidBody(new Rapier.RigidBodyDesc.fixed());
    
    // Suelo visual (50x50)
    const geometry = new THREE.PlaneGeometry(50, 50);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0x8B4513,
        roughness: 0.8
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0; // Nivel del suelo
    scene.add(mesh);
    
    // Asociar body con mesh para sincronización
    bodyToMeshMap.set(bodyHandle, mesh);
}

// Crear paredes
function createWalls() {
    const wallThickness = 1;
    const wallHeight = 8;
    const wallWidth = 40;
    
    // Crear visuales (paredes) primero
    const colors = [0x808080, 0x5D4037, 0x2F4F4F, 0xDAA520];
    const geometry = new THREE.BoxGeometry(wallWidth, wallHeight, wallThickness);
    
    // Pared frontal
    const frontMesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ 
        color: colors[0],
        roughness: 0.8
    }));
    frontMesh.position.set(0, wallHeight / 2, -wallWidth / 2);
    scene.add(frontMesh);
    
    // Pared lateral derecha
    const rightMesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ 
        color: colors[1],
        roughness: 0.8
    }));
    rightMesh.position.set(wallWidth / 2, wallHeight / 2, 0);
    scene.add(rightMesh);
    
    // Pared trasera
    const backMesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ 
        color: colors[2],
        roughness: 0.8
    }));
    backMesh.position.set(0, wallHeight / 2, wallWidth / 2);
    scene.add(backMesh);
    
    // Pared lateral izquierda
    const leftMesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ 
        color: colors[3],
        roughness: 0.8
    }));
    leftMesh.position.set(-wallWidth / 2, wallHeight / 2, 0);
    scene.add(leftMesh);
    
    // Crear cuerpos físicos para paredes (estáticas) - v0.21 API
    const frontBodyHandle = physics.createRigidBody(new Rapier.RigidBodyDesc.fixed());
    bodyToMeshMap.set(frontBodyHandle, frontMesh);
    
    const rightBodyHandle = physics.createRigidBody(new Rapier.RigidBodyDesc.fixed());
    bodyToMeshMap.set(rightBodyHandle, rightMesh);
    
    const backBodyHandle = physics.createRigidBody(new Rapier.RigidBodyDesc.fixed());
    bodyToMeshMap.set(backBodyHandle, backMesh);
    
    const leftBodyHandle = physics.createRigidBody(new Rapier.RigidBodyDesc.fixed());
    bodyToMeshMap.set(leftBodyHandle, leftMesh);
}

// Crear objeto dinámico (cubo que cae)
function createDynamicObject() {
    const size = 1.5;
    
    // Cubo físico con masa (dinámico) - v0.21 API
    const physicsBodyHandle = physics.createRigidBody(new Rapier.RigidBodyDesc.dynamic({ mass: 5 }));

    
    // Cubo visual
    const geometry = new THREE.BoxGeometry(size, size, size);
    const material = new THREE.MeshStandardMaterial({ 
        color: 0xFF6347,
        roughness: 0.5
    });
    const mesh = new THREE.Mesh(geometry, material);
    
    // Posición inicial en el aire
    mesh.position.set(-10, 4, -10);
    scene.add(mesh);
    
    // Asociar body con mesh para sincronización - usar handle number
    bodyToMeshMap.set(physicsBodyHandle, mesh);
    
    return { 
        body: physicsBodyHandle, 
        mesh 
    };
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
    scene.add(dynamicObj.mesh);
}

// Render Loop
function animate(time: number) {
    requestAnimationFrame(animate);
    
    // Actualizar física Rapier (60 fps) - EventQueue vacío es válido
    physics.step();
    
    // Sincronizar cuerpos visuales con físicos
    // Método correcto v0.21: usar world.getAll() para obtener todos los bodies
    const bodies = physics.getAll();
    
    for (const body of bodies) {
        if (body.type === 1) continue; // 1 = Fixed, saltar estáticos
        
        // Obtener posición y rotación del cuerpo
        const positionAndQuaternions = body.getWorldPositionAndQuaternion();
        
        // Buscar el mesh visual correspondiente en el mapa
        const mesh = bodyToMeshMap.get(Number(body));
        if (mesh) {
            mesh.position.copy(positionAndQuaternions.position);
            mesh.quaternion.copy(positionAndQuaternions.quaternion);
        }
    }
    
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
                // Mover el objeto visual hacia el mouse
                const direction = new THREE.Vector3();
                direction.subVectors(camera.position, intersection.point);
                direction.y += 1;
                direction.normalize();
                
                const dragDistance = 5;
                const targetPoint = intersection.point.clone().add(direction.clone().multiplyScalar(dragDistance));
                
                // Mover el objeto visual - bodyId es número, no string
                const mesh = bodyToMeshMap.get(intersection.object.userData.bodyId);
                if (mesh) {
                    mesh.position.copy(targetPoint);
                    mesh.rotation.set(0, 0, 0);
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
    
    // Soltar objeto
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
