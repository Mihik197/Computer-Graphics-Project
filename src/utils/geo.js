import { Vector3 } from 'three';

const TEMP_VECTOR = new Vector3();
const EARTH_RADIUS_KM = 6371; // Mean Earth radius in kilometers

/**
 * Convert latitude/longitude (degrees) to a unit-length Vector3 in world space.
 * Positive latitude = north, positive longitude = east.
 * Three.js sphere mapping: +Z is 0° lon (Greenwich), +X is 90° east lon
 */
export function latLonToVector3(latitude, longitude) {
    const latRad = (latitude * Math.PI) / 180;
    const lonRad = (longitude * Math.PI) / 180;

    const cosLat = Math.cos(latRad);
    const x = cosLat * Math.sin(lonRad);
    const y = Math.sin(latRad);
    const z = cosLat * Math.cos(lonRad);

    return new Vector3(x, y, z);
}

/**
 * Convert a Vector3 on the sphere into latitude/longitude degrees.
 * Three.js sphere mapping: +Z is 0° lon (Greenwich), +X is 90° east lon
 */
export function vector3ToLatLon(vector) {
    TEMP_VECTOR.copy(vector).normalize();
    const latitude = Math.asin(TEMP_VECTOR.y) * (180 / Math.PI);
    const longitude = Math.atan2(TEMP_VECTOR.x, TEMP_VECTOR.z) * (180 / Math.PI);
    return { latitude, longitude };
}

/**
 * Great-circle distance between two geographic coordinates using the haversine formula.
 */
export function haversineDistanceKm(a, b) {
    const lat1 = (a.latitude * Math.PI) / 180;
    const lat2 = (b.latitude * Math.PI) / 180;
    const dLat = lat2 - lat1;
    const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;

    const sinLat = Math.sin(dLat / 2);
    const sinLon = Math.sin(dLon / 2);
    const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
    const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
    return EARTH_RADIUS_KM * c;
}
