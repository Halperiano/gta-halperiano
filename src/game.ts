// ===========================================
// Importaciones - Node.js modules (no CDN)
// Usamos CommonJS syntax para evitar problemas con @dimforge/rapier3d-compat
// ===========================================

// ===========================================
// Importaciones - Módulos ES (no CommonJS)
// Rapier v0.21 usa módulos ES, así que usamos syntax correcta
// ===========================================

import * as THREE from 'three';
import { Scene, PerspectiveCamera, WebGLRenderer } from 'three';
// Rapier v0.21: Usar tipos ES module - los nombres son "RAPIER" (no World) y las clases están exportadas diferentemente
import RAPIER, { createWorld, MassProperties, MassAndInertia, StaticBodyBuilder } from '@dimforge/rapier3d-compat';

// ===========================================
// Variables globales - THREE.js + Rapier
// ===========================================

let scene: Scene;
let camera: PerspectiveCamera;
let renderer: WebGLRenderer;
let container: HTMLElement = null as unknown as HTMLElement;

// Rapier world and bodies - using RAPIER types from node_modules
let rapierWorld: any; // Type defined by createWorld return
let staticBodyRef: any; // Static body reference (RAPIER type)

// Camera sensor for free movement
let cameraSensor: any; // RAPIER Sensor type

// Three.js objects mapped to Rapier bodies
const dynamicMeshes = [];
const rapierBodies = new Map<any, any>(); // Dynamic body references

// Input state for controls
const input = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
};

// Camera speed and sensitivity
const cameraSpeed = 15;
const cameraSensitivity = 0.002;
const verticalSpeed = 15;

// FPS tracking
let frameTime = 0;
let lastFrameTime = 0;

// ===========================================
// Iluminación mejorada
// ===========================================

function setupImprovedLighting() {
    const ambientLight = new THREE.HemisphereLight(0x87ceeb, 0x4a5568, 0.6);
    scene.background = new THREE.Color(0x12121e);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight(0xffdfba, 1.2);
    sunLight.position.set(15, 30, 20);
    sunLight.castShadow = true;
    // Shadow configuration
    const d = 75;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.mapSize.width = Math.min(2048, renderer.domElement.clientWidth);
    sunLight.shadow.mapSize.height = Math.min(2048, renderer.domElement.clientHeight);
    scene.add(sunLight);
    const fillLight = new THREE.PointLight(0x6b7c93, 0.4, 50);
    fillLight.position.set(-5, 10, -5);
    scene.add(fillLight);
}

// ===========================================
// Iluminación mejorada
// ===========================================

function setupImprovedLighting() {
    const ambientLight = new THREE.HemisphereLight(0x87ceeb, 0x4a5568, 0.6);
    scene.background = new THREE.Color(0x12121e);
    scene.add(ambientLight);
    const sunLight = new THREE.DirectionalLight(0xffdfba, 1.2);
    sunLight.position.set(15, 30, 20);
    sunLight.castShadow = true;
    // Shadow configuration
    const d = 75;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.mapSize.width = Math.min(2048, renderer.domElement.clientWidth);
    sunLight.shadow.mapSize.height = Math.min(2048, renderer.domElement.clientHeight);
    scene.add(sunLight);
}

// ===========================================
// Crear caja con geometría correcta
// ===========================================

