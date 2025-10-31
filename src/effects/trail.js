import { BufferGeometry, Line, LineBasicMaterial } from 'three';

/**
 * Maintains a simple ribbon trail behind a moving object.
 */
export class Trail {
    constructor({
        scene,
        maxPoints = 120,
        minDistance = 0.01,
        color = 0xff8855,
    }) {
        this._scene = scene;
        this._points = [];
        this._minDistance = minDistance;
        this._geometry = new BufferGeometry();
        this._material = new LineBasicMaterial({
            color,
            transparent: true,
            opacity: 0.55,
        });
        this._line = new Line(this._geometry, this._material);
        this._line.frustumCulled = false;
        this._maxPoints = maxPoints;

        this._scene.add(this._line);
    }

    update(position) {
        const last = this._points[this._points.length - 1];
        if (!last || last.distanceToSquared(position) > this._minDistance ** 2) {
            this._points.push(position.clone());
            if (this._points.length > this._maxPoints) {
                this._points.shift();
            }
            this._geometry.setFromPoints(this._points);
        }
    }

    dispose() {
        this._scene.remove(this._line);
        this._geometry.dispose();
        this._material.dispose();
    }
}
