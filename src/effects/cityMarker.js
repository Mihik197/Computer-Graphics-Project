import {
    DoubleSide,
    Group,
    Mesh,
    MeshBasicMaterial,
    Quaternion,
    RingGeometry,
    Vector3,
} from 'three';

const TEMP_NORMAL = new Vector3();
const TEMP_QUAT = new Quaternion();
const RING_FORWARD = new Vector3(0, 0, 1);
const BASE_COLOR = 0xff0000;

/**
 * Renders a transient red ring marker over the objective city.
 */
export class CityMarker {
    constructor({ scene, position, lifetime = 6.5, fadeDuration = 1.2 }) {
        this.scene = scene;
        this.position = position.clone();
        this.lifetime = lifetime;
        this.fadeDuration = fadeDuration;
        this.elapsed = 0;

        this.group = new Group();
        this.group.position.copy(this.position);

        const ringGeometry = new RingGeometry(0.85, 1.25, 64);
        this.material = new MeshBasicMaterial({
            color: BASE_COLOR,
            transparent: true,
            opacity: 0.98,
            side: DoubleSide,
            depthWrite: false,
            depthTest: false,
        });
        this.ring = new Mesh(ringGeometry, this.material);

        TEMP_NORMAL.copy(this.position).normalize();
        TEMP_QUAT.setFromUnitVectors(RING_FORWARD, TEMP_NORMAL);
        this.group.quaternion.copy(TEMP_QUAT);

        this.ring.position.z = 0;
        this.group.add(this.ring);

        this.ring.renderOrder = 999;
        this.group.renderOrder = 999;

        scene.add(this.group);
    }

    update(delta) {
        this.elapsed += delta;

        const appear = Math.min(this.elapsed / 0.4, 1);
        const pulse = 1 + Math.sin(this.elapsed * 2.5) * 0.08;
        const scale = appear * 1.2 * pulse; // Slightly larger base scale
        this.ring.scale.setScalar(scale);

        if (this.elapsed >= this.lifetime - this.fadeDuration) {
            const remaining = this.lifetime - this.elapsed;
            this.material.opacity = Math.max(0, (remaining / this.fadeDuration) * 0.98);
        } else {
            this.material.opacity = 0.98;
        }

        if (this.elapsed >= this.lifetime) {
            return false;
        }

        return true;
    }

    dispose() {
        this.group.parent?.remove(this.group);
        this.ring.geometry.dispose?.();
        this.material.dispose?.();
        this.group = null;
        this.ring = null;
        this.material = null;
    }
}
