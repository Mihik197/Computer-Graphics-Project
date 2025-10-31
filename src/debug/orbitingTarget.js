import { ArrowHelper, Color, Group, Vector3 } from 'three';

const WORLD_UP = new Vector3(0, 1, 0);

/**
 * Creates a lightweight debug target that orbits the globe so the follow
 * camera can be validated before the aircraft controller exists.
 * @param {import('three').Scene} scene
 */
export function createOrbitingTarget(scene) {
  const radius = 1.15;
  const group = new Group();
  const arrow = new ArrowHelper(
    new Vector3(1, 0, 0),
    new Vector3(),
    0.3,
    0xffaa66
  );
  arrow.cone.material.color = new Color(0xff7755);
  group.add(arrow);
  scene.add(group);

  const proxy = {
    position: new Vector3(radius, 0, 0),
    forward: new Vector3(0, 0, 1),
    up: new Vector3(0, 1, 0),
  };

  let longitude = 0;
  let latitude = 0;
  const tangent = new Vector3();

  function update(delta) {
    longitude += delta * 0.4;
    latitude = Math.sin(longitude * 0.35) * 0.35 + Math.PI / 2;

    proxy.position.setFromSphericalCoords(radius, latitude, longitude);
    proxy.up.copy(proxy.position).normalize();

    tangent.crossVectors(WORLD_UP, proxy.position).normalize();
    if (tangent.lengthSq() < 1e-6) {
      tangent.set(1, 0, 0);
    }
    proxy.forward.copy(proxy.up).cross(tangent).normalize();

    group.position.copy(proxy.position);
    arrow.position.set(0, 0, 0);
    arrow.setDirection(proxy.forward);
    arrow.position.copy(proxy.position);
  }

  function dispose() {
    scene.remove(group);
    arrow.line.geometry.dispose();
    arrow.line.material.dispose();
    arrow.cone.geometry.dispose();
    arrow.cone.material.dispose();
  }

  return { proxy, update, dispose };
}
