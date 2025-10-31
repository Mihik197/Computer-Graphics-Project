import { Box3, Group, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const AIRCRAFT_MODEL_PATH = '/assets/models/low_poly_plane.glb';

/**
 * Loads the aircraft model, centers it, and returns a pivot group ready to attach to the scene.
 * @returns {Promise<import('three').Group>}
 */
export async function loadAircraft() {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(AIRCRAFT_MODEL_PATH);

    const root = gltf.scene;
    const pivot = new Group();
    pivot.name = 'PlayerAircraft';

    const bounds = new Box3().setFromObject(root);
    const center = new Vector3();
    bounds.getCenter(center);
    root.position.sub(center);

    const targetScale = 0.045;
    root.scale.setScalar(targetScale);

    // Align the aircraft forward direction with -Z (matching the controller expectation).
    pivot.rotation.set(0, Math.PI / 2, 0);

    root.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = false;
            child.receiveShadow = false;
        }
    });

    pivot.add(root);
    return pivot;
}
