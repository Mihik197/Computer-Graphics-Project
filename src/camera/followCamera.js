import { Vector3 } from 'three';

/**
 * Smooth third-person camera that trails a target while maintaining stable up vector.
 */
export class FollowCamera {
    /**
     * @param {import('three').PerspectiveCamera} camera
     * @param {{distance?: number, height?: number, stiffness?: number, lookAtOffset?: number}} [options]
     */
    constructor(camera, options = {}) {
        this.camera = camera;
        this.desiredDistance = options.distance ?? 3.5;
        this.heightOffset = options.height ?? 0.8;
        this.stiffness = options.stiffness ?? 6; // higher = snappier
        this.lookAtOffset = options.lookAtOffset ?? 0.2;
        this.sideOffset = options.sideOffset ?? 0;
        this.lookAheadDistance = options.lookAheadDistance ?? 1;

        this.target = undefined;

        this._currentPosition = camera.position.clone();
        this._currentUp = new Vector3(0, 1, 0);
        this._goalPosition = new Vector3();
        this._goalLookAt = new Vector3();
        this._smoothedForward = new Vector3(0, 0, 1);
        this._sideVector = new Vector3(1, 0, 0);
    }

    /**
     * @param {{position: Vector3, forward: Vector3, up: Vector3}} target
     */
    setTarget(target) {
        this.target = target;
        if (target) {
            this._currentPosition.copy(target.position);
            this._currentPosition
                .addScaledVector(target.forward, -this.desiredDistance)
                .addScaledVector(target.up, this.heightOffset);
            if (this.sideOffset !== 0) {
                this._sideVector.crossVectors(target.forward, target.up).normalize();
                this._currentPosition.addScaledVector(
                    this._sideVector,
                    this.sideOffset
                );
            }
            this.camera.position.copy(this._currentPosition);
            this.camera.up.copy(target.up);
        }
    }

    /**
     * @param {number} delta - seconds since last frame
     */
    update(delta) {
        if (!this.target) {
            return;
        }

        const { position, forward, up } = this.target;

        // Smooth forward direction to avoid jitter.
        this._smoothedForward.lerp(forward, Math.min(delta * this.stiffness, 1));
        this._smoothedForward.normalize();

        this._goalPosition
            .copy(position)
            .addScaledVector(this._smoothedForward, -this.desiredDistance)
            .addScaledVector(up, this.heightOffset);

        this._sideVector.crossVectors(this._smoothedForward, up).normalize();
        if (this.sideOffset !== 0) {
            this._goalPosition.addScaledVector(this._sideVector, this.sideOffset);
        }

        const t = 1 - Math.exp(-this.stiffness * delta);
        this._currentPosition.lerp(this._goalPosition, t);
        this.camera.position.copy(this._currentPosition);

        this._currentUp.lerp(up, Math.min(delta * this.stiffness, 1));
        this._currentUp.normalize();
        this.camera.up.copy(this._currentUp);

        this._goalLookAt
            .copy(position)
            .addScaledVector(up, this.lookAtOffset)
            .addScaledVector(this._smoothedForward, this.lookAheadDistance);
        this.camera.lookAt(this._goalLookAt);
    }
}
