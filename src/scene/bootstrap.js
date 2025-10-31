import {
    AmbientLight,
    Color,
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
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const EARTH_TEXTURE_PATH =
    '/assets/textures/world.topo.bathy.200412.3x5400x2700.jpg';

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
    scene.background = new Color('#05070d');

    const camera = new PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.set(0, 1.6, 3.8);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 1.5;
    controls.maxDistance = 6;

    const sunLight = new DirectionalLight(0xffffff, 1.35);
    sunLight.position.set(5, 3, 1);
    scene.add(sunLight);

    const hemisphere = new HemisphereLight(0x88aaff, 0x101320, 0.45);
    scene.add(hemisphere);

    const ambient = new AmbientLight(0x1a2233, 0.35);
    scene.add(ambient);

    const loader = new TextureLoader();
    const earthTexture = await loader.loadAsync(EARTH_TEXTURE_PATH);
    earthTexture.colorSpace = SRGBColorSpace;

    const globe = new Mesh(
        new SphereGeometry(1, 128, 128),
        new MeshStandardMaterial({ map: earthTexture })
    );
    scene.add(globe);

    onReady?.();

    let animationFrameId;

    function handleResize() {
        const { clientWidth, clientHeight } = canvas;
        renderer.setSize(clientWidth, clientHeight, false);
        camera.aspect = clientWidth / clientHeight;
        camera.updateProjectionMatrix();
    }

    function render() {
        animationFrameId = requestAnimationFrame(render);
        controls.update();
        renderer.render(scene, camera);
    }

    handleResize();
    window.addEventListener('resize', handleResize);
    render();

    return {
        dispose() {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            controls.dispose();
            renderer.dispose();
            globe.geometry.dispose();
            globe.material.dispose();
            earthTexture.dispose();
        },
    };
}