function createBox(x: number, y: number, z: number, color: number): THREE.Mesh {
    // Suelo - plano con borde visible
    const floorGeometry = new THREE.PlaneGeometry(roomSize, roomSize);
    const floorMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a5568,
        roughness: 0.8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
    });
    const floorMesh = new THREE.Mesh(floorGeometry, floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);
    // Suelo con textura de grid sutil
    const gridHelper = new THREE.GridHelper(roomSize, 30, 0x8194aa, 0x3d4a5c);
    gridHelper.position.y = -0.05;
    gridHelper.position.z = 0;
    scene.add(gridHelper);
    // Paredes transparentes alrededor
    const wallThickness = 2;
    const wallHeight = 12;
    for (let side = 0; side < 4; side++) {
        const xRange = roomSize / 2 - wallThickness;
        const wallGeometry = new THREE.BoxGeometry(wallThickness, wallHeight, wallThickness);
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0x2d3748,
            roughness: 0.6,
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide
        });
        switch (side) {
            case 0: // North wall (front - z positive)
                const walls = new THREE.Group();
                const leftWall = new THREE.Mesh(wallGeometry, wallMaterial);
                const rightWall = new THREE.Mesh(wallGeometry, wallMaterial);
                leftWall.position.set(-xRange / 2, wallHeight / 2, xRange / 2 - wallThickness / 2);
                rightWall.position.set(xRange / 2, wallHeight / 2, xRange / 2 - wallThickness / 2);
                walls.add(leftWall);
                walls.add(rightWall);
                scene.add(walls);
                break;
            case 1: // South wall (back - z negative)
                const southWalls = new THREE.Group();
                const southLeft = new THREE.Mesh(wallGeometry, wallMaterial);
                const southRight = new THREE.Mesh(wallGeometry, wallMaterial);
                southLeft.position.set(-xRange / 2, wallHeight / 2, -xRange / 2 + wallThickness / 2);
                southRight.position.set(xRange / 2, wallHeight / 2, -xRange / 2 + wallThickness / 2);
                southWalls.add(southLeft);
                southWalls.add(southRight);
                scene.add(southWalls);
                break;
            case 2: // West wall (left - x negative)
                const westWall = new THREE.Mesh(wallGeometry, wallMaterial);
                westWall.position.set(-xRange / 2 + wallThickness / 2, wallHeight / 2, 0);
                scene.add(westWall);
                break;
            case 3: // East wall (right - x positive)
                const eastWall = new THREE.Mesh(wallGeometry, wallMaterial);
                eastWall.position.set(xRange / 2 - wallThickness / 2, wallHeight / 2, 0);
                scene.add(eastWall);
                break;
        }
    }
    // Paredes delanteras y traseras (completas)
    const backWalls = new THREE.Group();
    const backLeft = new THREE.Mesh(wallGeometry, wallMaterial);
    const backRight = new THREE.Mesh(wallGeometry, wallMaterial);
    backLeft.position.set(-xRange / 2 + wallThickness / 2, wallHeight / 2, -roomSize / 2);
    backRight.position.set(xRange / 2 - wallThickness / 2, wallHeight / 2, -roomSize / 2);
    backWalls.add(backLeft);
    backWalls.add(backRight);
    scene.add(backWalls);
}

// ===========================================
// Control de cámara WASD/Mouse/ESPACIAL
// ===========================================

