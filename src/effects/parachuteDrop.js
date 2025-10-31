import { Box3, BoxGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const TEMP_NORMAL = new Vector3();
const TEMP_QUAT = new Quaternion();
const TEMP_SIZE = new Vector3();
const TEMP_CENTER = new Vector3();
const UP = new Vector3(0, 1, 0);
const PARACHUTE_ATTACH_OFFSET = new Vector3(0, 0.55, 0);

const CRATE_GEOMETRY = new BoxGeometry(0.28, 0.22, 0.28);
const CRATE_COLOR = 0xff6633;

const DEFAULT_PARACHUTE_MODEL_URL = '/assets/models/wii_u_-_mario_kart_8_-_parachute.glb';
const INITIAL_FALL_DURATION = 0.75;
const GLIDE_DURATION = 3.5;
const LAND_HOLD_DURATION = 2.5;
const DEPLOY_RATIO = 0.5; // deploy halfway through the fast fall phase
const DESIRED_PARACHUTE_DIAMETER = 2.5;

const gltfLoader = new GLTFLoader();
const parachuteCache = new Map();

async function loadParachuteTemplate(url) {
    if (!url) {
        return null;
    }
    if (!parachuteCache.has(url)) {
        const promise = gltfLoader
            .loadAsync(url)
            .then((gltf) => {
                const template = gltf.scene;
                template.traverse((child) => {
                    if (child.isMesh && child.material) {
                        child.material = child.material.clone();
                        child.castShadow = false;
                        child.receiveShadow = false;
                    }
                });
                return template;
            })
            .catch((error) => {
                console.warn(`[Gameplay] Failed to load parachute asset at ${url}`, error);
                return null;
            });
        parachuteCache.set(url, promise);
    }
    return parachuteCache.get(url);
}

/**
 * Handles the crate drop and optional parachute deployment.
 */
export class ParachuteDrop {
    constructor({ scene, startPosition, globeRadius = 18, parachuteAssetUrl = DEFAULT_PARACHUTE_MODEL_URL }) {
        this.scene = scene;
        this.startPosition = startPosition.clone();
        this.globeRadius = globeRadius;
        this.initialFallDuration = INITIAL_FALL_DURATION;
        this.glideDuration = GLIDE_DURATION;
        this.landHoldDuration = LAND_HOLD_DURATION;
        this.totalLifetime = this.initialFallDuration + this.glideDuration + this.landHoldDuration;
        this.deployDelay = this.initialFallDuration * DEPLOY_RATIO;
        this.parachuteAssetUrl = parachuteAssetUrl;

        const normal = this.startPosition.clone().normalize();
        this.endPosition = normal.multiplyScalar(globeRadius + 0.02);

        this.elapsed = 0;
        this.parachuteRequested = false;
        this.parachuteModel = null;
        this.isDisposed = false;

        this.group = new Group();
        this.group.position.copy(this.startPosition);

        this.crateMaterial = new MeshStandardMaterial({
            color: CRATE_COLOR,
            emissive: CRATE_COLOR,
            emissiveIntensity: 0.3,
            roughness: 0.75,
            metalness: 0.1,
        });
        this.crateMesh = new Mesh(CRATE_GEOMETRY, this.crateMaterial);
        this.crateMesh.position.set(0, 0, 0);
        this.crateMesh.castShadow = false;
        this.crateMesh.receiveShadow = false;
        this.crateMesh.scale.setScalar(1.5); // Make crate more visible but not huge
        this.group.add(this.crateMesh);

        TEMP_NORMAL.copy(this.startPosition).normalize();
        TEMP_QUAT.setFromUnitVectors(UP, TEMP_NORMAL);
        this.group.quaternion.copy(TEMP_QUAT);

        scene.add(this.group);
    }

    update(delta) {
        if (this.isDisposed) {
            return false;
        }

        this.elapsed += delta;

        if (!this.parachuteRequested && this.elapsed >= this.deployDelay) {
            this.parachuteRequested = true;
            this.deployParachute();
        }

        const lerpFactor = this.computeLerpFactor();
        this.group.position.lerpVectors(this.startPosition, this.endPosition, lerpFactor);

        TEMP_NORMAL.copy(this.group.position).normalize();
        TEMP_QUAT.setFromUnitVectors(UP, TEMP_NORMAL);
        this.group.quaternion.copy(TEMP_QUAT);

        const swayFreq = this.parachuteModel ? 1.8 : 3.2;
        const swayAmount = this.parachuteModel ? MathUtils.degToRad(8) : MathUtils.degToRad(4.5);
        const sway = Math.sin(this.elapsed * swayFreq) * swayAmount;
        this.group.rotateOnAxis(this.group.up, sway * 0.02);

        if (this.parachuteModel) {
            const deployProgress = Math.max(0, Math.min((this.elapsed - this.deployDelay) / 1.2, 1));
            const scale = easeOutBack(deployProgress) * 1.2; // Scale up to 120% for visibility
            this.parachuteModel.scale.setScalar(scale);
        }

        if (this.elapsed >= this.totalLifetime) {
            return false;
        }

        return true;
    }

    computeLerpFactor() {
        if (this.elapsed <= this.initialFallDuration) {
            const t = Math.min(this.elapsed / this.initialFallDuration, 1);
            return easeOutCubic(t) * 0.6;
        }
        const glideElapsed = Math.min(this.elapsed - this.initialFallDuration, this.glideDuration);
        const glideRatio = this.glideDuration > 0 ? glideElapsed / this.glideDuration : 1;
        return 0.6 + glideRatio * 0.4;
    }

    async deployParachute() {
        if (!this.parachuteAssetUrl) {
            return;
        }
        const template = await loadParachuteTemplate(this.parachuteAssetUrl);
        if (!template || this.isDisposed || !this.group) {
            return;
        }

        const parachuteRoot = clone(template);
        parachuteRoot.traverse((child) => {
            if (child.isMesh) {
                if (child.material) {
                    child.material = child.material.clone();
                }
                if (child.geometry) {
                    child.geometry = child.geometry.clone();
                }
                child.frustumCulled = false;
            }
        });

        const bounds = new Box3().setFromObject(parachuteRoot);
        bounds.getSize(TEMP_SIZE);
        bounds.getCenter(TEMP_CENTER);

        parachuteRoot.position.sub(TEMP_CENTER);

        const longestAxis = Math.max(TEMP_SIZE.x, TEMP_SIZE.y, TEMP_SIZE.z) || 1;
        const uniformScale = DESIRED_PARACHUTE_DIAMETER / longestAxis;
        parachuteRoot.scale.setScalar(uniformScale);

        const container = new Group();
        container.position.copy(PARACHUTE_ATTACH_OFFSET);
        container.add(parachuteRoot);
        container.scale.setScalar(0.01); // Start at 1% size, will animate to 100%+
        this.group.add(container);
        this.parachuteModel = container;
    }

    dispose() {
        if (this.isDisposed) {
            return;
        }
        this.isDisposed = true;

        this.group?.parent?.remove(this.group);

        if (this.parachuteModel) {
            this.parachuteModel.traverse((child) => {
                if (child.isMesh) {
                    child.geometry?.dispose?.();
                    child.material?.dispose?.();
                }
            });
            this.parachuteModel = null;
        }

        this.crateMaterial.dispose?.();
        this.group = null;
        this.crateMesh = null;
    }
}

function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
