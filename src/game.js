// ===========================================
// Type declarations for local imports (Three.js + Rapier)
// ===========================================
// ===========================================
// Variables globales - THREE.js + Rapier (local)
// Using TypeScript's built-in window.THREE types
// ===========================================
let scene;
let camera;
let renderer;
const container = null;
// Rapier world and bodies - using direct type from node_modules
let rapierWorld;
let staticBodyRef;
let dynamicBodyRefs = new Map();
let cameraSensor;
// Three.js objects mapped to Rapier bodies
const rapierBodies = new Map();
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
const verticalSpeed = 15;
// FPS tracking
let frameTime = 0;
let lastFrameTime = 0;
// Global variables used in animate()
let isFreeCamera = true;
// ===========================================
// Setup lighting after scene/renderer exist
// ===========================================
function setupLighting() {
    if (!scene || !renderer)
        return;
    // Ambient light
    const ambientLight = new THREE.HemisphereLight(0x87ceeb, 0x4a5568, 0.6);
    scene.background = new THREE.Color(0x12121e);
    scene.add(ambientLight);
    // Sunlight with shadows
    const sunLight = new THREE.DirectionalLight(0xffdfba, 1.2);
    sunLight.position.set(15, 30, 20);
    sunLight.castShadow = true;
    // Shadow configuration
    const shadowDistance = 75;
    sunLight.shadow.camera.left = -shadowDistance;
    sunLight.shadow.camera.right = shadowDistance;
    sunLight.shadow.camera.top = shadowDistance;
    sunLight.shadow.camera.bottom = -shadowDistance;
    sunLight.shadow.mapSize.width = Math.min(2048, renderer.domElement.clientWidth);
    sunLight.shadow.mapSize.height = Math.min(2048, renderer.domElement.clientHeight);
    scene.add(sunLight);
    // Fill light
    const fillLight = new THREE.PointLight(0x6b7c93, 0.4, 50);
    fillLight.position.set(-5, 10, -5);
    scene.add(fillLight);
}
// ===========================================
// Create box with proper geometry
// ===========================================
function createBox(x, y, z, color) {
    const geometry = new THREE.BoxGeometry(x, y, z);
    const material = new THREE.MeshStandardMaterial({
        color: getHexColor(color),
        roughness: 0.6,
        metalness: 0.2,
        transparent: false
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}
// Convert name to hex color
function getHexColor(color) {
    if (color.startsWith('#')) {
        const hex = color.substring(1).replace(/[^0-9a-fA-F]/g, '');
        return parseInt(hex, 16);
    }
    return 0xffffff;
}
// ===========================================
// Create sphere (dynamic body)
// ===========================================
function createSphere(x, y, z, color) {
    const radius = 2;
    const geometry = new THREE.SphereGeometry(radius);
    const material = new THREE.MeshStandardMaterial({
        color: getHexColor(color),
        roughness: 0.6,
        metalness: 0.1,
        transparent: false
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}
// ===========================================
// Create cylinder (dynamic body)
// ===========================================
function createCylinder(x, y, z, height, radius, color) {
    const geometry = new THREE.CylinderGeometry(radius, radius, height, 32);
    const material = new THREE.MeshStandardMaterial({
        color: getHexColor(color),
        roughness: 0.6,
        metalness: 0.1,
        transparent: false
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}
// ===========================================
// Create dynamic objects and add to world
// ===========================================
function createDynamicObjects() {
    // Box - will fall (dynamic body)
    const boxX = 2, boxY = 5, boxZ = 2;
    // Create dynamic body using global variables (already initialized in onLoad)
    const boxRef = staticBodyRef;
    boxRef.setPositionAndRotation(boxX, boxY, boxZ, new THREE.Quaternion());
    // Add to main world
    rapierWorld.addBody(boxRef);
    const boxMesh = createBox(boxX, boxY, boxZ, '#ff5757');
    scene.add(boxMesh);
    rapierBodies.set(boxMesh, { mesh: boxMesh, bodyRef: boxRef });
    // Sphere - will roll (dynamic body)
    const sphereX = 3.5, sphereY = 6, sphereZ = 3;
    const sphereRef = staticBodyRef;
    sphereRef.setPositionAndRotation(sphereX, sphereY, sphereZ, new THREE.Quaternion());
    sphereRef.createSphere(2);
    rapierWorld.addBody(sphereRef);
    const sphereMesh = createSphere(sphereX, sphereY, sphereZ, '#5757ff');
    scene.add(sphereMesh);
    rapierBodies.set(sphereMesh, { mesh: sphereMesh, bodyRef: sphereRef });
    // Cylinder - will fall (dynamic body)
    const cylinderX = 4, cylinderY = 3, cylinderZ = 5;
    const cylinderRef = staticBodyRef;
    cylinderRef.setPositionAndRotation(cylinderX, cylinderY, cylinderZ, new THREE.Quaternion());
    cylinderRef.createCylinder(2.069, Math.PI / 4, 2);
    rapierWorld.addBody(cylinderRef);
    const cylinderMesh = createCylinder(cylinderX, cylinderY, cylinderZ, 2, Math.PI / 4, '#57ff57');
    scene.add(cylinderMesh);
    rapierBodies.set(cylinderMesh, { mesh: cylinderMesh, bodyRef: cylinderRef });
}
// ===========================================
// Create basic room with floor and walls (physics)
// ===========================================
function createRoom() {
    const roomSize = 30;
    // Floor - plane with physics (static body)
    const floorRef = staticBodyRef;
    floorRef.createBox([roomSize, 1.5, roomSize]);
    floorRef.setPositionAndRotation(0, 0.75, 0, new THREE.Quaternion());
    rapierWorld.addBody(floorRef);
    // Floor mesh (visual only)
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
    floorMesh.position.set(0, 0.75, 0);
    scene.add(floorMesh);
    // Floor grid helper (visual only)
    const gridHelper = new THREE.GridHelper(roomSize, 30, 0x8194aa, 0x3d4a5c);
    gridHelper.position.set(0, 0.9, 0);
    scene.add(gridHelper);
    // Side walls (physics - static bodies)
    const wallHeight = roomSize / 2;
    // Left wall (using global staticBodyRef)
    const leftWallRef = staticBodyRef;
    leftWallRef.createBox([roomSize, wallHeight, 0.5]);
    leftWallRef.setPositionAndRotation(-roomSize / 2 + 0.25, roomSize / 4, 0, new THREE.Quaternion());
    rapierWorld.addBody(leftWallRef);
    const leftWallMesh = new THREE.Mesh(new THREE.BoxGeometry(roomSize, wallHeight, 0.5), {
        color: 0x3d4a5c,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
    });
    leftWallMesh.position.set(-roomSize / 2 + 0.25, wallHeight / 2, 0);
    scene.add(leftWallMesh);
    // Right wall (using global staticBodyRef)
    const rightWallRef = staticBodyRef;
    rightWallRef.createBox([roomSize, wallHeight, 0.5]);
    rightWallRef.setPositionAndRotation(roomSize / 2 - 0.25, roomSize / 4, 0, new THREE.Quaternion());
    rapierWorld.addBody(rightWallRef);
    const rightWallMesh = new THREE.Mesh(new THREE.BoxGeometry(roomSize, wallHeight, 0.5), {
        color: 0x3d4a5c,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
    });
    rightWallMesh.position.set(roomSize / 2 - 0.25, wallHeight / 2, 0);
    scene.add(rightWallMesh);
    // Back wall (physics - static body)
    const backWallRef = staticBodyRef;
    backWallRef.createBox([roomSize, wallHeight, 0.5]);
    backWallRef.setPositionAndRotation(0, roomSize / 4, -roomSize / 2 + 0.25, new THREE.Quaternion());
    rapierWorld.addBody(backWallRef);
    const backWallMesh = new THREE.Mesh(new THREE.BoxGeometry(roomSize, wallHeight, 0.5), {
        color: 0x3d4a5c,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
    });
    backWallMesh.position.set(0, wallHeight / 2, -roomSize / 2 + 0.25);
    scene.add(backWallMesh);
    // Front wall (physics - static body)
    const frontWallRef = staticBodyRef;
    frontWallRef.createBox([roomSize, wallHeight, 0.5]);
    frontWallRef.setPositionAndRotation(0, roomSize / 4, roomSize / 2 - 0.25, new THREE.Quaternion());
    rapierWorld.addBody(frontWallRef);
    const frontWallMesh = new THREE.Mesh(new THREE.BoxGeometry(roomSize, wallHeight, 0.5), {
        color: 0x3d4a5c,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
    });
    frontWallMesh.position.set(0, wallHeight / 2, roomSize / 2 - 0.25);
    scene.add(frontWallMesh);
}
// ===========================================
// Setup camera controls (WASD + resize handling)
// ===========================================
function setupCameraControls() {
    if (!container || !camera || !renderer)
        return;
    // Keyboard controls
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
    // Resize handler
    window.addEventListener('resize', (e) => {
        if (!camera || !renderer || !container)
            return;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });
    // Main animation loop
    function animate() {
        requestAnimationFrame(animate);
        // Update physics (Rapier) - called before body updates
        rapierWorld.step();
        // Camera movement based on WASD input
        if (!isFreeCamera && cameraSensor) {
            const forward = new THREE.Vector3(0, 0, -1);
            const direction = new THREE.Vector3();
            forward.applyQuaternion(camera.quaternion);
            if (input.forward) {
                direction.copy(forward).normalize().multiplyScalar(cameraSpeed * 0.1);
                camera.position.add(direction);
            }
            if (input.backward) {
                direction.copy(forward).normalize().multiplyScalar(-cameraSpeed * 0.1);
                camera.position.add(direction);
            }
            // Vertical movement
            if (input.up) {
                camera.position.y += verticalSpeed * 0.05;
                const lookTarget = new THREE.Vector3(0, 2, 0);
                camera.lookAt(lookTarget);
            }
            else if (input.down && camera.position.y > 1) {
                camera.position.y -= verticalSpeed * 0.05;
            }
            // Update Rapier sensor position
            const sensorPos = new THREE.Vector3(camera.position.x, camera.position.y - 2, camera.position.z);
            cameraSensor.setPosition(sensorPos, [0, 0]);
        }
        else {
            // Isometric view default movement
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
        // Sync meshes with physics bodies
        syncMeshes();
        // Render scene
        renderer.render(scene, camera);
        // Frame time tracking
        frameTime = performance.now() / 1000;
        lastFrameTime += frameTime;
        if (lastFrameTime >= 1) {
            updateDiagnostics();
            lastFrameTime = 0;
        }
    }
    function syncMeshes() {
        rapierBodies.forEach(({ mesh, bodyRef }) => {
            if (mesh && bodyRef && bodyRef.getTranslation) {
                const translation = bodyRef.getTranslation();
                mesh.position.set(translation[0], translation[1], translation[2]);
            }
        });
    }
    function updateDiagnostics() {
        const bodyCount = rapierWorld.getBodyCount();
        const meshesCount = scene.children.filter((c) => c.constructor === Object && c.type === 'Mesh').length;
        const fps = Math.round(1 / lastFrameTime) || 60;
        const statusEl = document.querySelector('#status');
        if (statusEl) {
            statusEl.textContent = `${bodyCount} physics bodies | ${meshesCount} visual meshes`;
        }
        const fpsEl = document.querySelector('.fps-display');
        if (fpsEl) {
            fpsEl.textContent = `FPS: ${Math.round(fps * 100)} ms`;
        }
    }
    // ===========================================
    // Complete initialization
    // ===========================================
    createRoom();
    setupLighting();
    container.innerHTML = '<canvas id="bg"></canvas>';
    const canvas = document.getElementById('bg');
    if (canvas) {
        renderer.setSize(canvas.clientWidth, canvas.clientHeight);
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        // Setup camera
        camera.position.set(10, 5, 10);
        camera.lookAt(0, 2, 0);
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.autoClear = true;
    }
    setupCameraControls();
    console.log('✅ Scene created successfully');
    console.log(`Physics bodies: ${rapierWorld.getBodyCount()}`);
    updateDiagnostics();
}
// ===========================================
// Export main onLoad function for game startup
// ===========================================
export const onLoad = async () => {
    // Initialize Three.js components
    scene = new THREE.Scene();
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    // Set up renderer
    const canvas = document.createElement('canvas');
    canvas.id = 'bg';
    document.body.appendChild(canvas);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    scene.add(renderer.domElement);
    // Set up camera for animation loop
    isFreeCamera = true;
    const sensor = rapierWorld.init().cameraSensor(32);
    cameraSensor = sensor;
};