function setupCameraControls() {
    // Posición inicial
    const initialPos = new THREE.Vector3(-8, 8, 10);
    camera.position.copy(initialPos);
    camera.lookAt(0, 2, 0);
    // Mouse click para cambiar de cámara isométrica a free
    let isFreeCamera = false;
    const overlay = document.querySelector('.ui-overlay');
    const textElement = overlay?.querySelector('p');
    document.addEventListener('click', async () => {
        isFreeCamera = !isFreeCamera;
        if (textElement) {
            await new Promise(r => setTimeout(r, 10)); // Esperar renderizado del DOM
            if (isFreeCamera) {
                textElement.textContent = 'Click para volver a vista isométrica';
            } else {
                textElement.textContent = 'Click para cambiar a vista free';
            }
        }
    }, { once: true });
    // Event listeners para teclado
    document.addEventListener('keydown', (e) => {
        const key = e.code.toLowerCase();
        switch (key) {
            case 'w':
                input.forward = true;
                break;
            case 's':
                input.backward = true;
                break;
            case 'a':
                input.left = true;
                break;
            case 'd':
                input.right = true;
                break;
            case ' ':
                input.up = true;
                if (camera.position.y < 20) {
                    camera.position.x += 10;
                    camera.lookAt(0, 2, 0);
                }
                break;
            case 'shift':
                input.down = true;
                break;
        }
    });
    document.addEventListener('keyup', (e) => {
        const key = e.code.toLowerCase();
        switch (key) {
            case 'w':
                input.forward = false;
                break;
            case 's':
                input.backward = false;
                break;
            case 'a':
                input.left = false;
                break;
            case 'd':
                input.right = false;
                break;
            case ' ':
                input.up = false;
                break;
            case 'shift':
                input.down = false;
                break;
        }
    });
    // Event listener para resize
    window.addEventListener('resize', (e) => {
        if (!camera || !renderer || !container)
            return;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
        sunLight.shadow.mapSize.width = Math.min(2048, container.clientWidth);
        sunLight.shadow.mapSize.height = Math.min(2048, container.clientHeight);
    });
    // ===========================================
    // Animación loop principal
    // ===========================================
    function animate() {
        requestAnimationFrame(animate);
        // Actualizar física (Rapier)
        rapierWorld.step();
        // Movimiento de cámara basado en WASD
        if (!isFreeCamera && cameraSensor) {
            const forward = new THREE.Vector3(0, 0, -1);
            const right = new THREE.Vector3(1, 0, 0);
            const direction = new THREE.Vector3();
            const rotatedDirection = new THREE.Vector3();
            forward.applyQuaternion(camera.quaternion);
            if (input.forward) {
                direction.copy(forward).normalize().multiplyScalar(cameraSpeed * 0.1);
                camera.position.add(direction);
            }
            if (input.backward) {
                direction.copy(forward).normalize().multiplyScalar(-cameraSpeed * 0.1);
                camera.position.add(direction);
            }
            if (input.left || input.right) {
                rotatedDirection.copy(forward).applyQuaternion(camera.quaternion);
                if (input.left) {
                    rotatedDirection.negate();
                    rotatedDirection.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
                }
                else {
                    rotatedDirection.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
                }
                camera.position.add(rotatedDirection.multiplyScalar(cameraSpeed * 0.1));
            }
            // Movimiento vertical
            if (input.up) {
                camera.position.y += verticalSpeed * 0.05;
                const lookTarget = new THREE.Vector3(0, 2, 0);
                camera.lookAt(lookTarget);
            }
            else if (input.down && camera.position.y > 1) {
                camera.position.y -= verticalSpeed * 0.05;
            }
            // Actualizar sensor de Rapier
            const sensorPos = new THREE.Vector3(camera.position.x, camera.position.y - 2, camera.position.z);
            cameraSensor.setPosition(new THREE.Vector3(sensorPos.x, sensorPos.y, sensorPos.z), [0, 0]);
        }
        else {
            // Vista isométrica simple
            if (input.forward) {
                const lookTarget = new THREE.Vector3(0, 2, 0);
                const direction = new THREE.Vector3().subVectors(lookTarget, camera.position).normalize();
                camera.position.add(direction.multiplyScalar(cameraSpeed * 0.1));
            }
            if (input.backward) {
                const lookTarget = new THREE.Vector3(0, 2, 0);
                const direction = new THREE.Vector3().subVectors(camera.position, lookTarget).normalize();
                camera.position.add(direction.multiplyScalar(cameraSpeed * 0.1));
            }
        }
        // Renderizado Three.js
        renderer.render(scene, camera);
        // Tracking de FPS
        frameTime += 1 / 60;
        lastFrameTime = frameTime;
    }
    animate();
}

// ===========================================
// Exportar función onLoad
// ===========================================

