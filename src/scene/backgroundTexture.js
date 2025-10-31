import { CanvasTexture, Color, SRGBColorSpace } from 'three';

/**
 * Generates a starfield texture procedurally to avoid external asset dependencies.
 * @returns {import('three').Texture}
 */
export function createStarfieldTexture() {
  const size = 1024;
  const starDensity = 0.0018; // portion of pixels that become stars
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Failed to acquire 2D context for starfield texture.');
  }

  // Base gradient for galactic core illusion
  const gradient = context.createRadialGradient(
    size * 0.5,
    size * 0.4,
    size * 0.1,
    size * 0.5,
    size * 0.5,
    size * 0.6
  );
  gradient.addColorStop(0, '#101a2b');
  gradient.addColorStop(0.7, '#04060d');
  gradient.addColorStop(1, '#010207');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);

  const starCount = Math.floor(size * size * starDensity);
  for (let i = 0; i < starCount; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const radius = Math.random() * 1.3 + 0.2;
    const alpha = Math.random() * 0.8 + 0.2;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    context.fill();
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  texture.name = 'StarfieldTexture';
  texture.userData = {
    baseColor: new Color('#010207'),
  };
  return texture;
}
