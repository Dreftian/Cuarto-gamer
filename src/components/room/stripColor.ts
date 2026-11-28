import * as THREE from 'three';

/**
 * Computes a shifted Three.js Color into `target` without allocating per frame.
 */
export function applyDynamicStripColor(
  target: THREE.Color,
  baseHex: string,
  hueShiftDeg: number,
  elapsedSec: number,
  isParty: boolean,
  stripOffsetIndex = 0,
): THREE.Color {
  target.set(baseHex);
  const partyOffset = isParty ? ((elapsedSec * 0.16 + stripOffsetIndex * 0.18) % 1) : 0;
  const shiftNorm = (hueShiftDeg / 360 + partyOffset) % 1;
  if (shiftNorm !== 0) {
    target.offsetHSL(shiftNorm, 0, 0);
  }
  return target;
}
