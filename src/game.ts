// ===========================================
// Type declarations for CDN imports (Three.js + Rapier)
// Using any type assertions since CDN modules don't provide types
// ===========================================

declare global {
    interface HTMLCanvasElement {
        clientWidth: number;
        clientHeight: number;
    }
    
    // Three.js namespace - using 'any' for CDN imports
    const THREE: any;
    
    // Rapier namespace - using 'any' for CDN imports
    const RAPIER: any;
}

// ===========================================
// Variables globales - THREE.js + Rapier (CDN)
// ===========================================
let scene: any; // THREE.Scene
let camera: any; // THREE.PerspectiveCamera
let renderer: any; // THREE.WebGLRenderer
const container: any = null; // HTMLCanvasElement reference
// Rapier world and bodies
let rapierWorld: any; // RAPIER.World
let staticBodyRef: any; // Static body reference for ground
let cameraSensor: any; // Camera sensor for free movement mode
// Three.js objects mapped to Rapier bodies
const dynamicMeshes: any[] = [];
const rapierBodies = new Map<any, any>();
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
// Free camera mode flag (was undefined, now declared)
let isFreeCamera: boolean;

// ===========================================
// Setup lighting after scene/renderer exist
// ===========================================
function setupLighting() {
    if (!scene || !renderer) return;
    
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
function createBox(x: number, y: number, z: number, color: string): any {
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
function getHexColor(color: string): number {
    if (color.startsWith('#')) {
        const hex = color.substring(1).replace(/[^0-9a-fA-F]/g, '');
        return parseInt(hex, 16);
    }
    return 0xffffff;
}

// ===========================================
// Create basic room with floor and walls
// ===========================================
function createRoom() {
    const roomSize = 30;
    
    // Floor - plane with visible border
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
    
    // Floor grid helper
    const gridHelper = new THREE.GridHelper(roomSize, 30, 0x8194aa, 0x3d4a5c);
    gridHelper.position.set(0, 0.2, 0);
    scene.add(gridHelper);
    
    // Back wall - transparent plane
    const wallMaterial = new THREE.MeshStandardMaterial({
        color: 0x3d4a5c,
        opacity: 0.3,
        transparent: true,
        side: THREE.DoubleSide
    });
    const backWall = new THREE.PlaneGeometry(roomSize, roomSize);
    backWall.position.set(0, roomSize / 2, -roomSize / 2 - 0.1);
    scene.add(backWall);
}

// ===========================================
// Load background image
// ===========================================
function loadBackground() {
    const bgElement = document.getElementById('bg');
    if (bgElement) {
        bgElement.style.backgroundImage = 'linear-gradient(to top, #0f1427, #1e254a)';
        bgElement.style.transition = 'background-image 1s ease-out';
        setTimeout(() => {
            bgElement.style.backgroundImage = `url('https://images.unsplash.com/photo-1534969825693-e930b2f7e5e8?q=80&w=1920&auto=format&fit=crop')`;
        }, 500);
    }
}

// ===========================================
// Setup camera controls (WASD + resize handling)
// ===========================================
function setupCameraControls() {
    if (!container || !camera || !renderer) return;
    
    // Keyboard controls
    document.addEventListener('keydown', (e: KeyboardEvent) => {
        const key = e.code.toLowerCase();
        switch (key) {
            case 'w': input.forward = true; break;
            case 's': input.backward = true; break;
            case 'a': input.left = true; break;
            case 'd': input.right = true; break;
            case ' ': input.up = true; break;
            case 'shift': input.down = true; break;
        }
    });
    
    document.addEventListener('keyup', (e: KeyboardEvent) => {
        const key = e.code.toLowerCase();
        switch (key) {
            case 'w': input.forward = false; break;
            case 's': input.backward = false; break;
            case 'a': input.left = false; break;
            case 'd': input.right = false; break;
            case ' ': input.up = false; break;
            case 'shift': input.down = false; break;
        }
    });
    
    // Resize handler
    window.addEventListener('resize', (e: Event) => {
        if (!camera || !renderer || !container) return;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });
    
    // Main animation loop
    function animate() {
        requestAnimationFrame(animate);
        
        // Update physics (Rapier)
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
            } else if (input.down && camera.position.y > 1) {
                camera.position.y -= verticalSpeed * 0.05;
            }
            
            // Update Rapier sensor position
            const sensorPos = new THREE.Vector3(camera.position.x, camera.position.y - 2, camera.position.z);
            cameraSensor.setPosition(sensorPos, [0, 0]);
        } else {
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
        rapierBodies.forEach(({ mesh, bodyRef }: any) => {
            if (mesh && bodyRef && bodyRef.getTranslation) {
                const translation = bodyRef.getTranslation();
                mesh.position.set(translation[0], translation[1], translation[2]);
            }
        });
    }
    
    function updateDiagnostics() {
        const bodyCount = rapierWorld.getBodyCount();
        const meshesCount = scene.children.filter((c: any) => c.constructor === Object && c.type === 'Mesh').length;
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
    loadBackground();
    
    isFreeCamera = true; // Set to true for free camera mode
    cameraSensor = new RAPIER.CameraSensor(32);
    
    container.innerHTML = '<canvas id="bg"></canvas>';
    const canvas: any = document.getElementById('bg');
    if (canvas) {
        container.appendChild(canvas);
        renderer.setSize(container.clientWidth, container.clientHeight);
        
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
export const onLoad = () => {
    // Initialize Three.js components
    scene = new THREE.Scene();
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    
    // Initialize Rapier world
    rapierWorld = RAPIER.createWorld();
    staticBodyRef = RAPIER.createStaticBody();
    staticBodyRef.setPositionAndRotation(0, 0, 0, new THREE.Quaternion());
    rapierWorld.addBody(staticBodyRef);
    
    // Set up renderer
    const canvas: any = document.createElement('canvas');
    canvas.id = 'bg';
    document.body.appendChild(canvas);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.addEventListener('contextmenu', (e: any) => e.preventDefault());
    
    scene.add(renderer.domElement);
    
    // Set up camera for animation loop
    isFreeCamera = true;
    cameraSensor = new RAPIER.CameraSensor(32);
}

// Export types for module use
export {};
