import { Vector3 } from 'three';

const TEMP_VECTOR = new Vector3();

/**
 * Handles aircraft movement constrained to a fixed altitude above the globe.
 */
export class PlayerController {
    constructor({
        mesh,
        scene,
        radius = 1.08,
        speed = 0.45,
        minSpeed = 2.0,
        maxSpeed = 8.0,
        acceleration = 3.0,
        deceleration = 4.0,
        turnSpeed = Math.PI / 2,
        trail,
    }) {
        this.mesh = mesh;
        this.scene = scene;
        this.radius = radius;
        this.minSpeed = minSpeed;
        this.maxSpeed = maxSpeed;
        this.baseSpeed = speed;
        this.currentSpeed = speed;
        this.acceleration = acceleration;
        this.deceleration = deceleration;
        this.turnSpeed = turnSpeed;
        this.trail = trail;

        this.position = new Vector3(radius, 0, 0);
        this.forward = new Vector3(0, 0, 1);
        this.up = this.position.clone().normalize();

        this.mesh.position.copy(this.position);
        this.mesh.up.copy(this.up);

        this.cameraTarget = {
            position: this.position,
            forward: this.forward,
            up: this.up,
        };
    }

    update(delta, input) {
        const yawAxis = input.getYawAxis();
        const throttleAxis = input.getThrottleAxis();

        // Handle speed changes with smooth acceleration/deceleration
        if (throttleAxis > 0) {
            // Accelerating
            this.currentSpeed += this.acceleration * delta;
            this.currentSpeed = Math.min(this.currentSpeed, this.maxSpeed);
        } else if (throttleAxis < 0) {
            // Decelerating
            this.currentSpeed -= this.deceleration * delta;
            this.currentSpeed = Math.max(this.currentSpeed, this.minSpeed);
        } else {
            // No throttle input - gradually return to base speed
            if (this.currentSpeed > this.baseSpeed) {
                this.currentSpeed -= this.deceleration * delta * 0.5;
                this.currentSpeed = Math.max(this.currentSpeed, this.baseSpeed);
            } else if (this.currentSpeed < this.baseSpeed) {
                this.currentSpeed += this.acceleration * delta * 0.5;
                this.currentSpeed = Math.min(this.currentSpeed, this.baseSpeed);
            }
        }

        if (yawAxis !== 0) {
            const yawAngle = yawAxis * this.turnSpeed * delta;
            this.forward.applyAxisAngle(this.up, yawAngle).normalize();
        }

        // Move forward and clamp to the permitted radius.
        this.position.addScaledVector(this.forward, this.currentSpeed * delta);
        this.position.normalize().multiplyScalar(this.radius);

        // Re-compute up and forward vectors to remain orthogonal.
        this.up.copy(this.position).normalize();
        // Remove any component of forward pointing up/down before normalizing.
        TEMP_VECTOR.copy(this.up).multiplyScalar(this.forward.dot(this.up));
        this.forward.sub(TEMP_VECTOR).normalize();

        // Update mesh transform.
        this.mesh.position.copy(this.position);
        this.mesh.up.copy(this.up);
        TEMP_VECTOR.copy(this.position)
            .addScaledVector(this.up, -0.08)
            .addScaledVector(this.forward, 0.6);
        this.mesh.lookAt(TEMP_VECTOR);

        this.trail?.update(this.position);
    }

    dispose() {
        if (this.trail) {
            this.trail.dispose();
        }
        this.scene.remove(this.mesh);
    }
}
