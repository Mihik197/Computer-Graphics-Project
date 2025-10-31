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
import { GameplayLoop } from '../gameplay/gameplayLoop.js';

const EARTH_TEXTURE_PATH =
    '/assets/textures/geoadv/earth-color-seblague.jpg'; // Higher-res Earth texture from SebLague
const EARTH_HEIGHTMAP_PATH =
    '/assets/textures/geoadv/height-topo-16x8.png'; // NASA heightmap edited by SebLague
const CITY_LIGHTS_TEXTURE_PATH =
    '/assets/textures/geoadv/city-lights.png';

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

    // Load globe textures in parallel (color, displacement, city lights)
    const [earthTexture, heightMap, cityLightsTexture] = await Promise.all([
        loader.loadAsync(EARTH_TEXTURE_PATH),
        loader.loadAsync(EARTH_HEIGHTMAP_PATH),
        loader.loadAsync(CITY_LIGHTS_TEXTURE_PATH),
    ]);

    earthTexture.colorSpace = SRGBColorSpace;
    cityLightsTexture.colorSpace = SRGBColorSpace;

    // Create globe with displacement mapping for realistic topography/bathymetry
    // Using SebLague's edited NASA heightmap (16384x8192) for game-optimized terrain
    const DISPLACEMENT_SCALE = 0.4; // bigger -> more pronounced mountains/depths
    const BUMP_SCALE = 0.15; // subtle fine detail
    const SEGMENTS = 512; // keep reasonable but higher for smoother displacement
    const CITY_LIGHTS_INTENSITY = 2.4;
    const CITY_LIGHTS_NIGHT_SHARPNESS = 1.4;
    const NIGHT_AMBIENT_FRACTION = 0.22;

    const globeMaterial = new MeshStandardMaterial({
        map: earthTexture,
        displacementMap: heightMap,
        displacementScale: DISPLACEMENT_SCALE,
        bumpMap: heightMap,
        bumpScale: BUMP_SCALE,
        emissive: 0xffffff,
        emissiveMap: cityLightsTexture,
        roughness: 1.0, // less shiny overall so relief shading reads better
        metalness: 0.0,
    });

    const sunDirection = sunLight.position.clone().normalize();

    globeMaterial.onBeforeCompile = (shader) => {
        shader.uniforms.sunDirection = { value: sunDirection.clone() };
        shader.uniforms.cityLightsIntensity = { value: CITY_LIGHTS_INTENSITY };
        shader.uniforms.cityLightsNightSharpness = {
            value: CITY_LIGHTS_NIGHT_SHARPNESS,
        };
        shader.uniforms.nightAmbientFraction = { value: NIGHT_AMBIENT_FRACTION };

        shader.vertexShader = shader.vertexShader
            .replace(
                '#define STANDARD',
                '#define STANDARD\n\tvarying vec3 vWorldNormal;'
            )
            .replace(
                '#include <beginnormal_vertex>',
                `#include <beginnormal_vertex>
    vec3 worldNormal = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
    vWorldNormal = worldNormal;
`
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#define STANDARD',
                '#define STANDARD\n\tvarying vec3 vWorldNormal;\n\tuniform vec3 sunDirection;\n\tuniform float cityLightsIntensity;\n\tuniform float cityLightsNightSharpness;\n\tuniform float nightAmbientFraction;'
            )
            .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
    float dotSun = dot(normalize(sunDirection), normalize(vWorldNormal));
    float unlit = clamp(-dotSun, 0.0, 1.0);
    float nightMask = pow(unlit, cityLightsNightSharpness);
    totalEmissiveRadiance *= nightMask * cityLightsIntensity;
    diffuseColor.rgb += nightMask * nightAmbientFraction;
`
            );

        globeMaterial.userData.cityLightsUniforms = shader.uniforms;
    };
    globeMaterial.customProgramCacheKey = () => 'globe-city-lights';

    const globe = new Mesh(new SphereGeometry(18, SEGMENTS, SEGMENTS), globeMaterial);
    scene.add(globe);

    const aircraft = await loadAircraft();
    scene.add(aircraft);

    const trail = new Trail({ scene, maxPoints: 160, minDistance: 0.08 });
    const playerInput = new TurnInput();
    const player = new PlayerController({
        mesh: aircraft,
        scene,
        radius: 18.5,
        speed: 1.5,           // Base/default speed
        minSpeed: 1.0,        // Minimum speed when decelerating
        maxSpeed: 4.5,        // Maximum speed when accelerating
        acceleration: 2.5,    // How fast it speeds up (units/sec²)
        deceleration: 3.0,    // How fast it slows down (units/sec²)
        turnSpeed: Math.PI / 3,
        trail,
    });

    const gameplay = new GameplayLoop({
        player,
        input: playerInput,
        scene,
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
        gameplay.update(delta);

        const cityLightsUniforms = globe.material.userData?.cityLightsUniforms;
        if (cityLightsUniforms) {
            cityLightsUniforms.sunDirection.value
                .copy(sunLight.position)
                .normalize();
        }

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
            gameplay.dispose();
            renderer.dispose();
            globe.geometry.dispose();
            globe.material.dispose();
            earthTexture.dispose();
            heightMap.dispose();
            cityLightsTexture.dispose();
            starfieldTexture.dispose();
        },
    };
}