export const onLoad = () => {
    try {
        console.log('Iniciando física Rapier + Three.js...');
        // Inicializar iluminación
        setupImprovedLighting();
        // Crear escena
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x12121e);
        // Cámara con vista isométrica inicial
        camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 2000);
        // Renderizador WebGL
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container?.appendChild(renderer.domElement);
        // Crear el mundo de física Rapier
        const gravity = [0, -9.81, 0];
        rapierWorld = createWorld({
            gravity: gravity,
            stepTime: 1 / 60,
        });
        console.log('Mundo Rapier creado (gravedad:', gravity, ')');
        // Crear objeto estático (suelo plano infinito) usando StaticBodyBuilder
        const staticBodyBuilder = RAPIER.createStaticBody();
        // No methods like setGravity in v0.21 - need to use different approach
        // The gravity is applied when creating the world, not the body
        // Crear un sensor plano para el suelo (más ligero y sin colisiones activas)
        const floorSensorPos = new THREE.Vector3(0, 2.5, 0);
        cameraSensor = rapierWorld.createSensor(new THREE.Vector3(0, 0, 0), {
            translation: floorSensorPos,
            scale: [1000, 1000, 1000], // Plano casi infinito
            rotation: new THREE.Euler() // Rotación nula
        });
        // Crear objetos dinámicos (cubos)
        const colors = ['#ef4444', '#3b82f6', '#10b981', '#8b5cf6', '#f59e0b'];
        for (let i = 0; i < 5; i++) {
            const size = 2 + Math.random() * 1.5;
            const x = (Math.random() - 0.5) * 15;
            const z = (Math.random() - 0.5) * 15;
            const yHeight = 2 + Math.random() * 4;
            // Mesh Three.js
            const cubeGeometry = new THREE.BoxGeometry(size, size, size);
            const cubeMaterial = new THREE.MeshStandardMaterial({
                color: getHexColor(colors[i]),
                roughness: 0.5,
                metalness: 0.3,
                transparent: false
            });
            const cubeMesh = new THREE.Mesh(cubeGeometry, cubeMaterial);
            cubeMesh.position.set(x, yHeight, z);
            cubeMesh.castShadow = true;
            cubeMesh.receiveShadow = true;
            scene.add(cubeMesh);
            // Rigid body Rapier
            const options = { mass: 1 + Math.random() * 0.5 };
            const rigidBody = rapierWorld.createDynamicBody(options);
            if (rigidBody && typeof rigidBody.getTranslation === 'function') {
                const translationBuilder = new MassAndInertia.Builder();
                translationBuilder.setMass(options.mass);
                // Construir caja usando MassProperties
                const massProps = new MassProperties();
                const boxSize = [size / 2, size / 2, size / 2];
                massProps.createBox(boxSize[0], boxSize[1], boxSize[2]);
                const inertiaBuilder = new MassAndInertia.Builder();
                inertiaBuilder.fromMassProperties(massProps);
                rigidBody.setTranslation(cubeMesh.position.clone());
                rigidBody.setInertia(inertiaBuilder.build(), new THREE.Euler());
                // Mapear mesh y body
                const bodyRef = rigidBody;
                rapierBodies.set(i + 2, { mesh: cubeMesh, bodyRef });
            }
            else {
                console.error('Error al crear cuerpo dinámico');
            }
            dynamicMeshes.push(cubeMesh);
        }
        // Crear un cubo grande inicial que caerá
        const largeCubeSize = 3;
        const largeX = (Math.random() - 0.5) * 8;
        const largeZ = (Math.random() - 0.5) * 8;
        const largeCubeGeometry = new THREE.BoxGeometry(largeCubeSize, largeCubeSize, largeCubeSize);
        const largeCubeMaterial = new THREE.MeshStandardMaterial({
            color: 0xef4444,
            roughness: 0.4,
            metalness: 0.4,
            transparent: false
        });
        const largeCubeMesh = new THREE.Mesh(largeCubeGeometry, largeCubeMaterial);
        largeCubeMesh.position.set(largeX, 12, largeZ);
        largeCubeMesh.castShadow = true;
        largeCubeMesh.receiveShadow = true;
        scene.add(largeCubeMesh);
        // Añadir un poco de fuerza inicial
        largeCubeMesh.material.emissive = new THREE.Color(0x331111);
        const largeBodyOptions = { mass: 2 };
        const largeBody = rapierWorld.createDynamicBody(largeBodyOptions);
        if (largeBody && typeof largeBody.getTranslation === 'function') {
            const translationBuilder = new MassAndInertia.Builder();
            translationBuilder.setMass(2);
            // Construir caja para el cubo grande
            const massProps = new MassProperties();
            const largeBoxSize = [largeCubeSize / 2, largeCubeSize / 2, largeCubeSize / 2];
            massProps.createBox(largeBoxSize[0], largeBoxSize[1], largeBoxSize[2]);
            const inertiaBuilder = new MassAndInertia.Builder();
            inertiaBuilder.fromMassProperties(massProps);
            largeBody.setTranslation(largeCubeMesh.position.clone());
            largeBody.setInertia(inertiaBuilder.build(), new THREE.Euler());
            const bodyRef = largeBody;
            rapierBodies.set(1, { mesh: largeCubeMesh, bodyRef });
        }
        else {
            console.error('Error al crear cuerpo dinámico grande');
        }
        // ===========================================
        // Sincronizar meshes con rigid bodies
        // ===========================================
        function syncMeshes() {
            rapierBodies.forEach(({ mesh, bodyRef }) => {
                if (mesh && bodyRef && bodyRef.getTranslation) {
                    const translation = bodyRef.getTranslation();
                    const quaternion = bodyRef.getRotation();
                    mesh.position.set(translation[0], translation[1], translation[2]);
                    // Transformar quaternion Rapier (x, y, z, w) a Three.js
                    if (quaternion && 'x' in quaternion) {
                        mesh.quaternion.set(quaternion.x || 0, quaternion.y || 0, quaternion.z || 0, quaternion.w || 1);
                    }
                    else {
                        // Fallback: usar posición y velocidad para rotación simple
                        const linearVelocity = bodyRef.getLinearVelocity();
                        if (linearVelocity[0] !== 0 || linearVelocity[1] !== 0 || linearVelocity[2] !== 0) {
                            mesh.rotation.y += linearVelocity[2] * 0.5;
                        }
                    }
                }
            });
        }
        // ===========================================
        // Diagnostic system
        // ===========================================
        function updateDiagnostics() {
            const bodyCount = rapierWorld.getBodyCount();
            const meshesCount = scene.children.filter(c => c instanceof THREE.Mesh).length;
            const fps = Math.round(1 / (frameTime - lastFrameTime)) || 60;
            // Formatear posiciones
            let positionInfo = '';
            let index = 0;
            rapierBodies.forEach((value) => {
                const mesh = value.mesh;
                if (mesh) {
                    positionInfo += `[${index}]: (${mesh.position.x.toFixed(2)}, ${mesh.position.y.toFixed(2)}, ${mesh.position.z.toFixed(2)}) `;
                }
                index++;
            });
            document.querySelector('#status')?.textContent =
                `${bodyCount} cuerpos físicos | ${meshesCount} meshes visuales`;
            const fpsEl = document.querySelector('.fps-display');
            if (fpsEl) {
                fpsEl.textContent = `FPS: ${fps}`;
            }
            // Verificar estabilidad
            if (frameTime > 2 && frameTime < lastFrameTime) {
                console.warn(`Advertencia de FPS baja: ${Math.round(60 / (lastFrameTime - frameTime))}`);
            }
        }
        // ===========================================
        // Inicialización completa
        // ===========================================
        createRoom();
        // Setup de controles
        setupCameraControls();
        console.log('✅ Escena creada correctamente');
        console.log(`Cuerpos en física: ${rapierWorld.getBodyCount()}`);
        // Actualizar diagnóstico inicial
        updateDiagnostics();
    }
    catch (e) {
        console.error('Error al iniciar:', e);
        document.querySelector('#status')?.textContent =
            `ERROR: ${e instanceof Error ? e.message : String(e)}`;
    }
    // Ejecutar onLoad
    if (typeof onLoad === 'function') {
        onLoad();
    }
};

export default { onLoad };
