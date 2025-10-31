import {
    AmbientLight,
    DirectionalLight,
    HemisphereLight,
    Mesh,
    MeshStandardMaterial,
    PerspectiveCamera,
    Scene,
    SphereGeometry,
    SRGBColorSpace,
    TextureLoader,
    WebGLRenderer,
    ACESFilmicToneMapping,
    Clock,
} from 'three';
import { FollowCamera } from '../camera/followCamera.js';
import { Trail } from '../effects/trail.js';
import { TurnInput } from '../input/turnInput.js';
import { loadAircraft } from '../player/loadAircraft.js';
import { PlayerController } from '../player/playerController.js';
import { createStarfieldTexture } from './backgroundTexture.js';

const EARTH_TEXTURE_PATH =
    '/assets/textures/world.topo.bathy.200412.3x5400x2700.jpg';
const EARTH_HEIGHTMAP_PATH =
    '/assets/textures/gebco_08_rev_elev_21600x10800.png';

/**
 * Initialize the core Three.js rendering stack.
 * @param {Object} params
 * @param {HTMLCanvasElement} params.canvas - Target canvas for WebGL rendering.
 * @param {() => void} [params.onReady] - Callback when the primary scene objects are ready.
 */
export async function bootstrapScene({ canvas, onReady }) {
    const renderer = new WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.outputColorSpace = SRGBColorSpace;

    const scene = new Scene();
    const starfieldTexture = createStarfieldTexture();
    scene.background = starfieldTexture;

    const camera = new PerspectiveCamera(40, 1, 0.1, 2000);
    camera.position.set(0, 1.6, 3.8);

    const sunLight = new DirectionalLight(0xffffff, 1.35);
    sunLight.position.set(90, 50, 20);
    scene.add(sunLight);

    const hemisphere = new HemisphereLight(0x88aaff, 0x101320, 0.45);
    scene.add(hemisphere);

    const ambient = new AmbientLight(0x1a2233, 0.35);
    scene.add(ambient);

    const loader = new TextureLoader();

    // Load both color texture and heightmap in parallel
    const [earthTexture, heightMap] = await Promise.all([
        loader.loadAsync(EARTH_TEXTURE_PATH),
        loader.loadAsync(EARTH_HEIGHTMAP_PATH)
    ]);

    earthTexture.colorSpace = SRGBColorSpace;

    // Create globe with displacement mapping for realistic topography/bathymetry
    // NOTE: increase `displacementScale` and `bumpScale` here to make relief more visible.
    // If this is still too subtle, increase `segments` or `displacementScale` further.
    const DISPLACEMENT_SCALE = 1.2; // bigger -> more pronounced mountains/depths
    const BUMP_SCALE = 0.06; // subtle fine detail
    const SEGMENTS = 384; // keep reasonable but higher for smoother displacement

    const globe = new Mesh(
        new SphereGeometry(18, SEGMENTS, SEGMENTS),
        new MeshStandardMaterial({
            map: earthTexture,
            displacementMap: heightMap,
            displacementScale: DISPLACEMENT_SCALE,
            bumpMap: heightMap,
            bumpScale: BUMP_SCALE,
            roughness: 1.0, // less shiny overall so relief shading reads better
            metalness: 0.0,
        })
    );
    scene.add(globe);

    const aircraft = await loadAircraft();
    scene.add(aircraft);

    const trail = new Trail({ scene, maxPoints: 160, minDistance: 0.08 });
    const playerInput = new TurnInput();
    const player = new PlayerController({
        mesh: aircraft,
        scene,
        radius: 18.5,
        speed: 2.0,           // Base/default speed
        minSpeed: 1.0,        // Minimum speed when decelerating
        maxSpeed: 4.5,        // Maximum speed when accelerating
        acceleration: 2.5,    // How fast it speeds up (units/sec²)
        deceleration: 3.0,    // How fast it slows down (units/sec²)
        turnSpeed: Math.PI / 3,
        trail,
    });

    const followCamera = new FollowCamera(camera, {
        distance: 0.8,
        height: 3.5,
        sideOffset: 0,
        lookAheadDistance: 0.8,
        stiffness: 5.5,
        lookAtOffset: -1.2,
    });
    followCamera.setTarget(player.cameraTarget);

    onReady?.();

    let animationFrameId;
    const clock = new Clock();

    function handleResize() {
        const { clientWidth, clientHeight } = canvas;
        renderer.setSize(clientWidth, clientHeight, false);
        camera.aspect = clientWidth / clientHeight;
        camera.updateProjectionMatrix();
    }

    function render() {
        const delta = clock.getDelta();
        animationFrameId = requestAnimationFrame(render);
        player.update(delta, playerInput);
        followCamera.update(delta);
        renderer.render(scene, camera);
    }

    handleResize();
    window.addEventListener('resize', handleResize);
    render();

    return {
        dispose() {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            playerInput.dispose();
            player.dispose();
            renderer.dispose();
            globe.geometry.dispose();
            globe.material.dispose();
            earthTexture.dispose();
            heightMap.dispose();
            starfieldTexture.dispose();
        },
    };
}
